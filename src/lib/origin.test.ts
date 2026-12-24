import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isSameOrigin } from "./origin.ts";

function request(headers: Record<string, string>) {
  return new Request("http://localhost:3000/api/admin/rsvps", { headers });
}

describe("isSameOrigin", () => {
  it("accepts a matching Origin header", () => {
    assert.equal(
      isSameOrigin(request({ host: "localhost:3000", origin: "http://localhost:3000" })),
      true,
    );
  });

  it("accepts a same-origin GET that omitted Origin", () => {
    assert.equal(
      isSameOrigin(
        request({
          host: "localhost:3000",
          "sec-fetch-site": "same-origin",
          referer: "http://localhost:3000/admin",
        }),
      ),
      true,
    );
  });

  it("accepts a matching Referer when Origin and Fetch Metadata are absent", () => {
    assert.equal(
      isSameOrigin(request({ host: "localhost:3000", referer: "http://localhost:3000/admin" })),
      true,
    );
  });

  it("rejects a missing Origin with no same-origin signal", () => {
    assert.equal(isSameOrigin(request({ host: "localhost:3000" })), false);
  });

  it("rejects a cross-site request", () => {
    assert.equal(
      isSameOrigin(
        request({
          host: "localhost:3000",
          origin: "https://evil.example",
          "sec-fetch-site": "cross-site",
        }),
      ),
      false,
    );
    assert.equal(
      isSameOrigin(request({ host: "localhost:3000", "sec-fetch-site": "cross-site" })),
      false,
    );
  });
});
