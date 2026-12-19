import test from "node:test";
import assert from "node:assert/strict";
import { day, demo, validate } from "./model.js";
import {
  makeBatch,
  media,
  release,
  creativeReport,
  storyboard,
  timeline,
  subtitles,
  excerptList,
} from "./production.js";
const v = {
  name: "Shelf",
  product: "o0",
  project: "p0",
  benefit: "Adjustable height",
  problem: "A crowded desk",
  audience: "Students",
  lang: "en",
  stage: 1,
  tone: "direct",
  counts: { reel: 3, carousel: 4, pin: 5 },
  gap: 1,
  start: day(1),
  time: "19:00",
  param: "tid",
  url: "https://example.org/item",
  duration: 30,
  brand: "Example",
};
test("multi-channel drafts use unique slots and create a linked, valid queue", () => {
  const db = demo(),
    items = makeBatch(v);
  const { next, runs } = release(db, v, items);
  assert.equal(items.length, 12);
  assert.equal(runs.length, 2);
  assert.equal(next.assets.filter((a) => a.builder === "slides").length, 4);
  assert.ok(validate(next));
  assert.equal(new Set(next.links.slice(0, 12).map((x) => x.sub)).size, 12);
  assert.throws(() => release(next, v, items));
  assert.throws(
    () => release(db, v, [items[0], { ...items[1], date: items[0].date }]),
    /overlap/,
  );
  assert.throws(
    () => release(db, { ...v, url: v.url + "?tid=a" }, items),
    /url/,
  );
});
test("each supported batch size generates a full set of distinct hooks", () => {
  for (const [format, , , count] of media) {
    const items = makeBatch({ ...v, counts: { [format]: count } });
    assert.equal(new Set(items.map((x) => x.hook)).size, count);
  }
});
test("timed captions cover the duration and invalid timelines are refused", () => {
  for (const duration of [15, 30, 45, 60, 90]) {
    const [x] = makeBatch({ ...v, duration, counts: { ugc: 1 } });
    x.scenes = storyboard(x, v);
    assert.ok(timeline(x.scenes, duration));
    assert.equal(subtitles(x.scenes).split("-->").length, 6);
    if (duration === 90) assert.match(subtitles(x.scenes), /00:01:30,000/);
    x.scenes[0].end = 0;
    assert.throws(() => release(demo(), v, [x]), /timing/);
  }
});
test("repurposing uses source passages and avoids copying old destination URLs", () => {
  const source = "First example. Second example. https://example.org";
  assert.deepEqual(excerptList(source), ["First example.", "Second example."]);
  const [x, y] = makeBatch({ ...v, source, remix: true });
  assert.match(x.body, /First example/);
  assert.match(y.body, /Second example/);
  assert.throws(() => makeBatch({ ...v, source: "", remix: true }));
});
test("analysis excludes conflicting attribution and respects product scope", () => {
  const db = demo(),
    x = db.records.find((r) => r.link === "l0");
  const r = creativeReport(
    db,
    [x, { ...x, content: "n0" }, db.records.find((r) => r.link === "l1")],
    "angle",
    "o0",
    "",
  );
  assert.equal(r.missing, 1);
  assert.equal(r.data.length, 1);
  assert.equal(r.total.clicks, x.clicks);
});
