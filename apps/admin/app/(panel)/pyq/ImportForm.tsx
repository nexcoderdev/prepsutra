"use client";

import { useFormState, useFormStatus } from "react-dom";
import { importPyq, type ImportState } from "./actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white hover:bg-orange-700 disabled:opacity-50">
      {pending ? "Importing…" : "Import as PYQ"}
    </button>
  );
}

export function ImportForm({ exams }: { exams: Array<{ slug: string; short: string }> }) {
  const [state, action] = useFormState<ImportState | null, FormData>(importPyq, null);
  return (
    <form action={action} className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
      <label className="block text-sm">
        Default exam (used when a row has no examSlug)
        <select name="examSlug" className="ml-2 rounded border border-gray-300 px-2 py-1">
          <option value="">— none —</option>
          {exams.map((e) => (
            <option key={e.slug} value={e.slug}>
              {e.short} ({e.slug})
            </option>
          ))}
        </select>
      </label>
      <textarea name="payload" rows={14} className="w-full rounded-lg border border-gray-300 p-2 font-mono text-xs" placeholder="Paste a JSON array or CSV (header row required)…" />
      <Submit />
      {state ? (
        <div className={`rounded-lg p-3 text-sm ${state.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-900"}`}>
          {state.ok ? (
            <p>
              Imported <b>{state.inserted}</b> new PYQ questions ({state.duplicates} duplicates skipped). {state.papers} PYQ paper(s) rebuilt.
            </p>
          ) : (
            <p>{state.message}</p>
          )}
          {state.errors.length ? (
            <ul className="mt-2 list-disc pl-5 text-xs">
              {state.errors.map((e, i) => (
                <li key={i}>
                  Row {e.row}: {e.reason}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
