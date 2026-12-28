import { useCallback, useEffect, useState } from "react";
import type { Drama, DramaCategory } from "@/types";
import type { Reading } from "../DetailModal/DetailModal";
import type { Filters } from "./HistoryList";
import { publicPath } from "../../../shared/urls.mjs";

type View = {
  mode: "timeline" | "events" | "people";
  category: "all" | DramaCategory;
  events: Filters;
  people: Filters;
};
export type Entry = { kind: "drama" | "event" | "person"; id: string };
type Selection = Entry & {
  depth: number;
  reading: Reading;
  trigger: HTMLAnchorElement | null;
};
const empty = { query: "", era: "" };
const initial: View = { mode: "timeline", category: "all", events: empty, people: empty };
const start = { scroll: 0, expanded: false, peopleExpanded: false, original: false };

function address(view: View) {
  const params = new URLSearchParams();
  if (view.mode !== "timeline") {
    const { query, era } = view[view.mode];
    if (era) params.set("era", era);
    if (query) params.set("q", query);
  } else if (view.category !== "all") params.set("type", view.category);
  return (view.mode === "timeline" ? "/" : "/" + view.mode + "/") + (params.size ? "#" + params : "");
}

function save(method: "pushState" | "replaceState", view: View, detail?: Selection) {
  const url = detail ? publicPath(detail.kind, detail.id) : address(view);
  const entry = detail && { ...detail, trigger: null };
  history[method]({ explorer: { view, entry, url } }, "", url);
}

export function useExplorer(dramas: Drama[], mode: View["mode"], entry?: Entry) {
  const [view, setView] = useState<View>({ ...initial, mode });
  const [detail, setDetail] = useState<Selection | null>(
    entry ? { ...entry, depth: 1, reading: start, trigger: null } : null,
  );

  useEffect(() => {
    function restore() {
      const state = history.state?.explorer;
      const saved = state?.url === location.pathname + location.hash ? state : null;
      const params = new URLSearchParams(location.hash.slice(1));
      const type = params.get("type");
      const legacy = params.get("view");
      const current: View = saved?.view ?? {
        ...initial,
        mode: legacy === "events" || legacy === "people" ? legacy :
          location.pathname === "/people/" ? "people" : location.pathname === "/events/" ? "events" : "timeline",
        category: type === "serious" || type === "romance" ? type : "all",
      };
      if (!saved && current.mode !== "timeline") {
        current[current.mode] = { query: params.get("q") || "", era: params.get("era") || "" };
      }
      setView(current);
      if (saved) {
        setDetail(prev => saved.entry ? { ...saved.entry, trigger: prev?.trigger ?? null } : null);
        return;
      }

      // Legacy fragments are resolved once, then replaced with a stable path.
      const person = params.get("person");
      const event = params.get("event");
      const drama = dramas.find(d => d.id === params.get("drama"));
      const target: Entry | undefined = person ? { kind: "person", id: person } :
        event ? { kind: "event", id: event } : drama ? { kind: "drama", id: drama.id } :
        entry && location.pathname === publicPath(entry.kind, entry.id) ? entry : undefined;
      if (!target) {
        setDetail(null);
        if (location.hash) save("replaceState", current);
        return;
      }
      const next = { ...target, depth: 1, reading: start, trigger: null };
      try {
        publicPath(next.kind, next.id);
      } catch {
        const fallback: View = { ...current, mode: person ? "people" : "events" };
        save("replaceState", fallback);
        setView(fallback);
        setDetail(null);
        return;
      }
      save("replaceState", current);
      save("pushState", current, next);
      setDetail(next);
    }
    // Next installs its History API listeners in a parent effect. Resolve old
    // hash URLs after that effect so usePathname sees the canonical detail path.
    let active = true;
    if (location.hash) queueMicrotask(() => { if (active) restore(); });
    else restore();
    window.addEventListener("popstate", restore);
    window.addEventListener("hashchange", restore);
    return () => {
      active = false;
      window.removeEventListener("popstate", restore);
      window.removeEventListener("hashchange", restore);
    };
  }, [dramas, entry]);

  function change(next: View) {
    save("replaceState", next);
    setView(next);
  }

  const open = useCallback(
    (kind: Entry["kind"], id: string, trigger: HTMLAnchorElement | null, reading?: Reading) => {
      if (detail && reading) save("replaceState", view, { ...detail, reading });
      const next = { kind, id, trigger, depth: (detail?.depth ?? 0) + 1, reading: start };
      save("pushState", view, next);
      setDetail(next);
    },
    [view, detail],
  );

  return { view, detail, change, open };
}
