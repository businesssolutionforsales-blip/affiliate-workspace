import React, { useState } from "react";
import { Card, use, fmt, Totals, cash, Zero } from "./ui";
import { day, channels } from "./model";
import { metrics, batchDay, outcome } from "./outcomes";
import { csv } from "./manage";
import { Printer, Download } from "lucide-react";
function Sheet({ posts }) {
  const { t, l, notify, commit, db } = use();
  const [date, when] = useState(day()),
    [rows, set] = useState({});
  const count = Object.keys(rows).length;
  function save() {
    try {
      const next = batchDay(db, rows, date);
      if (commit(next)) set({});
    } catch {
      notify(
        t(
          "راجع التاريخ والأرقام. استخدم أعدادًا صحيحة للمشاهدات والنقرات والمبيعات.",
          "Check the date and numbers. Use whole views, clicks and sales.",
        ),
      );
    }
  }
  return (
    <details className="box hideprint">
      <summary>
        {t("تسجيل نتائج يوم كامل دفعة واحدة", "Enter daily results in bulk")}
      </summary>
      <p>
        {t(
          "أدخل أرقام اليوم فقط. الحفظ يعدّل إدخال نفس اليوم والمنشور هنا. العمولات تُحتسب مؤكدة. اترك المبيعات والعمولة فارغتين لو سجلتها من مصدر تاني.",
          "Enter daily increments only. Saving updates this sheet’s entry for the same day and post. Commissions count as approved. Skip sales and commissions already logged elsewhere.",
        )}
      </p>
      <div className="row wrap">
        <input
          type="date"
          max={day()}
          value={date}
          disabled={!!count}
          onChange={(e) => when(e.target.value)}
        />
        <button className="primary" onClick={save} disabled={!count}>
          {t("حفظ الصفوف", "Save rows")} · {count}
        </button>
        <button onClick={() => set({})} disabled={!count}>
          {t("إلغاء التغييرات", "Discard edits")}
        </button>
      </div>
      <div className="resultsTable">
        <table>
          <thead>
            <tr>
              <th>{l("content")}</th>
              {metrics.map((k) => (
                <th key={k}>{l(k)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {posts.map((c) => {
              const r = db.records.find(
                (r) => r.dailyEntry === c.id && r.date === date,
              );
              return (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  {metrics.map((k, i) => (
                    <td key={k}>
                      <input
                        aria-label={l(k) + " · " + c.name}
                        type="number"
                        min="0"
                        step={i < 3 ? 1 : 0.01}
                        placeholder="—"
                        value={rows[c.id]?.[k] ?? r?.[k] ?? ""}
                        onChange={(e) =>
                          set({
                            ...rows,
                            [c.id]: { ...rows[c.id], [k]: e.target.value },
                          })
                        }
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}
export function Report() {
  const { db, t, l, filter, focus, go, modal, mode } = use();
  const runs = filter("plans").filter((r) => r.id === r.run);
  const [start, from] = useState(day(-29)),
    [end, to] = useState(day()),
    [product, pick] = useState(""),
    [channel, via] = useState(""),
    [run, select] = useState(runs.find((r) => r.id === focus)?.id || ""),
    [order, sort] = useState("net");
  const posts = filter("content").filter(
    (c) =>
      (!run || c.run === run) &&
      (!product || product === c.product) &&
      (!channel || channel === c.channel),
  );
  const valid = start && end && end >= start;
  const report = valid && outcome(db, posts, start, end);
  const keys = [
    "views",
    "clicks",
    "ctr",
    "sales",
    "cvr",
    "revenue",
    "cost",
    "net",
    "epc",
    "roi",
  ];
  const sorted = valid
    ? [...report.rows].sort(
        (a, b) =>
          Number(!!b.count) - Number(!!a.count) ||
          (b[order] ?? -Infinity) - (a[order] ?? -Infinity),
      )
    : [];
  const measured = sorted.filter((r) => r.count);
  const best = measured
      .filter((r) => r.net > 0)
      .sort((a, b) => b.net - a.net)[0],
    loss = measured.filter((r) => r.net < 0).sort((a, b) => a.net - b.net)[0];
  const title =
    [
      runs.find((r) => r.id === run)?.name,
      filter("products").find((r) => r.id === product)?.name,
      channel,
    ]
      .filter(Boolean)
      .join(" · ") || t("كل المنشورات", "All posts");
  return (
    <div className="stack printarea">
      <Card
        cls="hideprint"
        title={t("نطاق التحليل", "Report scope")}
        extra={
          <button onClick={() => modal({ kind: "import" })}>
            {t("استيراد CSV", "Import CSV")}
          </button>
        }
      >
        <div className="toolfields">
          <label>
            {t("الحملة", "Campaign")}
            <select
              value={run}
              onChange={(e) => {
                select(e.target.value);
                pick("");
                via("");
              }}
            >
              <option value="">{t("كل الحملات", "All campaigns")}</option>
              {runs.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {l("product")}
            <select value={product} onChange={(e) => pick(e.target.value)}>
              <option value="">{t("الكل", "All")}</option>
              {filter("products").map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {l("channel")}
            <select value={channel} onChange={(e) => via(e.target.value)}>
              <option value="">{t("الكل", "All")}</option>
              {channels.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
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
        <div className="row wrap">
          {[7, 30, 90].map((n) => (
            <button
              key={n}
              onClick={() => {
                from(day(1 - n));
                to(day());
              }}
            >
              {n} {t("يوم", "days")}
            </button>
          ))}
        </div>
      </Card>
      {!valid ? (
        <Zero>{t("راجع تاريخ البداية والنهاية", "Check your dates")}</Zero>
      ) : !posts.length ? (
        <Zero
          action={
            <button onClick={() => go("launch")}>
              {t("تجهيز حملة", "Build campaign")}
            </button>
          }
        >
          {t("لا توجد منشورات ضمن الاختيار", "No posts in scope")}
        </Zero>
      ) : (
        <>
          <Sheet key={JSON.stringify([product, run, channel])} posts={posts} />
          <Card
            title={(mode === "demo" ? t("تجربة · ", "Demo · ") : "") + title}
            extra={
              <div className="row wrap hideprint">
                <button
                  onClick={() =>
                    csv(
                      "post-results-" + start + "-" + end,
                      sorted.map((r) => ({ start, end, ...r })),
                    )
                  }
                >
                  <Download size={15} />
                  CSV
                </button>
                <button onClick={() => window.print()}>
                  <Printer size={15} />
                  PDF
                </button>
              </div>
            }
          >
            <p className="row wrap">
              <bdi dir="ltr">
                {start} — {end}
              </bdi>
              <span>{t("منشورات لها نتائج", "Posts with data")}</span>
              <bdi dir="ltr">
                {measured.length} / {posts.length}
              </bdi>
            </p>
            <div className="reportStats">
              {["net", "revenue", "cost", "sales"].map((k) => (
                <div key={k}>
                  <small>{l(k)}</small>
                  <strong dir="ltr">{fmt(k, report.current[k])}</strong>
                  <small>
                    {t("الفرق", "Change")}{" "}
                    <bdi dir="ltr">
                      {report.current[k] > report.previous[k] ? "+" : ""}
                      {fmt(k, report.current[k] - report.previous[k])}
                    </bdi>
                  </small>
                </div>
              ))}
            </div>
            <p>
              {t("المقارنة مع الفترة السابقة", "Compared to")}{" "}
              <bdi>
                {report.prior} — {day(-1, start + "T12:00")}
              </bdi>
              .{" "}
              {t(
                "يشمل السجلات المرتبطة بالمنشورات فقط. المصروفات العامة غير المربوطة لا تدخل في الصافي.",
                "Post-linked records only. Unassigned costs are excluded from net.",
              )}
            </p>
            <Totals data={report.current} keys="views clicks ctr cvr epc roi" />
          </Card>
          {(best || loss) && (
            <div className="cards">
              {[best, loss].map(
                (r, i) =>
                  r && (
                    <Card
                      key={i}
                      title={
                        i
                          ? t("أعلى خسارة", "Largest loss")
                          : t("أعلى صافي ربح", "Highest net")
                      }
                      extra={<bdi>{cash(r.net)}</bdi>}
                    >
                      <b dir="auto">{r.name}</b>
                      <p>
                        {i
                          ? t(
                              "راجع التكلفة والعمولات المعلّقة قبل تعديل الميزانية.",
                              "Review costs and pending payouts before changing spend.",
                            )
                          : t(
                              "جرّب نفس الزاوية بهوك مختلف وقارن النتيجة.",
                              "Test the angle with a different hook.",
                            )}
                      </p>
                      <button
                        className="hideprint"
                        onClick={() =>
                          go(
                            i ? "doctor" : "slides",
                            db.content.find((x) => x.id === r.id)?.product,
                          )
                        }
                      >
                        {i
                          ? t("التشخيص", "Diagnostics")
                          : t("تصميم كاروسيل", "Create carousel")}
                      </button>
                    </Card>
                  ),
              )}
            </div>
          )}
          <Card
            title={t("تفاصيل المنشورات", "Post breakdown")}
            extra={
              <select
                className="hideprint"
                aria-label={t("ترتيب", "Rank by")}
                value={order}
                onChange={(e) => sort(e.target.value)}
              >
                {keys.map((k) => (
                  <option key={k} value={k}>
                    {l(k)}
                  </option>
                ))}
              </select>
            }
          >
            <div className="resultsTable">
              <table>
                <thead>
                  <tr>
                    <th>{l("content")}</th>
                    {keys.map((k) => (
                      <th key={k}>{l(k)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <bdi>{r.name}</bdi>
                        <br />
                        <small>
                          {r.channel} ·{" "}
                          {r.count || t("لم تُسجّل نتائج", "No records")}
                        </small>
                      </td>
                      {keys.map((k) => (
                        <td dir="ltr" key={k}>
                          {r.count ? fmt(k, r[k]) : "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
