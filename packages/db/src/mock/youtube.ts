/** Pure helpers for public YouTube channel RSS feeds (https://www.youtube.com/feeds/videos.xml?channel_id=…). */

export interface FeedVideo {
  videoId: string;
  title: string;
  url: string;
  publishedAt: Date | null;
  channelId: string;
}

export function youtubeFeedUrl(channelId: string): string {
  return `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
}

export function isValidChannelId(id: string): boolean {
  return /^UC[A-Za-z0-9_-]{22}$/.test(id.trim());
}

function decodeXml(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&")
    .trim();
}

function tag(block: string, name: string): string | null {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? decodeXml(m[1]!) : null;
}

export function parseYoutubeFeed(xml: string): { channelTitle: string | null; videos: FeedVideo[] } {
  const head = xml.split("<entry>")[0] ?? "";
  const channelTitle = tag(head, "title");
  const feedChannel = tag(head, "yt:channelId") ?? "";
  const videos: FeedVideo[] = [];
  const re = /<entry>([\s\S]*?)<\/entry>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) {
    const block = m[1]!;
    const videoId = tag(block, "yt:videoId");
    const title = tag(block, "title");
    if (!videoId || !title) continue;
    const pub = tag(block, "published");
    const d = pub ? new Date(pub) : null;
    videos.push({
      videoId,
      title,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      publishedAt: d && !Number.isNaN(d.getTime()) ? d : null,
      channelId: tag(block, "yt:channelId") ?? feedChannel,
    });
  }
  return { channelTitle, videos };
}

/** Shorts, live streams and promos rarely carry a teachable topic. */
export function isLikelyLesson(title: string): boolean {
  const t = title.toLowerCase();
  if (/#shorts?\b/.test(t)) return false;
  if (/\b(live now|admission open|batch launch|launching|discount|offer|coupon|result out|cut ?off|vlog|dance|motivation)\b/.test(t)) return false;
  return t.replace(/[^\p{L}]+/gu, "").length >= 8;
}
