import React from "react";
import { createRoot } from "react-dom/client";
import { publicConfig, pickVariant, decodePage } from "./conversion";
import { OfferPage, pulse } from "./presentation";
import "./offer6.css";
const root = createRoot(document.getElementById("root"));
async function show() {
  const id = location.pathname.split("/").at(-1);
  const snapshot = location.hash.length > 1 && id === "visit.html";
  const { config, rev } = snapshot
    ? { config: await decodePage(location.hash.slice(1)) }
    : await pulse({ id, op: "read" });
  const v = publicConfig(config),
    k = "affios.session." + id + "." + rev;
  let session;
  try {
    session = JSON.parse(sessionStorage.getItem(k));
  } catch {}
  let a = v.variants.find((x) => x.id === session?.variant);
  if (!a || session.until < Date.now() || snapshot) {
    a = pickVariant(v.variants);
    session = {
      variant: a.id,
      sid: crypto.randomUUID(),
      until: Date.now() + 1800000,
    };
    if (!snapshot)
      try {
        sessionStorage.setItem(k, JSON.stringify(session));
      } catch {}
  }
  let source =
    new URLSearchParams(location.search).get("utm_source") || "direct";
  if (source === "direct" && document.referrer)
    try {
      source = new URL(document.referrer).hostname;
    } catch {}
  function log(op) {
    if (
      !snapshot &&
      navigator.globalPrivacyControl !== true &&
      navigator.doNotTrack !== "1"
    )
      pulse({ op, id, rev, variant: a.id, sid: session.sid, source }).catch(
        () => {},
      );
  }
  document.title = v.name;
  document.documentElement.lang = v.ar ? "ar" : "en";
  root.render(<OfferPage v={v} a={a} onOut={() => log("out")} />);
  log("visit");
}
show().catch(() =>
  root.render(
    <div style={{ textAlign: "center", padding: 60 }}>
      الرابط متوقف أو غير متاح حاليًا · Page unavailable
    </div>,
  ),
);
