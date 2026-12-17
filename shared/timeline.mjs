export function years(start, end, basis, period = "") {
  if (start == null || end == null) return period;
  const format = n => n < 0 ? "前" + Math.abs(n) : String(n);
  return (basis === "approximate" ? "约 " : "") + format(start) +
    (start === end ? "" : " – " + format(end)) + "年";
}

// Input is validated first. The final historical scene determines the era, including at disputed boundaries.
export function buildIndex(dynasties, dramas) {
  const nodes = new Map(dynasties.map(d => [d.id, d]));
  const groups = new Map(dynasties.filter(d => !d.parent_id && d.start_year !== null)
    .sort((a,b) => a.display_order - b.display_order)
    .map(d => [d.id, { dynasty: d, dramas: [] }]));
  const roots = new Map();
  function root(d) {
    if (!roots.has(d.id)) roots.set(d.id, d.parent_id ? root(nodes.get(d.parent_id)) : d.id);
    return roots.get(d.id);
  }
  const periods = [...groups.values()].map(row => row.dynasty).filter(d => d.start_year != null);
  for (const drama of dramas) {
    const endingEra = nodes.get(drama.dynasty_id);
    const group = groups.get(root(endingEra));
    if (!group || endingEra.start_year === null) continue;
    const entry = { ...drama };
    delete entry.poster_source; // The browser only needs the local poster paths.
    group.dramas.push({
      ...entry, endingEra: endingEra.name,
      story_period: drama.story_period ?? endingEra.name,
      periods: drama.story_start_year == null ? [] : periods
        .filter(p => (p.id === group.dynasty.id ||
          (p.start_year < drama.story_end_year && (p.end_year ?? Infinity) > drama.story_start_year)))
        .map(p => p.name),
      thumbnail_url: drama.poster_url?.replace("/medium/", "/thumb/") ?? null,
    });
  }
  // A period's upper bound is a sorting aid only, never a claimed date.
  const endOf = d => d.story_end_year ?? d.period_end_year ?? nodes.get(d.dynasty_id).end_year ?? Infinity;
  for (const row of groups.values()) {
    row.dramas.sort((a,b) => endOf(a) - endOf(b)
      || (a.story_start_year ?? Infinity) - (b.story_start_year ?? Infinity)
      || a.release_year - b.release_year);
  }
  return [...groups.values()];
}

export function warnings(dramas) {
  const seen = new Set(), messages = [];
  for (const d of dramas) {
    const key = d.title + "/" + d.release_year;
    if (seen.has(key)) messages.push("同名同年：" + key);
    seen.add(key);
  }
  return messages;
}
