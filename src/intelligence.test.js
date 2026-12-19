import test from "node:test";
import assert from "node:assert/strict";
import {
  rank,
  readSeries,
  trendStats,
  analyzeCopy,
  watchResult,
} from "./intelligence.js";
import { parseFeed } from "../api/radar.js";
import { signals } from "../api/offer.js";
test("relative interest with Google metadata and two search terms", () => {
  const csv =
    "Category: All categories\n\nDay,A,B\n2026-03-01,0,<1\n2026-03-02,0,2\n2026-03-03,4,2\n2026-03-04,10,3";
  const [a, b] = readSeries(csv);
  assert.equal(trendStats(a.points, 90).growth, null);
  assert.equal(trendStats(b.points, 90).growth, 100);
  assert.throws(() => readSeries(csv.replace(",10,", ",101,")));
  assert.throws(() => readSeries(csv.replace("03-04", "02-30")));
});
test("RSS decodes title, ignores duplicates", () => {
  assert.deepEqual(
    parseFeed(
      "<rss><item><title>A &amp; B</title><ht:approx_traffic>20K+</ht:approx_traffic><pubDate>Sat</pubDate></item><item><title>A &amp; B</title></item></rss>",
    ),
    [{ title: "A & B", volume: "20K+", published: "Sat" }],
  );
});
test("competitor copy uses actual page evidence and removes query strings", () => {
  const x = signals(
    '<nav><a href="/noise">Noise</a></nav><h1>ضمان لمدة سنة</h1><a href="/offer?ref=x">Buy now</a>',
    "https://example.com",
  );
  assert.deepEqual(x.actions, ["Buy now"]);
  assert.deepEqual(
    x.destinations.map((x) => x.target),
    ["https://example.com/offer"],
  );
  assert.ok(analyzeCopy(x).find((x) => x.key === "risk").quote);
});
test("baseline survives temporary failures and alerts persist", () => {
  let db = { products: [{ id: "a" }] };
  function check(status, price) {
    db = watchResult(db, new Map([["a", { url: "x", status, price }]]));
    return db.products[0];
  }
  assert.equal(check(200, "50").watchAlert, "");
  assert.equal(check(0).watchAlert, "status");
  assert.match(check(200, "70").watchAlert, /price/);
  assert.match(check(200, "70").watchAlert, /recovered/);
});
test("paid margin requires cost, uses confirmed earnings only above threshold", () => {
  const p = { id: "a", name: "Coffee", fee: 20, cvr: 5 };
  assert.equal(rank(p, [], "paid").margin, null);
  assert.equal(rank(p, []).epc, 1);
  const r = rank(
    p,
    [
      {
        product: "a",
        status: "approved",
        amount: 50,
        clicks: 100,
        cost: 25,
        sales: 1,
      },
      { product: "a", status: "pending", amount: 900 },
    ],
    "paid",
  );
  assert.equal(r.margin, 0.25);
  assert.ok(r.actual);
});
