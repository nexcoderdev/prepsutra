import { getSettings } from "@tk/db";
import { saveSettings } from "./actions";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: { saved?: string } }) {
  const s = await getSettings();
  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="text-2xl font-bold">Settings</h1>
      {searchParams.saved ? <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Saved.</p> : null}
      <form action={saveSettings} className="space-y-5 rounded-xl border border-gray-200 bg-white p-5">
        <div>
          <label htmlFor="exclusionList" className="block font-medium">
            Exclusion list (originals — never aggregated)
          </label>
          <p className="text-xs text-gray-500">Comma or newline separated. Subdomains are matched automatically.</p>
          <textarea
            id="exclusionList"
            name="exclusionList"
            rows={6}
            defaultValue={s.exclusionList.join(", ")}
            className="mt-1 w-full rounded-lg border border-gray-300 p-2 font-mono text-sm"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="checkIntervalHours" className="block font-medium">
              Check interval (hours)
            </label>
            <input
              id="checkIntervalHours"
              name="checkIntervalHours"
              type="number"
              min={1}
              max={168}
              defaultValue={s.checkIntervalHours}
              className="mt-1 w-full rounded-lg border border-gray-300 px-2 py-1.5"
            />
          </div>
          <div>
            <label htmlFor="maxConsecutiveFailures" className="block font-medium">
              Max consecutive failures → dead
            </label>
            <input
              id="maxConsecutiveFailures"
              name="maxConsecutiveFailures"
              type="number"
              min={1}
              max={20}
              defaultValue={s.maxConsecutiveFailures}
              className="mt-1 w-full rounded-lg border border-gray-300 px-2 py-1.5"
            />
          </div>
        </div>
        <label className="flex items-start gap-2">
          <input type="checkbox" name="autoApprove" defaultChecked={s.autoApprove} className="mt-1 h-4 w-4" />
          <span>
            <span className="font-medium">Auto-publish clean discoveries</span>
            <span className="block text-xs text-gray-500">
              On: clean sites go live immediately. Off: they wait as PENDING_REVIEW. Leak/piracy matches are always FLAGGED, and
              excluded/noise/blocked domains are never saved.
            </span>
          </span>
        </label>
        <button className="rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white hover:bg-orange-700">Save settings</button>
      </form>
      <p className="text-sm text-gray-500">The blocklist is managed on the Blocklist page ({s.blocklist.length} domains).</p>
    </div>
  );
}
