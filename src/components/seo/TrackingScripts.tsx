import type { TrackingSettings } from "@/lib/cms/types";
import { CustomFooterTags, CustomHeadTags } from "./CustomHeadTags";

export function TrackingHeadScripts({
  tracking,
}: {
  tracking: TrackingSettings;
}) {
  const gtmId = tracking.gtmEnabled ? tracking.gtmContainerId.trim() : "";
  const ga4Id = tracking.ga4Enabled ? tracking.ga4MeasurementId.trim() : "";
  const adsId = tracking.googleAdsEnabled
    ? tracking.googleAdsConversionId.trim()
    : "";
  const pixelId = tracking.metaPixelEnabled ? tracking.metaPixelId.trim() : "";

  const gtagPrimaryId = ga4Id || adsId;
  const headCustomTags = (tracking.customTags || [])
    .filter((t) => t.enabled && t.placement === "head" && t.code.trim())
    .map((t) => ({ id: `track-head-${t.id}`, code: t.code }));

  return (
    <>
      {tracking.googleSiteVerification?.trim() && (
        <meta
          name="google-site-verification"
          content={tracking.googleSiteVerification.trim()}
        />
      )}
      {tracking.bingSiteVerification?.trim() && (
        <meta
          name="msvalidate.01"
          content={tracking.bingSiteVerification.trim()}
        />
      )}

      {/* Google Tag Manager */}
      {gtmId && /^GTM-[A-Z0-9]+$/i.test(gtmId) && (
        <script
          id="fw-gtm-head"
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(gtmId)});`,
          }}
        />
      )}

      {/* Google Analytics 4 and/or Google Ads */}
      {gtagPrimaryId && (
        <>
          <script
            async
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gtagPrimaryId)}`}
          />
          <script
            id="fw-gtag-init"
            dangerouslySetInnerHTML={{
              __html: [
                "window.dataLayer = window.dataLayer || [];",
                "function gtag(){dataLayer.push(arguments);}",
                "gtag('js', new Date());",
                ga4Id ? `gtag('config', ${JSON.stringify(ga4Id)});` : "",
                adsId ? `gtag('config', ${JSON.stringify(adsId)});` : "",
              ]
                .filter(Boolean)
                .join("\n"),
            }}
          />
        </>
      )}

      {/* Meta Pixel */}
      {pixelId && /^[0-9]{10,20}$/.test(pixelId) && (
        <script
          id="fw-meta-pixel"
          dangerouslySetInnerHTML={{
            __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init', ${JSON.stringify(pixelId)});fbq('track', 'PageView');`,
          }}
        />
      )}

      <CustomHeadTags snippets={headCustomTags} />
    </>
  );
}

export function TrackingBodyStartScripts({
  tracking,
}: {
  tracking: TrackingSettings;
}) {
  const gtmId = tracking.gtmEnabled ? tracking.gtmContainerId.trim() : "";
  const pixelId = tracking.metaPixelEnabled ? tracking.metaPixelId.trim() : "";
  const bodyStartTags = (tracking.customTags || [])
    .filter((t) => t.enabled && t.placement === "body_start" && t.code.trim())
    .map((t) => ({ id: `track-bodystart-${t.id}`, code: t.code }));

  return (
    <>
      {gtmId && /^GTM-[A-Z0-9]+$/i.test(gtmId) && (
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(gtmId)}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
      )}
      {pixelId && /^[0-9]{10,20}$/.test(pixelId) && (
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            alt=""
            src={`https://www.facebook.com/tr?id=${encodeURIComponent(pixelId)}&ev=PageView&noscript=1`}
          />
        </noscript>
      )}
      <CustomFooterTags snippets={bodyStartTags} />
    </>
  );
}

export function TrackingBodyEndScripts({
  tracking,
}: {
  tracking: TrackingSettings;
}) {
  const bodyEndTags = (tracking.customTags || [])
    .filter((t) => t.enabled && t.placement === "body_end" && t.code.trim())
    .map((t) => ({ id: `track-bodyend-${t.id}`, code: t.code }));

  return <CustomFooterTags snippets={bodyEndTags} />;
}
