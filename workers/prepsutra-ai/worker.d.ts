// Type shim so tests (TypeScript) can import the plain-JS worker.
declare const worker: {
  fetch(request: Request, env: Record<string, unknown>): Promise<Response>;
};
export default worker;
