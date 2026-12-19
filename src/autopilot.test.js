import test from "node:test";
import assert from "node:assert/strict";
import {
  defaults,
  eligible,
  due,
  evaluate,
  performance,
  makeTasks,
} from "./autopilot.js";
import { demo, validate } from "./model.js";
const today = "2026-12-19";
function fixture() {
  const db = demo();
  db.links.forEach((x) => (x.expiry = ""));
  db.records = [];
  const p = db.products[0];
  Object.assign(p, { watch: true, url: "https://example.org" });
  const plan = { ...defaults, selected: [{ ...p }] };
  return { db, p, plan };
}
test("inactive, early and missed intervals", () => {
  assert.equal(due(defaults, 100), false);
  assert.equal(due({ ...defaults, enabled: true, next: 101 }, 100), false);
  assert.equal(due({ ...defaults, enabled: true, next: 1 }, 100), true);
});
test("changed, unwatched and cross-project URLs are not requested", () => {
  const { db, p, plan } = fixture();
  assert.deepEqual(eligible(db, plan), [p]);
  for (const [k, v] of Object.entries({
    project: "other",
    url: "https://other.org",
    watch: false,
  })) {
    const old = p[k];
    p[k] = v;
    assert.equal(eligible(db, plan).length, 0);
    p[k] = old;
  }
});
test("unreachable offers alert once until recovery, tasks remain unique", () => {
  const { db, p, plan } = fixture();
  const run = (d, prev, status) =>
    evaluate(
      d,
      { ...plan, active: prev },
      new Map([[p.id, { url: p.url, status, at: 1 }]]),
      today,
    );
  const first = run(db, [], 503);
  assert.equal(first.events[0].kind, "status");
  const next = makeTasks(first.next, first.events, (k) => k, today);
  assert.ok(validate(next));
  assert.equal(
    makeTasks(next, first.events, (k) => k, today).tasks.length,
    db.tasks.length + 1,
  );
  const second = run(next, first.active, 503);
  assert.equal(second.events.length, 0);
  assert.equal(
    run(second.next, second.active, 200).events[0].kind,
    "recovered",
  );
});
test("expiring links escalate after date, even without a linked product", () => {
  const { db, plan } = fixture();
  Object.assign(db.links[0], { product: "", expiry: today });
  const a = evaluate(db, plan, new Map(), today);
  assert.equal(a.events[0].kind, "expiry");
  assert.equal(
    evaluate(db, { ...plan, active: a.active }, new Map(), "2026-12-20")
      .events[0].kind,
    "expired",
  );
});
test("compare two windows, isolate conflicting attribution, respect pending and sparse results", () => {
  const { db, p, plan } = fixture();
  const r = {
    date: today,
    product: p.id,
    project: p.project,
    status: "paid",
    amount: 50,
    clicks: 100,
    sales: 6,
    cost: 25,
  };
  db.records = [
    r,
    { ...r, date: "2026-12-05", amount: 100 },
    { ...r, link: "l1", amount: 999 },
  ];
  const report = () => performance(db, plan, today);
  assert.equal(report().skipped, 1);
  assert.equal(report().list[0].kind, "drop");
  assert.equal(report().list[0].change, -50);
  r.amount = 100;
  assert.equal(report().list[0].kind, "grow");
  r.status = "pending";
  assert.equal(report().list[0].kind, "pending");
  r.cost = 200;
  assert.equal(report().list[0].kind, "loss");
  r.clicks = 1;
  assert.equal(report().list[0].kind, "sample");
});
