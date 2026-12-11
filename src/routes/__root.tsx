import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { ClientChrome } from "@/components/ui/client-chrome";
import appCss from "../styles.css?url";

const APP_NAME = "Noctis Clinic";
const APP_BLURB = "Watch a Spark. Pass a drill. Take the stamp.";

const fetchSessionUser = createServerFn({ method: "GET" }).handler(async () => {
  const { getSessionUser } = await import("@/lib/auth/verify.server");
  const u = await getSessionUser();
  if (!u) return null;
  const { ensurePerson } = await import("@/lib/people.server");
  await ensurePerson(u);
  return { id: u.id, email: u.email, name: u.name };
});

const publicOrigin = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const req = getRequest();
    const forwarded = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || "";
    const proto = (req.headers.get("x-forwarded-proto") || "https").split(",")[0]?.trim() || "https";
    if (forwarded && !/vercel\.app$/i.test(forwarded) && !/localhost|127\.0\.0\.1/.test(forwarded)) {
      return `${proto}://${forwarded}`;
    }
    return new URL(req.url).origin;
  } catch {
    return "";
  }
});

export const Route = createRootRoute({
  beforeLoad: async () => ({ sessionUser: await fetchSessionUser(), origin: await publicOrigin() }),
  head: ({ match, matches }) => {
    const origin = typeof match.context.origin === "string" ? match.context.origin : "";
    const image = origin ? `${origin}/og.jpg` : "/og.jpg";
    const blurb = APP_BLURB;
    const sharing = matches.some((row) => row.pathname === "/s");
    const card = sharing
      ? []
      : [
          { name: "description", content: blurb },
          { property: "og:site_name", content: "Noctis" },
          { property: "og:title", content: APP_NAME },
          { property: "og:description", content: blurb },
          { property: "og:image", content: image },
          { property: "og:image:alt", content: "Noctis Clinic" },
          { property: "og:type", content: "website" },
          { name: "twitter:card", content: "summary_large_image" },
          { name: "twitter:title", content: "Noctis Clinic" },
          { name: "twitter:description", content: blurb },
          { name: "twitter:image", content: image },
        ];
    return {
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content" },
      { title: APP_NAME },
      ...card,
      { name: "theme-color", content: "#0b1220" },
      { name: "color-scheme", content: "dark light" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-orientations", content: "portrait-landscape" },
      { name: "screen-orientation", content: "any" },
      { name: "x5-orientation", content: "auto" },
      { name: "format-detection", content: "telephone=no" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "privacy-policy", href: "/privacy" },
      { rel: "terms-of-service", href: "/terms" },
      { rel: "stylesheet", href: appCss },
      { rel: "stylesheet", href: "/styles.css" },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
      { rel: "preconnect", href: "https://www.youtube-nocookie.com" },
      { rel: "preconnect", href: "https://i.ytimg.com" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Figtree:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Syne:wght@500;600;700;800&display=swap",
      },
    ],
    };
  },
  component: RootDocument,
});

