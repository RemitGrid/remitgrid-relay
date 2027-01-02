const MAX_BYTES = 100 * 1024;

/** Reads an untrusted response body, refusing more than 100 KB. */
export async function readCapped(response: Response, what: string): Promise<string> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  // Stop while reading: the size of an untrusted body is only known once it has arrived.
  for await (const chunk of (response.body ?? []) as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength;
    if (size > MAX_BYTES) {
      throw new Error(`${what}: larger than 100 KB`);
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

const TIMEOUT_MS = 10_000;

/** Fetches a JSON object from an untrusted server: 200 only, no redirect, 10 s, 100 KB. */
export async function requestJson(
  fetchFn: typeof fetch,
  url: URL,
  init: RequestInit,
  what: string,
): Promise<Record<string, unknown>> {
  const response = await fetchFn(url.href, {
    ...init,
    redirect: "error",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status !== 200) {
    throw new Error(`${what}: HTTP ${String(response.status)}`);
  }
  const body: unknown = JSON.parse(await readCapped(response, what));
  if (typeof body !== "object" || body === null) {
    throw new Error(`${what}: the answer is not a JSON object`);
  }
  return body as Record<string, unknown>;
}
