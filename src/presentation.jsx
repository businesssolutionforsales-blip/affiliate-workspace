import React from "react";
export async function pulse(payload) {
  const r = await fetch("/api/pulse", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: payload.op === "out",
  });
  const result = await r.json();
  if (!r.ok) throw Error(result.error);
  return result;
}
export function OfferPage({
  v,
  a,
  preview = false,
  mobile = false,
  onOut,
  select,
  active,
  reorder,
}) {
  const ar = v.ar;
  return (
    <div
      className={
        "offer6 " + (mobile ? "phone" : "") + (preview ? " editing" : "")
      }
      dir={ar ? "rtl" : "ltr"}
      style={{
        background: v.bg,
        color: v.ink,
        fontFamily: v.font === "Cairo" ? "Cairo, sans-serif" : v.font,
        "--tint": v.accent,
      }}
    >
      <article style={{ maxWidth: v.width }}>
        <header>{v.name}</header>
        <p className="note6">
          {ar
            ? "إفصاح · قد أحصل على عمولة عند الشراء عبر هذه الروابط."
            : "Affiliate disclosure · I may earn a commission if you buy via these links."}
        </p>
        {a.blocks.map((b, i) => {
          const button = ["button", "embed"].includes(b.type);
          return (
            <div
              key={i}
              className={
                "part6 " +
                (b.hideMobile ? "wide6 " : "") +
                (i === active ? "mark6" : "")
              }
              style={{
                textAlign: b.align,
                color: b.color || "inherit",
                "--desk": b.size + "px",
                "--mob": b.mobile + "px",
              }}
              draggable={preview}
              onDragStart={(e) =>
                e.dataTransfer.setData("text/plain", String(i))
              }
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const from = e.dataTransfer.getData("text/plain");
                if (/^\d+$/.test(from)) reorder?.(+from, i);
              }}
              onClick={() => select?.(i)}
            >
              {button ? (
                <>
                  <a
                    href={preview ? undefined : b.url}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    onClick={onOut}
                  >
                    {b.text || "↗"}
                  </a>
                  <small>{b.url?.split("/")[2]}</small>
                </>
              ) : b.type === "image" ? (
                b.url?.startsWith("https://") ? (
                  <img loading="lazy" alt={b.text} src={b.url} />
                ) : (
                  <span>▧ HTTPS</span>
                )
              ) : b.type === "video" ? (
                <video
                  controls
                  preload="none"
                  src={b.url?.startsWith("https://") ? b.url : undefined}
                />
              ) : b.type === "title" ? (
                <strong>{b.text}</strong>
              ) : b.type === "spacer" ? (
                <div style={{ height: b.size }} />
              ) : b.type === "faq" ? (
                <details>
                  <summary>{b.text.split("\n")[0]}</summary>
                  {b.text.split("\n").slice(1).join("\n")}
                </details>
              ) : b.type === "bullets" ? (
                b.text.split("\n").map((x, j) => <div key={j}>✓ {x}</div>)
              ) : b.type === "quote" ? (
                <blockquote>{b.text}</blockquote>
              ) : (
                b.text
              )}
            </div>
          );
        })}
        <footer>
          {ar
            ? "صفحة من إنشاء مستخدم · قياس الجلسات والنقرات والدولة ونوع الجهاز ومصدر الزيارة."
            : "User-created page · Measures sessions, clicks, country, device and referring source."}
        </footer>
      </article>
    </div>
  );
}
