/**
 * Trending-topic watcher: reads public YouTube channel RSS feeds, sends new lesson titles to the
 * Worker's /topics endpoint, generates VIDEO_TOPIC questions per topic and publishes "Trending" mocks.
 */
import { prisma } from "./client";
import { EXAMS, getExam, idealSecondsPerQuestion, sectionForTopic } from "./exams";
import { aiConfigured, aiExtractTopics, aiGenerate } from "./ai";
import { aiBlockedUntil, blockAi, createTrendingMock, dailyNeuronBudget, insertQuestions, isAiLimitError, neuronsOf, neuronsUsedToday, recordNeurons } from "./mockbank";
import { isLikelyLesson, isValidChannelId, parseYoutubeFeed, youtubeFeedUrl, type FeedVideo } from "./mock/youtube";
import { DEFAULT_VIDEO_CHANNELS } from "./constants";

export interface VideoTopicStats {
  channels: number;
  feedsOk: number;
  newVideos: number;
  topics: number;
  questions: number;
  mocks: number;
  errors: string[];
  skipped?: string;
}

/** Insert the default channel list once (create-only, never overwrites admin edits). */
export async function ensureDefaultChannels(): Promise<void> {
  for (const c of DEFAULT_VIDEO_CHANNELS) {
    await prisma.videoChannel.upsert({ where: { channelId: c.channelId }, create: { ...c, verified: true }, update: {} });
  }
}

async function fetchFeed(channelId: string): Promise<FeedVideo[]> {
  const res = await fetch(youtubeFeedUrl(channelId), {
    headers: { "user-agent": "Mozilla/5.0 (compatible; TayyarixBot/1.0)" },
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`feed HTTP ${res.status}`);
  return parseYoutubeFeed(await res.text()).videos;
}

export async function runVideoTopics(opts: { budgetMs: number; maxTopics: number; firstRunDays?: number } = { budgetMs: 240_000, maxTopics: 6 }): Promise<VideoTopicStats> {
  const stats: VideoTopicStats = { channels: 0, feedsOk: 0, newVideos: 0, topics: 0, questions: 0, mocks: 0, errors: [] };
  const deadline = Date.now() + opts.budgetMs;
  await ensureDefaultChannels();
  const channels = await prisma.videoChannel.findMany({ where: { active: true }, orderBy: { lastCheckedAt: { sort: "asc", nulls: "first" } }, take: 30 });
  stats.channels = channels.length;
  if (channels.length === 0) return { ...stats, skipped: "no active channels — add some on the admin Video channels page" };

  const fresh: FeedVideo[] = [];
  for (const ch of channels) {
    if (!isValidChannelId(ch.channelId)) {
      await prisma.videoChannel.update({ where: { id: ch.id }, data: { lastError: "invalid channel id", lastCheckedAt: new Date() } });
      continue;
    }
    try {
      const videos = await fetchFeed(ch.channelId);
      stats.feedsOk++;
      const since = ch.lastCheckedAt ?? new Date(Date.now() - (opts.firstRunDays ?? 3) * 86_400_000);
      const candidates = videos.filter((v) => (!v.publishedAt || v.publishedAt > since) && isLikelyLesson(v.title));
      const seen = new Set(
        (await prisma.videoSeen.findMany({ where: { videoId: { in: candidates.map((v) => v.videoId) } }, select: { videoId: true } })).map((r) => r.videoId),
      );
      fresh.push(...candidates.filter((v) => !seen.has(v.videoId)));
      await prisma.videoChannel.update({ where: { id: ch.id }, data: { lastCheckedAt: new Date(), lastError: null } });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      stats.errors.push(`${ch.name}: ${msg}`);
      await prisma.videoChannel.update({ where: { id: ch.id }, data: { lastError: msg.slice(0, 300), lastCheckedAt: new Date() } });
    }
  }
  stats.newVideos = fresh.length;
  if (fresh.length === 0) return stats;

  // Record every new video as seen even if the AI step is unavailable, so the next run does not re-send them.
  const batch = fresh.slice(0, 40);
  if (!aiConfigured()) {
    await prisma.videoSeen.createMany({
      data: batch.map((v) => ({ videoId: v.videoId, channelId: v.channelId, title: v.title.slice(0, 300), url: v.url, publishedAt: v.publishedAt })),
      skipDuplicates: true,
    });
    return { ...stats, skipped: "AI worker not configured — videos recorded, no questions generated" };
  }

  // Workers AI quota blocked (4006): leave the videos unseen so a later run picks them up.
  const blocked = await aiBlockedUntil();
  if (blocked) return { ...stats, skipped: `Workers AI quota blocked until ${blocked.toISOString()} — videos kept for the next run` };

  const { hits, error } = await aiExtractTopics(
    batch.map((v) => v.title),
    EXAMS.map((e) => ({ slug: e.slug, name: e.name })),
  );
  if (error) stats.errors.push(`topics: ${error}`);
  if (error && isAiLimitError(error)) {
    await blockAi(error);
    return { ...stats, skipped: "Workers AI daily limit (4006) — videos kept for the next run" };
  }
  await prisma.videoSeen.createMany({
    data: batch.map((v, i) => ({
      videoId: v.videoId,
      channelId: v.channelId,
      title: v.title.slice(0, 300),
      url: v.url,
      publishedAt: v.publishedAt,
      topics: hits.filter((h) => h.index === i) as unknown as object,
    })),
    skipDuplicates: true,
  });

  // One mock per distinct subject:topic:focus, most recent videos first.
  const done = new Set<string>();
  for (const h of hits) {
    if (stats.mocks >= opts.maxTopics || Date.now() > deadline - 30_000) break;
    const key = `${h.subject}:${h.topic}:${h.focus.toLowerCase()}`;
    if (done.has(key)) continue;
    done.add(key);
    stats.topics++;
    const video = batch[h.index]!;
    const exam = (h.examSlug && getExam(h.examSlug)) || EXAMS.find((e) => sectionForTopic(e, h.subject, h.topic)) || EXAMS[0]!;
    if ((await neuronsUsedToday()) + 2000 > dailyNeuronBudget() * 0.8) {
      stats.errors.push("daily Workers AI neuron budget reached");
      break;
    }
    const r = await aiGenerate(
      { exam: exam.slug, examName: exam.name, subject: h.subject, topic: h.topic, focus: h.focus || video.title, count: 10, pyqStyle: true },
      Math.min(55_000, deadline - Date.now()),
    );
    await recordNeurons(neuronsOf(r));
    if (r.error) {
      stats.errors.push(`generate ${key}: ${r.error}`);
      if (isAiLimitError(r.error)) {
        await blockAi(r.error);
        break;
      }
      continue;
    }
    const sec = sectionForTopic(exam, h.subject, h.topic);
    const ideal = sec ? idealSecondsPerQuestion(exam, sec.id) : 45;
    const ins = await insertQuestions(
      r.questions.map((q) => ({
        ...q,
        subtopic: q.subtopic ?? (h.focus || null),
        idealTimeSec: q.idealTimeSec ?? ideal,
        examSlug: exam.slug,
        subject: h.subject,
        topic: h.topic,
        source: "VIDEO_TOPIC",
        pyqStyle: true,
        sourceRef: video.url,
        verified: false,
      })),
    );
    stats.questions += ins.inserted;
    if (ins.ids.length >= 5) {
      const id = await createTrendingMock(exam, h.subject, h.topic, h.focus || video.title.slice(0, 80), h.focusHi, ins.ids, video.url);
      if (id) stats.mocks++;
    }
  }
  return stats;
}
