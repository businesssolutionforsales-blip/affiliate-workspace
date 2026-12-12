import React, { useState, useEffect } from "react";
import {
  Plus,
  Copy,
  QrCode,
  Trash2,
  ExternalLink,
  Download,
  Upload,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Check,
  Search,
} from "lucide-react";
import Papa from "papaparse";
import QRCode from "qrcode";
import {
  use,
  Card,
  Zero,
  Totals,
  cash,
  num,
  TaskList,
  colors,
  fmt,
} from "./ui";
import {
  day,
  iso,
  channels,
  uid,
  track,
  validURL,
  stats,
  validate,
} from "./model";
export const stages = [
  "idea",
  "research",
  "script",
  "production",
  "editing",
  "scheduled",
  "published",
  "analysis",
  "recycle",
];
export const schema = {
  projects: "name channel market goal status notes",
  accounts: "project name channel url notes",
  products:
    "project name network url price fee cookie cvr demand competition audience problem benefit market traffic volume growth kit status notes",
  tasks: "project name date priority minutes notes",
  content:
    "project product account name channel stage date angle hook test url notes",
  records:
    "project product content link name channel date views clicks sales amount cost hours status category notes",
  assets: "project product name kind channel niche angle tags url notes",
  plans: "project product name channel audience budget date notes",
  links:
    "project product content name url source medium campaign param sub expiry notes",
};
const numbers =
  "price fee cookie cvr demand competition minutes goal amount views clicks sales cost hours budget".split(
    " ",
  );
