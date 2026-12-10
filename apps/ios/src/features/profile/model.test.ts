import assert from "node:assert/strict";
import { test } from "node:test";
import { changes, shortCount, spread, type ProfileDraft } from "./model.ts";

test("the largest bar is highlighted and the average is weighted by rating", () => {
  const { bars, average } = spread([3, 6, 14, 29, 61, 118, 304, 612, 788, 366]);
  assert.deepEqual(bars.filter((b) => b.top).map((b) => b.rating), [9]);
  assert.equal(average?.toFixed(1), "8.2");
});

test("a tie highlights every largest bar", () => {
  assert.deepEqual(spread([0, 2, 0, 0, 0, 0, 0, 0, 2, 1]).bars.filter((b) => b.top).map((b) => b.rating), [2, 9]);
});

test("nothing rated: ten zero bars, none highlighted, no average", () => {
  const { bars, average } = spread(Array(10).fill(0));
  assert.equal(bars.length, 10);
  assert.ok(bars.every((b) => b.count === 0 && !b.top));
  assert.equal(average, null);
});

test("counts of a thousand or more are shortened", () => {
  assert.deepEqual([999, 1000, 1240].map(shortCount), ["999", "1k", "1.2k"]);
});

const album = (discogsId: string) => ({ discogsId, title: discogsId, artist: "" });
const saved: ProfileDraft = {
  name: "Juno",
  username: "junoplays",
  pronouns: "she/they",
  location: "Greenpoint, NY",
  bio: "Records that survive the G train.",
  face: "frog",
  showLocation: true,
  showRatingSpread: true,
  banner: ["1", "2", "3"].map(album),
};

test("nothing edited: nothing to send", () => {
  assert.deepEqual(changes(saved, { ...saved, name: " Juno ", banner: [...saved.banner].reverse() }), { profile: {}, banner: null });
});

test("only the changed fields are sent, and a cleared field is sent as empty", () => {
  const draft = { ...saved, pronouns: "", bio: "New bio ", face: "cat" as const, showLocation: false };
  assert.deepEqual(changes(saved, draft), { profile: { pronouns: "", bio: "New bio", avatarPreset: "cat", showLocation: false }, banner: null });
});

test("a different set of banner albums sends the whole set", () => {
  assert.deepEqual(changes(saved, { ...saved, banner: ["1", "2", "4"].map(album) }).banner, ["1", "2", "4"]);
});
