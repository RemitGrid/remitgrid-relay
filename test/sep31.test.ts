import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { fetchStatus } from "../src/sep31.js";
import type { AnchorInfo } from "../src/stellar-toml.js";

function read(path: string): string {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}
// The examples in SEP-31, not recordings: see docs/DECISIONS.md, 2027-01-02.
const PENDING = read("fixtures/sep31/pending-external.json");
const COMPLETED = read("fixtures/sep31/completed.json");
// Recorded from https://testanchor.stellar.org/sep31 on 2027-01-02 (HTTP 404).
const NOT_FOUND = read("recordings/testanchor/sep31-not-found.json");

const ID = "82fhs729f63dh0v4";
const ANCHOR: AnchorInfo = {
  signingKey: "unused",
  webAuthEndpoint: "https://testanchor.stellar.org/auth",
  directPaymentServer: "https://testanchor.stellar.org/sep31",
};

function serve(body: string, status = 200) {
  const requests: { url: string; init: RequestInit }[] = [];
  const fetchFn: typeof fetch = (url, init = {}) => {
    requests.push({ url: url as string, init });
    return Promise.resolve(new Response(body, { status }));
  };
  return { requests, fetchFn };
}

describe("fetchStatus", () => {
  it.each([
    [PENDING, "pending_external"],
    [COMPLETED, "completed"],
  ])("reads the status of the SEP-31 example", async (body, status) => {
    const { requests, fetchFn } = serve(body);

    await expect(fetchStatus(ANCHOR, ID, "token", fetchFn)).resolves.toBe(status);

    expect(requests[0]?.url).toBe(`${ANCHOR.directPaymentServer}/transactions/${ID}`);
    expect(requests[0]?.init.headers).toEqual({ authorization: "Bearer token" });
    expect(requests[0]?.init.redirect).toBe("error");
  });

  it("fails on the anchor's recorded not-found answer", async () => {
    const { fetchFn } = serve(NOT_FOUND, 404);
    await expect(fetchStatus(ANCHOR, ID, "token", fetchFn)).rejects.toThrow("HTTP 404");
  });

  it.each([
    ["another transaction", COMPLETED.replace(ID, "someone-else"), "another transaction"],
    ["no transaction", "{}", "another transaction"],
    ["no status", JSON.stringify({ transaction: { id: ID } }), "no usable status"],
    ["a status that is not a word", JSON.stringify({ transaction: { id: ID, status: "<b>" } }), "no usable status"],
    ["more than 100 KB", " ".repeat(100 * 1024 + 1), "100 KB"],
  ])("refuses an answer with %s", async (_name, body, message) => {
    await expect(fetchStatus(ANCHOR, ID, "token", serve(body).fetchFn)).rejects.toThrow(message);
  });

  it("keeps an id with a slash inside one path segment", async () => {
    const { requests, fetchFn } = serve("{}");
    await expect(fetchStatus(ANCHOR, "../auth?x", "token", fetchFn)).rejects.toThrow();
    expect(requests[0]?.url).toBe(`${ANCHOR.directPaymentServer}/transactions/..%2Fauth%3Fx`);
  });

  it.each(["", ".", ".."])("sends nothing for the id %j", async (id) => {
    const { requests, fetchFn } = serve(COMPLETED);
    await expect(fetchStatus(ANCHOR, id, "token", fetchFn)).rejects.toThrow("transaction id");
    expect(requests).toHaveLength(0);
  });
});
