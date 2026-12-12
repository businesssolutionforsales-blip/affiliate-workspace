import test from "node:test";
import assert from "node:assert/strict";
import {
  attribute,
  buildPackage,
  calculate,
  decisions,
  evaluateOffer,
  template,
} from "./strategy.js";
import { day, demo, track, validate } from "./model.js";
import { drafts } from "./flows.js";
import { excerpt } from "../api/offer.js";
test("extract copy without scripts, header nav and footer", () => {
  assert.equal(
    excerpt(
      "<nav><p>spam</p></nav><p>yes<script>no</script> demo</p><footer><li>no</li></footer>",
    ),
    "yes demo",
  );
});
test("estimate click ceiling net of refunds and handle unknown prices", () => {
  const p = evaluateOffer(
    { fee: 25, cvr: 4, refund: 20, cpc: 1, benefit: "x" },
    [],
  );
  assert.equal(p.limit, 0.8);
  assert.equal(p.decision, "risk");
  assert.equal(Math.round(p.scenarios[1].net), -200);
  assert.equal(evaluateOffer({}, []).breakRate, null);
});
test("branch totals, reconvergence, invalid split, cycle and detached nodes", () => {
  const g = template("split", { name: "a", fee: 10, cvr: 4 }, true, 1000, 50);
  assert.equal(calculate(g).net, 100);
  g.edges[0].rate = 60;
  assert.equal(calculate(g).error, "rate");
  g.edges[0].rate = 50;
  g.edges.push({ from: g.nodes[3].id, to: g.nodes[1].id, rate: 1 });
  assert.equal(calculate(g).error, "cycle");
  g.edges.pop();
  g.edges.shift();
  assert.equal(calculate(g).unlinked, 1);
});
test("draft campaign has valid references and one destination per post", () => {
  const db = demo(),
    v = {
      ...db.products[0],
      audience: "test",
      problem: "gap",
      benefit: "result",
      market: "US",
      strategy: "test",
      refund: 0,
      channel: "YouTube",
      url: "https://example.com",
      param: "tid",
      count: 3,
      start: day(1),
      time: "12:00",
      gap: 1,
      kind: "bridge",
      budget: 50,
      visits: 1000,
      goal: 250,
    };
  const posts = drafts(v, true),
    pkg = buildPackage(db, v, posts, true);
  assert.ok(validate(pkg.result));
  assert.equal(pkg.landings.length, 3);
  pkg.landings.forEach((a, i) =>
    assert.equal(JSON.parse(a.design).offers[0].url, track(pkg.run.links[i])),
  );
  assert.equal(new Set(pkg.run.links.map(track)).size, 3);
  assert.throws(() => buildPackage(pkg.result, v, posts, true), /overlap/);
});
test("match post via link, quarantine conflicts and exclude pending commissions", () => {
  const db = demo(),
    r = { ...db.records.find((x) => x.link === "l0"), amount: 10, content: "" };
  const data = attribute(db, [
    r,
    { ...r, content: "n0" },
    { ...r, status: "pending" },
  ]);
  assert.equal(data.coverage, 50);
  assert.equal(data.matched.revenue, 10);
  assert.equal(data.rest[0].method, "conflict");
  assert.equal(data.rows[0].content, "c0");
  const review = decisions(
    db,
    [{ ...r, cost: 3, amount: 20 }],
    [{ ...r, cost: 1 }],
    (a, b) => b,
  );
  assert.equal(review.delta, 8);
  assert.equal(review.cost, -2);
});
