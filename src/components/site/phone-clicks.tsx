"use client";

import { useEffect } from "react";
import { trackPhoneClickConversion } from "@/lib/ads";

/** Reports a click on any phone number of the public site to Google Ads. Renders nothing. */
export function PhoneClicks() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('a[href^="tel:"]')) trackPhoneClickConversion();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
