import type { ComponentProps, KeyboardEvent } from "react";
import { publicPath } from "../../shared/urls.mjs";
import type { Entry } from "./Timeline/useExplorer";

// Preserve keyboard activation of the former buttons alongside native link actions.
export function activateWithSpace(event: KeyboardEvent<HTMLAnchorElement>) {
  if (event.key === " " && !event.repeat) {
    event.preventDefault();
    event.currentTarget.click();
  }
}

export function EntryLink({ kind, entryId, onClick, ...props }: ComponentProps<"a"> & {
  kind: Entry["kind"];
  entryId: string;
}) {
  return <a {...props} onKeyDown={activateWithSpace} href={publicPath(kind, entryId)} onClick={event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onClick?.(event);
  }} />;
}
