import { resolve4 } from "node:dns/promises";
import { request } from "node:https";
import ip from "ipaddr.js";
import { Parser } from "htmlparser2";
export function metadata(html) {
  const fields = {},
    facts = [];
  let title = "",
    json = "",
    inside = "";
  const ingest = (o) => {
    if (Array.isArray(o)) {
      o.forEach(ingest);
      return;
    }
    if (!o || typeof o !== "object") return;
    if (o["@graph"]) ingest(o["@graph"]);
    if ([o["@type"]].flat().includes("Product")) facts.push(o);
  };
  new Parser({
    onopentag(name, a) {
      inside = name;
      if (name === "meta")
        fields[(a.property || a.name || "").toLowerCase()] = a.content || "";
      if (name === "script") {
        json = "";
        if (!a.type?.includes("ld+json")) inside = "";
      }
    },
    ontext(s) {
      if (inside === "title") title += s;
      if (inside === "script") json += s;
    },
    onclosetag(name) {
      if (name === "script" && json) {
        try {
          ingest(JSON.parse(json));
        } catch {}
        json = "";
      }
      inside = "";
    },
  }).end(html);
  const product = facts[0] || {},
    offer = [product.offers].flat()[0] || {};
  const clean = (v, n) =>
    String(v || "")
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, n);
  return {
    name: clean(product.name || fields["og:title"] || title, 160),
    notes: clean(
      product.description || fields["og:description"] || fields.description,
      1400,
    ),
    price: clean(
      offer.price || offer.lowPrice || fields["product:price:amount"],
      20,
    ),
    currency: clean(
      offer.priceCurrency || fields["product:price:currency"],
      10,
    ),
  };
}
export function safeURL(value) {
  const u = new URL(value);
  if (
    u.protocol !== "https:" ||
    u.port ||
    u.username ||
    u.password ||
    !/^([a-z0-9-]+\.)+[a-z]{2,63}$/i.test(u.hostname)
  )
    throw Error();
  return u;
}
async function inspect(value, head, signal, count = 0) {
  const u = safeURL(value);
  if (count > 4) throw Error();
  const addresses = await resolve4(u.hostname);
  if (
    !addresses.length ||
    addresses.some((a) => ip.parse(a).range() !== "unicast")
  )
    throw Error();
  return new Promise((resolve, reject) => {
    const req = request(
      u,
      {
        method: head ? "HEAD" : "GET",
        agent: false,
        family: 4,
        lookup: (_, options, cb) => cb(null, addresses[0], 4),
        signal,
        headers: {
          "user-agent": "AffiliateWorkspace/2.0 (public page metadata)",
          accept: "text/html,application/xhtml+xml",
          "accept-encoding": "identity",
        },
      },
      (res) => {
        const status = res.statusCode;
        if (
          [301, 302, 303, 307, 308].includes(status) &&
          res.headers.location
        ) {
          res.destroy();
          try {
            resolve(
              inspect(
                new URL(res.headers.location, u).href,
                head,
                signal,
                count + 1,
              ),
            );
          } catch {
            reject(Error());
          }
          return;
        }
        if (
          head ||
          status < 200 ||
          status >= 300 ||
          !res.headers["content-type"]?.includes("html")
        ) {
          res.destroy();
          resolve({ status, redirects: count });
          return;
        }
        let buf = "",
          done = false;
        const finish = () => {
          if (done) return;
          done = true;
          try {
            resolve({
              status,
              redirects: count,
              ...metadata(buf),
              excerpt: excerpt(buf),
            });
          } catch {
            reject(Error());
          }
        };
        res.setEncoding("utf8");
        res.on("data", (s) => {
          buf += s;
          if (buf.length > 900000) {
            finish();
            res.destroy();
          }
        });
        res.on("end", finish);
        res.on("error", reject);
      },
    );
    req.on("error", reject);
    req.end();
  });
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.includes("application/json")
  )
    return res.status(405).end();
  const { url, check } = req.body || {};
  if (typeof url !== "string" || url.length > 2048)
    return res.status(400).json({ error: "url" });
  try {
    res.json(await inspect(url, check === true, AbortSignal.timeout(9500)));
  } catch {
    res.status(422).json({ error: "unavailable" });
  }
}
export function excerpt(html) {
  let depth = 0,
    ignore = 0,
    text = "";
  const target = /^(h[1-4]|p|li|blockquote|button)$/,
    skip = /^(script|style|svg|noscript|nav|footer)$/;
  new Parser({
    onopentag(tag) {
      if (skip.test(tag)) ignore++;
      if (target.test(tag)) depth++;
    },
    ontext(s) {
      if (depth && !ignore && text.length < 5000) text += " " + s;
    },
    onclosetag(tag) {
      if (skip.test(tag)) ignore--;
      if (target.test(tag)) depth--;
    },
  }).end(html);
  return text.replace(/\s+/g, " ").trim().slice(0, 5000);
}
