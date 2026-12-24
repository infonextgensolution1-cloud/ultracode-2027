import test from "node:test";
import assert from "node:assert/strict";
import { buildCompletionPairs, countCompletionPhotos, isCompletionPair, missingCompletionPhotos } from "../lib/completion-report.ts";

test("an empty job has six missing completion photos and three empty pairs", () => {
  assert.equal(missingCompletionPhotos([]), 6);
  const pairs = buildCompletionPairs([]);
  assert.deepEqual(pairs.map((pair) => pair.pair), [1, 2, 3]);
  assert.ok(pairs.every((pair) => pair.before === null && pair.after === null));
});

test("photos land in their own pair and stage", () => {
  const pairs = buildCompletionPairs([
    { stage: "before", pair_no: 2, media_id: "b2" },
    { stage: "after", pair_no: 2, media_id: "a2" },
    { stage: "after", pair_no: 3, media_id: "a3" },
  ]);
  assert.deepEqual(pairs[1], { pair: 2, before: "b2", after: "a2" });
  assert.deepEqual(pairs[2], { pair: 3, before: null, after: "a3" });
  assert.equal(countCompletionPhotos([{ stage: "after", pair_no: 3, media_id: "a3" }]), 1);
});

test("loose job photos without a pair do not fill the report", () => {
  assert.equal(countCompletionPhotos([{ stage: "before", pair_no: null, media_id: "x" }]), 0);
});

test("only pairs 1 to 3 are accepted", () => {
  assert.equal(isCompletionPair(1), true);
  assert.equal(isCompletionPair(3), true);
  assert.equal(isCompletionPair(4), false);
  assert.equal(isCompletionPair(0), false);
  assert.equal(isCompletionPair("2"), false);
});
