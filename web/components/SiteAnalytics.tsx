"use client";

import { Analytics } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function SiteAnalytics() {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  // Let the explorer resolve legacy fragments before the SDK's first pageview.
  // Keep a single tracker mounted for all subsequent client-side navigations.
  useEffect(() => {
    if (ready) return;
    const frame = requestAnimationFrame(() => {
      if (pathname === location.pathname) setReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, ready]);

  return ready ? <Analytics /> : null;
}
