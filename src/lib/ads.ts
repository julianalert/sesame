/**
 * Google Ads conversion tracking for the public site. Browser only.
 *
 * The tag (`components/site/google-ads.tsx`) remembers the ad a visitor
 * clicked; the two functions below tell Google what that visitor went on to
 * do, so the campaign knows which clicks bring requests.
 *
 * The identifiers are public: they are sent to every browser. They belong to
 * the conversion actions of the Google Ads account (Goals → Conversions).
 */
export const googleAds = {
  id: "AW-18588135695",
  /** "Sésame - Formulaire de contact". */
  lead: "AW-18588135695/4YTLCIXJlcUdEI_iwZ9F",
  /** "Sésame - Clic sur le téléphone (site)". */
  phoneClick: "AW-18588135695/YGp3CIvJlcUdEI_iwZ9F",
};

declare global {
  interface Window {
    /** Defined by the Google tag. Missing where the tag is not loaded, or blocked. */
    gtag?: (...args: unknown[]) => void;
  }
}

function conversion(sendTo: string) {
  try {
    window.gtag?.("event", "conversion", { send_to: sendTo });
  } catch {
    // Measuring must never get in the visitor's way.
  }
}

/** A request was sent and stored. Call it once the server has said so, never on the click. */
export const trackLeadConversion = () => conversion(googleAds.lead);

/** The visitor clicked a phone number of the site. */
export const trackPhoneClickConversion = () => conversion(googleAds.phoneClick);
