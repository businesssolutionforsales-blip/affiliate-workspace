import { Parser } from "htmlparser2";
export function parseFeed(xml) {
  const rows = [];
  let item = null,
    field = "";
  new Parser(
    {
      onopentag(k) {
        if (k === "item") item = { title: "", volume: "", published: "" };
        field =
          {
            title: "title",
            "ht:approx_traffic": "volume",
            pubDate: "published",
          }[k] || "";
      },
      ontext(s) {
        if (item && field && item[field].length < 260) item[field] += s;
      },
      onclosetag(k) {
        if (k === "item" && item) {
          const title = item.title.trim().slice(0, 180);
          if (title && !rows.some((x) => x.title === title))
            rows.push({
              title,
              volume: item.volume.trim().slice(0, 30),
              published: item.published.trim().slice(0, 60),
            });
          item = null;
        }
        field = "";
      },
    },
    { xmlMode: true },
  ).end(xml);
  return rows.slice(0, 50);
}
export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const geo = req.query.geo;
  if (typeof geo !== "string" || !/^[A-Z]{2}$/.test(geo))
    return res.status(400).end();
  try {
    const r = await fetch("https://trends.google.com/trending/rss?geo=" + geo, {
      signal: AbortSignal.timeout(8000),
      headers: { Accept: "application/rss+xml, application/xml" },
    });
    if (!r.ok) throw Error();
    const rows = parseFeed(await r.text());
    if (!rows.length) throw Error();
    res.setHeader("Cache-Control", "public,s-maxage=600");
    res.json({ rows, geo, checked: new Date().toISOString() });
  } catch {
    res.status(502).json({ error: "source" });
  }
}
