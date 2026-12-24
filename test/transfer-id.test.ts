import { expect, test } from "vitest";
import { transferId } from "../src/transfer-id.js";

test("matches a value computed with sha256sum", () => {
  // printf 'testanchor.stellar.org|82fhs729f63dh0v4' | sha256sum
  expect(transferId("testanchor.stellar.org", "82fhs729f63dh0v4")).toBe(
    "d351262aefc34b096c8ab9569026a47adcddba4d637bdb6878b57b385fe9b70b",
  );
});

test("changes with the anchor and with the transaction", () => {
  const id = transferId("testanchor.stellar.org", "82fhs729f63dh0v4");
  expect(transferId("anchor.example", "82fhs729f63dh0v4")).not.toBe(id);
  expect(transferId("testanchor.stellar.org", "another-transaction")).not.toBe(id);
});
