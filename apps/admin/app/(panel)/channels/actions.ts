"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidChannelId, logAudit, parseYoutubeFeed, prisma, youtubeFeedUrl } from "@tk/db";
import { getAdminSession } from "@/lib/auth";

async function guard() {
  const s = await getAdminSession();
  if (!s) redirect("/login");
  return s;
}

/** Add a channel by its UC… id. The feed is fetched once to verify the id and read the channel name. */
export async function addChannel(fd: FormData) {
  const s = await guard();
  const channelId = String(fd.get("channelId") ?? "").trim();
  if (!isValidChannelId(channelId)) redirect("/channels?error=" + encodeURIComponent("Channel id must look like UCxxxxxxxxxxxxxxxxxxxxxx (24 chars)"));
  let name = String(fd.get("name") ?? "").trim();
  let verified = false;
  try {
    const res = await fetch(youtubeFeedUrl(channelId), { signal: AbortSignal.timeout(10_000), cache: "no-store" });
    if (res.ok) {
      const feed = parseYoutubeFeed(await res.text());
      if (feed.channelTitle) {
        name = name || feed.channelTitle;
        verified = true;
      }
    }
  } catch {
    // keep unverified
  }
  await prisma.videoChannel.upsert({
    where: { channelId },
    create: { channelId, name: name || channelId, verified, active: true },
    update: { name: name || undefined, verified, active: true },
  });
  await logAudit("VIDEO_CHANNEL_ADDED", "VideoChannel", { channelId, verified, by: s.user.email });
  revalidatePath("/channels");
  redirect(verified ? "/channels?saved=1" : "/channels?error=" + encodeURIComponent("Saved, but the RSS feed could not be verified — check the id."));
}

export async function toggleChannel(fd: FormData) {
  await guard();
  const id = String(fd.get("id") ?? "");
  const ch = await prisma.videoChannel.findUnique({ where: { id } });
  if (ch) await prisma.videoChannel.update({ where: { id }, data: { active: !ch.active } });
  revalidatePath("/channels");
}

export async function removeChannel(fd: FormData) {
  const s = await guard();
  const id = String(fd.get("id") ?? "");
  await prisma.videoChannel.delete({ where: { id } }).catch(() => undefined);
  await logAudit("VIDEO_CHANNEL_REMOVED", "VideoChannel", { id, by: s.user.email });
  revalidatePath("/channels");
}
