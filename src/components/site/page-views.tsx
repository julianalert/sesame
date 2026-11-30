"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track } from "@/lib/track";

/** Reports each page of the public site as it is shown. Renders nothing. */
export function PageViews() {
  const pathname = usePathname();
  useEffect(() => {
    track({ name: "pageview", path: pathname });
  }, [pathname]);
  return null;
}
