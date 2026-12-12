const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const themes = {
  red: ["#e60023", "#0d0f11", "#171a1e", "#f4f6f7", "#b6bec6"],
  paper: ["#c0092a", "#f6f4ef", "#ffffff", "#151515", "#585858"],
  blue: ["#235dd7", "#edf4ff", "#ffffff", "#101f39", "#50627e"],
  forest: ["#046b50", "#edf6ed", "#ffffff", "#142919", "#4c6359"],
};
export function destination(value) {
  try {
    const u = new URL(value);
    if (
      u.protocol !== "https:" ||
      u.username ||
      u.password ||
      !u.hostname.includes(".") ||
      /[\u0000-\u0020]/.test(value) ||
      value.length > 2100
    )
      return null;
    return u;
  } catch {
    return null;
  }
}
export function publicData(input) {
  const text = (v, limit = 300) =>
    typeof v === "string" ? v.trim().slice(0, limit) : "";
  const kind = ["quiz", "compare", "product"].includes(input.kind)
    ? input.kind
    : "product";
  const offers = Array.isArray(input.offers)
    ? input.offers.slice(0, kind === "product" ? 1 : kind === "quiz" ? 2 : 3)
    : [];
  return {
    version: 1,
    ar: input.ar === true,
    theme: Object.hasOwn(themes, input.theme) ? input.theme : "red",
    kind,
    brand: text(input.brand, 60),
    headline: text(input.headline, 160),
    intro: text(input.intro),
    cta: text(input.cta, 64),
    offers: offers.map((o) => ({
      name: text(o.name, 110),
      benefit: text(o.benefit),
      fit: text(o.fit, 180),
      url: text(o.url, 2100),
    })),
    questions:
      kind === "quiz" && Array.isArray(input.questions)
        ? input.questions.slice(0, 3).map((q) => ({
            q: text(q.q, 130),
            a: text(q.a, 90),
            b: text(q.b, 90),
          }))
        : [],
  };
}
export function ready(x) {
  return !!(
    x.brand &&
    x.headline &&
    x.cta &&
    x.offers.length >= (x.kind === "product" ? 1 : 2) &&
    x.offers.every((o) => o.name && o.benefit && destination(o.url)) &&
    (x.kind !== "quiz" ||
      (x.questions.length === 3 &&
        x.questions.every((q) => q.q && q.a && q.b && q.a !== q.b)))
  );
}
export async function pack(input) {
  const data = publicData(input);
  if (!ready(data)) throw Error();
  const stream = new Blob([JSON.stringify(data)])
    .stream()
    .pipeThrough(new CompressionStream("gzip"));
  const encoded = btoa(
    String.fromCharCode(
      ...new Uint8Array(await new Response(stream).arrayBuffer()),
    ),
  )
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  if (encoded.length > 18000) throw Error();
  return encoded;
}
export async function unpack(hash) {
  if (!/^[A-Za-z0-9_-]{1,18000}$/.test(hash)) throw Error();
  const bytes = Uint8Array.from(
    atob(hash.replaceAll("-", "+").replaceAll("_", "/")),
    (c) => c.charCodeAt(0),
  );
  const reader = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"))
    .getReader();
  let size = 0,
    parts = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 45000) {
      await reader.cancel();
      throw Error();
    }
    parts.push(value);
  }
  const data = publicData(JSON.parse(await new Blob(parts).text()));
  if (!ready(data)) throw Error();
  return data;
}
export function landing(input) {
  const x = publicData(input),
    t = (a, b) => (x.ar ? a : b),
    [accent, bg, panel, fg, muted] = themes[x.theme];
  const quiz = x.kind === "quiz";
  const cards = x.offers
    .map((o, i) => {
      const link = destination(o.url);
      return `<article ${quiz ? "hidden" : ""}><small>${quiz ? t("الاختيار الأقرب لإجاباتك", "Your closest match") : "0" + (i + 1)}</small><h2 dir="auto">${esc(o.name)}</h2><p dir="auto">${esc(o.benefit)}</p>${o.fit ? '<div class="fit" dir="auto">' + esc(o.fit) + "</div>" : ""}<div class="jump">${link ? '<a rel="sponsored nofollow noopener noreferrer" target="_blank" href="' + esc(link.href) + '">' + esc(x.cta) + ' ↗</a><small dir="ltr">' + esc(link.hostname) + "</small>" : t("أضف رابط HTTPS", "Add an HTTPS link")}</div></article>`;
    })
    .join("");
  const questions = x.questions
    .map(
      (q, i) =>
        `<section ${i ? "hidden" : ""}><small><bdi dir="ltr">0${i + 1} / 03</bdi></small><h2>${esc(q.q)}</h2><button value="0">${esc(q.a)}</button><button value="1">${esc(q.b)}</button></section>`,
    )
    .join("");
  return `<!doctype html><html lang="${x.ar ? "ar" : "en"}" dir="${x.ar ? "rtl" : "ltr"}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><title>${esc(x.headline)}</title>
 <style>
 *{box-sizing:border-box;overflow-wrap:anywhere}body{margin:0;background:${bg};color:${fg};font:500 clamp(17px,1.4vw,22px)/1.7 Tahoma,Arial,sans-serif}main{width:min(91%,1340px);margin:auto;padding:clamp(20px,4vw,58px) 0}header{display:flex;gap:14px;align-items:center;padding-bottom:22px;border-bottom:1px solid ${muted}42;font-weight:800}header:before{content:'';background:${accent};width:26px;height:26px;transform:rotate(12deg);border-radius:8px;flex:none}h1,h2,p{margin:0 0 18px}h1{font-size:clamp(32px,4.7vw,75px);line-height:1.35;letter-spacing:-.02em;text-wrap:balance}h2{font-size:clamp(23px,2.3vw,36px);line-height:1.45}p,footer,small{color:${muted}}p,.fit{white-space:pre-line}.stage{display:grid;grid-template-columns:${x.kind === "compare" ? "1fr" : "1fr 1fr"};gap:clamp(24px,5vw,76px);align-items:center;padding:5vw 0}.cards{display:grid;grid-template-columns:repeat(${x.kind === "compare" ? x.offers.length || 1 : 1},minmax(0,1fr));gap:20px}
 article,section{padding:clamp(22px,3vw,48px);background:${panel};border-radius:24px;border:1px solid ${muted}30;box-shadow:0 10px 25px #00000009}article{display:flex;flex-direction:column}small{display:block;font-size:14px;margin:8px 0 14px}.fit{border-inline-start:4px solid ${accent};padding-inline-start:15px;font-weight:600;margin-bottom:18px}.jump{margin-top:auto;padding-top:16px;text-align:center}button,a{display:block;cursor:pointer;text-decoration:none;text-align:center;width:100%;padding:15px 16px;background:${accent};border:0;color:white;border-radius:14px;font-family:inherit;font-size:18px;font-weight:700;line-height:1.6}button{margin-top:12px;color:${fg};background:${bg};border:1px solid ${muted}50}button:hover,button:focus-visible{border-color:${accent}}a:hover{filter:brightness(1.1)}footer{font-size:15px;border-top:1px solid ${muted}42;padding-top:18px}[hidden]{display:none!important}@media(max-width:840px){.stage,.cards{grid-template-columns:1fr}.stage{padding:28px 0;gap:12px}}
 </style><main><header>${esc(x.brand)}</header><div class="stage"><div><h1>${esc(x.headline)}</h1><p>${esc(x.intro)}</p></div><div class="cards">${questions}${cards}${quiz ? '<button id="reset" hidden>' + t("ابدأ من جديد", "Start over") + "</button>" : ""}</div></div><footer>${t("صفحة من إعداد ناشر مستقل. قد أحصل على عمولة عند الشراء عبر هذه الروابط. راجع السعر والشروط لدى البائع.", "Created by an independent publisher. I may earn a commission through these links. Check current pricing and terms with the seller.")}</footer></main>
 ${
   quiz
     ? `<script>
 const steps=document.querySelectorAll('section'),cards=document.querySelectorAll('article'),reset=document.querySelector('#reset')
 let score=0
 steps.forEach((s,i)=>s.querySelectorAll('button').forEach(b=>b.onclick=()=>{
 score+=Number(b.value);s.hidden=true
 if(i<2){steps[i+1].hidden=false;steps[i+1].querySelector('button').focus()}
 else {const choice=cards[score>=2?1:0];choice.hidden=false;reset.hidden=false;choice.scrollIntoView({block:'nearest'})}
 }))
 reset.onclick=()=>{score=0;cards.forEach(c=>c.hidden=true);reset.hidden=true;steps[0].hidden=false;steps[0].querySelector('button').focus()}
 </script>`
     : ""
 }</html>`;
}
