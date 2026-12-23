import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { readCounts, savedReal, savedShare } from "./run.ts";

const here = (name: string) => new URL(name, import.meta.url);
const counts = readCounts(readFileSync(here("counts.txt"), "utf8"));
const latest = readdirSync(here("."))
  .filter((name) => /^results-.*\.json$/.test(name))
  .sort()
  .at(-1) as string;
const text = readFileSync(here(latest), "utf8");

test("the latest results are of the US people shipped", () => {
  const people = readFileSync(here("../../maps/us-people.bin.gz"));
  assert.equal(JSON.parse(text).made_up.sha256, createHash("sha256").update(people).digest("hex"));
});

test("an earlier run gives its real share for every count, with the steps of a reach", () => {
  const saved = savedReal(text);
  assert.ok(saved);
  for (const count of counts) assert.ok(savedShare(saved, count).share > 0, count.id);
  const reach = counts.find((count) => count.run.startsWith("reach")) as (typeof counts)[number];
  assert.ok((savedShare(saved, reach).steps ?? []).every((step) => step.share > 0));
});

test("an earlier run is not used for a count it did not run, or when the file is not a results file", () => {
  const saved = savedReal(text);
  assert.ok(saved);
  assert.throws(() => savedShare(saved, { ...counts[0], run: "count --who=age_years=30..40" }), /no real share/);
  assert.equal(savedReal('{"country":"us","people":[]}'), null);
});
