export function years(start, end, basis, period = "") {
  if (start == null || end == null) return period ? period + " · 起止待考" : "年代待考";
  const format = n => n < 0 ? "前" + Math.abs(n) : String(n);
  return (basis === "approximate" ? "约 " : "") + format(start) +
    (start === end ? "" : " – " + format(end)) + "年";
}

// Input is validated first. Group by theme, order by story time, keep undated works last.
export function buildIndex(dynasties, dramas) {
  const nodes = new Map(dynasties.map(d => [d.id, d]));
  const groups = new Map(dynasties.filter(d => !d.parent_id)
    .sort((a,b) => a.display_order - b.display_order)
    .map(d => [d.id, { dynasty: d, dramas: [] }]));
  const roots = new Map();
  function root(d) {
    if (!roots.has(d.id)) roots.set(d.id, d.parent_id ? root(nodes.get(d.parent_id)) : d.id);
    return roots.get(d.id);
  }
  const periods = [...groups.values()].map(row => row.dynasty).filter(d => d.start_year != null);
  for (const drama of dramas) {
    const theme = nodes.get(drama.dynasty_id);
    const entry = { ...drama };
    delete entry.poster_source; // The browser only needs the local poster paths.
    groups.get(root(theme)).dramas.push({
      ...entry, theme: theme.name,
      periods: drama.story_start_year == null ? [] : periods
        .filter(p => p.start_year <= drama.story_end_year && p.end_year >= drama.story_start_year)
        .map(p => p.name),
      thumbnail_url: drama.poster_url?.replace("/medium/", "/thumb/") ?? null,
    });
  }
  for (const row of groups.values()) {
    row.dramas.sort((a,b) => (a.story_start_year ?? Infinity) - (b.story_start_year ?? Infinity)
      || (a.story_end_year ?? Infinity) - (b.story_end_year ?? Infinity)
      || a.release_year - b.release_year);
  }
  return [...groups.values()];
}

export function warnings(dynasties, dramas) {
  const nodes = new Map(dynasties.map(d => [d.id, d]));
  const seen = new Set(), messages = [];
  for (const d of dramas) {
    const key = d.title + "/" + d.release_year;
    if (seen.has(key)) messages.push("同名同年：" + key);
    seen.add(key);
    const theme = nodes.get(d.dynasty_id);
    if (theme.start_year != null && d.story_start_year != null &&
       (d.story_start_year < theme.start_year || d.story_end_year > theme.end_year))
      messages.push(d.title + "：剧情超出主题时段（" + theme.name + "）");
  }
  return messages;
}

// Built once in the browser so the static page doesn't serialize a second copy of the text.
export function buildSearchIndex(rows) {
  const index = new Map();
  for (const { dynasty, dramas } of rows) {
    for (const d of dramas) {
      index.set(d.id, [d.title, d.theme, dynasty.name, d.historical_anchor, d.story_period, ...d.periods]
        .join("\0").toLowerCase());
    }
  }
  return index;
}

export function filterRows(rows, index, category, term) {
  if (!term && category === "all") return rows;
  return rows.map(({ dynasty, dramas }) => ({
    dynasty,
    dramas: dramas.filter(d => (category === "all" || category === d.category) &&
      (!term || index.get(d.id).includes(term))),
  })).filter(row => !term || row.dramas.length);
}
