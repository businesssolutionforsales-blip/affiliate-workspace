import { publicConfig } from "../src/conversion.js";
// Supabase's public client identifier. Only the restricted anonymous RPC is used.
const apikey = "sb_publishable_qlEcjZwk0tOjEIcttUyOEg_nTnHA1MN";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.includes("application/json")
  )
    return res.status(405).end();
  try {
    const { op, id, config, secret, rev, sid, variant, source } =
      req.body || {};
    if (
      !["save", "read", "stats", "visit", "out", "pause"].includes(op) ||
      !/^[a-f0-9-]{36}$/.test(id)
    )
      return res.status(400).end();
    const payload = { op, id, rev };
    if (["stats", "save", "pause"].includes(op)) payload.secret = secret;
    if (op === "save") payload.config = publicConfig(config);
    if (["visit", "out"].includes(op)) {
      const ua = req.headers["user-agent"] || "";
      if (/bot\b|spider|crawler|facebookexternalhit|preview/i.test(ua))
        return res.json({ ignored: true });
      Object.assign(payload, {
        sid,
        variant,
        source: /^[a-zA-Z0-9._-]{1,80}$/.test(source || "") ? source : "direct",
        country: req.headers["x-vercel-ip-country"] || "--",
        device: /tablet|ipad/i.test(ua)
          ? "Tablet"
          : /mobile|android/i.test(ua)
            ? "Mobile"
            : "Desktop",
      });
    }
    const r = await fetch(
      "https://iiiyrnlrsfbumtdttpbf.supabase.co/rest/v1/rpc/affios_v6",
      {
        method: "POST",
        headers: { apikey, "Content-Type": "application/json" },
        body: JSON.stringify({ payload }),
        signal: AbortSignal.timeout(8500),
      },
    );
    const result = await r.json();
    if (!r.ok)
      return res
        .status(422)
        .json({
          error: [
            "missing",
            "paused",
            "conflict",
            "capacity",
            "denied",
          ].includes(result.message)
            ? result.message
            : "unavailable",
        });
    return res.json(result);
  } catch {
    return res.status(400).json({ error: "invalid" });
  }
}