export const refs = {
  project: "projects",
  product: "products",
  account: "accounts",
  content: "content",
  link: "links",
};
const statuses = ["approved", "pending", "paid", "rejected"];
export const download = (name, str, type = "application/json") => {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([str], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
export const csv = (name, rows) =>
  download(
    name + ".csv",
    "\uFEFF" + Papa.unparse(rows, { escapeFormulae: true }),
    "text/csv;charset=utf-8",
  );
export function copy(text, ctx) {
  navigator.clipboard
    .writeText(text)
    .then(() => ctx.notify(ctx.t("تم النسخ", "Copied")))
    .catch(() => prompt(ctx.t("انسخ النص", "Copy text"), text));
}
export function Editor({ type, row }) {
  const ctx = use(),
    { db, pid, l, t, put, remove, notify } = ctx,
    fields = schema[type].split(" "),
    p =
      db.projects.find((x) => x.id === (row?.project || pid)) || db.projects[0];
  const [v, set] = useState(() =>
    Object.fromEntries(
      fields.map((k) => [
        k,
        row?.[k] ??
          {
            project: p?.id,
            channel: p?.channel || channels[0],
            date: day(),
            status: type === "records" ? "approved" : "active",
            stage: "idea",
            priority: "normal",
            kind: "inspiration",
            demand: 3,
            competition: 3,
            param: "subid",
            minutes: 30,
            category: "misc",
            kit: "unknown",
          }[k] ??
          (numbers.includes(k) ? 0 : ""),
      ]),
    ),
  );
  const [qr, setQR] = useState(""),
    url = type === "links" ? track(v) : "";
  useEffect(() => {
    if (url)
      QRCode.toDataURL(url, { width: 180 })
        .then(setQR)
        .catch(() => setQR(""));
    else setQR("");
  }, [url]);
  const change = (k, value) => {
    let next = { ...v, [k]: value };
    if (k === "project")
      for (let f of ["product", "content", "link", "account"])
        if (f in next) next[f] = "";
    if (k === "product")
      for (let f of ["content", "link"]) if (f in next) next[f] = "";
    if (k === "content" && "link" in next) next.link = "";
    const r = db[refs[k]]?.find((r) => r.id === value);
    if (r) {
      for (let f of ["product", "content", "channel"])
        if (f in next && r[f]) next[f] = r[f];
      if (type === "records" && k !== "project" && !row?.id) next.name = r.name;
    }
    if (k === "link" && r?.content) {
      const creative = db.content.find((c) => c.id === r.content);
      if (creative) next.channel = creative.channel;
    }
    if (k === "sales") {
      let product = db.products.find((p) => p.id === v.product);
      if (product) next.amount = +(value * product.fee).toFixed(2);
    }
    set(next);
  };
  function submit(e) {
    e.preventDefault();
    if (
      !v.name.trim() ||
      (v.url && !validURL(v.url)) ||
      (v.sub && !/^[\w-]+$/.test(v.param))
    )
      return notify(
        t("راجع الاسم والرابط وحقل التتبع", "Check name, URL and Sub ID field"),
      );
    if (
      type === "links" &&
      v.sub &&
      db.links.some(
        (r) => r.id !== row?.id && r.project === v.project && r.sub === v.sub,
      )
    )
      return notify(
        t(
          "معرّف التتبع مستخدم في هذا المشروع",
          "Sub ID already used in this project",
        ),
      );
    let clean = { ...v, name: v.name.trim() };
    for (const k of ["growth", "volume"])
      if (k in clean) {
        if (clean[k] === "") clean[k] = undefined;
        else if (
          !Number.isFinite(+clean[k]) ||
          (k === "volume" && +clean[k] < 0)
        )
          return notify(
            t("راجع أرقام البحث والنمو", "Check volume and growth"),
          );
        else clean[k] = Number(clean[k]);
      }
    for (let k of numbers) if (k in clean) clean[k] = Number(clean[k]);
    put(
      type,
      {
        ...row,
        ...clean,
        id: row?.id || uid(),
        en: undefined,
        done: row?.done || false,
      },
      true,
    );
  }
  return (
    <form onSubmit={submit}>
      <div className="fields">
        {fields.map((k) => {
          let opts = {
              channel: channels,
              priority: ["normal", "high"],
              stage: stages,
              kind: row?.fileKey
                ? ["localFile"]
                : ["inspiration", "file", "prompt", "scriptAsset", "report"],
              kit: ["yes", "no", "unknown"],
              category: ["ads", "subscription", "productionCost", "misc"],
              status: type === "records" ? statuses : ["active", "paused"],
            }[k],
            ref = refs[k];
          let list = ref
            ? db[ref].filter(
                (r) =>
                  k === "project" ||
                  (r.project === v.project &&
                    (!v.product || !r.product || r.product === v.product) &&
                    (!v.content || !r.content || r.content === v.content)),
              )
            : null;
          const props = {
            name: k,
            value: v[k],
            onChange: (e) => change(k, e.target.value),
            required:
              ["project", "name", "date"].includes(k) ||
              (type === "links" && k === "url"),
          };
          return (
            <label
              key={k}
              className={["name", "url", "notes"].includes(k) ? "full" : ""}
            >
              {l(k)}
              {props.required ? " *" : ""}
              {ref ? (
                <select {...props} disabled={k === "project" && !!row?.id}>
                  <option value="">—</option>
                  {list.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              ) : opts ? (
                <select {...props}>
                  {opts.map((o) => (
                    <option key={o} value={o}>
                      {l(o)}
                    </option>
                  ))}
                </select>
              ) : k === "notes" ? (
                <textarea {...props} dir="auto" rows={5} />
              ) : (
                <input
                  {...props}
                  dir={numbers.includes(k) || k === "url" ? "ltr" : "auto"}
                  type={
                    numbers.includes(k)
                      ? "number"
                      : k === "date" || k === "expiry"
                        ? "date"
                        : k === "url"
                          ? "url"
                          : "text"
                  }
                  step={
                    [
                      "views",
                      "sales",
                      "clicks",
                      "cookie",
                      "competition",
                      "demand",
                    ].includes(k)
                      ? 1
                      : "any"
                  }
                  min={["competition", "demand"].includes(k) ? 1 : 0}
                  max={
                    ["competition", "demand"].includes(k)
                      ? 5
                      : k === "cvr"
                        ? 100
                        : undefined
                  }
                  maxLength={k === "url" ? 2048 : 180}
                />
              )}
            </label>
          );
        })}
      </div>
      {type === "links" && (
        <>
          <p>
            {t(
              "استخدم معلمات التتبع المسموح بها فقط. اتركها فارغة للاحتفاظ بالرابط الأصلي.",
              "Only add tracking parameters permitted by your program. Leave empty to keep the original link.",
            )}
          </p>
          {url && (
            <div className="row wrap">
              {qr && (
                <a href={qr} download="qr.png">
                  <img width="110" src={qr} />
                </a>
              )}
              <code className="grow" dir="ltr">
                {url}
              </code>
              <button type="button" onClick={() => copy(url, ctx)}>
                <Copy size={16} />
              </button>
            </div>
          )}
        </>
      )}
      {type === "records" && (
        <p>
          {t(
            "سجّل الزيادة فقط لكل فترة. أدخل التكلفة وحدها للمصروفات. عدّل حالة نفس السجل عند استلام العمولة.",
            "Enter incremental figures. For expenses enter cost only. Update the existing row when paid.",
          )}
        </p>
      )}
      <div className="row spread foot">
        {row?.id && (
          <button
            type="button"
            className="danger"
            onClick={() => remove(type, row)}
          >
            <Trash2 size={16} />
            {t("حذف", "Delete")}
          </button>
        )}
        <button className="primary grow">
          <Check size={17} />
          {t("حفظ", "Save")}
        </button>
      </div>
    </form>
  );
}
export function Importer() {
  const { t, db, commit, notify, close } = use(),
    [batch, set] = useState([]),
    [error, fail] = useState("");
  const sample = {
    name: "Launch",
    project: db.projects[0]?.name || "Project",
    subid: "",
    category: "misc",
    product: "",
    content: "",
    link: "",
    channel: "Pinterest",
    date: day(),
    views: 250,
    clicks: 10,
    sales: 1,
    amount: 35,
    cost: 5,
    hours: 1,
    status: "approved",
    notes: "",
  };
  async function file(e) {
    set([]);
    fail("");
    try {
      const file = e.target.files[0];
      if (!file || file.size > 3000000) throw Error();
      const { data, errors } = Papa.parse(await file.text(), {
        header: true,
        skipEmptyLines: "greedy",
        transformHeader: (h) => h.trim().toLowerCase(),
      });
      if (errors.length || !data.length || data.length > 5000) throw Error();
      const rows = [];
      const key = (r) =>
        JSON.stringify(
          Object.keys(sample)
            .filter((k) => k !== "subid")
            .map((k) => (k === "category" ? r[k] || "misc" : (r[k] ?? ""))),
        );
      const known = new Set(db.records.map(key));
      for (let [i, obj] of data.entries()) {
        const bad = () => {
          throw Error("#" + (i + 2));
        };
        const r = { id: uid() };
        const refCode = (
          obj.subid ||
          obj.sub_id ||
          obj.tid ||
          obj.tracking_id ||
          ""
        ).trim();
        if (refCode) {
          const matches = db.links.filter(
            (x) =>
              x.sub === refCode &&
              (!obj.project ||
                db.projects.some(
                  (p) =>
                    p.id === x.project &&
                    (obj.project === p.name || obj.project === p.id),
                )),
          );
          if (matches.length !== 1) bad();
          const hit = matches[0];
          const creative = db.content.find((c) => c.id === hit.content);
          obj.project = hit.project;
          if (obj.link && ![hit.name, hit.id].includes(obj.link)) bad();
          obj.link = hit.id;
          if (hit.content) obj.content = hit.content;
          if (hit.product || creative?.product)
            obj.product = hit.product || creative.product;
          obj.channel ||=
            creative?.channel ||
            channels.find(
              (x) => x.toLowerCase() === hit.source?.toLowerCase(),
            ) ||
            "Other";
          obj.name ||= hit.name;
        }
        obj.category ||= "misc";
        if (
          !["ads", "subscription", "productionCost", "misc"].includes(
            obj.category,
          )
        )
          bad();
        for (const [key, aliases] of Object.entries({
          amount: ["commission", "earnings"],
          sales: ["orders", "conversions"],
          views: ["impressions"],
        })) {
          if (!obj[key])
            obj[key] =
              aliases.map((k) => obj[k]).find((x) => x !== undefined) || "";
        }
        for (let k of Object.keys(sample)) {
          let v = obj[k]?.trim() || "";
          if (refs[k] && v) {
            const found = db[refs[k]].filter(
              (x) =>
                (x.name === v || x.id === v) &&
                (k === "project" || x.project === r.project),
            );
            if (found.length !== 1) bad();
            v = found[0].id;
          }
          if (numbers.includes(k)) {
            v = Number(v);
            if (
              !Number.isFinite(v) ||
              v < 0 ||
              (["clicks", "sales", "views"].includes(k) && !Number.isInteger(v))
            )
              bad();
          }
          r[k] = v;
        }
        if (
          !r.name ||
          !r.project ||
          !statuses.includes(r.status) ||
          !channels.includes(r.channel) ||
          iso(new Date(r.date + "T12:00")) !== r.date
        )
          bad();
        if (!known.has(key(r))) {
          known.add(key(r));
          rows.push(r);
        }
      }
      if (!validate({ ...db, records: [...rows, ...db.records] }))
        throw Error();
      if (!rows.length) fail(t("كل الصفوف مكررة", "All rows already exist"));
      set(rows);
    } catch (err) {
      fail(
        t(
          "راجع تنسيق الملف وأسماء العناصر في الصف ",
          "Check the template and referenced names at row ",
        ) + (err.message.startsWith("#") ? err.message : ""),
      );
    }
  }
  return (
    <div className="stack">
      <p>
        {t(
          "استخدم أسماء العناصر الموجودة أو المعرّفات. التاريخ YYYY-MM-DD والمبالغ بالدولار. يتم تجاهل الصفوف المطابقة.",
          "Use existing names or IDs, dates in YYYY-MM-DD and USD values. Identical rows are skipped.",
        )}
        <br />
        {statuses.join(" / ")}
        <br />
        {t(
          "عمود subid أو tid أو tracking_id يربط الصف تلقائيًا برابط فريد ومحتواه ومنتجه. يُرفض المعرّف غير المعروف أو المكرر.",
          "A subid, tid or tracking_id column automatically assigns a unique link and its product and creative. Unmatched or ambiguous codes are rejected.",
        )}
      </p>
      <button onClick={() => csv("template", [sample])}>
        <Download size={16} />
        {t("تحميل نموذج", "Download template")}
      </button>
      <input type="file" accept=".csv" onChange={file} />
      <p>{error}</p>
      {!!batch.length && (
        <>
          <Totals data={stats(batch)} keys="revenue cost net" />
          <button
            className="primary"
            onClick={() => {
              if (commit({ ...db, records: [...batch, ...db.records] }))
                close();
            }}
          >
            {t("استيراد الصفوف الجديدة", "Import new rows")} ({batch.length})
          </button>
        </>
      )}
    </div>
  );
}
export function Calendar() {
  const { filter, edit, t, ar, l } = use(),
    [offset, set] = useState(0),
    date = new Date(),
    first = new Date(date.getFullYear(), date.getMonth() + offset, 1),
    events = [...filter("content"), ...filter("tasks")],
    start = (first.getDay() + 1) % 7;
  return (
    <Card
      title={first.toLocaleDateString(ar ? "ar-EG-u-nu-latn" : "en", {
        month: "long",
        year: "numeric",
      })}
      extra={
        <div className="row">
          <button onClick={() => set(offset - 1)}>−</button>
          <button onClick={() => set(0)}>{t("اليوم", "Today")}</button>
          <button onClick={() => set(offset + 1)}>+</button>
        </div>
      }
    >
      <div className="scroll">
        <div className="calendar">
          {(ar
            ? "السبت الأحد الإثنين الثلاثاء الأربعاء الخميس الجمعة"
            : "Sat Sun Mon Tue Wed Thu Fri"
          )
            .split(" ")
            .map((n) => (
              <b key={n}>{n}</b>
            ))}
          {Array.from({ length: 42 }, (_, i) => {
            let d = day(i - start, first);
            return (
              <div
                key={d}
                className={
                  d === day()
                    ? "now"
                    : d.slice(0, 7) !== iso(first).slice(0, 7)
                      ? "faint"
                      : ""
                }
              >
                <button
                  className="plain"
                  onClick={() => edit("content", { date: d })}
                >
                  {+d.slice(-2)} <Plus size={12} />
                </button>
                {events
                  .filter((r) => r.date === d)
                  .map((r) => (
                    <button
                      key={r.id}
                      className={"event " + (!r.stage ? "task" : "")}
                      onClick={() => edit(r.stage ? "content" : "tasks", r)}
                    >
                      {r.name}
                    </button>
                  ))}
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
export function Collection({ type }) {
  const ctx = use(),
    { t, l, db, filter, rows, edit, put, go, setPid, modal, ar } = ctx;
  const [query, search] = useState(""),
    [status, set] = useState(""),
    [limit, more] = useState(40);
  const data = (type === "records" ? rows : filter(type)).filter(
    (r) =>
      (!status ||
        [r.status, r.stage, r.done ? "done" : "open"].includes(status)) &&
      Object.values(r).join(" ").toLowerCase().includes(query.toLowerCase()),
  );
  const choices =
    type === "records"
      ? statuses
      : type === "tasks"
        ? ["open", "done"]
        : type === "content"
          ? stages
          : ["products", "projects"].includes(type)
            ? ["active", "paused"]
            : [];
  let cols = {
    records: [
      "name",
      "date",
      "channel",
      "views",
      "clicks",
      "sales",
      "amount",
      "cost",
      "status",
    ],
    links: ["name", "product", "source", "campaign", "clicks", "revenue"],
    products: ["name", "network", "price", "fee", "sales", "revenue", "net"],
    projects: ["name", "channel", "goal", "status", "net"],
    accounts: ["name", "channel", "project", "url"],
    plans: ["name", "product", "channel", "date", "budget"],
    assets: ["name", "product", "kind", "url"],
  }[type];
  const val = (r, k) =>
    refs[k]
      ? db[refs[k]].find((x) => x.id === r[k])?.name || "—"
      : ["status", "kind"].includes(k)
        ? l(r[k])
        : [
              "price",
              "fee",
              "cost",
              "revenue",
              "net",
              "amount",
              "goal",
              "budget",
            ].includes(k)
          ? cash(r[k])
          : r[k] || "—";
  const table = data
    .slice(0, limit)
    .map((r) =>
      ["projects", "products", "links"].includes(type)
        ? { ...r, ...stats(rows.filter((x) => x[type.slice(0, -1)] === r.id)) }
        : r,
    );
  return (
    <>
      {type === "records" && (
        <>
          <Totals
            data={stats(data)}
            keys="revenue cost net paid pending rejected"
          />
          <div className="row wrap">
            {["ads", "subscription", "productionCost", "misc"].map((k) => (
              <small key={k}>
                {l(k)} ·{" "}
                {cash(
                  stats(data.filter((r) => (r.category || "misc") === k)).cost,
                )}
              </small>
            ))}
          </div>
          <p>
            {t(
              "الأرباح تشمل العمولات المؤكدة والمستلمة فقط. تتبع النقرات من تقاريرك اليدوية أو المستوردة.",
              "Profit counts approved and paid commissions. Clicks come from manual entries or imports.",
            )}
          </p>
        </>
      )}
      <div className="row wrap bar">
        <input
          className="grow"
          placeholder={t("ابحث في القائمة…", "Search this list…")}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {!!choices.length && (
          <select value={status} onChange={(e) => set(e.target.value)}>
            <option value="">{t("كل الحالات", "All statuses")}</option>
            {choices.map((x) => (
              <option value={x} key={x}>
                {l(x)}
              </option>
            ))}
          </select>
        )}
        {type === "records" && (
          <button onClick={() => modal({ kind: "import" })}>
            <Upload size={16} />
            CSV
          </button>
        )}
        <button
          disabled={!data.length}
          onClick={() =>
            csv(
              type,
              data.map((r) =>
                Object.fromEntries(
                  schema[type].split(" ").map((k) => [k, r[k] ?? ""]),
                ),
              ),
            )
          }
        >
          <Download size={16} />
          {t("تصدير", "Export")}
        </button>
      </div>
      {!data.length ? (
        <Zero
          action={
            <button onClick={() => edit(type)}>
              <Plus size={16} />
              {t("إضافة", "Add")}
            </button>
          }
        />
      ) : type === "tasks" ? (
        <Card>
          <TaskList
            rows={[...data].sort(
              (a, b) =>
                a.done - b.done ||
                a.date.localeCompare(b.date) ||
                a.priority.localeCompare(b.priority),
            )}
          />
        </Card>
      ) : type === "content" ? (
        <div className="board">
          {stages
            .filter((k) => !status || k === status)
            .map((stage, i) => {
              let cards = data.filter((r) => r.stage === stage);
              return (
                <section
                  key={stage}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    let r = data.find(
                      (x) => x.id === e.dataTransfer.getData("text/plain"),
                    );
                    if (r) put(type, { ...r, stage });
                  }}
                >
                  <div className="row spread">
                    <b>
                      <i className="dot" style={{ background: colors[i] }} />{" "}
                      {l(stage)} · {cards.length}
                    </b>
                    <button
                      className="plain"
                      onClick={() => edit(type, { stage })}
                    >
                      <Plus size={17} />
                    </button>
                  </div>
                  {cards.map((r) => (
                    <article
                      className="box"
                      draggable
                      onDragStart={(e) =>
                        e.dataTransfer.setData("text/plain", r.id)
                      }
                      key={r.id}
                    >
                      <small>
                        {r.channel} · {r.date}
                      </small>
                      <h3 onClick={() => edit(type, r)}>{r.name}</h3>
                      <p>{val(r, "product")}</p>
                      <select
                        value={stage}
                        onChange={(e) =>
                          put(type, { ...r, stage: e.target.value })
                        }
                      >
                        {stages.map((s) => (
                          <option value={s} key={s}>
                            {l(s)}
                          </option>
                        ))}
                      </select>
                    </article>
                  ))}
                </section>
              );
            })}
        </div>
      ) : (
        <Card>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {cols.map((k) => (
                    <th key={k}>{l(k)}</th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody>
                {table.map((r, i) => (
                  <tr key={r.id} onClick={() => edit(type, data[i])}>
                    {cols.map((k) => (
                      <td key={k}>
                        {k === "url" && r.url ? (
                          <a
                            href={r.url}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <ExternalLink size={17} />
                          </a>
                        ) : (
                          <bdi>
                            {k === "name" ? <b>{r.name}</b> : val(r, k)}
                          </bdi>
                        )}
                      </td>
                    ))}
                    <td>
                      <div className="row">
                        {type === "links" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              copy(track(r), ctx);
                            }}
                          >
                            <Copy size={15} />
                          </button>
                        )}
                        {type === "projects" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setPid(r.id);
                              go("home");
                            }}
                          >
                            {t("فتح", "Open")}
                          </button>
                        )}
                        {["products", "links"].includes(type) && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              edit("records", {
                                project: r.project,
                                product: r.product || r.id,
                                content: r.content,
                                link: type === "links" ? r.id : "",
                                name: r.name,
                                channel: db.content.find(
                                  (c) => c.id === r.content,
                                )?.channel,
                              });
                            }}
                          >
                            <Plus size={15} />
                            {t("نتيجة", "Result")}
                          </button>
                        )}
                        <button className="plain">{t("تعديل", "Edit")}</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {limit < data.length && (
            <button onClick={() => more(limit + 50)}>
              {t("المزيد", "More")}
            </button>
          )}
        </Card>
      )}
    </>
  );
}
