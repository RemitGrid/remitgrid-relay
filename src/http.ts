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
