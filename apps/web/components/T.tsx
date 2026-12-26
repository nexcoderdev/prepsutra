/**
 * Text in both UI languages. Both are rendered and CSS shows only the chosen one (html[data-lang], set before first
 * paint from localStorage), so server and client markup match and search engines still see both. No machine translation.
 */
export function T({ en, hi }: { en: React.ReactNode; hi: React.ReactNode }) {
  return (
    <>
      <span data-l="en">{en}</span>
      <span data-l="hi" lang="hi">
        {hi}
      </span>
    </>
  );
}
