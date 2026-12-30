import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { fetchAnchorInfo } from "../src/stellar-toml.js";

// Recorded from https://testanchor.stellar.org/.well-known/stellar.toml on 2026-12-30.
const recorded = readFileSync(new URL("recordings/testanchor/stellar.toml", import.meta.url), "utf8");
const DOMAIN = "testanchor.stellar.org";

function serve(body: string, status = 200): typeof fetch {
  return () => Promise.resolve(new Response(body, { status }));
}

/** The recording with one line replaced. */
function changed(key: string, line: string): string {
  return recorded.replace(new RegExp(`^${key} = .*$`, "m"), line);
}

describe("fetchAnchorInfo", () => {
  it("reads the recorded test anchor file from the well-known path", async () => {
    const asked: string[] = [];
    const info = await fetchAnchorInfo(DOMAIN, (url, init) => {
      asked.push(url as string);
      expect(init?.redirect).toBe("error");
      return Promise.resolve(new Response(recorded));
    });

    expect(asked).toEqual(["https://testanchor.stellar.org/.well-known/stellar.toml"]);
    expect(info).toEqual({
      signingKey: "GCHLHDBOKG2JWMJQBTLSL5XG6NO7ESXI2TAQKZXCXWXB5WI2X6W233PR",
      webAuthEndpoint: "https://testanchor.stellar.org/auth",
      directPaymentServer: "https://testanchor.stellar.org/sep31",
    });
  });

  it.each([
    "",
    "https://testanchor.stellar.org",
    "testanchor.stellar.org/path",
    "user@testanchor.stellar.org",
    "testanchor.stellar.org?x=1",
  ])("refuses the home domain %j without a request", async (domain) => {
    await expect(
      fetchAnchorInfo(domain, () => Promise.reject(new Error("requested"))),
    ).rejects.not.toThrow("requested");
  });

  it.each([
    ["another network", changed("NETWORK_PASSPHRASE", 'NETWORK_PASSPHRASE = "Public Global Stellar Network ; September 2015"'), "NETWORK_PASSPHRASE"],
    ["no signing key", changed("SIGNING_KEY", ""), "SIGNING_KEY"],
    ["a malformed signing key", changed("SIGNING_KEY", 'SIGNING_KEY = "GABC"'), "SIGNING_KEY"],
    ["no sign-in endpoint", changed("WEB_AUTH_ENDPOINT", ""), "WEB_AUTH_ENDPOINT"],
    ["a plain http endpoint", changed("DIRECT_PAYMENT_SERVER", 'DIRECT_PAYMENT_SERVER = "http://testanchor.stellar.org/sep31"'), "DIRECT_PAYMENT_SERVER"],
    ["an endpoint that is not a URL", changed("DIRECT_PAYMENT_SERVER", "DIRECT_PAYMENT_SERVER = 31"), "DIRECT_PAYMENT_SERVER"],
    ["more than 100 KB", `${recorded}\n# ${"x".repeat(100 * 1024)}`, "100 KB"],
    ["broken TOML", "SIGNING_KEY = ", "Invalid TOML"],
  ])("refuses a file with %s", async (_name, body, message) => {
    await expect(fetchAnchorInfo(DOMAIN, serve(body))).rejects.toThrow(message);
  });

  it("refuses an answer other than 200", async () => {
    await expect(fetchAnchorInfo(DOMAIN, serve("not found", 404))).rejects.toThrow("HTTP 404");
  });
});
