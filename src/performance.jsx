import React, { useState } from "react";
import { use, Card, Totals, Zero, cash, num, fmt } from "./ui";
import {
  compare,
  scaling,
  attributed,
  daily,
  datedTasks,
  estimateImpact,
} from "./engine";
import { day, stats, group, uid } from "./model";
import { csv } from "./manage";
import { Plus, Download, ArrowUpRight } from "lucide-react";
export function Scale() {
  const { l, t, filter, rows, edit } = use();
  const base = {
    posts: 10,
    reach: 10000,
    ctr: 1,
    cvr: 2,
    fee: 50,
    refund: 0,
    cpc: 0.25,
    unit: 15,
    fixed: 50,
  };
  const [v, set] = useState(base),
    [plans, save] = useState([]),
    [name, label] = useState(""),
    [id, pick] = useState("");
  const result = scaling(v),
    p = filter("products").find((p) => p.id === id);
  const keys = [
    "posts",
    "reach",
    "ctr",
    "cvr",
    "fee",
    "refund",
    "cpc",
    "unit",
    "fixed",
  ];
  const outcomes = [
    "sales",
    "revenue",
    "cost",
    "net",
    "roi",
    "epc",
    "limit",
    "breakSales",
    "breakeven",
  ];
  const all = [
    ...plans,
    { name: name || t("الحالي", "Current"), ...v, ...result },
  ];
  const top = all.reduce((a, b) => (a.net > b.net ? a : b));
  function load(value) {
    pick(value);
    const selected = filter("products").find((x) => x.id === value);
    if (!selected) return set(base);
    let r = rows.filter((r) => r.product === value),
      s = stats(r),
      posts = new Set(r.map((x) => x.content).filter(Boolean)).size || 1;
    set({
      ...base,
      fee: selected.fee,
      posts,
      reach: Math.round(s.views / posts),
      ctr: s.ctr ?? 0,
      cvr: s.cvr ?? selected.cvr,
      fixed: s.cost,
      unit: 0,
      cpc: 0,
    });
  }
  return (
    <>
      <div className="two equal">
        <Card title={t("نموذج التكلفة والحجم", "Cost and volume model")}>
          <select value={id} onChange={(e) => load(e.target.value)}>
            <option value="">
              {t("مثال قابل للتعديل", "Editable example")}
            </option>
            {filter("products").map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <p>
            {p
              ? t(
                  "حمّلنا التكاليف المسجلة كبند ثابت. قسّمها قبل رفع حجم الإنتاج.",
                  "Logged costs start as fixed. Allocate them before scaling.",
                )
              : t(
                  "عدّل الافتراضات وثبّت خط الأساس ثم غيّر عاملًا لتقدير أثره.",
                  "Pin a baseline and change one input to measure its impact.",
                )}
          </p>
          <div className="fields">
            {keys.map((k) => (
              <label key={k}>
                {l(k)}
                <input
                  type="number"
                  step="any"
                  min={0}
                  value={v[k]}
                  onChange={(e) =>
                    set({
                      ...v,
                      [k]:
                        e.target.value === ""
                          ? ""
                          : Math.max(
                              0,
                              Math.min(
                                ["ctr", "cvr", "refund"].includes(k)
                                  ? 100
                                  : 1e9,
                                +e.target.value,
                              ),
                            ),
                    })
                  }
                />
              </label>
            ))}
          </div>
        </Card>
        <Card title={t("صافي الربح المتوقع", "Projected net profit")}>
          <strong
            className={"heroNumber " + (result.net >= 0 ? "win" : "loss")}
            dir="ltr"
          >
            {cash(result.net)}
          </strong>
          <Totals
            data={result}
            keys="views clicks sales revenue cost roi epc limit"
          />
          <p>
            {result.breakeven === null
              ? t(
                  "هامش كل منشور غير موجب. زيادة عدد المنشورات وحدها لن تحقق ربحًا.",
                  "Non-positive contribution per post. Volume alone cannot turn this profitable.",
                )
              : t(
                  "عدد المنشورات اللازمة لتغطية التكاليف الثابتة",
                  "Posts to cover fixed cost",
                ) +
                " · " +
                result.breakeven}
          </p>
          <p>
            {l("breakSales")} · {num(result.breakSales)}
          </p>
          <div className="row wrap">
            <input
              className="grow"
              value={name}
              onChange={(e) => label(e.target.value)}
              placeholder={t("اسم السيناريو", "Scenario name")}
            />
            <button
              className="primary"
              disabled={plans.length >= 5}
              onClick={() => {
                save([
                  ...plans,
                  { ...v, ...result, name: name || "#" + (plans.length + 1) },
                ]);
                label("");
              }}
            >
              {t("تثبيت للمقارنة", "Pin baseline")}
            </button>
          </div>
        </Card>
      </div>
      <Card
        title={t("مقارنة السيناريوهات", "Scenario comparison")}
        extra={<button onClick={() => csv("scenarios", all)}>CSV</button>}
      >
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>{l("name")}</th>
                {outcomes.slice(0, 6).map((k) => (
                  <th key={k}>{l(k)}</th>
                ))}
                <th>Δ</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {all.map((r, i) => (
                <tr key={i}>
                  <td className={top === r ? "win" : ""}>{r.name}</td>
                  {outcomes.slice(0, 6).map((k) => (
                    <td key={k}>
                      <bdi>{fmt(k, r[k])}</bdi>
                    </td>
                  ))}
                  <td dir="ltr">{cash(r.net - all[0].net)}</td>
                  <td>
                    {i < plans.length && (
                      <button
                        onClick={() => save(plans.filter((x, j) => j !== i))}
                      >
                        ×
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          onClick={() =>
            edit("plans", {
              name: t("خطة التوسع", "Scale plan") + " · " + top.name,
              product: p?.id,
              project: p?.project,
              notes: all
                .map(
                  (r) =>
                    r.name +
                    "\n" +
                    [...keys, ...outcomes]
                      .map((k) => l(k) + " " + num(r[k]))
                      .join("\n"),
                )
                .join("\n\n"),
            })
          }
        >
          {t("حفظ المقارنة", "Save comparison")}
        </button>
      </Card>
    </>
  );
}
export function Returns() {
  const { filter, t, rows, edit, l } = use(),
    [sort, order] = useState("net"),
    [min, limit] = useState(0);
  const cols = [
    "views",
    "clicks",
    "sales",
    "revenue",
    "cost",
    "net",
    "hours",
    "hourly",
    "roi",
    "rpm",
    "cpa",
    "epc",
  ];
  const data = filter("content")
    .map((r) => attributed(r, rows))
    .filter(
      (x) =>
        x.views >= min &&
        (x.hours || x.views || x.revenue || x.cost || x.clicks),
    )
    .sort((a, b) => (b[sort] ?? -Infinity) - (a[sort] ?? -Infinity));
  const pool = rows.filter((r) => !r.content),
    first = data.find((r) => r[sort] != null);
  return (
    <>
      <Card
        title={t("أفضل محتوى حسب المؤشر", "Top creative by metric")}
        extra={
          <button
            disabled={!data.length}
            onClick={() => csv("content-roi", data)}
          >
            CSV
          </button>
        }
      >
        <div className="row wrap">
          <select value={sort} onChange={(e) => order(e.target.value)}>
            {cols.map((k) => (
              <option value={k} key={k}>
                {l(k)}
              </option>
            ))}
          </select>
          <label>
            {t("أقل عدد مشاهدات", "Minimum views")}
            <input
              type="number"
              min="0"
              value={min}
              onChange={(e) => limit(+e.target.value)}
            />
          </label>
        </div>
        {first ? (
          <>
            <h2 className="item">
              {first.name} · <bdi className="win">{fmt(sort, first[sort])}</bdi>
            </h2>
            <Totals data={first} keys="net hourly cpa roi" />
            <button
              onClick={() => {
                const r = filter("content").find((x) => x.id === first.id);
                edit("content", {
                  ...r,
                  id: undefined,
                  url: "",
                  date: day(1),
                  name: r.name + " · B",
                  stage: "idea",
                });
              }}
            >
              {t("تجهيز نسخة جديدة", "Draft new variation")}
            </button>
          </>
        ) : (
          <Zero />
        )}
        <p>
          {t(
            "السجلات غير المنسوبة لمحتوى مستبعدة من الترتيب",
            "Unattributed rows excluded",
          )}{" "}
          · {pool.length} · {l("cost")} {cash(stats(pool).cost)} ·{" "}
          {l("revenue")} {cash(stats(pool).revenue)}
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>{l("content")}</th>
                {cols.map((k) => (
                  <th key={k} onClick={() => order(k)}>
                    {l(k)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.name} · {r.channel}
                  </td>
                  {cols.map((k) => (
                    <td key={k} className={k === sort ? "accent" : ""}>
                      <bdi>{fmt(k, r[k])}</bdi>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
export function Experiment() {
  const { t, l, filter, rows, edit } = use(),
    items = filter("content"),
    [a, setA] = useState(items[0]?.id || ""),
    [b, setB] = useState(
      items.find((x, i) => i && x.product === items[0].product)?.id ||
        items[1]?.id ||
        "",
    ),
    [k, set] = useState("cvr");
  const pair = [a, b].map((id) => items.find((r) => r.id === id));
  if (items.length < 2)
    return (
      <Card>
        <p>
          {t("أضف نسختين لبدء المقارنة.", "Create two variations to compare.")}
        </p>
        <button onClick={() => edit("content")}>
          {t("تجهيز نسخة", "Create variation")}
        </button>
      </Card>
    );
  const [x, y] = pair.map((c) => attributed(c, rows)),
    r = compare(x, y, k);
  const matched =
    a !== b &&
    pair[0].product &&
    pair[0].product === pair[1].product &&
    x.channel === y.channel &&
    pair[0].test &&
    pair[0].test === pair[1].test;
  return (
    <Card
      title={t("نتيجة اختبار A/B", "A/B result")}
      extra={
        <select value={k} onChange={(e) => set(e.target.value)}>
          <option value="cvr">{l("cvr")}</option>
          <option value="ctr">{l("ctr")}</option>
        </select>
      }
    >
      <div className="two equal">
        {[x, y].map((z, i) => (
          <div key={i}>
            <label>
              {i ? "B" : "A"}
              <select
                value={z.id}
                onChange={(e) => (i ? setB : setA)(e.target.value)}
              >
                {items.map((o) => (
                  <option value={o.id} key={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </label>
            <p>{[pair[i].test, z.angle, z.hook].filter(Boolean).join(" · ")}</p>
            <Totals data={z} keys={"clicks sales net " + k} />
            <button onClick={() => edit("content", pair[i])}>
              {t("تعديل النسخة", "Edit creative")}
            </button>
          </div>
        ))}
      </div>
      {r && a !== b && (
        <p dir="ltr">
          B − A &nbsp; {num(r.d)} pp &nbsp; · &nbsp; 95% CI [{num(r.lo)},{" "}
          {num(r.hi)}] pp
        </p>
      )}
      <h3>
        {!matched
          ? t(
              "وحّد المنتج والمنصة واسم التجربة واختر نسختين مختلفتين.",
              "Match offer, platform and experiment name across two different variants.",
            )
          : !r
            ? t(
                "تحقق من عدد الأحداث وحجم العينة للنسختين.",
                "Check sample counts for each variant.",
              )
            : r.winner
              ? t(
                  "النسخة المتقدمة في هذا المؤشر ",
                  "Leading variant on this metric ",
                ) + r.winner
              : t(
                  "النتيجة غير حاسمة. اجمع عينة أكبر.",
                  "Inconclusive. Collect a larger sample.",
                )}
      </h3>
      <p>
        {t(
          "فرق بالنقاط المئوية وفاصل ثقة 95% بطريقة نيوكومب. يلزم توزيع عشوائي وعينات مستقلة وحدث واحد كحد أقصى لكل زائر.",
          "Newcombe 95% interval in percentage points. Assumes random assignment, independent observations and at most one success per visitor.",
        )}
      </p>
      <button
        onClick={() =>
          edit("tasks", {
            name:
              t(
                "اختبار جديد بتغيير الهوك فقط",
                "Retest changing only the hook",
              ) +
              " · " +
              (r?.winner === "B" ? y.name : x.name),
            project: pair[0].project,
          })
        }
      >
        {t("تخطيط الاختبار التالي", "Plan the next test")}
      </button>
    </Card>
  );
}
export function Planner() {
  const { t, filter, db, put, commit, edit, go, ar } = use(),
    [minutes, set] = useState(120),
    [date, choose] = useState(day());
  const tasks = filter("tasks"),
    { chosen, due, left } = daily(tasks, minutes, date),
    done = tasks.filter((x) => x.date === date && x.done).length;
  function postpone() {
    const ids = due.filter((x) => !chosen.includes(x)).map((x) => x.id);
    if (
      confirm(
        t(
          "ترحيل المهام خارج الوقت المتاح لليوم التالي؟",
          "Move all unscheduled tasks to the following day?",
        ),
      )
    )
      commit({
        ...db,
        tasks: db.tasks.map((x) =>
          ids.includes(x.id) ? { ...x, date: day(1, date + "T12:00") } : x,
        ),
      });
  }
  return (
    <>
      <Card title={t("كيف تستغل وقتك اليوم؟", "Plan your work block")}>
        <div className="fields">
          <label>
            {t("تاريخ الخطة", "Plan date")}
            <input
              type="date"
              value={date}
              onChange={(e) => choose(e.target.value || day())}
            />
          </label>
          <label>
            {t("الوقت المتاح بالدقائق", "Available minutes")}
            <input
              type="number"
              min={0}
              max={1440}
              value={minutes}
              onChange={(e) =>
                set(Math.min(1440, Math.max(0, +e.target.value)))
              }
            />
          </label>
        </div>
        <div className="row spread">
          <b>
            {done} / {tasks.filter((x) => x.date === date).length} ·{" "}
            {t("مهام اليوم المكتملة", "Tasks complete")}
          </b>
          <small>
            {left} {t("دقيقة متاحة", "min free")}
          </small>
        </div>
        <progress
          max={tasks.filter((x) => x.date === date).length || 1}
          value={done}
        />
        <p>
          {t(
            "الأولوية العالية أولًا ثم الأقدم. نخصص 30 دقيقة عند غياب المدة. تتضمن القائمة المتأخرات.",
            "High priorities first, then oldest. Includes overdue items. Default duration is 30 minutes.",
          )}
        </p>
      </Card>
      {[chosen, due.filter((x) => !chosen.includes(x))].map((list, i) => (
        <Card
          key={i}
          title={
            i
              ? t("خارج الوقت المتاح", "Outside this block")
              : t("خطة التنفيذ", "Work queue")
          }
          extra={
            i ? (
              <button disabled={!list.length} onClick={postpone}>
                {t("ترحيل للغد", "Postpone")}
              </button>
            ) : (
              <button onClick={() => edit("tasks", { date })}>
                <Plus size={15} />
                {t("مهمة", "Task")}
              </button>
            )
          }
        >
          {!list.length && (
            <small>{t("لا توجد مهام هنا", "No tasks here")}</small>
          )}
          {list.map((r) => (
            <div className="item row wrap" key={r.id}>
              <input
                type="checkbox"
                aria-label={t("تم", "Done")}
                checked={false}
                onChange={() => put("tasks", { ...r, done: true })}
              />
              <button className="plain grow" onClick={() => edit("tasks", r)}>
                {(!ar && r.en) || r.name}
              </button>
              <small className={r.priority === "high" ? "accent" : ""}>
                {r.date} · {r.minutes || 30} min
              </small>
            </div>
          ))}
        </Card>
      ))}
      <button onClick={() => go("tasks")}>
        {t("مراجعة كل المهام", "Review all tasks")}
      </button>
    </>
  );
}
export function Insight({ doctor = false }) {
  const { t, rows, previous, db, filter, pid, commit, go, edit, notify } =
      use(),
    [project, setProject] = useState(pid || ""),
    [projectId, choose] = useState(pid || filter("projects")[0]?.id || "");
  const s = stats(rows),
    p = stats(previous),
    impact = estimateImpact(s, p),
    worst = group(rows, "channel").sort((a, b) => a.net - b.net)[0];
  const [values, change] = useState([
      s.views,
      s.views,
      s.clicks,
      s.clicks,
      s.sales,
    ]),
    [custom, customize] = useState(false);
  let v = custom ? values : [s.views, s.clicks, s.sales];
  const names = custom
    ? t(
        ["مشاهدات", "زيارات الحساب", "نقرات الرابط", "زيارات المنتج", "مبيعات"],
        ["Views", "Profile visits", "Link clicks", "Offer visits", "Sales"],
      )
    : t(["مشاهدات", "نقرات", "مبيعات"], ["Views", "Clicks", "Sales"]);
  const invalid = v.some((n, i) => i && +n > +v[i - 1]),
    rates = v.slice(1).map((n, i) => (v[i] ? (n * 100) / v[i] : null)),
    lowest = rates.findIndex(
      (x) => x === Math.min(...rates.filter((x) => x !== null)),
    );
  const reason =
    custom && !invalid && lowest >= 0
      ? t(
          [
            "اختبر تطابق الافتتاحية مع دعوة زيارة الحساب",
            "اختبر وضوح زر الرابط في الحساب",
            "راجع التحويلات وسرعة تحميل صفحة المنتج",
            "راجع تطابق وعد العرض مع سعر المنتج وخطوات الدفع",
          ],
          [
            "Test the profile CTA against the hook",
            "Make the profile link easier to identify",
            "Review redirects and page loading time",
            "Verify the promise, price and checkout flow",
          ],
        )[lowest]
      : s.net < 0
        ? t("خفض تكلفة الزيارات", "Reduce traffic costs")
        : impact.yield < 0
          ? t("تحسين عائد النقرة", "Improve EPC")
          : t("اختبار زيادة الزيارات", "Test additional traffic");
  const list = t(
    [
      "راجع تتبع الزيارات وتطابق التواريخ",
      "افحص المصدر الأقل ربحًا",
      "اختر فرضية واحدة واكتب نسخة بديلة",
      "اختبر الرابط على الموبايل وتأكد من تطابق وعد الإعلان",
      "وزّع الزيارات عشوائيًا بعد تحديد مدة وحجم الاختبار",
      "راجع الطلبات المرفوضة ووقت تأكيد العمولة",
      "قارن صافي الربح لكل نسخة وحدد هل البيانات كافية",
    ],
    [
      "Verify attribution and date alignment",
      "Audit the weakest channel",
      "Write a variant testing one hypothesis",
      "Check mobile destination and message match",
      "Set a sample size and allocate traffic randomly",
      "Review reversals and approval delay",
      "Compare variant profit and assess sample adequacy",
    ],
  );
  list[1] += " · " + (worst?.id || "—");
  list[2] += " · " + reason;
  if (doctor && !invalid && lowest >= 0)
    list[0] += " · " + names[lowest] + " / " + names[lowest + 1];
  function add() {
    if (!projectId) return edit("projects");
    const fresh = datedTasks(list, projectId, reason).filter(
      (x) =>
        !db.tasks.some(
          (r) =>
            r.project === x.project && x.date === r.date && x.name === r.name,
        ),
    );
    if (!fresh.length)
      return notify(t("تمت إضافة الخطة مسبقًا", "Plan already added"));
    if (commit({ ...db, tasks: [...fresh, ...db.tasks] })) go("daily");
  }
  return (
    <Card
      title={
        doctor
          ? t("تشخيص رحلة الشراء", "Journey audit")
          : t("قراءة محلية للأرباح", "Local profit analysis")
      }
      extra={
        doctor ? (
          <button onClick={() => customize(!custom)}>
            {custom
              ? t("بيانات السجل", "Use ledger")
              : t("إدخال خمس مراحل", "Enter five stages")}
          </button>
        ) : null
      }
    >
      {doctor ? (
        <>
          {custom && !invalid && lowest >= 0 && <h3>{reason}</h3>}
          {invalid && (
            <p className="accent">
              {t(
                "راجع الأعداد المتزايدة بين المراحل قبل تفسير النسب.",
                "Check increasing counts between stages.",
              )}
            </p>
          )}
          {names.map((label, i) => (
            <div key={i} className="row item wrap">
              <span className="grow">{label}</span>
              {custom ? (
                <input
                  style={{ width: 110 }}
                  type="number"
                  min="0"
                  value={v[i]}
                  onChange={(e) =>
                    change(
                      v.map((x, j) =>
                        i === j ? Math.max(0, Math.round(+e.target.value)) : x,
                      ),
                    )
                  }
                />
              ) : (
                <b>{num(v[i])}</b>
              )}
              <bdi>
                {i && rates[i - 1] != null ? num(rates[i - 1]) + "%" : "—"}
              </bdi>
              <progress max="100" value={i ? rates[i - 1] || 0 : 100} />
            </div>
          ))}
          <p>
            {t(
              "النسب من المرحلة السابقة. انخفاض النسبة وحده لا يحدد السبب.",
              "Rates are relative to the preceding step. Low rates alone do not establish cause.",
            )}
          </p>
        </>
      ) : (
        <>
          <strong className="heroNumber" dir="ltr">
            {cash(s.net - p.net)}
          </strong>
          <p>
            {t(
              "تغير الربح مقابل الفترة السابقة. نفصل تغير عدد النقرات بسعر النقرة السابق ثم تغير العائد والتكلفة.",
              "Profit change vs prior period. Volume uses prior EPC. Remaining revenue change is attributed to yield.",
            )}
          </p>
          <Totals
            keys="trafficEffect yieldEffect costEffect"
            data={{
              trafficEffect: impact.clicks,
              yieldEffect: impact.yield,
              costEffect: impact.cost,
            }}
          />
          <h3>
            {!previous.length || !p.clicks
              ? t(
                  "خط الأساس غير مكتمل. أضف نتائج الفترة السابقة لتفسير الفروق.",
                  "Add previous-period data for a reliable baseline.",
                )
              : reason}
          </h3>
        </>
      )}
      <details open={doctor}>
        <summary>
          {t("خطة تحسين لمدة 7 أيام", "7-day improvement plan")}
        </summary>
        {list.map((x, i) => (
          <div className="item" key={i}>
            {i + 1} · {x}
          </div>
        ))}
      </details>
      <div className="row wrap bar">
        <select value={projectId} onChange={(e) => choose(e.target.value)}>
          {filter("projects").map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <button disabled={doctor && invalid} onClick={add}>
          {t("إضافة خطة الأسبوع للمهام", "Schedule seven tasks")}
        </button>
      </div>
    </Card>
  );
}
