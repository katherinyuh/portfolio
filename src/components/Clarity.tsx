import Script from "next/script";

// Microsoft Clarity (heatmaps and session recordings). The ID comes from the Clarity project's
// Settings → Setup page. It is public anyway (it shows in the page source), so it lives here.
// Left empty, nothing loads.
const CLARITY_PROJECT_ID = "zt8ca3bf3x";

export function Clarity() {
  // Only the live site is tracked, so local dev visits don't show up in the recordings.
  if (!CLARITY_PROJECT_ID || process.env.NODE_ENV !== "production") return null;

  return (
    <Script id="microsoft-clarity" strategy="afterInteractive">
      {`(function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
      })(window, document, "clarity", "script", "${CLARITY_PROJECT_ID}");`}
    </Script>
  );
}
