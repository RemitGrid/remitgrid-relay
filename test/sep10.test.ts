import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import {
  Account,
  Keypair,
  Memo,
  Networks,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { signIn } from "../src/sep10.js";
import type { AnchorInfo } from "../src/stellar-toml.js";

// Recorded from https://testanchor.stellar.org/auth on 2027-01-01; the token is redacted.
function recording(name: string): string {
  return readFileSync(new URL(`recordings/testanchor/${name}`, import.meta.url), "utf8");
}
const CHALLENGE = recording("sep10-challenge.json");
const TOKEN = recording("sep10-token.json");
const RECORDED_AT = new Date("2027-01-01T12:21:33Z");

/** A throwaway identity derived from a public string. It holds nothing. */
function testKey(name: string): Keypair {
  return Keypair.fromRawEd25519Seed(createHash("sha256").update(name).digest());
}
const SENDER = testKey("remitgrid test sender");
const DOMAIN = "testanchor.stellar.org";
const ANCHOR: AnchorInfo = {
  signingKey: "GCHLHDBOKG2JWMJQBTLSL5XG6NO7ESXI2TAQKZXCXWXB5WI2X6W233PR",
  webAuthEndpoint: "https://testanchor.stellar.org/auth",
  directPaymentServer: "https://testanchor.stellar.org/sep31",
};

interface Request {
  url: string;
  init: RequestInit;
}

/** Answers the challenge request, then the token request. */
function serve(challenge: string, token = TOKEN, status = 200) {
  const requests: Request[] = [];
  const fetchFn: typeof fetch = (url, init = {}) => {
    requests.push({ url: url as string, init });
    const body = init.method === "POST" ? token : challenge;
    return Promise.resolve(new Response(body, { status }));
  };
  return { requests, fetchFn };
}

interface Forgery {
  server?: Keypair;
  client?: Keypair;
  sequence?: string;
  name?: string;
  webAuthDomain?: string;
  memo?: Memo;
  payment?: boolean;
}

/** A challenge built like the anchor's, signed by a test key, with one thing changed. */
function forged(change: Forgery) {
  const server = change.server ?? testKey("test anchor");
  const client = (change.client ?? SENDER).publicKey();
  const builder = new TransactionBuilder(
    new Account(server.publicKey(), change.sequence ?? "-1"),
    { fee: "100", networkPassphrase: Networks.TESTNET },
  )
    .addOperation(
      Operation.manageData({
        name: change.name ?? `${DOMAIN} auth`,
        value: Buffer.alloc(48, 1).toString("base64"),
        source: client,
      }),
    )
    .addOperation(
      Operation.manageData({
        name: "web_auth_domain",
        value: change.webAuthDomain ?? DOMAIN,
        source: server.publicKey(),
      }),
    )
    .setTimeout(900);
  if (change.memo) builder.addMemo(change.memo);
  if (change.payment) {
    builder.addOperation(Operation.bumpSequence({ bumpTo: "1", source: client }));
  }
  const tx = builder.build();
  tx.sign(server);
  return {
    anchor: { ...ANCHOR, signingKey: testKey("test anchor").publicKey() },
    body: JSON.stringify({ transaction: tx.toXdr() }),
  };
}

describe("signIn", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(RECORDED_AT);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("signs the recorded challenge and returns the token", async () => {
    const { requests, fetchFn } = serve(CHALLENGE);

    await expect(signIn(ANCHOR, DOMAIN, SENDER, fetchFn)).resolves.toBe("redacted-recorded-token");

    expect(requests.map((r) => r.url)).toEqual([
      `${ANCHOR.webAuthEndpoint}?account=${SENDER.publicKey()}&home_domain=${DOMAIN}`,
      ANCHOR.webAuthEndpoint,
    ]);
    expect(requests.every((r) => r.init.redirect === "error")).toBe(true);
    const sent = JSON.parse(requests[1]?.init.body as string) as { transaction: string };
    const signed = TransactionBuilder.fromXdr(sent.transaction, Networks.TESTNET);
    expect(signed.signatures).toHaveLength(2);
    expect(
      signed.signatures.some((s) => SENDER.verify(signed.hash(), s.signature)),
    ).toBe(true);
  });

  it("accepts a well-formed challenge from the test builder", async () => {
    const { anchor, body } = forged({});
    await expect(signIn(anchor, DOMAIN, SENDER, serve(body).fetchFn)).resolves.toBeTruthy();
  });

  it.each<[string, Forgery, string]>([
    ["another server key", { server: testKey("impostor") }, "source account"],
    ["a usable sequence number", { sequence: "41" }, "sequence number"],
    ["another home domain", { name: "evil.example auth" }, "home domain"],
    ["another sign-in host", { webAuthDomain: "evil.example" }, "web_auth_domain"],
    ["another client account", { client: testKey("someone else") }, "another account"],
    ["a memo", { memo: Memo.id("7") }, "another account"],
    ["an operation that is not manageData", { payment: true }, "manageData"],
  ])("signs nothing for a challenge with %s", async (_name, change, message) => {
    const { anchor, body } = forged(change);
    const { requests, fetchFn } = serve(body);

    await expect(signIn(anchor, DOMAIN, SENDER, fetchFn)).rejects.toThrow(message);
    expect(requests).toHaveLength(1);
  });

  it("refuses an expired challenge", async () => {
    vi.setSystemTime(new Date("2027-01-02T00:00:00Z"));
    await expect(signIn(ANCHOR, DOMAIN, SENDER, serve(CHALLENGE).fetchFn)).rejects.toThrow(
      "expired",
    );
  });

  it.each([
    ["another network", JSON.stringify({ transaction: "x", network_passphrase: "other" }), "testnet"],
    ["no transaction", "{}", "no challenge"],
    ["a body that is not an object", "null", "JSON object"],
    ["more than 100 KB", " ".repeat(100 * 1024 + 1), "100 KB"],
  ])("refuses a challenge answer with %s", async (_name, body, message) => {
    await expect(signIn(ANCHOR, DOMAIN, SENDER, serve(body).fetchFn)).rejects.toThrow(message);
  });

  it("refuses an answer other than 200", async () => {
    const { fetchFn } = serve(CHALLENGE, TOKEN, 403);
    await expect(signIn(ANCHOR, DOMAIN, SENDER, fetchFn)).rejects.toThrow("HTTP 403");
  });

  it("refuses a token answer without a token", async () => {
    const { fetchFn } = serve(CHALLENGE, "{}");
    await expect(signIn(ANCHOR, DOMAIN, SENDER, fetchFn)).rejects.toThrow("no token");
  });
});
