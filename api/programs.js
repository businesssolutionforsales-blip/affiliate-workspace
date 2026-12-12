const clean = (x, n = 140) =>
  typeof x === "string" ? x.trim().slice(0, n) : "";
const link = (x) => {
  try {
    const u = new URL(x);
    return u.protocol === "https:" && !u.username && !u.password ? u.href : "";
  } catch {
    return "";
  }
};
export function program(x) {
  const slug = clean(x?.slug),
    name = clean(x?.name);
  if (
    !/^[a-z0-9_-]+$/i.test(slug) ||
    !name ||
    ["no_program", "discontinued", "paused"].includes(x.status)
  )
    return null;
  const c = x.commission || {},
    cookie = Number(x.cookieDays);
  return {
    slug,
    name,
    category: clean(x.category),
    url: link(x.url),
    page: "https://openaffiliate.dev/programs/" + slug,
    verified: x.verified === true,
    rate: clean(c.rate || x.commission),
    type: clean(c.type),
    duration: clean(c.duration),
    conditions: clean(c.conditions, 360),
    notes: clean(x.shortDescription || x.description, 500),
    cookie:
      x.cookieDays != null && Number.isInteger(cookie) && cookie >= 0
        ? cookie
        : null,
  };
}
export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const { q = "", offset = "0", verified, sort } = req.query;
  if (typeof q !== "string" || q.length > 90 || !/^\d{1,5}$/.test(offset))
    return res.status(400).end();
  const params = new URLSearchParams({
    q,
    limit: "12",
    offset,
    include_description: "true",
    sort: ["commission_desc", "newest", "az"].includes(sort)
      ? sort
      : "relevance",
  });
  if (verified === "true") params.set("verified", "true");
  try {
    const response = await fetch(
      "https://openaffiliate.dev/api/programs?" + params,
      {
        signal: AbortSignal.timeout(8500),
        headers: { Accept: "application/json" },
      },
    );
    if (!response.ok)
      return res
        .status(response.status === 429 ? 429 : 502)
        .json({ error: "registry" });
    const data = await response.json();
    if (!Array.isArray(data.programs)) throw Error();
    const programs = data.programs
      .map(program)
      .filter((x) => x && (verified !== "true" || x.verified));
    res.setHeader(
      "Cache-Control",
      "public, s-maxage=900, stale-while-revalidate=1800",
    );
    return res.json({
      programs,
      total: Number(data.total) || programs.length,
      checked: new Date().toISOString(),
    });
  } catch {
    return res.status(502).json({ error: "registry" });
  }
}