function RootDocument() {
  return (
    <html lang="en" className="dark antialiased clinic-canvas" suppressHydrationWarning>
      <head>
        <HeadContent assetCrossOrigin={{ script: "anonymous" }} />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              @layer theme, base, components, utilities;
              @layer base {
                *, *::before, *::after {
                  box-sizing: border-box;
                }
                html, body {
                  background-color: var(--color-bg, #0b1220);
                  color: var(--color-fg, #f4f4f5);
                  margin: 0;
                  padding: 0;
                  height: 100%;
                }
                img { max-width: 100%; height: auto; }
                button {
                  font-family: inherit;
                  cursor: pointer;
                }
              }
            `,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("vibetok-theme");if(t==="black"||t==="night"||t==="day")t="midnight";else if(t==="ink")t="nordic";else if(t==="paper")t="white";else if(t==="ember")t="sand";if(t!=="midnight"&&t!=="white"&&t!=="nordic"&&t!=="emerald"&&t!=="sand")t="midnight";var r=document.documentElement;r.dataset.theme=t;if(t==="white"||t==="sand")r.classList.remove("dark");else r.classList.add("dark");var c={midnight:"#0b1220",white:"#f7f8fa",nordic:"#071525",emerald:"#06140f",sand:"#e9dcc8"};var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",c[t]||c.midnight);var l=localStorage.getItem("vibetok-lang");if(l){r.lang=l==="zh"?"zh-Hans":l;r.dir=l==="ar"?"rtl":"ltr";}}catch(e){}})();(function(){try{if("serviceWorker" in navigator){navigator.serviceWorker.getRegistrations().then(function(regs){for(var r of regs){var u=(r.active&&r.active.scriptURL)||(r.installing&&r.installing.scriptURL)||(r.waiting&&r.waiting.scriptURL)||"";if(u.indexOf("sw-push.js")===-1)r.unregister();}});}if("caches" in window){caches.keys().then(function(keys){for(var k of keys)caches.delete(k);});}}catch(e){}})();(function(){function forceFreshReload(){try{if("caches" in window){caches.keys().then(function(ks){for(var k of ks)caches.delete(k);});}var u=new URL(location.href);u.searchParams.set("v",String(Date.now()));location.replace(u.toString());return true;}catch(e){location.reload();return true;}}function moduleFail(msg){return /dynamically imported module|module script failed|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|Failed to fetch|Loading chunk|ChunkLoadError/i.test(msg);}window.addEventListener("vite:preloadError",function(e){var msg=String((e.payload&&(e.payload.message||e.payload))||"");if(!moduleFail(msg))return;forceFreshReload();});window.addEventListener("unhandledrejection",function(e){var msg=String((e.reason&&(e.reason.message||e.reason))||"");if(!moduleFail(msg))return;forceFreshReload();});window.addEventListener("error",function(e){var el=e&&e.target;if(el&&((el.tagName==="LINK"&&el.rel==="stylesheet")||(el.tagName==="SCRIPT"&&(el.src||"").indexOf("/assets/")!==-1))){var last=parseInt(sessionStorage.getItem("noctis_css_heal_ts")||"0",10);if(Date.now()-last>8000){sessionStorage.setItem("noctis_css_heal_ts",String(Date.now()));forceFreshReload();}}},true);function verifyTailwindApplied(){try{var probe=document.createElement("div");probe.className="hidden";document.body.appendChild(probe);var cs=window.getComputedStyle(probe);var isHidden=cs.display==="none";document.body.removeChild(probe);if(!isHidden){if(!document.querySelector("link[data-fallback-css]")){var l=document.createElement("link");l.rel="stylesheet";l.href="/styles.css?t="+Date.now();l.setAttribute("data-fallback-css","true");document.head.appendChild(l);}var last=parseInt(sessionStorage.getItem("noctis_css_heal_ts")||"0",10);if(Date.now()-last>10000){sessionStorage.setItem("noctis_css_heal_ts",String(Date.now()));forceFreshReload();}}}catch(err){}}if(document.readyState==="complete"||document.readyState==="interactive"){setTimeout(verifyTailwindApplied,400);}else{window.addEventListener("DOMContentLoaded",function(){setTimeout(verifyTailwindApplied,400);});}})();`,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var h=location.hostname.toLowerCase();if(!h||h==="localhost"||h==="127.0.0.1"||h.indexOf("-kwesi-asiedus-projects.vercel.app")!==-1)return;var sid="";try{sid=sessionStorage.getItem("ec_trk_sid")||"";if(!sid){sid="na_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,8);sessionStorage.setItem("ec_trk_sid",sid);}}catch(_){sid="na_"+Date.now().toString(36);}var sp=new URLSearchParams(location.search);var src=(sp.get("utm_source")||"").trim()||(sp.get("gclid")||sp.get("srsltid")?"Google Shopping":sp.get("fbclid")?"Meta (FB/IG)":document.referrer?"":"Direct");fetch("https://bazaar-standalone.vercel.app/api/order-email",{method:"POST",headers:{"Content-Type":"application/json"},keepalive:true,body:JSON.stringify({action:"track_event",platform:"noctis-ai",eventType:"page_view",sessionId:sid,source:src,referrer:document.referrer||"",pagePath:location.pathname||"/"})}).catch(function(){});}catch(_){}})();`,
          }}
        />
      </head>
      <body className="bg-bg text-fg h-dvh w-screen overflow-hidden">
        <PreviewHostBridge />
        <AuthProvider>
          <ClientChrome>
            <Outlet />
          </ClientChrome>
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  );
}
