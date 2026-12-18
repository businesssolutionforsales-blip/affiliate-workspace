import test from "node:test";
import assert from "node:assert/strict";
import {
  publicConfig,
  encodePage,
  decodePage,
  variantReport,
  pickVariant,
  runRules,
  autoRules,
  winner,
} from "./conversion.js";
import { demo, day, track, uid, validate } from "./model.js";
const db = demo();
const a = {
  id: uid(),
  weight: 35,
  link: "l0",
  blocks: [{ type: "button", text: "Open", url: track(db.links[0]) }],
};
const b = { ...a, id: uid(), weight: 65, link: "l1" };
const v = {
  name: "Sample",
  project: "p0",
  secret: "private",
  variants: [a, b],
};
test("public pages exclude workspace data, sanitize and round trip", async () => {
  const c = await decodePage(await encodePage(v));
  assert.equal(c.secret, undefined);
  assert.equal(c.project, undefined);
  assert.equal(c.variants[0].link, undefined);
  assert.deepEqual(c, publicConfig(v));
  assert.throws(() =>
    publicConfig({
      ...v,
      variants: [
        {
          ...a,
          weight: 100,
          blocks: [{ type: "button", text: "X", url: "javascript:alert(1)" }],
        },
      ],
    }),
  );
});
test("weighted boundary and validation", () => {
  assert.equal(pickVariant([a, b], 0.349), a);
  assert.equal(pickVariant([a, b], 0.35), b);
  assert.throws(() => publicConfig({ ...v, variants: [a] }));
  assert.throws(() =>
    publicConfig({ ...v, variants: [a, { ...a, weight: 65 }] }),
  );
});
test("per-link net, sample thresholds, and duplicates", () => {
  const events = [a, b].map((x, i) => ({
    variant: x.id,
    date: day(),
    visits: 200,
    outs: i ? 10 : 170,
  }));
  const rows = variantReport(v, db, events, day(-6), day());
  assert.equal(winner(rows), a.id);
  assert.equal(winner(rows.map((x) => ({ ...x, visits: 8 }))), null);
  assert.equal(rows[0].matched, true);
  assert.equal(rows[1].matched, false);
  assert.equal(
    variantReport(
      { ...v, variants: [a, { ...b, link: a.link }] },
      db,
      events,
      day(-6),
      day(),
    )[0].matched,
    false,
  );
});
test("local rule respects pending sales, scope and idempotency", () => {
  const rule = {
    id: uid(),
    builder: "rules",
    name: "Watch",
    project: "p0",
    action: "alert",
    title: "Check",
    when: "nosale",
    days: 7,
    enabled: true,
    automatic: true,
    threshold: 200,
  };
  const d = {
    ...db,
    assets: [rule],
    records: [
      {
        ...db.records[0],
        project: "p0",
        product: "o0",
        link: "l0",
        content: "c0",
        clicks: 201,
        sales: 0,
        status: "pending",
        amount: 22,
      },
    ],
  };
  assert.equal(autoRules(d).created.length, 0);
  d.records[0].amount = 0;
  const first = autoRules(d);
  assert.equal(first.created.length, 1);
  assert.ok(validate(first.next));
  assert.equal(runRules(first.next, [rule]).created.length, 0);
});
