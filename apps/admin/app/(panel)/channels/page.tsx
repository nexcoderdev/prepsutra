import { ensureDefaultChannels, prisma } from "@tk/db";
import { addChannel, removeChannel, toggleChannel } from "./actions";

export const dynamic = "force-dynamic";

export default async function ChannelsPage({ searchParams }: { searchParams: { saved?: string; error?: string } }) {
  await ensureDefaultChannels();
  const [channels, recent, trending] = await Promise.all([
    prisma.videoChannel.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.videoSeen.findMany({ orderBy: { processedAt: "desc" }, take: 25 }),
    prisma.mock.count({ where: { type: "TRENDING" } }),
  ]);
  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">YouTube channels (trending topics)</h1>
        <p className="mt-1 text-sm text-gray-600">
          The daily <code>/api/cron/video-topics</code> job reads each active channel&apos;s public RSS feed, sends new lesson titles to the AI Worker, generates
          VIDEO_TOPIC questions and publishes Trending mocks ({trending} so far). Add a channel by its <b>channel id</b> (starts with <code>UC</code>, 24 characters —
          on YouTube: channel → About → Share → Copy channel ID).
        </p>
      </div>
      {searchParams.saved ? <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Saved and verified.</p> : null}
      {searchParams.error ? <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{searchParams.error}</p> : null}
      <form action={addChannel} className="flex flex-wrap items-end gap-2 rounded-xl border border-gray-200 bg-white p-4 text-sm">
        <label className="flex flex-col">
          Channel id
          <input name="channelId" required placeholder="UCxxxxxxxxxxxxxxxxxxxxxx" className="mt-1 w-72 rounded border border-gray-300 px-2 py-1.5 font-mono" />
        </label>
        <label className="flex flex-col">
          Name (optional)
          <input name="name" className="mt-1 rounded border border-gray-300 px-2 py-1.5" />
        </label>
        <button className="rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white">Add channel</button>
      </form>
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-3 py-2">Channel</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Last checked</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {channels.map((c) => (
              <tr key={c.id} className="border-t border-gray-100">
                <td className="px-3 py-2">
                  <a href={`https://www.youtube.com/channel/${c.channelId}`} target="_blank" rel="noopener noreferrer" className="font-medium text-orange-700 hover:underline">
                    {c.name}
                  </a>
                  <span className="block font-mono text-xs text-gray-500">{c.channelId}</span>
                </td>
                <td className="px-3 py-2 text-xs">
                  {c.active ? "active" : "paused"} · {c.verified ? "feed verified" : "unverified"}
                  {c.lastError ? <span className="block text-red-700">{c.lastError}</span> : null}
                </td>
                <td className="px-3 py-2 text-xs text-gray-600">{c.lastCheckedAt ? c.lastCheckedAt.toISOString().slice(0, 16).replace("T", " ") + " UTC" : "never"}</td>
                <td className="px-3 py-2">
                  <div className="flex gap-2">
                    <form action={toggleChannel}>
                      <input type="hidden" name="id" value={c.id} />
                      <button className="rounded border border-gray-300 px-2 py-1 text-xs">{c.active ? "Pause" : "Resume"}</button>
                    </form>
                    <form action={removeChannel}>
                      <input type="hidden" name="id" value={c.id} />
                      <button className="rounded border border-red-300 px-2 py-1 text-xs text-red-700">Remove</button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section>
        <h2 className="mb-2 font-semibold">Recently seen videos</h2>
        <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white text-sm">
          {recent.map((v) => (
            <li key={v.videoId} className="px-3 py-2">
              <a href={v.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                {v.title}
              </a>
              <span className="block text-xs text-gray-500">
                {Array.isArray(v.topics) && v.topics.length ? (v.topics as Array<{ subject: string; topic: string; focus?: string }>).map((t) => `${t.subject}:${t.topic}${t.focus ? ` (${t.focus})` : ""}`).join(", ") : "no topic extracted"}
              </span>
            </li>
          ))}
          {recent.length === 0 ? <li className="px-3 py-4 text-gray-500">Nothing yet — the cron has not run.</li> : null}
        </ul>
      </section>
    </div>
  );
}
