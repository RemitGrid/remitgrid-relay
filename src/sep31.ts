import { requestJson } from "./http.js";
import type { AnchorInfo } from "./stellar-toml.js";

/**
 * Reads one SEP-31 transaction's status with a token from `signIn`.
 * Throws unless the answer passes the checks in `docs/API.md`.
 */
export async function fetchStatus(
  anchor: AnchorInfo,
  anchorTxId: string,
  token: string,
  fetchFn: typeof fetch = fetch,
): Promise<string> {
  // The id comes from a public request; these three would change which path is read.
  if (["", ".", ".."].includes(anchorTxId)) {
    throw new Error("status: not a transaction id");
  }
  const url = new URL(
    `${anchor.directPaymentServer}/transactions/${encodeURIComponent(anchorTxId)}`,
  );
  const body = await requestJson(
    fetchFn,
    url,
    { headers: { authorization: `Bearer ${token}` } },
    "status",
  );
  const transaction = (body["transaction"] ?? {}) as Record<string, unknown>;
  if (transaction["id"] !== anchorTxId) {
    throw new Error("status: the answer is for another transaction");
  }
  const status = transaction["status"];
  if (typeof status !== "string" || !/^[a-z_]{1,40}$/.test(status)) {
    throw new Error("status: no usable status");
  }
  return status;
}
