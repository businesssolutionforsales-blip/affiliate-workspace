import test from "node:test";
import assert from "node:assert/strict";
import {
  destination,
  publicData,
  ready,
  landing,
  pack,
  unpack,
} from "./landing.js";
import { outcome, batchDay } from "./outcomes.js";
import { demo, day, validate } from "./model.js";
import { archive } from "./art.js";
const input = {
  theme: "red",
  kind: "product",
  ar: true,
  brand: "ناشر",
  headline: "عنوان",
  cta: "رابط",
  secret: "hidden",
  offers: [
    {
      id: "private",
      name: "اختبار",
      benefit: "دليل",
      url: "https://example.org/?tag=abc&clickref=1",
    },
    { name: "excluded" },
  ],
};
test("share URL carries only active public fields and keeps affiliate parameters", async () => {
  const data = await unpack(await pack(input));
  assert.equal(data.offers[0].url, input.offers[0].url);
  assert.equal(data.offers.length, 1);
  assert.ok(!JSON.stringify(data).match(/hidden|private|excluded/));
  assert.deepEqual(data, publicData(data));
});
test("only HTTPS links are used and markup is text", async () => {
  for (const v of [
    "javascript:demo",
    "http://example.org",
    "https://a:b@example.org",
    "https://example.org/ foo",
  ])
    assert.equal(destination(v), null);
  const html = landing({ ...input, headline: "</title><script>demo</script>" });
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("&lt;script&gt;"));
  await assert.rejects(unpack("bad#link"));
});
test("quiz needs two offers and three distinct pairs", () => {
  const q = {
    ...input,
    kind: "quiz",
    questions: Array.from({ length: 3 }, () => ({
      q: "?",
      a: "left",
      b: "right",
    })),
  };
  assert.equal(ready(publicData(q)), false);
  q.offers = [input.offers[0], { ...input.offers[0], name: "Second" }];
  assert.ok(ready(publicData(q)));
  q.questions[1].b = "left";
  assert.equal(ready(publicData(q)), false);
});
test("entry updates in place, retains untouched fields and excludes unassigned rows", () => {
  const original = demo();
  let db = { ...original, records: [] };
  db = batchDay(db, { c0: { amount: 22, cost: 4 } }, day(-1));
  db = batchDay(db, { c0: { amount: 30, cost: 3 } }, day());
  db = batchDay(db, { c0: { amount: 24 } }, day());
  assert.equal(db.records.length, 2);
  assert.ok(validate(db));
  db.records.push({ ...db.records[0], content: "" });
  const r = outcome(db, db.content, day(), day());
  assert.equal(r.current.net, 21);
  assert.equal(r.previous.net, 18);
  assert.equal(r.rows[0].count, 1);
  assert.throws(() => batchDay(db, { c0: { clicks: 0.2 } }, day()));
  assert.throws(() => batchDay(db, { c0: { cost: 12 } }, day(1)));
});
test("PNG export ZIP includes a valid entry count and end marker", async () => {
  const zip = await archive([
    ["01.png", new Blob(["abc"])],
    ["preview.png", new Blob(["xyz"])],
  ]);
  const data = new DataView(await zip.arrayBuffer());
  assert.equal(data.getUint32(0, true), 0x04034b50);
  assert.equal(data.getUint32(data.byteLength - 22, true), 0x06054b50);
  assert.equal(data.getUint16(data.byteLength - 12, true), 2);
});
