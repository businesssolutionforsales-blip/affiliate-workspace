import test from "node:test";
import assert from "node:assert/strict";
import { empty, validate, track, stats, day } from "./model.js";
import {
  buildRun,
  saveRun,
  drafts,
  issue,
  reconcile,
  mergeRecords,
  parseCreative,
  alerts,
} from "./flows.js";
import { program } from "../api/programs.js";
import integration, { transaction } from "../api/integrations.js";
const db = {
  ...empty(),
  products: [{ id: "o", project: "p", name: "Demo" }],
  projects: [{ id: "p", name: "test" }],
};
const v = {
  project: "p",
  id: "o",
  name: "Demo",
  audience: "creator",
  problem: "timing",
  benefit: "calendar",
  url: "https://example.org/?tag=X#promo",
  time: "18:30",
  start: "2026-12-29",
  gap: 2,
  count: 7,
  param: "clickref",
  utm: true,
  channel: "Facebook",
};
const posts = drafts(v, true),
  run = buildRun(v, posts, true),
  saved = saveRun(db, run);
test("atomic run, cross-year dates, tracking and duplicate prevention", () => {
  assert.ok(validate(saved));
  assert.equal(saved.tasks.length, 8);
  assert.equal(saved.content[6].date, "2027-01-10");
  assert.equal(new Set(saved.links.map((l) => l.sub)).size, 7);
  assert.ok(track(saved.links[0]).includes("tag=X&utm_source=facebook"));
  assert.ok(track(saved.links[0]).endsWith("#promo"));
  assert.throws(() => saveRun(saved, buildRun(v, posts, true)));
  assert.equal(issue(v), "");
  assert.equal(
    issue({ ...v, url: v.url.replace("tag", "clickref") }),
    "overwrite",
  );
  assert.equal(issue({ ...v, url: "http://example.org" }), "url");
});
test("creative import validates length, rejects injected links and ignores extraneous properties", () => {
  assert.throws(() => parseCreative("[]", posts));
  assert.throws(() =>
    parseCreative(
      JSON.stringify(posts.map((p) => ({ ...p, body: "https://example.org" }))),
      posts,
    ),
  );
  assert.deepEqual(
    parseCreative(
      JSON.stringify(posts.map((p) => ({ ...p, date: "bad", url: "bad" }))),
      posts,
    ),
    posts,
  );
});
const row = transaction({
  id: 119,
  transactionDate: "2026-12-29T23:59:00",
  commissionAmount: { currency: "USD", amount: 14.5 },
  clickRefs: { clickRef: saved.links[0].sub },
  commissionStatus: "pending",
  type: "Sale",
});
test("Awin matching is idempotent and handles reversals and paid statuses", () => {
  const result = reconcile(saved, "1", [
    row,
    row,
    { ...row, id: 2, currency: "GBP" },
    { ...row, id: 3, sub: "unknown" },
  ]);
  assert.equal(result.new.length, 1);
  assert.equal(result.skipped.length, 3);
  let data = mergeRecords(saved, result);
  assert.ok(validate(data));
  assert.equal(stats(data.records).pending, 14.5);
  assert.equal(reconcile(data, "1", [row]).same.length, 1);
  for (const [status, paid, expected] of [
    ["approved", true, 14.5],
    ["declined", false, 0],
  ]) {
    data = mergeRecords(data, reconcile(data, "1", [{ ...row, status, paid }]));
    assert.equal(data.records.length, 1);
    assert.equal(stats(data.records).revenue, expected);
  }
});
test("ambiguous links never attributed", () =>
  assert.equal(
    reconcile({ ...saved, links: saved.links.concat(saved.links) }, "1", [row])
      .skipped.length,
    1,
  ));
test("live catalog excludes unsafe links, paused offers and unknown cookie length", () => {
  const x = program({
    name: "Test",
    slug: "test",
    url: "javascript:test",
    commission: { rate: "10%" },
  });
  assert.equal(x.url, "");
  assert.equal(x.cookie, null);
  assert.equal(x.rate, "10%");
  assert.equal(program({ ...x, status: "paused" }), null);
});
test("alerts trigger on losses, expired links and unconverted clicks, suppress queued tasks", () => {
  const data = {
    ...db,
    records: [{ product: "o", clicks: 120, cost: 20, date: day() }],
    links: [{ id: "l", name: "Test", expiry: day(-1) }],
  };
  const flags = alerts(data, (x) => x);
  assert.equal(flags.length, 3);
  assert.equal(
    alerts({ ...data, tasks: flags.map((x) => ({ rule: x.key })) }, (x) => x)
      .length,
    0,
  );
});
test("provider requests use fixed destinations and reject past schedules and unbounded transaction windows", async (t) => {
  const sent = [];
  t.mock.method(global, "fetch", async (url, o) => {
    sent.push([url, o]);
    return Response.json(
      url.includes("buffer")
        ? { data: { createPost: { post: { id: "mock" } } } }
        : [],
    );
  });
  const call = async (body) => {
    const res = {
      code: 200,
      setHeader() {},
      status(n) {
        this.code = n;
        return this;
      },
      json(x) {
        return { code: this.code, x };
      },
    };
    return integration(
      {
        method: "POST",
        body,
        headers: {
          authorization: "Bearer test",
          "content-type": "application/json",
        },
      },
      res,
    );
  };
  assert.equal(
    (
      await call({
        action: "awin",
        publisher: "1",
        start: "2026-01-01",
        end: "2026-02-01",
      })
    ).code,
    400,
  );
  assert.equal(
    (
      await call({
        action: "awin",
        publisher: "1",
        start: "2026-01-01",
        end: "2026-01-31",
      })
    ).code,
    200,
  );
  const input = {
    action: "schedule",
    channel: "test",
    text: 'quote " newline\n',
    dueAt: "2020-01-01",
  };
  assert.equal((await call(input)).code, 400);
  assert.equal(
    (await call({ ...input, dueAt: day(1) + "T18:30:00Z" })).x.id,
    "mock",
  );
  assert.equal(sent.length, 2);
  assert.equal(sent[1][0], "https://api.buffer.com");
  assert.ok(
    JSON.parse(sent[1][1].body).query.includes(JSON.stringify(input.text)),
  );
});
import { reminders } from "./flows.js";
test("calendar export folds UTF-8, escapes line breaks and uses UTC", () => {
  const data = reminders([
    {
      id: "id",
      channel: "Facebook",
      name: "مراجعة".repeat(20),
      due: new Date("2026-12-15T19:00:00+02:00"),
      text: "Title\r\nEND:VEVENT",
    },
  ]);
  assert.ok(data.includes("DTSTART:20261215T170000Z"));
  assert.ok(data.includes("TRIGGER:-PT15M"));
  assert.ok(data.includes("Title\\nEND:VEVENT"));
  assert.ok(data.split("\r\n").every((x) => Buffer.byteLength(x) <= 75));
});
