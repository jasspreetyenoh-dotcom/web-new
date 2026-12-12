import assert from "node:assert/strict";
import test from "node:test";
import { categoryFromQuery, categoryToQuery, visibleAssetCount } from "../src/app/showcase/filters.mjs";

test("incoming links select the requested showcase category", () => {
  assert.equal(categoryFromQuery("websites"), "Websites");
  assert.equal(categoryFromQuery("Websites"), "Websites");
  assert.equal(categoryFromQuery("graphics"), "Graphics & Posts");
  assert.equal(categoryFromQuery("reels"), "Reels & Videos");
  assert.equal(categoryFromQuery(null), "All Work");
  assert.equal(categoryFromQuery("invalid"), "All Work");
  assert.equal(categoryFromQuery("constructor"), "All Work");
  assert.equal(categoryToQuery("Websites"), "websites");
  assert.equal(categoryToQuery("All Work"), null);
});

test("showcase totals reflect the active category and support an empty category", () => {
  const counts = { Websites: 5, "Reels & Videos": 14, "Graphics & Posts": 149 };
  assert.equal(visibleAssetCount("All Work", counts), 168);
  assert.equal(visibleAssetCount("Websites", counts), 5);
  assert.equal(visibleAssetCount("Graphics & Posts", counts), 149);
  assert.equal(visibleAssetCount("Websites", { ...counts, Websites: 0 }), 0);
});
