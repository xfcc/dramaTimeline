import { useCallback, useEffect, useState } from "react";
import type { Drama } from "@/types";
import type { Reading } from "../DetailDrawer/DetailDrawer";
import type { Filters } from "./HistoryList";

type Category = "all" | Drama["category"];
type View = {
  mode: "timeline" | "events" | "people";
  category: Category;
  events: Filters;
  people: Filters;
};
type Selection = {
  kind: "drama" | "event" | "person";
  id: string;
  depth: number;
  reading: Reading;
  trigger: HTMLButtonElement | null;
};
const empty = { all: false, query: "", era: "" };
const initial: View = { mode: "timeline", category: "all", events: empty, people: empty };
const start = { scroll: 0, expanded: false, peopleExpanded: false, original: false };

function address(view: View, detail?: Selection) {
  const params = new URLSearchParams();
  if (view.mode !== "timeline") {
    params.set("view", view.mode);
    const { query, era, all } = view[view.mode];
    if (all) params.set("scope", "all");
    if (era) params.set("era", era);
    if (query) params.set("q", query);
  } else if (view.category !== "all") params.set("type", view.category);
  if (detail) params.set(detail.kind, detail.id);
  return location.pathname + location.search + (params.size ? "#" + params : "");
}

export function useExplorer(dramas: Drama[]) {
  const [view, setView] = useState(initial);
  const [detail, setDetail] = useState<Selection | null>(null);

  useEffect(() => {
    function restore() {
      const params = new URLSearchParams(location.hash.slice(1));
      const type = params.get("type");
      const mode = params.get("view");
      const drama = dramas.find((d) => d.id === params.get("drama"));
      const event = params.get("event");
      const person = params.get("person");
      const current: View = {
        ...initial,
        mode: mode === "events" || mode === "people" ? mode : "timeline",
        category: type === "serious" || type === "romance" ? type : "all",
      };
      if (current.mode !== "timeline") {
        current[current.mode] = {
          all: params.get("scope") === "all",
          query: params.get("q") || "",
          era: params.get("era") || "",
        };
      }
      const saved = history.state?.explorer;
      const id = person || event || drama?.id;
      setView((prev) => ({
        ...prev,
        mode: current.mode,
        ...(current.mode === "timeline"
          ? { category: current.category }
          : { [current.mode]: current[current.mode] }),
      }));
      if (!id) {
        setDetail(null);
        if (params.has("drama") || params.has("q") || params.has("type"))
          history.replaceState(null, "", address(current));
        return;
      }
      const next: Selection = {
        kind: person ? "person" : event ? "event" : "drama",
        id,
        depth: saved?.depth ?? 1,
        reading: saved?.reading ?? start,
        trigger: null,
      };
      // A shared detail URL needs a list entry underneath it for Back and Close.
      if (!saved) {
        history.replaceState(null, "", address(current));
        history.pushState({ explorer: { depth: 1 } }, "", address(current, next));
      }
      setDetail((prev) => ({ ...next, trigger: prev?.trigger ?? null }));
    }
    restore();
    window.addEventListener("popstate", restore);
    window.addEventListener("hashchange", restore);
    return () => {
      window.removeEventListener("popstate", restore);
      window.removeEventListener("hashchange", restore);
    };
  }, [dramas]);

  function change(next: View) {
    history.replaceState(null, "", address(next));
    setView(next);
  }

  const open = useCallback(
    (kind: Selection["kind"], id: string, trigger: HTMLButtonElement | null, reading?: Reading) => {
      if (detail && reading) {
        history.replaceState({ explorer: { depth: detail.depth, reading } }, "", address(view, detail));
      }
      const next: Selection = { kind, id, trigger, depth: (detail?.depth ?? 0) + 1, reading: start };
      history.pushState({ explorer: { depth: next.depth } }, "", address(view, next));
      setDetail(next);
    },
    [view, detail],
  );

  return { view, detail, change, open };
}
