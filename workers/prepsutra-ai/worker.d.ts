// Type shim so tests (TypeScript) can import the plain-JS worker.
declare const worker: {
  fetch(request: Request, env: Record<string, unknown>): Promise<Response>;
  _test: {
    fixJsonEscapes(t: string): string;
    clean(v: unknown, max?: number): string;
    repairLatex(s: string): string;
    figureIssue(t: string): string;
    truncationIssue(t: string, lang: string): string;
    extractJson(t: unknown): unknown;
  };
};
export default worker;
