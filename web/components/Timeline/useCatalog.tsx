import { useEffect, useState } from "react";
import type { Drama, Dynasty } from "@/types";

export function useCatalog<Data, Index>(
  url: string,
  label: string,
  needed: boolean,
  build: (data: Data, dramas: Drama[], eras: Dynasty[]) => Index,
  dramas: Drama[],
  eras: Dynasty[],
) {
  const [index, setIndex] = useState<Index | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!needed || index || failed) return;
    const controller = new AbortController();
    fetch(url, { signal: controller.signal, cache: "no-cache" })
      .then((response) => {
        if (!response.ok) throw new Error(url);
        return response.json();
      })
      .then((data) => setIndex(build(data, dramas, eras)))
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [needed, index, failed, url, build, dramas, eras]);

  const loading = failed ? (
    <p role="alert">
      {label}加载失败。
      <button className="event-action" onClick={() => setFailed(false)}>
        重试
      </button>
    </p>
  ) : (
    <p role="status" className="text-sm text-[var(--fg-muted)]">
      正在加载{label}…
    </p>
  );
  return { index, loading };
}
