import { parse } from "smol-toml";

import { readCapped } from "./http.js";

const TESTNET_PASSPHRASE = "Test SDF Network ; September 2015";
const TIMEOUT_MS = 10_000;

export interface AnchorInfo {
  signingKey: string;
  webAuthEndpoint: string;
  directPaymentServer: string;
}

/** Reads and checks an anchor's SEP-1 `stellar.toml`. Throws if it cannot be trusted. */
export async function fetchAnchorInfo(
  homeDomain: string,
  fetchFn: typeof fetch = fetch,
): Promise<AnchorInfo> {
  // Anything but a bare host (a path, a user, a query) would change which URL is read.
  if (new URL(`https://${homeDomain}`).host !== homeDomain) {
    throw new Error(`not a bare host name: ${homeDomain}`);
  }
  const response = await fetchFn(`https://${homeDomain}/.well-known/stellar.toml`, {
    redirect: "error",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status !== 200) {
    throw new Error(`stellar.toml: HTTP ${String(response.status)}`);
  }
  const toml = parse(await readCapped(response, "stellar.toml"));
  if (toml["NETWORK_PASSPHRASE"] !== TESTNET_PASSPHRASE) {
    throw new Error("stellar.toml: NETWORK_PASSPHRASE is not testnet");
  }
  const signingKey = toml["SIGNING_KEY"];
  if (typeof signingKey !== "string" || !/^G[A-Z2-7]{55}$/.test(signingKey)) {
    throw new Error("stellar.toml: SIGNING_KEY is not an account id");
  }
  return {
    signingKey,
    webAuthEndpoint: httpsUrl(toml["WEB_AUTH_ENDPOINT"], "WEB_AUTH_ENDPOINT"),
    directPaymentServer: httpsUrl(toml["DIRECT_PAYMENT_SERVER"], "DIRECT_PAYMENT_SERVER"),
  };
}

function httpsUrl(value: unknown, field: string): string {
  if (typeof value !== "string" || URL.parse(value)?.protocol !== "https:") {
    throw new Error(`stellar.toml: ${field} is not an https URL`);
  }
  return value.replace(/\/+$/, "");
}
