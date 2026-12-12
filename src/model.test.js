import { test } from "node:test";
import assert from "node:assert/strict";
import {
  stats,
  forecast,
  reverse,
  validate,
  track,
  demo,
  empty,
  group,
} from "./model.js";
test("settled revenue excludes rejected and pending. All costs still count", () => {
  const rows = ["pending", "approved", "rejected", "paid"].map((status, i) => ({
    status,
    amount: 10 + i,
    cost: 1.25,
    sales: 1,
    clicks: 10,
    channel: "Email",
  }));
  const s = stats(rows);
  assert.equal(s.net, 19);
  assert.equal(s.revenue, 24);
  assert.equal(s.sales, 2);
  assert.equal(s.epc, 0.6);
  assert.equal(s.pending, 10);
  assert.equal(s.paid, 13);
  assert.equal(s.rejected, 12);
  assert.equal(group(rows, "channel")[0].net, s.net);
});
test("undefined ratios are not falsely reported as 0", () => {
  assert.equal(stats([]).roi, null);
  assert.equal(stats([]).cvr, null);
});
test("goal planning rounds up for partial sales", () => {
  assert.deepEqual(
    reverse({ goal: 3000, fixed: 0, fee: 50, cvr: 2, ctr: 1, days: 30 }),
    { sales: 60, clicks: 3000, views: 300000, daily: 10000 },
  );
  assert.equal(
    reverse({ goal: 3010, fixed: 0, fee: 50, cvr: 2, ctr: 1, days: 30 }).sales,
    61,
  );
});
test("cost of visits is applied before bridge dropoff", () => {
  const x = forecast({
    views: 10000,
    ctr: 2,
    cvr: 2,
    bridge: 50,
    fee: 50,
    cpc: 0.25,
    fixed: 10,
  });
  assert.equal(x.net, 40);
  assert.equal(x.limit, 0.45);
});
test("keep affiliate tags and fragments and reject unsafe protocols", () => {
  const url = "https://example.com/?tag=ref#section";
  assert.equal(track({ url }), url);
  assert.equal(
    track({ url, source: "pin test", param: "sid", sub: "01" }),
    "https://example.com/?tag=ref&utm_source=pin+test&sid=01#section",
  );
  assert.equal(track({ url: "javascript:alert(1)" }), "");
});
test("backup consistency and data isolation", () => {
  const d = demo();
  assert.ok(validate(d) && validate(empty()));
  d.projects.pop();
  assert.ok(!validate(d));
});
