import { useSyncExternalStore } from "react";

// Without JS the expand buttons cannot work, so serve all linked entries.
const subscribe = () => () => {};
export function useStaticReading() {
  return useSyncExternalStore(subscribe, () => false, () => true);
}
