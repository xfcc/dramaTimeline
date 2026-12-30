import { buildArchiveIndex } from "./timeline.mjs";
import threshold from "./selection.json" with { type: "json" };
import peopleLinks from "../../data/drama-people.json" with { type: "json" };
import eventLinks from "../../data/drama-events.json" with { type: "json" };

const linked = new Set([...peopleLinks, ...eventLinks].map(link => link.drama_id));

// Input is validated first. An editorial choice places each story in its main era, independently of its span.
export function buildIndex(dynasties, dramas) {
  return buildArchiveIndex(dynasties, dramas.filter(d => linked.has(d.id) && (
    (d.douban_rating >= threshold.rating && d.douban_rating_count >= threshold.minRatingVotes) ||
    d.douban_rating_count > threshold.votes)));
}
