import { Shortcuts, Launch, Market } from "./automation";
import { Sync, Queue } from "./connections";
import { Pages } from "./pages";
import { Slides } from "./slides";
import { Report } from "./report";
import "./desk.css";
import { Directory, suite } from "./catalog";
import { Finder, Analyzer, LinkChecks } from "./offers";
import { Creative, Library, backup, recover } from "./creative";
import { Scale, Returns, Experiment, Insight, Planner } from "./performance";
import { LayoutGrid } from "lucide-react";

import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Bell,
  PanelRight,
  ChevronDown,
  Plus,
  Globe2,
  Search,
  X,
  Sun,
  Moon,
  Menu,
  FolderKanban,
  Download,
  Upload,
  Undo2,
  HardDrive,
  ChevronsUpDown,
  ArrowLeft,
  ArrowRight,
  CalendarRange,
  ArrowUpRight,
  ArrowDownLeft,
  Settings2,
} from "lucide-react";
import "@fontsource-variable/cairo";
import "./style.css";
import "./upgrade.css";
import { C, use, labels, nav, Dashboard, Card, Zero, TaskList } from "./ui";
import { empty, day, demo, validate, tables } from "./model";
import { Collection, Calendar, Editor, Importer, download } from "./manage";
import {
  Simulator,
  Doctor,
  Research,
  Breakdown,
  Advisor,
  Studio,
} from "./tools";
import { Autopilot, AutoHome, useAutopilot } from "./autopilot.jsx";
const ls = localStorage;
const cloudCallback = new URLSearchParams(location.hash.replace(/^#/, ""));
if (cloudCallback.get("access_token")) {
  const expiresIn = Number(cloudCallback.get("expires_in") || 3600);
  sessionStorage.setItem("affios.cloud.session", JSON.stringify({
    access_token: cloudCallback.get("access_token"),
    refresh_token: cloudCallback.get("refresh_token"),
    token_type: cloudCallback.get("token_type") || "bearer",
    expires_at: Date.now() + expiresIn * 1000,
  }));
  history.replaceState(null, "", location.pathname + location.search + "#autopilot");
}
const fromHash = () =>
  nav.find((x) => x[0] === location.hash.slice(1))?.[0] || "home";
function read(mode) {
  let raw = ls.getItem("affios.v1." + mode);
  if (raw) {
    let parsed = JSON.parse(raw);
    if (validate(parsed)) return parsed;
    throw Error("Invalid data");
  }
  return mode === "demo" ? demo() : empty();
}
function Settings() {
  const {
    auto,
    db,
    t,
    mode,
    switchMode,
    commit,
    notify,
    undo,
    previousDb,
    go,
    ar,
    setLang,
    light,
    theme,
  } = use();
  async function restore(e) {
    try {
      let data = JSON.parse(await e.target.files[0].text());
      if (data.version !== 1 || !validate(data.db) || data.mode !== mode)
        throw Error();
      if (
        confirm(
          t(
            "استبدال بيانات المساحة الحالية بالنسخة المختارة وإيقاف الجدول وإلغاء اختيار صفحات الفحص؟",
            "Replace this workspace, pause Autopilot and deselect scheduled pages?",
          ),
        )
      ) {
        await recover(data);
        if (commit(data.db))
          auto.update({
            enabled: false,
            selected: [],
            active: [],
            tasks: false,
            desktop: false,
          });
      }
    } catch {
      notify(
        t(
          "ملف غير متوافق. راجع نوع المساحة والنسخة.",
          "Incompatible backup. Check the workspace and version.",
        ),
      );
    }
    e.target.value = "";
  }
  return (
    <div className="two equal">
      <Card title={t("مساحة العمل", "Workspace")}>
        <p>
          {t(
            "بياناتك محفوظة على المتصفح والجهاز الحاليين فقط. مسح بيانات الموقع يحذفها. احتفظ بنسخة احتياطية دورية. جميع المبالغ بالدولار.",
            "Data stays in this browser on this device. Clearing site data removes it. Keep regular backups. All amounts are in USD.",
          )}
        </p>
        <div className="stack">
          <button className="primary" onClick={switchMode}>
            {mode === "demo"
              ? t("فتح مساحتي الشخصية", "Open my workspace")
              : t("استكشاف بيانات التجربة", "Explore demo data")}
          </button>
          <button onClick={() => setLang(!ar)}>
            {ar ? "English" : "العربية"}
          </button>
          <button onClick={() => theme(!light)}>
            {light
              ? t("الوضع الداكن", "Dark mode")
              : t("الوضع الفاتح", "Light mode")}
          </button>
        </div>
      </Card>
      <Card title={t("النسخ الاحتياطي والاسترجاع", "Backup and restore")}>
        <p>
          {t("الجداول المتاحة", "Tables")} · {tables.length}　
          {t("عدد السجلات", "Items")} · {Object.values(db).flat().length}
        </p>
        <div className="stack">
          <button
            onClick={() =>
              backup(db, mode).catch(() =>
                notify(
                  t(
                    "تعذر تضمين المرفقات في النسخة",
                    "Failed to back up attachments",
                  ),
                ),
              )
            }
          >
            <Download size={17} />
            {t("تصدير نسخة كاملة", "Export full backup")}
          </button>
          <label className="btn">
            <Upload size={17} />
            {t("استرجاع نسخة", "Restore backup")}
            <input hidden type="file" accept=".json" onChange={restore} />
          </label>
          <button disabled={!previousDb} onClick={undo}>
            <Undo2 size={15} />
            {t("تراجع عن آخر تغيير", "Undo last change")}
          </button>
          {mode === "demo" && (
            <button
              onClick={() =>
                confirm(t("إعادة ضبط التجربة؟", "Reset demo?")) &&
                commit(demo())
              }
            >
              {t("إعادة ضبط بيانات التجربة", "Reset demo data")}
            </button>
          )}
        </div>
      </Card>
    </div>
  );
}
function Dialog({ m }) {
  const { t, title, edit, db, go, close, filter, ar } = use(),
    [q, search] = useState(""),
    kind = m.kind;
  const heads = {
    edit: t("تعديل", "Edit"),
    search: t("البحث الشامل", "Search workspace"),
    quick: t("إضافة سريعة", "Quick add"),
    bell: t("المهام المستحقة", "Due tasks"),
    import: t("استيراد نتائج CSV", "Import results"),
  };
  return (
    <div
      className="overlay"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <section role="dialog" aria-modal="true" className="dialog">
        <div className="row spread">
          <h2>
            {kind === "edit"
              ? (m.row?.id ? t("تعديل", "Edit") : t("إضافة", "Add")) +
                " · " +
                title(m.type)
              : heads[kind]}
          </h2>
          <button className="square" onClick={close}>
            <X size={18} />
          </button>
        </div>
        {kind === "edit" ? (
          <Editor {...m} />
        ) : kind === "import" ? (
          <Importer />
        ) : kind === "bell" ? (
          <TaskList
            rows={filter("tasks").filter((r) => !r.done && r.date <= day())}
          />
        ) : kind === "quick" ? (
          <div className="fields">
            {nav
              .filter(([k]) => tables.includes(k))
              .map(([k, Icon]) => (
                <button
                  key={k}
                  onClick={() =>
                    edit(k, k === "assets" ? { kind: "file" } : undefined)
                  }
                >
                  <Icon size={18} />
                  {title(k)}
                </button>
              ))}
          </div>
        ) : (
          <div className="stack">
            <input
              autoFocus
              value={q}
              onChange={(e) => search(e.target.value)}
              placeholder={t(
                "ابحث باسم منتج أو مهمة أو أداة…",
                "Find products, tasks and tools…",
              )}
            />
            {nav
              .filter(([k]) => title(k).toLowerCase().includes(q.toLowerCase()))
              .map(([k, I]) => (
                <button key={k} onClick={() => go(k)}>
                  <I size={17} />
                  {title(k)}
                </button>
              ))}
            {q &&
              tables.flatMap((k) =>
                db[k]
                  .filter((r) => r.name.toLowerCase().includes(q.toLowerCase()))
                  .slice(0, 8)
                  .map((r) => (
                    <button key={r.id} onClick={() => edit(k, r)}>
                      {title(k)} · {r.name}
                    </button>
                  )),
              )}
          </div>
        )}
      </section>
    </div>
  );
}
function App() {
  const [ar, setLang] = useState(ls.lang !== "en"),
    [light, theme] = useState(ls.theme === "light"),
    [mode, selectMode] = useState(ls.mode === "personal" ? "personal" : "demo"),
    [db, setDB] = useState(() => read(mode)),
    [previousDb, history] = useState(null),
    [pid, setPid] = useState(""),
    [page, open] = useState(fromHash),
    [focus, focusing] = useState(""),
    [days, range] = useState(30),
    [m, modal] = useState(null),
    [compact, collapse] = useState(false),
    [mobile, show] = useState(false),
    [msg, message] = useState(""),
    timer = useRef();
  const t = (a, b) => (ar ? a : b),
    l = (k) => labels[k]?.[ar ? 0 : 1] || k,
    title = (k) => nav.find((x) => x[0] === k)?.[ar ? 2 : 3] || k,
    notify = (s) => {
      message(s);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => message(""), 4200);
    };
  const close = () => modal(null),
    go = (k, id = "") => {
      focusing(typeof id === "string" ? id : "");
      if (k !== page) window.history.pushState(null, "", "#" + k);
      open(k);
      show(false);
      close();
      window.scrollTo(0, 0);
    };
  useEffect(() => {
    document.documentElement.dir = ar ? "rtl" : "ltr";
    document.documentElement.lang = ls.lang = ar ? "ar" : "en";
    document.documentElement.dataset.theme = ls.theme = light
      ? "light"
      : "dark";
    document.title = title(page) + " · AffiOS";
  }, [ar, light, page]);
  useEffect(() => {
    const onHistory = () => {
      open(fromHash());
      focusing("");
      show(false);
      close();
      window.scrollTo(0, 0);
    };
    window.addEventListener("popstate", onHistory);
    return () => window.removeEventListener("popstate", onHistory);
  }, []);
  useEffect(() => {
    let keys = (e) => {
      if (e.key === "Escape") {
        close();
        show(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        modal({ kind: "search" });
      }
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  const filter = (k) =>
    db[k].filter((r) => !pid || (k === "projects" ? r.id : r.project) === pid);
  const records = filter("records").map((r) => {
    let c = db.content.find((x) => x.id === r.content);
    return {
      ...r,
      network: db.products.find((p) => p.id === r.product)?.network,
      angle: c?.angle,
      test: c?.test,
      account: c?.account,
    };
  });
  const rows = records.filter(
      (r) => r.date >= day(1 - days) && r.date <= day(),
    ),
    previous = records.filter(
      (r) => r.date >= day(1 - 2 * days) && r.date <= day(-days),
    );
  const saved = useRef(ls.getItem("affios.v1." + mode));
  const latest = useRef(db);
  latest.current = db;
  function commit(next, run = true) {
    if (latest.current !== db) {
      notify(
        t(
          "تغيرت البيانات أثناء الطلب. راجع الحالة قبل إعادة المحاولة.",
          "Data changed during the request. Check status before retrying.",
        ),
      );
      return false;
    }
    const key = "affios.v1." + mode;
    if (!validate(next)) {
      notify(
        t("راجع الحقول والعناصر المرتبطة", "Check fields and linked items"),
      );
      return false;
    }
    try {
      if (saved.current !== ls.getItem(key)) {
        notify(
          t(
            "اتغيرت البيانات في تبويب آخر. أعد تحميل الصفحة.",
            "Data changed in another tab. Reload first.",
          ),
        );
        return false;
      }
      const automated = run ? autoRules(next) : { next, created: [] };
      next = automated.next;
      if (!validate(next)) return false;
      let raw = JSON.stringify(next);
      ls.setItem(key, raw);
      saved.current = raw;
      history(db);
      setDB(next);
      if (pid && !next.projects.some((x) => x.id === pid)) setPid("");
      notify(
        automated.created.length
          ? t("تم الحفظ وتنفيذ قواعد بعدد ", "Saved and ran workflows · ") +
              automated.created.length
          : t("تم الحفظ على هذا الجهاز", "Saved on this device"),
      );
      return true;
    } catch {
      notify(
        t(
          "مساحة المتصفح غير كافية. صدّر نسخة احتياطية.",
          "Storage full. Export a backup.",
        ),
      );
      return false;
    }
  }
  function switchMode() {
    const next = mode === "demo" ? "personal" : "demo";
    let data = read(next);
    setDB(data);
    selectMode(next);
    ls.mode = next;
    saved.current = ls.getItem("affios.v1." + next);
    history(null);
    setPid("");
    go("home");
  }
  function edit(type, row) {
    if (type !== "projects" && !db.projects.length) {
      notify(t("أنشئ أول مشروع لتنظيم بياناتك", "Create your first project"));
      type = "projects";
      row = null;
    }
    modal({ kind: "edit", type, row });
  }
  function put(k, row, hide = false) {
    const list = db[k].some((r) => r.id === row.id)
      ? db[k].map((r) => (r.id === row.id ? row : r))
      : [row, ...db[k]];
    if (commit({ ...db, [k]: list }) && hide) close();
  }
  function remove(k, row) {
    if (k === "plans" && row.run && db.content.some((x) => x.run === row.id))
      return notify(
        t(
          "الخطة مرتبطة بقائمة النشر",
          "This plan is linked to your publishing queue",
        ),
      );

    if (
      tables.some((a) =>
        db[a].some((x) =>
          ["project", "product", "account", "content", "link"].some(
            (f) => x[f] === row.id,
          ),
        ),
      )
    )
      return notify(
        t(
          "العنصر مرتبط بسجلات أخرى. أزل الارتباط أولًا.",
          "Remove links to this item first.",
        ),
      );
    if (
      confirm(t("حذف هذا العنصر؟", "Delete this item?")) &&
      commit({ ...db, [k]: db[k].filter((x) => x.id !== row.id) })
    )
      close();
  }
  function undo() {
    if (previousDb && commit(previousDb, false)) history(null);
  }
  const ctx = {
    ar,
    setLang,
    t,
    l,
    title,
    focus,
    light,
    theme,
    mode,
    switchMode,
    db,
    commit,
    previousDb,
    undo,
    filter,
    rows,
    previous,
    days,
    go,
    edit,
    remove,
    put,
    pid,
    setPid,
    close,
    modal,
    notify,
  };
  ctx.autoBase = saved;
  ctx.auto = useAutopilot(ctx);
  const due = filter("tasks").filter((r) => !r.done && r.date <= day()).length;
  const dateFilter = [
    "winners",
    "creativeLab",
    "intel",
    "manager",
    "revenue",
    "home",
    "products",
    "projects",
    "records",
    "analytics",
    "research",
    "links",
    "lab",
    "doctor",
    "returns",
    "scale",
    "analyze",
    "advisor",
  ].includes(page);
  let dest =
    {
      swipe: "assets",
      daily: "tasks",
      studio: "products",
      angles: "products",
      find: "products",
      analyze: "products",
      returns: "records",
      scale: "plans",
      calendar: "content",
      lab: "content",
      analytics: "records",
      doctor: "records",
      research: "products",
    }[page] || page;
  const sections = {
    47: t("ذكاء السوق", "Market intelligence"),
    43: t("إنتاج المحتوى", "Production"),
    38: t("التتبع والتحويل", "Tracking & conversion"),
    33: t("أدوات القرار", "Decision tools"),
    0: t("الرئيسية", "Workspace"),
    4: t("إدارة العمل", "Workflow"),
    9: t("الأداء والأرباح", "Performance"),
    13: t("أدوات النمو", "Growth tools"),
    19: t("أدوات متخصصة", "Specialized"),
    30: t("النشر والتقارير", "Publishing & reports"),
    26: t("أتمتة الحملات", "Campaign automation"),
  };
  return (
    <C.Provider value={ctx}>
      <div
        className={
          "shell " + (compact ? "compact " : "") + (mobile ? "mobile" : "")
        }
      >
        {mobile && <div className="shade" onClick={() => show(false)} />}
        <aside>
          <div className="logo row" dir="ltr" onClick={() => go("home")}>
            <img src="/mark.svg" width="36" />
            <strong>
              Affi<span>OS</span>
            </strong>
          </div>
          <nav>
            <button
              title={title("directory")}
              className={"alltools " + (page === "directory" ? "chosen" : "")}
              onClick={() => go("directory")}
            >
              <LayoutGrid size={18} />
              <span>{title("directory")}</span>
              <em>{suite.length}</em>
            </button>
            {nav
              .slice(0, -1)
              .filter(([k]) => k !== "directory")
              .map(([k, I], i) => (
                <React.Fragment key={k}>
                  {sections[i] && <h5>{sections[i]}</h5>}
                  <button
                    title={title(k)}
                    className={k === page ? "chosen" : ""}
                    onClick={() => go(k)}
                  >
                    <I size={18} />
                    <span>{title(k)}</span>
                    {k === "autopilot" && !!ctx.auto.unread && (
                      <em>{ctx.auto.unread}</em>
                    )}
                    {k === "tasks" && !!due && <em>{due}</em>}
                  </button>
                </React.Fragment>
              ))}
          </nav>
          <div className="bottom">
            <button onClick={() => go("settings")}>
              <Settings2 size={18} />
              <span>{title("settings")}</span>
            </button>
            <button className="profile" onClick={switchMode}>
              <span className="avatar">{mode === "demo" ? "D" : "M"}</span>
              <span>
                <b>
                  {mode === "demo"
                    ? t("بيانات تجريبية", "Demo workspace")
                    : t("مساحتي الشخصية", "My workspace")}
                </b>
                <small>
                  {mode === "demo"
                    ? t("ابدأ ببياناتك", "Use my data")
                    : t("استكشاف التجربة", "View demo")}
                </small>
              </span>
              <ChevronsUpDown size={16} />
            </button>
          </div>
        </aside>
        <main>
          <header className="row">
            <button
              className="plain desktop"
              onClick={() => collapse(!compact)}
            >
              <PanelRight size={20} />
            </button>
            <button className="plain hamburger" onClick={() => show(true)}>
              <Menu size={22} />
            </button>
            <div className="picker row">
              <LayersIcon />
              <select
                aria-label={title("projects")}
                value={pid}
                onChange={(e) => setPid(e.target.value)}
              >
                <option value="">{t("كل المشاريع", "All projects")}</option>
                {db.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grow" />
            <button className="toolsLink" onClick={() => go("directory")}>
              <LayoutGrid size={16} />
              {t("كل الأدوات", "All tools")} · {suite.length}
            </button>
            <button
              className="search"
              onClick={() => modal({ kind: "search" })}
            >
              <Search size={17} />
              <span>{t("بحث سريع…", "Search…")}</span>
              <kbd dir="ltr">Ctrl K</kbd>
            </button>
            <button className="plain" onClick={() => setLang(!ar)}>
              <Globe2 size={17} />
              {ar ? "EN" : "عربي"}
            </button>
            <button className="plain desktop" onClick={() => theme(!light)}>
              {light ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button
              className="plain bell"
              onClick={() => modal({ kind: "bell" })}
            >
              <Bell size={19} />
              {!!due && <i />}
            </button>
          </header>
          <div className="container">
            <div className="row spread heading wrap">
              <div className="row">
                <h1>{title(page)}</h1>
                {mode === "demo" && (
                  <button className="demo" onClick={switchMode}>
                    {t("تجربة · ابدأ ببياناتك", "Demo · Start fresh")}{" "}
                    <ArrowUpRight size={13} />
                  </button>
                )}
              </div>
              <div className="row actions">
                {dateFilter && (
                  <div className="picker row">
                    <CalendarRange size={16} />
                    <select
                      aria-label="Period"
                      value={days}
                      onChange={(e) => range(+e.target.value)}
                    >
                      {[7, 14, 30, 90].map((d) => (
                        <option key={d} value={d}>
                          {t("آخر " + d + " يوم", "Last " + d + " days")}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <button
                  className="primary"
                  onClick={() =>
                    tables.includes(dest)
                      ? edit(
                          dest,
                          page === "swipe"
                            ? { kind: "inspiration" }
                            : page === "assets"
                              ? { kind: "file" }
                              : undefined,
                        )
                      : modal({ kind: "quick" })
                  }
                >
                  <Plus size={18} />
                  {tables.includes(dest)
                    ? t("إضافة", "Add")
                    : t("إضافة سريعة", "Quick add")}
                </button>
              </div>
            </div>
            <div className="stack" key={page + mode + pid}>
              {["home", "directory", "find", "records"].includes(page) && (
                <Shortcuts home={page === "home"} />
              )}
              {page === "home" && (
                <>
                  <AutoHome />
                  <Nav8 home />
                  <ProductionNav home />
                  <Nav6 />
                  <ProBar />
                </>
              )}
              {page === "autopilot" ? (
                <Autopilot />
              ) : intelPages.some((x) => x[0] === page) ? (
                <Intelligence page={page} key={focus} />
              ) : productionPages.some((x) => x[0] === page) ? (
                <Production key={focus} page={page} />
              ) : convertPages.some((x) => x[0] === page) ? (
                <Conversion page={page} />
              ) : ["intel", "pilot", "canvas", "revenue", "manager"].includes(
                  page,
                ) ? (
                <Pro page={page} />
              ) : page === "pages" ? (
                <Pages />
              ) : page === "slides" ? (
                <Slides />
              ) : page === "report" ? (
                <Report />
              ) : page === "market" ? (
                <Market />
              ) : page === "launch" ? (
                <Launch />
              ) : page === "queue" ? (
                <Queue />
              ) : page === "sync" ? (
                <Sync />
              ) : page === "directory" ? (
                <Directory />
              ) : page === "analyze" ? (
                <Analyzer />
              ) : page === "find" ? (
                <Finder />
              ) : page === "angles" || page === "studio" ? (
                <Creative angles={page === "angles"} />
              ) : page === "assets" || page === "swipe" ? (
                <Library swipe={page === "swipe"} />
              ) : page === "daily" ? (
                <Planner />
              ) : page === "scale" ? (
                <Scale />
              ) : page === "returns" ? (
                <Returns />
              ) : page === "links" ? (
                <>
                  <LinkChecks />
                  <Collection type="links" />
                </>
              ) : page === "home" ? (
                db.projects.length ? (
                  <Dashboard />
                ) : (
                  <Zero
                    action={
                      <button
                        className="primary"
                        onClick={() => edit("projects")}
                      >
                        {t("إنشاء أول مشروع", "Create your first project")}
                      </button>
                    }
                  >
                    {t(
                      "ابدأ بمشروع، ثم أضف منتجاتك وسجل نتائجك.",
                      "Start a project, add your offers and log results.",
                    )}
                  </Zero>
                )
              ) : page === "settings" ? (
                <Settings />
              ) : page === "calendar" ? (
                <Calendar />
              ) : page === "plans" ? (
                <Studio plan />
              ) : page === "target" || page === "forecast" ? (
                <Simulator target={page === "target"} />
              ) : page === "analytics" || page === "lab" ? (
                <>
                  {page === "lab" && <Experiment />}
                  <Breakdown lab={page === "lab"} />
                </>
              ) : page === "research" ? (
                <Research />
              ) : page === "doctor" ? (
                <>
                  <Insight doctor />
                  <Doctor />
                </>
              ) : page === "advisor" ? (
                <>
                  <Insight />
                  <Advisor />
                </>
              ) : (
                <Collection type={page} />
              )}
            </div>
            <footer className="row">
              <HardDrive size={14} />
              {t("حفظ محلي على هذا الجهاز", "Stored locally on this device")}
              <button className="plain" onClick={() => go("settings")}>
                {t("النسخ الاحتياطي", "Backups")}
              </button>
            </footer>
          </div>
        </main>
        {m && <Dialog m={m} key={m.kind + (m.type || "")} />}
        {msg && (
          <div className="toast row" role="status">
            {msg}
            {previousDb && (
              <button className="plain" onClick={undo}>
                <Undo2 size={15} />
              </button>
            )}
          </div>
        )}
      </div>
    </C.Provider>
  );
}
function LayersIcon() {
  return <FolderKanban size={18} />;
}
createRoot(document.querySelector("#root")).render(<App />);

import { Conversion, Nav6 } from "./convert";
import { convertPages } from "./ui";
import { autoRules } from "./conversion";
import { Pro, ProBar } from "./pro";
import "./pro.css";

import { Production, ProductionNav } from "./production.jsx";
import { Intelligence, Nav8 } from "./intelligence.jsx";
import "./intelligence.css";
import { intelPages, productionPages } from "./ui";
import "./production.css";
