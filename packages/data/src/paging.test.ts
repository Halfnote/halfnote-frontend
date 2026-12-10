import { test } from "node:test";
import assert from "node:assert/strict";
import { nextOffset } from "./paging";

const page = (n: number) => Array.from({ length: n }, (_, i) => i);

test("a full page asks for the next one, after everything loaded so far", () => {
  assert.equal(nextOffset([page(20)], 20), 20);
  assert.equal(nextOffset([page(20), page(20)], 20), 40);
});

test("a short or empty page is the end", () => {
  assert.equal(nextOffset([page(20), page(7)], 20), undefined);
  assert.equal(nextOffset([page(20), page(0)], 20), undefined);
  assert.equal(nextOffset([page(0)], 20), undefined);
});
