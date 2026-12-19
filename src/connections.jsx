import { pack } from "./landing";
import React, { useState, useRef } from "react";
import { use, Card, Zero, cash } from "./ui";
import { track, day, stats } from "./model";
import { csv, copy, download } from "./manage";
import { reconcile, mergeRecords, secure, reminders } from "./flows";
import { Clipboard, Download, Send } from "lucide-react";
async function request(key, action, body = {}) {
  const res = await fetch("/api/integrations", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + key.trim(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ action, ...body }),
  });
  if (!res.ok) throw Error();
  return res.json();
}
export function Sync() {
  const { db, t, commit, go, modal, l, mode } = use();
  const [key, token] = useState(""),
    [publisher, set] = useState(""),
    [start, from] = useState(day(-6)),
    [end, to] = useState(day()),
    [rows, show] = useState(null),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const diff = rows && reconcile(db, publisher, rows),
    list = diff && [...diff.new, ...diff.changed];
  async function pull() {
    wait(true);
    fail("");
    show(null);
    try {
      const data = await request(key, "awin", { publisher, start, end });
      show(data.rows);
    } catch {
      fail(
        t(
          "تعذر استرجاع المعاملات. تأكد من الصلاحيات والرقم أو قلّل الفترة.",
          "No response. Check publisher ID and permissions or shorten the period.",
        ),
      );
    } finally {
      wait(false);
      token("");
    }
  }
  return (
    <>
      <Card
        title={t("مطابقة معاملات Awin", "Reconcile Awin transactions")}
        extra={
          <button onClick={() => modal({ kind: "import" })}>
            {t("استيراد ملف CSV", "Import CSV")}
          </button>
        }
      >
        <p>
          {t(
            "قراءة فقط من Awin عبر خادم التطبيق. المفتاح لا يُحفظ. طابق معاملات الدولار عبر clickref في كل مشاريع المساحة الحالية. اختر تواريخ البيع بتوقيت UTC بحد أقصى ٣١ يومًا. كرر نفس الفترة لتحديث حالات الدفع.",
            "Read-only Awin request through the app server. Token not saved. Matches USD transactions by clickref across all projects in this workspace. Select up to 31 UTC transaction days. Repeat a period to update payments.",
          )}
        </p>
        <fieldset
          disabled={busy}
          onChange={() => {
            show(null);
            fail("");
          }}
        >
          <div className="toolfields">
            <label>
              Publisher ID
              <input
                dir="ltr"
                value={publisher}
                onChange={(e) => set(e.target.value.trim())}
              />
            </label>
            <label>
              Awin API token
              <input
                autoComplete="off"
                type="password"
                value={key}
                onChange={(e) => token(e.target.value)}
              />
            </label>
            <label>
              {t("من", "From")}
              <input
                type="date"
                value={start}
                onChange={(e) => from(e.target.value)}
              />
            </label>
            <label>
              {t("إلى", "To")}
              <input
                type="date"
                value={end}
                onChange={(e) => to(e.target.value)}
              />
            </label>
          </div>
          <button
            className="primary"
            disabled={
              !/^\d+$/.test(publisher) ||
              !key.trim() ||
              !start ||
              !end ||
              start > end ||
              Date.parse(end) - Date.parse(start) > 30 * 86400000
            }
            onClick={pull}
          >
            {busy
              ? t("جارٍ الاسترجاع…", "Fetching…")
              : t("جلب ومراجعة", "Fetch and review")}
          </button>
        </fieldset>
        {error && <p role="alert">{error}</p>}
      </Card>
      {diff && (
        <Card title={t("معاينة المطابقة", "Review matches")}>
          <div className="row wrap">
            {[
              ["new", "جديد", "New"],
              ["changed", "تحديث", "Changed"],
              ["same", "بلا تغيير", "Unchanged"],
              ["skipped", "مستبعد", "Excluded"],
            ].map(([k, a, b]) => (
              <b key={k}>
                {t(a, b)} · {diff[k].length}
              </b>
            ))}
          </div>
          <p>
            {t(
              "لا تستورد نفس العمليات يدويًا. المطابقة تستخدم رقم العملية في Awin فقط. تُحسب المبيعات للعمليات من نوع Sale.",
              "Avoid manually importing these transactions. Deduplication uses the Awin transaction ID only. Sales count Sale events only.",
            )}
          </p>
          <div className="reviewlist">
            {list.map((r) => (
              <div key={r.id} className="slot">
                <span>
                  {r.name} · {r.date}
                </span>
                <span>{db.links.find((x) => x.id === r.link)?.name}</span>
                <b>
                  {cash(r.amount)} · {l(r.status)}
                </b>
              </div>
            ))}
          </div>
          {!!diff.skipped.length && (
            <details>
              <summary>{t("أسباب الاستبعاد", "Excluded rows")}</summary>
              <div className="reviewlist">
                {diff.skipped.map((r, i) => (
                  <p key={i}>
                    #{r.id} · {r.sub} · {r.currency} ·{" "}
                    {
                      {
                        currency: t("عملة أخرى", "Other currency"),
                        format: t(
                          "بيانات ناقصة أو غير صالحة",
                          "Incomplete or invalid data",
                        ),
                        match: t(
                          "لم يتم العثور على رابط وحيد مطابق",
                          "No unique matching link",
                        ),
                        duplicate: t("مكرر", "Duplicate"),
                      }[r.why]
                    }
                  </p>
                ))}
              </div>
            </details>
          )}
          <button
            disabled={!list.length}
            className="primary"
            onClick={() => {
              if (commit(mergeRecords(db, diff))) show(null);
            }}
          >
            {t("حفظ العمليات المطابقة", "Apply matches")}
          </button>{" "}
          <button onClick={() => go("records")}>
            {t("السجل المالي", "Finance")}
          </button>
        </Card>
      )}
    </>
  );
}
export function Queue() {
  const ctx = use(),
    { filter, focus, go, t, db } = ctx;
  const runs = filter("plans").filter((x) => x.run === x.id);
  const [id, pick] = useState(
    runs.find((x) => x.id === focus)?.id || runs[0]?.id,
  );
  const run = runs.find((x) => x.id === id) || runs[0];
  if (!run)
    return (
      <Zero
        action={
          <button className="primary" onClick={() => go("launch")}>
            {t("تجهيز حملة", "Build campaign")}
          </button>
        }
      >
        {t(
          "هنا هتلاقي الحملات اللي جهزتها للنشر.",
          "Your new campaigns will appear here.",
        )}
      </Zero>
    );
  return (
    <>
      <div className="row wrap spread">
        <select
          aria-label={t("الحملة", "Campaign")}
          value={run.id}
          onChange={(e) => pick(e.target.value)}
        >
          {runs.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <button onClick={() => go("pages", run.product)}>
          {t("صفحة المنتج", "Build page")}
        </button>
        <button onClick={() => go("slides", run.product)}>
          {t("كاروسيل", "Carousel")}
        </button>
        <button onClick={() => go("report", run.id)}>
          {t("تقرير الحملة", "Campaign report")}
        </button>
        <button onClick={() => go("launch", run.product)}>
          {t("حملة جديدة", "New campaign")}
        </button>
      </div>
      <Batch key={run.id} run={run} />
    </>
  );
}
function Batch({ run }) {
  const ctx = use(),
    { db, go, t, edit, commit, mode, notify } = ctx;
  const rows = db.content
    .filter((x) => x.run === run.id)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((c) => {
      const link = db.links.find((l) => l.content === c.id && l.run === run.id);
      const time = c.time || "18:00",
        design = db.assets.find(
          (a) =>
            a.id === c.landingId &&
            a.project === c.project &&
            a.builder === "pages",
        ),
        stale =
          c.landingId &&
          (!design ||
            !link ||
            track(link) !== c.bridgeTarget ||
            design.design !== c.bridgeDesign ||
            !c.bridgeUrl?.startsWith(location.origin + "/p.html#")),
        url = stale ? "" : c.bridgeUrl || (link && track(link));
      return {
        ...c,
        stale,
        design,
        time,
        url,
        linkRow: link,
        valid: !!(
          link &&
          secure(url) &&
          c.notes?.trim() &&
          (!link.expiry || link.expiry >= c.date) &&
          c.product === link.product
        ),
        text: c.notes + "\n" + (url || ""),
        due: new Date(c.date + "T" + time),
        s: stats(db.records.filter((r) => r.content === c.id)),
      };
    });
  const [key, token] = useState(""),
    [orgs, setOrgs] = useState([]),
    [org, choose] = useState(""),
    [channels, setChannels] = useState([]),
    [channel, select] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [media, images] = useState({}),
    [board, pin] = useState(""),
    [refresh, update] = useState(0);
  const lock = useRef(false);
  const target = channels.find((c) => c.id === channel),
    fb = run.channel === "Facebook",
    pinterest = run.channel === "Pinterest",
    ig = run.channel === "Instagram";
  const receipt = (c) => "affios.buffer." + mode + "." + c.id;
  const sent = (c) => localStorage.getItem(receipt(c)) || c.bufferId;
  const available = rows.filter(
    (c) => !sent(c) && !["published", "analysis"].includes(c.stage),
  );
  const canExport =
    available.length &&
    available.every(
      (c) =>
        c.valid &&
        c.channel === run.channel &&
        c.due > Date.now() &&
        (!(ig || pinterest) || secure(media[c.id])),
    ) &&
    (!pinterest || board.trim());
  const money = stats(
    db.records.filter((r) => rows.some((c) => c.id === r.content)),
  );
  async function runAction(action, params = {}) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    fail("");
    try {
      const res = await request(key, action, params);
      if (action === "orgs") setOrgs(res.rows);
      if (action === "channels")
        setChannels(
          res.rows.filter((c) => c.service.toLowerCase() === "facebook"),
        );
      if (
        !res.rows.length ||
        (action === "channels" &&
          !res.rows.some((c) => c.service.toLowerCase() === "facebook"))
      )
        fail(t("لا توجد نتائج متوافقة.", "No compatible results."));
    } catch {
      fail(
        t(
          "تعذر الاتصال بـ Buffer. راجع المفتاح والصلاحيات.",
          "Could not connect to Buffer. Check permissions and key.",
        ),
      );
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  async function schedule(c) {
    if (
      lock.current ||
      !target ||
      sent(c) ||
      !c.valid ||
      !fb ||
      c.channel !== "Facebook" ||
      mode !== "personal" ||
      target.isQueuePaused
    )
      return;
    if (
      !confirm(
        t(
          "جدولة نشر تلقائي فعلي عبر Buffer على ",
          "Schedule a real automatic post via Buffer on ",
        ) +
          (target.displayName || target.name) +
          " · " +
          c.due.toLocaleString() +
          "\n\n" +
          c.text,
      )
    )
      return;
    lock.current = true;
    wait(true);
    fail("");
    const k = receipt(c);
    try {
      if (sent(c)) return;
      localStorage.setItem(k, "check");
      const r = await request(key, "schedule", {
        text: c.text,
        dueAt: c.due.toISOString(),
        channel,
      });
      if (!r.id) throw Error();
      localStorage.setItem(k, r.id);
      if (
        !commit({
          ...db,
          content: db.content.map((x) =>
            x.id === c.id ? { ...x, stage: "scheduled", bufferId: r.id } : x,
          ),
        })
      )
        fail(
          t(
            "تمت الجدولة. راجع Buffer قبل أي إعادة إرسال.",
            "Scheduled. Verify Buffer before resending.",
          ),
        );
    } catch {
      fail(
        t(
          "لم تتأكد الجدولة. افحص قائمة Buffer قبل إعادة المحاولة.",
          "Unconfirmed. Check Buffer before retrying.",
        ),
      );
    } finally {
      lock.current = false;
      wait(false);
      update((x) => x + 1);
    }
  }
  return (
    <>
      <Card
        title={t("حصيلة الحملة", "Campaign results")}
        extra={
          <button onClick={() => go("sync")}>
            {t("مزامنة العمولات", "Sync commissions")}
          </button>
        }
      >
        <div className="row wrap spread">
          {[
            ["النقرات", "Clicks", money.clicks],
            ["المبيعات", "Sales", money.sales],
            ["العمولات", "Commissions", cash(money.revenue)],
            ["صافي الربح", "Net", cash(money.net)],
          ].map(([a, b, v]) => (
            <span key={b}>
              {t(a, b)}　<strong>{v}</strong>
            </span>
          ))}
        </div>
      </Card>
      <CampaignPages
        posts={rows}
        run={run}
        key={JSON.stringify(rows.map((r) => [r.id, r.url, r.valid]))}
      />
      <Card
        title={t("تجهيز النشر", "Prepare for publishing")}
        extra={
          <small>
            {run.channel} · {Intl.DateTimeFormat().resolvedOptions().timeZone}
          </small>
        }
      >
        <p>
          {t(
            "راجع النص والإفصاح والرابط قبل النشر. الوقت حسب جهازك. استورد ملف ICS في تقويمك لإضافة النصوص والروابط مع تذكير قبل الموعد بـ١٥ دقيقة. التصدير لا ينشر شيئًا. التعديلات المحلية أو التراجع لا تغيّر منشورًا تمت جدولته خارجيًا.",
            "Check copy, disclosure and URL before scheduling. Times use your device clock. Import the ICS file into your calendar for copy, links and a 15-minute reminder. Exports never publish. Local edits and undo cannot change an external schedule.",
          )}
        </p>
        <div className="row wrap">
          {pinterest && (
            <input
              placeholder="Pinterest board"
              value={board}
              onChange={(e) => pin(e.target.value)}
            />
          )}
          {fb || pinterest || ig ? (
            <button
              disabled={!canExport || busy}
              onClick={() =>
                csv(
                  "buffer-" + run.channel,
                  available.map((c) => ({
                    Text: c.text,
                    "Image URL": media[c.id] || "",
                    Tags: "",
                    "Posting Time": c.date + " " + c.time,
                    ...(pinterest ? { "Board Name": board } : {}),
                  })),
                )
              }
            >
              <Download size={16} />
              Buffer CSV · {available.length}
            </button>
          ) : null}
          <button
            onClick={() =>
              csv(
                "campaign",
                rows.map((c) => ({
                  date: c.date,
                  time: c.time,
                  channel: c.channel,
                  caption: c.notes,
                  url: c.url,
                  sub: c.linkRow?.sub,
                  net: c.s.net,
                })),
              )
            }
            disabled={!rows.length}
          >
            CSV · {t("الحملة", "Campaign")}
          </button>
          <button
            disabled={!available.some((c) => c.valid && c.due > Date.now())}
            onClick={() =>
              download(
                "campaign.ics",
                reminders(
                  available.filter((c) => c.valid && c.due > Date.now()),
                ),
                "text/calendar;charset=utf-8",
              )
            }
          >
            <Download size={15} />
            {t("تذكيرات قبل النشر", "Posting reminders")} · ICS
          </button>
          <button onClick={() => go("calendar")}>
            {t("التقويم", "Calendar")}
          </button>
        </div>
        {(fb || ig || pinterest) && (
          <p>
            {t(
              "ملف Buffer للمسودات القادمة بروابط صالحة. طابق توقيت القناة مع جهازك. أضف رابط صورة لكل منشور إنستجرام أو بنترست واسم اللوحة لبنترست.",
              "Buffer CSV covers upcoming drafts with valid links. Match your channel timezone. Add an image URL per Instagram or Pinterest post and a board for Pinterest.",
            )}
          </p>
        )}
        {fb && (
          <details>
            <summary>
              {t(
                "جدولة منشورات فيسبوك النصية مباشرة عبر Buffer",
                "Schedule Facebook text posts directly with Buffer",
              )}
            </summary>
            {mode === "demo" ? (
              <p>
                {t(
                  "الجدولة الفعلية متاحة في مساحتك الشخصية فقط.",
                  "Live scheduling is limited to personal workspaces.",
                )}
              </p>
            ) : (
              <>
                <p>
                  {t(
                    "المفتاح يمر عبر خادم التطبيق ولا يُحفظ. اختر صفحة فيسبوك، ثم أكّد النص ووقت كل منشور.",
                    "Key passes through the app server and is never saved. Choose a Facebook page and confirm each post and time.",
                  )}
                </p>
                <fieldset disabled={busy} className="row wrap">
                  <input
                    type="password"
                    autoComplete="off"
                    placeholder="Buffer API key"
                    value={key}
                    onChange={(e) => {
                      token(e.target.value);
                      setOrgs([]);
                      choose("");
                      setChannels([]);
                      select("");
                    }}
                  />
                  <button
                    disabled={!key.trim()}
                    onClick={() => runAction("orgs")}
                  >
                    {t("اتصال", "Connect")}
                  </button>
                  {!!orgs.length && (
                    <select
                      value={org}
                      onChange={(e) => {
                        choose(e.target.value);
                        select("");
                        setChannels([]);
                        if (e.target.value)
                          runAction("channels", { org: e.target.value });
                      }}
                    >
                      <option value="">{t("المؤسسة", "Organization")}</option>
                      {orgs.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                    </select>
                  )}
                  {!!channels.length && (
                    <select
                      value={channel}
                      onChange={(e) => select(e.target.value)}
                    >
                      <option value="">{t("الصفحة", "Page")}</option>
                      {channels.map((c) => (
                        <option
                          key={c.id}
                          disabled={c.isQueuePaused}
                          value={c.id}
                        >
                          {c.displayName || c.name}
                        </option>
                      ))}
                    </select>
                  )}
                </fieldset>
              </>
            )}
          </details>
        )}
        {error && <p role="alert">{error}</p>}
      </Card>
      <div className="cards">
        {rows.map((c) => (
          <Card
            cls="offerhit"
            key={c.id}
            title={c.angle || c.name}
            extra={
              <small dir="ltr">
                {c.date} · {c.time}
              </small>
            }
          >
            <p dir="auto" style={{ whiteSpace: "pre-line" }}>
              {c.notes}
            </p>
            {c.landingId && (
              <div className="row wrap">
                {c.design && (
                  <button onClick={() => go("pages", c.landingId)}>
                    {t("تعديل الصفحة", "Edit landing page")}
                  </button>
                )}
                {c.stale && (
                  <>
                    <small>
                      {t(
                        "تغيّر التصميم أو الرابط. حدّث نسخة النشر بالرابط الحالي.",
                        "Design or link changed. Refresh the snapshot with the current URL.",
                      )}
                    </small>
                    {c.design && c.linkRow && (
                      <button
                        onClick={async () => {
                          try {
                            const data = JSON.parse(c.design.design),
                              bridgeTarget = track(c.linkRow);
                            if (
                              data.kind !== "product" ||
                              data.offers[0].id !== c.product
                            )
                              throw Error();
                            const bridgeUrl =
                              location.origin +
                              "/p.html#" +
                              (await pack({
                                ...data,
                                offers: [
                                  { ...data.offers[0], url: bridgeTarget },
                                ],
                              }));
                            commit({
                              ...db,
                              content: db.content.map((x) =>
                                x.id === c.id
                                  ? {
                                      ...x,
                                      bridgeUrl,
                                      bridgeTarget,
                                      bridgeDesign: c.design.design,
                                    }
                                  : x,
                              ),
                            });
                          } catch {
                            notify(
                              t(
                                "راجع تصميم صفحة المنتج ورابطه",
                                "Check the product page and link",
                              ),
                            );
                          }
                        }}
                      >
                        {t("تحديث نسخة النشر", "Refresh snapshot")}
                      </button>
                    )}
                    <button
                      onClick={() =>
                        commit({
                          ...db,
                          content: db.content.map((x) =>
                            x.id === c.id
                              ? {
                                  ...x,
                                  bridgeUrl: "",
                                  landingId: "",
                                  bridgeDesign: "",
                                  bridgeTarget: "",
                                }
                              : x,
                          ),
                        })
                      }
                    >
                      {t("استخدام الرابط المباشر", "Switch to direct link")}
                    </button>
                  </>
                )}
              </div>
            )}
            {c.slidesId && (
              <button onClick={() => go("slides", c.slidesId)}>
                {t("فتح الكاروسيل", "Open carousel")}
              </button>
            )}
            {c.shoot && (
              <button onClick={() => go("ugc", c.id)}>
                {t("خطة التصوير", "Shot list")}
              </button>
            )}
            <small dir="ltr">{c.url}</small>
            {!c.valid && (
              <p role="alert">
                {t(
                  "راجع النص وتطابق المنتج وصلاحية الرابط.",
                  "Check copy, product and link validity.",
                )}
              </p>
            )}
            {(ig || pinterest) && (
              <input
                dir="ltr"
                placeholder="https://…/image.jpg"
                value={media[c.id] || ""}
                onChange={(e) => images({ ...media, [c.id]: e.target.value })}
              />
            )}
            <small>
              {c.s.clicks} {t("نقرة", "clicks")} · {cash(c.s.net)}{" "}
              {t("صافي", "net")}
            </small>
            <div className="row wrap">
              <button disabled={!c.valid} onClick={() => copy(c.text, ctx)}>
                <Clipboard size={15} />
                {t("نسخ", "Copy")}
              </button>
              <button
                onClick={() =>
                  edit(
                    "content",
                    db.content.find((r) => r.id === c.id),
                  )
                }
              >
                {t("النص", "Copy editor")}
              </button>
              {c.linkRow && (
                <button onClick={() => edit("links", c.linkRow)}>
                  {t("الرابط", "Link")}
                </button>
              )}
              {sent(c) === "check" ? (
                <button
                  onClick={() => {
                    if (
                      !busy &&
                      confirm(
                        t(
                          "هل تحققت من عدم وجود المنشور في Buffer؟",
                          "Verified the post is absent from Buffer?",
                        ),
                      )
                    ) {
                      localStorage.removeItem(receipt(c));
                      update(refresh + 1);
                    }
                  }}
                >
                  {t("تحقق قبل إعادة المحاولة", "Verify before retry")}
                </button>
              ) : sent(c) ? (
                <small>Buffer ✓ {sent(c)}</small>
              ) : (
                target &&
                available.includes(c) && (
                  <button
                    className="primary"
                    disabled={
                      !c.valid ||
                      busy ||
                      c.due.getTime() <= Date.now() + 60000 ||
                      c.channel !== "Facebook"
                    }
                    onClick={() => schedule(c)}
                  >
                    <Send size={14} />
                    {t("تأكيد الجدولة", "Confirm schedule")}
                  </button>
                )
              )}
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

function CampaignPages({ run, posts }) {
  const ctx = use(),
    { db, t, go, notify } = ctx;
  const designs = db.assets
    .filter((a) => a.builder === "pages" && a.project === run.project)
    .flatMap((a) => {
      try {
        const v = JSON.parse(a.design);
        if (v.kind === "product" && v.offers[0].id === run.product)
          return [{ ...a, data: v }];
      } catch {}
      return [];
    });
  const [id, pick] = useState(""),
    [out, show] = useState([]),
    [busy, wait] = useState(false);
  const template = designs.find((d) => d.id === id);
  const valid = posts.filter((x) => x.valid && x.product === run.product);
  async function generate() {
    wait(true);
    show([]);
    try {
      const links = await Promise.all(
        valid.map(async (post) => {
          const data = template.data;
          const hash = await pack({
            ...data,
            offers: [{ ...data.offers[0], url: track(post.linkRow) }],
          });
          return {
            name: post.name,
            date: post.date,
            sub: post.linkRow.sub || "",
            url: location.origin + "/p.html#" + hash,
          };
        }),
      );
      show(links);
    } catch {
      notify(
        t(
          "راجع اكتمال بيانات صفحة المنتج والروابط.",
          "Complete the product page and verify links.",
        ),
      );
    } finally {
      wait(false);
    }
  }
  return (
    <Card
      title={t("تخصيص صفحة لكل منشور", "Personalize a page for each post")}
      extra={
        <button onClick={() => go("pages", run.product)}>
          {t("تصميم صفحة", "Design page")}
        </button>
      }
    >
      <p>
        {t(
          "احفظ تصميم «منتج واحد» لهذا المنتج. بنستخدم نسخة من التصميم ونغيّر رابط الزر حسب رابط كل منشور صالح، مع الاحتفاظ بمعرّف التتبع إن وجد. الروابط ثابتة. اختبرها بعد النشر لأن بعض المنصات تحذف الجزء بعد #.",
          "Save a single-product design for this offer. Each page uses the matching post link and any tracking ID. Links are snapshots. Check that your platform preserves the fragment after #.",
        )}
      </p>
      {!!designs.length && (
        <div className="row wrap">
          <select
            aria-label={t("تصميم الصفحة", "Page design")}
            value={id}
            onChange={(e) => {
              pick(e.target.value);
              show([]);
            }}
            disabled={busy}
          >
            <option value="">{t("اختر التصميم", "Select design")}</option>
            {designs.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
          <button
            disabled={!template || busy || !valid.length}
            onClick={generate}
          >
            {t("تجهيز الروابط", "Prepare links")} · {valid.length}
          </button>
          {!!out.length && (
            <button onClick={() => csv("post-pages", out)}>
              <Download size={15} />
              CSV
            </button>
          )}
        </div>
      )}
      {!!out.length && (
        <>
          <p>
            {t("روابط مختلفة", "Distinct URLs")} ·{" "}
            {new Set(out.map((x) => x.url)).size} / {out.length}
          </p>
          {out.map((o, i) => (
            <div className="slot" key={i}>
              <span className="grow">{o.name}</span>
              <small>{o.sub || o.date}</small>
              <a className="btn" href={o.url} target="_blank" rel="noreferrer">
                {t("فتح", "Open")} ↗
              </a>
              <button onClick={() => copy(o.url, ctx)}>
                {t("نسخ الرابط", "Copy link")}
              </button>
            </div>
          ))}
        </>
      )}
    </Card>
  );
}
