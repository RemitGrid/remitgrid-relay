import { createHash } from "node:crypto";

/** The escrow's id for a transfer, as 64 lowercase hex characters (docs/API.md, "Conventions"). */
export function transferId(anchorHomeDomain: string, anchorTxId: string): string {
  return createHash("sha256").update(`${anchorHomeDomain}|${anchorTxId}`).digest("hex");
}
