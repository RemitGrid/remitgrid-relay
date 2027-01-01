import { type Keypair, WebAuth } from "@stellar/stellar-sdk";

import { readCapped } from "./http.js";
import type { AnchorInfo } from "./stellar-toml.js";

const TESTNET_PASSPHRASE = "Test SDF Network ; September 2015";
const TIMEOUT_MS = 10_000;

/**
 * Signs in to the anchor with SEP-10 and returns the session token.
 * Nothing is signed unless the challenge passes the checks in `docs/API.md`.
 */
export async function signIn(
  anchor: AnchorInfo,
  homeDomain: string,
  account: Keypair,
  fetchFn: typeof fetch = fetch,
): Promise<string> {
  const url = new URL(anchor.webAuthEndpoint);
  url.searchParams.set("account", account.publicKey());
  url.searchParams.set("home_domain", homeDomain);
  const challenge = await requestJson(fetchFn, url, {});

  const passphrase = challenge["network_passphrase"];
  if (passphrase !== undefined && passphrase !== TESTNET_PASSPHRASE) {
    throw new Error("sign-in: network_passphrase is not testnet");
  }
  const xdr = challenge["transaction"];
  if (typeof xdr !== "string") {
    throw new Error("sign-in: no challenge transaction");
  }
  // Throws unless the anchor's key signed a sequence 0, unexpired, manageData-only challenge.
  const { tx, clientAccountID, memo } = WebAuth.readChallengeTx(
    xdr,
    anchor.signingKey,
    TESTNET_PASSPHRASE,
    homeDomain,
    url.host,
  );
  if (clientAccountID !== account.publicKey() || memo !== null) {
    throw new Error("sign-in: the challenge is for another account");
  }
  tx.sign(account);

  const answer = await requestJson(fetchFn, new URL(anchor.webAuthEndpoint), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ transaction: tx.toXdr() }),
  });
  const token = answer["token"];
  if (typeof token !== "string" || token === "") {
    throw new Error("sign-in: no token");
  }
  return token;
}

async function requestJson(
  fetchFn: typeof fetch,
  url: URL,
  init: RequestInit,
): Promise<Record<string, unknown>> {
  const response = await fetchFn(url.href, {
    ...init,
    redirect: "error",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status !== 200) {
    throw new Error(`sign-in: HTTP ${String(response.status)}`);
  }
  const body: unknown = JSON.parse(await readCapped(response, "sign-in"));
  if (typeof body !== "object" || body === null) {
    throw new Error("sign-in: the answer is not a JSON object");
  }
  return body as Record<string, unknown>;
}
