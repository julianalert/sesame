import Script from "next/script";
import { PhoneClicks } from "@/components/site/phone-clicks";
import { googleAds } from "@/lib/ads";

/**
 * Only the live site reports to Google Ads, like the audience measurement:
 * a developer's machine and Vercel previews would send conversions that never
 * happened. `NEXT_PUBLIC_ADS_IN_DEV=1` loads the tag anyway, to try it out.
 */
const live = process.env.VERCEL_ENV
  ? process.env.VERCEL_ENV === "production"
  : process.env.NODE_ENV === "production";
const enabled = live || process.env.NEXT_PUBLIC_ADS_IN_DEV === "1";

/**
 * The Google tag, for the public site only: the admin space and the client
 * space never load it. It keeps the ad click in a cookie, which is what lets
 * a request sent later be counted for the campaign.
 *
 * There is no consent banner yet. When one is added, this is the component to
 * render only once the visitor has accepted.
 */
export function GoogleAds() {
  if (!enabled) return null;
  return (
    <>
      <Script id="google-ads-tag">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${googleAds.id}');`}
      </Script>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${googleAds.id}`} />
      <PhoneClicks />
    </>
  );
}
