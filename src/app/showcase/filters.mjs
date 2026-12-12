const CATEGORIES = {
  websites: "Websites",
  reels: "Reels & Videos",
  graphics: "Graphics & Posts",
};

export function categoryFromQuery(query) {
  const key = (query ?? "").trim().toLowerCase();
  return Object.hasOwn(CATEGORIES, key) ? CATEGORIES[key] : "All Work";
}

export function categoryToQuery(category) {
  return Object.keys(CATEGORIES).find((key) => CATEGORIES[key] === category) ?? null;
}

export function visibleAssetCount(category, counts) {
  if (category === "All Work") return Object.values(counts).reduce((sum, count) => sum + count, 0);
  return Object.hasOwn(counts, category) ? counts[category] : 0;
}
