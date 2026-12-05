import assert from "node:assert/strict";
import { test } from "node:test";
import { candidates2026 } from "../lib/candidates2026.ts";
import {
  contactEmail,
  contactMailto,
  copyContactEmail,
  officialSocialLinks,
} from "../lib/site-contact.ts";

async function withNavigator(value: unknown, run: () => Promise<void>) {
  const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { configurable: true, value });
  try {
    await run();
  } finally {
    if (original) Object.defineProperty(globalThis, "navigator", original);
    else Reflect.deleteProperty(globalThis, "navigator");
  }
}

test("official channels use the exact supplied accounts without sharing parameters", () => {
  assert.equal(contactEmail, "info@oshisen.com");
  assert.equal(contactMailto, "mailto:info@oshisen.com");
  assert.deepEqual(
    officialSocialLinks.map(({ href }) => href),
    [
      "https://www.instagram.com/oshisen.official/",
      "https://x.com/OshisenOfficial",
      "https://www.youtube.com/@%E3%82%AA%E3%82%B7%E3%82%BB%E3%83%B3%E5%85%AC%E5%BC%8F%E3%83%81%E3%83%A3%E3%83%B3%E3%83%8D%E3%83%AB",
    ],
  );
  assert.equal(
    decodeURIComponent(officialSocialLinks[2].href),
    "https://www.youtube.com/@オシセン公式チャンネル",
  );
  for (const { href } of officialSocialLinks) {
    const url = new URL(href);
    assert.equal(url.protocol, "https:");
    assert.equal(url.search, "");
    assert.equal(url.hash, "");
    assert.equal(url.username, "");
    assert.equal(url.password, "");
  }
  assert.equal(
    contactMailto.includes("?"),
    false,
    "mail never pre-fills diagnosis data",
  );
});

test("project social accounts are not inserted into candidate links", () => {
  const projectLinks = new Set<string>(officialSocialLinks.map(({ href }) => href));
  for (const candidate of candidates2026) {
    for (const url of Object.values(candidate.urls)) {
      assert.equal(projectLinks.has(url), false, `${candidate.id}: ${url}`);
    }
  }
});

test("clipboard receives only the public address on an explicit copy request", async () => {
  const writes: string[] = [];
  await withNavigator(
    {
      clipboard: {
        writeText: async (value: string) => {
          writes.push(value);
        },
      },
    },
    async () => {
      assert.deepEqual(writes, []);
      assert.equal(await copyContactEmail(), true);
      assert.deepEqual(writes, ["info@oshisen.com"]);
    },
  );
});

test("unavailable, denied or throwing clipboard access returns a truthful failure", async () => {
  for (const browser of [
    {},
    { clipboard: undefined },
    {
      clipboard: {
        writeText: async () => {
          throw new Error("Permission denied");
        },
      },
    },
    {
      get clipboard() {
        throw new Error("Clipboard unavailable");
      },
    },
  ]) {
    await withNavigator(browser, async () => {
      assert.equal(await copyContactEmail(), false);
    });
  }
});
