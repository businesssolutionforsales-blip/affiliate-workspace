import { test } from "node:test";
import assert from "node:assert/strict";
import { metadata, safeURL } from "../api/offer.js";
import {
  scaling,
  compare,
  interval,
  daily,
  score,
  estimateImpact,
  attributed,
} from "./engine.js";
test("public product pages extract metadata with structured offer preference", () => {
  const input =
    '<html><head><title>Catalog</title><meta property="og:description" content="A &amp; B"><script type="application/ld+json">' +
    JSON.stringify({
      "@graph": [
        {
          "@type": "Product",
          name: "Sample",
          offers: [{ price: "7.50", priceCurrency: "USD" }],
        },
      ],
    }) +
    "</script></head></html>";
  assert.deepEqual(metadata(input), {
    name: "Sample",
    notes: "A & B",
    price: "7.50",
    currency: "USD",
  });
  assert.equal(metadata("<title>عنوان</title>").name, "عنوان");
});
test("only standard HTTPS public hostnames accepted", () => {
  for (const v of [
    "http://example.org",
    "https://localhost",
    "https://a:b@example.org",
    "https://127.0.0.1:1234",
    "https://example.org:8080",
  ])
    assert.throws(() => safeURL(v));
  assert.equal(safeURL("https://example.org/path").hostname, "example.org");
});
test("scale applies refunds, media spend and production costs once", () => {
  const p = {
    posts: 10,
    reach: 1000,
    ctr: 2,
    cvr: 10,
    fee: 20,
    refund: 25,
    cpc: 0.25,
    unit: 5,
    fixed: 20,
  };
  const s = scaling(p);
  assert.equal(s.sales, 20);
  assert.equal(s.net, 180);
  assert.equal(s.limit, 1.15);
  assert.equal(scaling({ ...p, refund: 100 }).breakSales, null);
  assert.equal(scaling({ ...p, posts: 0 }).roi, -100);
  assert.equal(scaling({ ...p, posts: 0, fixed: 0 }).roi, null);
});
test("intervals do not overclaim small differences", () => {
  assert.equal(interval(1, 0), null);
  assert.equal(
    compare({ sales: 2, clicks: 10 }, { sales: 3, clicks: 10 }).winner,
    null,
  );
  assert.equal(
    compare({ sales: 23, clicks: 1000 }, { sales: 115, clicks: 1000 }).winner,
    "B",
  );
  assert.equal(
    compare({ sales: 0, clicks: 0 }, { sales: 3, clicks: 10 }),
    null,
  );
});
test("daily planner fits high priority, excludes completed and future work", () => {
  const normal = { date: "2026-01-01", minutes: 25 };
  const high = { ...normal, priority: "high", minutes: 15 };
  const result = daily(
    [
      normal,
      { ...normal, done: true },
      high,
      { ...normal, date: "2026-02-01" },
    ],
    30,
    "2026-01-31",
  );
  assert.deepEqual(result.chosen, [high]);
  assert.equal(result.left, 15);
});
test("profit change reconciles and attribution excludes other work", () => {
  const x = estimateImpact(
    { clicks: 120, revenue: 90, cost: 20 },
    { clicks: 100, revenue: 80, cost: 15, epc: 0.8 },
  );
  assert.equal(x.clicks + x.yield + x.cost, 5);
  assert.equal(
    attributed({ id: "a" }, [
      { content: "a", status: "paid", amount: 12, sales: 1, cost: 2 },
      { content: "b", cost: 50 },
    ]).net,
    10,
  );
});
test("identical scoring across three research tools", () => {
  const p = {
    demand: 5,
    competition: 1,
    cookie: 30,
    cvr: 10,
    fee: 30,
    audience: "A",
    problem: "P",
    benefit: "B",
    url: "https://example.org/",
  };
  assert.equal(score(p).total, 100);
  assert.equal(score({}).total, 0);
});
