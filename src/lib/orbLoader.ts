/** Set once the orb loading screen has played, so it shows on the first page of a visit only. */
export const ORB_LOADER_KEY = "orb-loader-seen";

/** Runs before the page paints: skips the loader when it has already played this visit or motion is turned down. */
export const orbLoaderScript = `try{if(sessionStorage.getItem("${ORB_LOADER_KEY}")||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.setAttribute("data-loaded","")}catch(e){}`;
