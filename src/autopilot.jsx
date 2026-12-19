import React, { useState, useEffect, useRef } from "react";
import { use, Card, Zero, cash } from "./ui";
import {
  defaults,
  evaluate,
  makeTasks,
  eligible,
  due,
  performance,
} from "./autopilot.js";
import { snapshot } from "./intelligence.jsx";
import { uid, day } from "./model";
import { csv } from "./manage";
import { Activity, Clock3, BellRing, ScanLine } from "lucide-react";
import "./autopilot.css";
import { CloudAutopilot } from "./cloud-autopilot.jsx";

const words = {
  sample: [
    "اجمع بيانات أكثر وراجع عدد النقرات",
    "Check click counts and gather more data",
  ],
  pending: ["انتظر تسوية العمولات المعلّقة", "Wait for pending commissions"],
  loss: [
    "راجع الإنفاق والتكلفة قبل الاستمرار",
    "Review spend and costs before continuing",
  ],
  drop: [
    "قارن الإعلان وصفحة الهبوط بعد تراجع العائد",
    "Inspect creative and landing page after EPC drop",
  ],
  zero: ["اختبر التتبع ومسار الشراء", "Test attribution and checkout"],
  grow: [
    "اختبر توسعًا محدودًا مع تثبيت باقي العوامل",
    "Test a small expansion with other factors held constant",
  ],
  hold: [
    "ثبّت الاختبار واجمع نتائج إضافية",
    "Keep testing under the same conditions",
  ],
  status: ["تعذّر الوصول للعرض", "Offer unreachable"],
  registry: ["تعذّر تأكيد شروط البرنامج", "Listing unconfirmed"],
  recovered: ["عاد الاتصال بالعرض", "Offer recovered"],
  price: ["تغيّر السعر", "Price changed"],
  currency: ["تغيّرت العملة", "Currency changed"],
  name: ["تغيّر العنوان", "Title changed"],
  finalHost: ["تغيّرت الوجهة", "Host changed"],
  rate: ["تغيّرت نسبة العمولة", "Commission changed"],
  fee: ["تغيّرت العمولة المحلية", "Fee changed"],
  cookie: ["تغيّرت مدة التتبع", "Cookie changed"],
  excerpt: ["تغيّر نص العرض", "Page copy changed"],
  expiry: ["جدّد الرابط قبل انتهائه", "Renew link soon"],
  expired: ["استبدل الرابط المنتهي", "Replace expired link"],
};
const title = (t) => (k) => t(...words[k]);
const stamp = (x) => (x ? new Date(x).toLocaleString() : "—");
const keyFor = (mode) => "affios.auto9." + mode;
function read(key) {
  let data = {};
  try {
    data = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  return { log: [], inbox: [], ...defaults, ...data };
}
export function useAutopilot(ctx) {
  const key = keyFor(ctx.mode),
    [, refresh] = useState(0),
    [busy, B] = useState(false),
    [error, E] = useState(""),
    latest = useRef(),
    working = useRef(false);
  latest.current = ctx;
  const plan = read(key);
  function save(p) {
    try {
      localStorage.setItem(key, JSON.stringify(p));
      refresh((v) => v + 1);
      E("");
      return true;
    } catch {
      E(
        ctx.t(
          "مساحة التخزين غير كافية. راجع النسخة الاحتياطية.",
          "Storage full. Check your backup.",
        ),
      );
      return false;
    }
  }
  function update(v) {
    const current = read(key);
    return save({ ...current, ...v, revision: uid() });
  }
  async function run(force = false) {
    if (working.current) return;
    const attempt = async (lock) => {
      if (!lock) return;
      const current = latest.current,
        db = current.db,
        { mode, t } = current,
        config = read(key);
      if (keyFor(mode) !== key || (!force && !due(config, Date.now()))) return;
      const stale = () =>
        latest.current.mode !== mode ||
        read(key).revision !== config.revision ||
        latest.current.db !== db ||
        localStorage.getItem("affios.v1." + mode) !== current.autoBase.current;
      const fail = (msg) => {
        if (latest.current.mode === mode) {
          E(msg);
          current.notify(msg);
        }
      };
      if (
        localStorage.getItem("affios.v1." + mode) !== current.autoBase.current
      ) {
        E(
          t(
            "اتغيّرت البيانات في تبويب تاني. أعد التحميل لاستئناف الفحص.",
            "Data changed in another tab. Reload to resume.",
          ),
        );
        return;
      }
      const queue = eligible(db, config),
        checks = new Map();
      if (queue.length && !navigator.onLine) {
        E(t("الفحص مؤجل لحين عودة الاتصال", "Waiting for connectivity"));
        return;
      }
      B(true);
      E("");
      try {
        await Promise.all(
          Array.from({ length: 3 }, async () => {
            while (queue.length && !stale()) {
              const p = queue.shift();
              checks.set(p.id, await snapshot(p));
            }
          }),
        );
        if (stale()) {
          if (force)
            fail(
              t(
                "تغيّرت البيانات أثناء الفحص. أعد المحاولة.",
                "Data changed during check. Try again.",
              ),
            );
          return;
        }
        const { next, events, active } = evaluate(db, config, checks);
        const after = config.tasks ? makeTasks(next, events, title(t)) : next;
        const added = after.tasks.length - db.tasks.length;
        if ((checks.size || added) && !current.commit(after, false)) {
          E(
            t(
              "لم يتم حفظ الفحص. راجع التخزين وأعد المحاولة.",
              "Check not saved. Verify storage and retry.",
            ),
          );
          return;
        }
        const at = Date.now(),
          failed = [...checks.values()].filter(
            (x) => !x.status || x.status >= 400,
          ).length;
        const item = {
          at,
          count: checks.size,
          failed,
          added,
          alerts: events.length,
          manual: force,
        };
        if (
          !save({
            ...config,
            revision: uid(),
            active,
            last: at,
            next: at + config.hours * 3600000,
            log: [item, ...config.log].slice(0, 40),
            inbox: [
              ...events.map((x) => ({ ...x, id: uid(), at })),
              ...config.inbox,
            ].slice(0, 150),
          })
        )
          return;
        const msg =
          t("اكتمل الفحص · تنبيهات جديدة ", "Review complete · New alerts ") +
          events.length;
        if (force || events.length) current.notify(msg);
        if (
          config.desktop &&
          events.length &&
          window.Notification?.permission === "granted"
        ) {
          try {
            const n = new Notification("AffiOS", { body: msg, tag: key });
            n.onclick = () => {
              window.focus();
              if (latest.current.mode === mode) latest.current.go("autopilot");
              n.close();
            };
          } catch {
            E(
              t(
                "إشعارات النظام غير متاحة. راجع الصندوق هنا.",
                "Desktop notifications unavailable. See inbox.",
              ),
            );
          }
        }
      } catch {
        fail(
          t(
            "لم يكتمل الفحص. راجع الاتصال والبيانات.",
            "Review interrupted. Check connection and data.",
          ),
        );
      } finally {
        B(false);
      }
    };
    working.current = true;
    try {
      if (navigator.locks)
        await navigator.locks.request(key, { ifAvailable: true }, (lock) =>
          lock
            ? attempt(lock)
            : force &&
              E(ctx.t("الفحص شغّال في تبويب آخر", "Another tab is checking")),
        );
      else await attempt(true);
    } finally {
      working.current = false;
    }
  }
  useEffect(() => {
    E("");
  }, [key]);
  useEffect(() => {
    const tick = () => run(false);
    const sync = (e) => {
      if (e.key === key) refresh((v) => v + 1);
    };
    tick();
    const timer = setInterval(tick, 60000);
    window.addEventListener("online", tick);
    window.addEventListener("storage", sync);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", tick);
      window.removeEventListener("storage", sync);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [key, plan.enabled, plan.next]);
  return {
    plan,
    update,
    run,
    busy,
    error,
    unread: plan.inbox.filter((x) => !x.read).length,
  };
}
export function AutoHome() {
  const {
    auto: { unread, plan, busy, error },
    go,
    t,
  } = use();
  return (
    <button className="entry7 autoHome" onClick={() => go("autopilot")}>
      <Activity size={21} />
      <b>{t("التشغيل التلقائي", "Autopilot")}</b>
      <span>
        {error
          ? t("راجع الإعدادات", "Check setup")
          : busy
            ? t("جارٍ الفحص", "Running")
            : plan.enabled
              ? t("مفعّل", "Active")
              : t("إعداد الجدولة", "Set schedule")}
      </span>
      <BellRing size={17} />
      {unread}
    </button>
  );
}
function Settings() {
  const {
    db,
    t,
    go,
    auto: { plan, update, busy },
  } = use();
  const [draft, D] = useState(plan),
    [msg, M] = useState("");
  const edit = (v) => {
    D({ ...draft, ...v });
    M("");
  };
  const options = db.products.filter(
    (p) => p.watch && /^https:\/\//i.test(p.url),
  );
  const selected = eligible(db, draft);
  function field(k, label, values) {
    return (
      <label>
        {label}
        <select
          name={k}
          value={draft[k]}
          onChange={(e) => edit({ [k]: Number(e.target.value) })}
        >
          {values.map((x) => (
            <option key={x} value={x}>
              {x}
            </option>
          ))}
        </select>
      </label>
    );
  }
  async function save() {
    let desktop = draft.desktop;
    if (desktop)
      try {
        desktop = (await window.Notification.requestPermission()) === "granted";
      } catch {
        desktop = false;
      }
    const { hours, min, days, drop, expiry, tasks } = draft;
    if (
      update({
        hours,
        min,
        days,
        drop,
        expiry,
        tasks,
        desktop,
        selected: selected.map(({ id, url, project }) => ({
          id,
          url,
          project,
        })),
        enabled: true,
        next: 0,
      })
    ) {
      D({ ...draft, desktop });
      M(
        draft.desktop && !desktop
          ? t(
              "تم التفعيل بإشعارات داخلية فقط",
              "Enabled with in-app alerts only",
            )
          : t(
              "تم حفظ الجدول وبدء المراجعة",
              "Schedule saved and review started",
            ),
      );
    }
  }
  return (
    <>
    <Card
      title={t("جدول مساحة العمل", "Workspace schedule")}
      extra={
        <button onClick={() => go("watch")}>
          {t("إدارة العروض", "Manage offers")}
        </button>
      }
    >
      <small>
        {t(
          "يشمل تحليل الأداء وصلاحية الروابط كل مشاريع المساحة الحالية. فحص الويب يقتصر على الصفحات المحددة وقد يُحتسب زيارة. تغيير الرابط يتطلب تحديده من جديد.",
          "Performance and link expiry cover every project in this workspace. Only selected pages are requested and may count as visits. Reselect changed URLs.",
        )}
      </small>
      <div className="controls9">
        {field(
          "hours",
          t("تكرار الفحص بالساعات", "Interval in hours"),
          [1, 3, 6, 12, 24, 48],
        )}
        {field(
          "days",
          t("أيام المقارنة لكل فترة", "Days per window"),
          [7, 14, 30, 60, 90],
        )}
        {field(
          "min",
          t("الحد الأدنى للنقرات", "Minimum clicks"),
          [50, 100, 250, 500, 1000],
        )}
        {field(
          "drop",
          t("حد تراجع عائد النقرة %", "EPC drop %"),
          [10, 15, 20, 25, 30, 40, 50],
        )}
        {field(
          "expiry",
          t("التنبيه قبل الانتهاء بأيام", "Expiry notice in days"),
          [1, 3, 7, 14, 30],
        )}
      </div>
      <details open={!!options.length}>
        <summary>
          {t("صفحات العروض المختارة", "Selected pages")} · {selected.length} /{" "}
          {options.length}
        </summary>
        {options.length ? (
          options.map((p) => (
            <label className="check9" key={p.id}>
              <input
                type="checkbox"
                checked={selected.includes(p)}
                onChange={(e) =>
                  edit({
                    selected: e.target.checked
                      ? [...draft.selected, p]
                      : draft.selected.filter((x) => x.id !== p.id),
                  })
                }
              />
              <span>
                {p.name}
                <small dir="ltr">{p.url}</small>
              </span>
            </label>
          ))
        ) : (
          <small>
            {t(
              "أضف منتجًا برابط HTTPS إلى المراقبة لاختيار صفحته هنا.",
              "Watch a product with an HTTPS URL to include its page here.",
            )}
          </small>
        )}
      </details>
      <label className="check9">
        <input
          type="checkbox"
          checked={draft.tasks}
          onChange={(e) => edit({ tasks: e.target.checked })}
        />
        {t(
          "إنشاء مهام للتنبيهات الجديدة التي تحتاج مراجعة",
          "Create tasks for new alerts that need review",
        )}
      </label>
      <label className="check9">
        <input
          type="checkbox"
          checked={draft.desktop}
          onChange={(e) => edit({ desktop: e.target.checked })}
        />
        {t("إشعارات الجهاز عند السماح بها", "Desktop alerts with permission")}
      </label>
      <div className="row wrap">
        <button className="primary" disabled={busy} onClick={save}>
          {t("حفظ الجدول وتشغيله", "Save and start")}
        </button>
        <small role="status">{plan.enabled && msg}</small>
      </div>
    </Card>
    <CloudAutopilot />
    </>
  );
}
function Decisions() {
  const {
    auto: { plan },
    db,
    pid,
    t,
    go,
  } = use();
  const report = performance(db, plan),
    items = report.list.filter((x) => !pid || x.project === pid);
  const name = (x) => db.products.find((p) => p.id === x.product)?.name;
  return (
    <Card
      title={t("قرارات الحملات", "Campaign decisions")}
      extra={
        <button
          disabled={!items.length}
          onClick={() =>
            csv(
              "campaign-review",
              items.map((x) => ({
                product: name(x),
                campaign: x.label,
                from: report.start,
                to: report.today,
                clicks: x.a.clicks,
                sales: x.a.sales,
                net: x.a.net,
                pending: x.a.pending,
                epc: x.a.epc,
                previousEpc: x.old.epc,
                action: title(t)(x.kind),
              })),
            )
          }
        >
          CSV ↓
        </button>
      }
    >
      <small>
        {report.start} — {report.today} ·{" "}
        {t(
          "مقابل فترة مماثلة تبدأ في",
          "Compared with a matching period starting",
        )}{" "}
        {report.prev}
      </small>
      <small>
        {t(
          "حسب الحملة والقناة لكل منتج، أو القناة لو مفيش حملة. العائد من المدفوع والمقبول. بنقترح اختبار التوسع بعد 5 مبيعات وربح في الفترتين مع بلوغ حد النقرات. مفيش تعديل تلقائي للميزانية.",
          "Grouped by product, campaign and channel, falling back to channel. Approved and paid earnings only. Expansion tests require 5 current sales and two profitable windows meeting the click minimum. No automatic budget changes.",
        )}
      </small>
      {!!report.skipped && (
        <small>
          {t(
            "سجلات مستبعدة في المساحة بسبب تعارض أو غياب المنتج",
            "Workspace records excluded for conflicts or missing product",
          )}{" "}
          · {report.skipped}
        </small>
      )}
      {!items.length ? (
        <Zero
          action={
            <button onClick={() => go("records")}>
              {t("السجل المالي", "Financial records")}
            </button>
          }
        >
          {t(
            "أضف نتائج مرتبطة بمنتج خلال فترة المقارنة",
            "Add recent results linked to a product",
          )}
        </Zero>
      ) : (
        <div className="grid8">
          {items.map((x) => (
            <article className="tile8" key={x.id}>
              <small>{x.label || "—"}</small>
              <b>{name(x)}</b>
              <strong dir="ltr">{cash(x.a.net)}</strong>
              <small>
                {t("صافي الربح السابق", "Previous net")} · {cash(x.old.net)}
              </small>
              <div className="row spread">
                <span>
                  {t("النقرات", "Clicks")} · {x.a.clicks}
                </span>
                <span>
                  {t("المبيعات", "Sales")} · {x.a.sales}
                </span>
              </div>
              <span dir="ltr">
                EPC {cash(x.old.epc)} → {cash(x.a.epc)}{" "}
                {x.change != null ? " (" + x.change.toFixed(1) + "%)" : ""}
              </span>
              <small>
                {t("معلّق", "Pending")} · {cash(x.a.pending)}
              </small>
              <b className={"decision9 " + x.kind}>{title(t)(x.kind)}</b>
              <button onClick={() => go("intel", x.product)}>
                {t("مراجعة المنتج", "Review offer")}
              </button>
            </article>
          ))}
        </div>
      )}
    </Card>
  );
}
function Inbox() {
  const {
    auto: { plan, update, unread },
    db,
    t,
    go,
    commit,
    notify,
  } = use();
  const [only, O] = useState(false);
  const items = plan.inbox.filter((x) => !only || !x.read);
  const mark = (id) =>
    update({
      inbox: plan.inbox.map((x) =>
        !id || x.id === id ? { ...x, read: true } : x,
      ),
    });
  return (
    <Card
      title={t("صندوق التنبيهات", "Alert inbox") + " · " + unread}
      extra={
        <button disabled={!unread} onClick={() => mark()}>
          {t("تحديد الكل كمقروء", "Mark all read")}
        </button>
      }
    >
      <div>
        <button aria-pressed={only} onClick={() => O(!only)}>
          {t("غير المقروء فقط", "Unread only")}
        </button>
      </div>
      {!items.length && (
        <Zero>{t("لا توجد تنبيهات لعرضها", "No alerts to show")}</Zero>
      )}
      {items.map((e) => (
        <div className="event9" key={e.id}>
          <div className="grow">
            <small>
              {stamp(e.at)} ·{" "}
              {db.projects.find((x) => x.id === e.project)?.name}
            </small>
            <b className={e.read ? "" : "accent"}>
              {e.name} · {title(t)(e.kind)}
            </b>
            <span dir="auto">{e.detail}</span>
          </div>
          <div className="row wrap">
            {!e.read && (
              <button onClick={() => mark(e.id)}>
                {t("قرأت التنبيه", "Mark read")}
              </button>
            )}
            {db.tasks.some((x) => x.autoKey === e.fingerprint && !x.done) ? (
              <button onClick={() => go("tasks")}>
                {t("عرض المهام", "View tasks")}
              </button>
            ) : (
              <button
                onClick={() => {
                  const next = makeTasks(db, [e], title(t), day(), true);
                  if (next.tasks.length === db.tasks.length)
                    return notify(
                      t(
                        "تمت معالجة المهمة أو العنصر غير موجود",
                        "Already handled or item missing",
                      ),
                    );
                  commit(next, false);
                }}
              >
                {t("إنشاء مهمة", "Create task")}
              </button>
            )}
          </div>
        </div>
      ))}
    </Card>
  );
}
function History() {
  const {
    auto: { plan },
    t,
  } = use();
  return (
    <Card
      title={t("سجل التشغيل", "Run history")}
      extra={
        <button
          disabled={!plan.log.length}
          onClick={() =>
            csv(
              "autopilot",
              plan.log.map((x) => ({ ...x, at: stamp(x.at) })),
            )
          }
        >
          CSV ↓
        </button>
      }
    >
      {!plan.log.length && (
        <Zero>{t("شغّل أول فحص لعرض النتائج", "Run your first review")}</Zero>
      )}
      {plan.log.map((x) => (
        <div className="event9" key={x.at}>
          <b>
            {x.manual ? t("يدوي", "Manual") : t("مجدول", "Scheduled")} ·{" "}
            {stamp(x.at)}
          </b>
          <span>
            {t("صفحات", "Pages")} {x.count} · {t("تعذّر", "Failed")} {x.failed} ·{" "}
            {t("تنبيهات", "Alerts")} {x.alerts} · {t("مهام", "Tasks")} {x.added}
          </span>
        </div>
      ))}
    </Card>
  );
}
export function Autopilot() {
  const {
    auto: { plan, update, run, busy, error, unread },
    t,
    db,
    go,
  } = use();
  const [tab, T] = useState(0);
  const Page = [Settings, Inbox, Decisions, History][tab];
  const count = eligible(db, plan).length;
  return (
    <div className="stack pro intel8 auto9">
      <section className="hero9">
        <div className="row wrap spread">
          <div className="row">
            <Activity size={24} />
            <b>Affiliate Autopilot</b>
          </div>
          <span>
            {busy
              ? t("جارٍ الفحص", "Running")
              : plan.enabled
                ? t("الجدول مفعّل", "Active")
                : t("الجدول متوقف", "Paused")}
          </span>
        </div>
        <div className="stats9">
          {[
            [t("آخر فحص", "Last check"), stamp(plan.last)],
            [
              t("الموعد التالي", "Next check"),
              plan.enabled ? stamp(plan.next) : "—",
            ],
            [t("صفحات محددة", "Selected pages"), count],
            [t("غير مقروء", "Unread"), unread],
          ].map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <b>{v}</b>
            </div>
          ))}
        </div>
        <small>
          {t(
            "التشغيل محلي أثناء فتح المنصة. لو المتصفح اتقفل أو اتوقف، بننفّذ فحصًا واحدًا عند الرجوع. الفحص اليدوي يستخدم الإعدادات المحفوظة ويبدأ فترة جديدة.",
            "Runs locally while open. Missed intervals are combined into one review on return. Manual reviews use saved settings and restart the interval.",
          )}
        </small>
        {error && <b role="alert">{error}</b>}
        {count < plan.selected.length && (
          <b>
            {t(
              "بعض الصفحات اتغيّرت أو خرجت من المتابعة. راجع الاختيارات.",
              "Some URLs changed or are no longer watched. Review your selection.",
            )}
          </b>
        )}
        <div className="row wrap">
          <button className="primary" disabled={busy} onClick={() => run(true)}>
            <ScanLine size={17} />
            {t("فحص الآن", "Run review")}
          </button>
          {plan.enabled && (
            <button onClick={() => update({ enabled: false })}>
              {t("إيقاف الجدول", "Pause schedule")}
            </button>
          )}
          <button onClick={() => go("rules")}>
            {t("قواعد الأتمتة", "Workflow rules")}
          </button>
        </div>
      </section>
      <div className="probar nav7">
        {[Clock3, BellRing, Activity, ScanLine].map((I, i) => (
          <button key={i} aria-current={tab === i} onClick={() => T(i)}>
            <I size={20} />
            <span>
              {
                t(
                  ["الجدولة", "التنبيهات", "القرارات", "السجل"],
                  ["Schedule", "Alerts", "Decisions", "History"],
                )[i]
              }
            </span>
          </button>
        ))}
      </div>
      <div hidden={tab !== 0}>
        <Settings />
      </div>
      {tab !== 0 && <Page />}
    </div>
  );
}
