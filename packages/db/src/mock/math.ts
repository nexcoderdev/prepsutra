/**
 * Split question text into plain text and LaTeX math parts ($…$, $$…$$, \(…\), \[…\]).
 * Pure and dependency-free: the web app renders the math parts with KaTeX, tests check the splitting.
 */

export type MathPart = { kind: "text"; value: string } | { kind: "math"; value: string; display: boolean };

const DEVANAGARI_RUN = /[\u0900-\u097F][\u0900-\u097F\s]*/g;

/** Hindi words inside math mode are wrapped in \text{} so KaTeX renders them with the page's Devanagari font. */
export function wrapNonLatinInMath(tex: string): string {
  return tex.replace(DEVANAGARI_RUN, (m) => {
    const trimmed = m.replace(/\s+$/, "");
    const tail = m.slice(trimmed.length);
    return `\\text{${trimmed}}${tail}`;
  });
}

function isDigit(c: string | undefined): boolean {
  return c !== undefined && c >= "0" && c <= "9";
}

/**
 * Inline `$…$` follows the pandoc rule so prices and stray dollars stay text: the opening `$` is not followed by a
 * space, the closing `$` is not preceded by a space nor followed by a digit, and the math has no blank line.
 */
export function splitMath(input: string | null | undefined): MathPart[] {
  const s = input ?? "";
  const out: MathPart[] = [];
  let text = "";
  const pushText = () => {
    if (text) out.push({ kind: "text", value: text });
    text = "";
  };
  let i = 0;
  while (i < s.length) {
    const c = s[i]!;
    // escaped dollar
    if (c === "\\" && s[i + 1] === "$") {
      text += "$";
      i += 2;
      continue;
    }
    // \( … \)  and  \[ … \]
    if (c === "\\" && (s[i + 1] === "(" || s[i + 1] === "[")) {
      const close = s[i + 1] === "(" ? "\\)" : "\\]";
      const end = s.indexOf(close, i + 2);
      if (end !== -1) {
        pushText();
        out.push({ kind: "math", value: s.slice(i + 2, end).trim(), display: s[i + 1] === "[" });
        i = end + 2;
        continue;
      }
    }
    if (c === "$") {
      // $$ … $$
      if (s[i + 1] === "$") {
        const end = s.indexOf("$$", i + 2);
        if (end !== -1 && end > i + 2) {
          pushText();
          out.push({ kind: "math", value: s.slice(i + 2, end).trim(), display: true });
          i = end + 2;
          continue;
        }
      }
      const next = s[i + 1];
      if (next !== undefined && next !== " " && next !== "\n" && next !== "$") {
        let j = i + 1;
        let found = -1;
        while (j < s.length) {
          if (s[j] === "\\") {
            j += 2;
            continue;
          }
          if (s[j] === "\n" && s[j + 1] === "\n") break;
          if (s[j] === "$") {
            if (s[j - 1] !== " " && !isDigit(s[j + 1])) found = j;
            break;
          }
          j++;
        }
        if (found !== -1) {
          pushText();
          out.push({ kind: "math", value: s.slice(i + 1, found), display: false });
          i = found + 1;
          continue;
        }
      }
    }
    text += c;
    i++;
  }
  pushText();
  return out;
}

/** Plain-text version (for titles, previews, search): math delimiters dropped, common commands made readable. */
export function mathToPlain(input: string | null | undefined): string {
  return splitMath(input)
    .map((p) =>
      p.kind === "text"
        ? p.value
        : p.value
            .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, (_m, a: string, b: string) => `${/^\w+$/.test(a) ? a : `(${a})`}/${/^\w+$/.test(b) ? b : `(${b})`}`)
            .replace(/\\sqrt\{([^{}]*)\}/g, "√($1)")
            .replace(/\\times/g, "×")
            .replace(/\\div/g, "÷")
            .replace(/\\cdot/g, "·")
            .replace(/\\pi/g, "π")
            .replace(/\\theta/g, "θ")
            .replace(/\^\{?\\circ\}?/g, "°")
            .replace(/\\(?:le|leq)\b/g, "≤")
            .replace(/\\(?:ge|geq)\b/g, "≥")
            .replace(/\\(?:ne|neq)\b/g, "≠")
            .replace(/\\text\{([^{}]*)\}/g, "$1")
            .replace(/\\[a-zA-Z]+/g, "")
            .replace(/[{}]/g, "")
            .replace(/\s*,\s*/g, ", ")
            .trim(),
    )
    .join("");
}
