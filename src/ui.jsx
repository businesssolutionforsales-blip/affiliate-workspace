import {
  LayoutGrid,
  PanelsTopLeft,
  GalleryHorizontalEnd,
  FileChartColumn,
  Compass,
  TrendingUp as ScaleIcon,
  BookMarked,
  AlarmClock,
  ChartPie,
  Lightbulb,
  ClipboardCheck,
} from "lucide-react";
import React, { createContext, useContext, useState } from "react";
import {
  LayoutDashboard,
  Layers3,
  Package,
  Users,
  Clapperboard,
  CalendarDays,
  ListChecks,
  Link2,
  ChartNoAxesCombined,
  Wallet,
  FlaskConical,
  GalleryVerticalEnd,
  Settings2,
  Sparkles,
  WandSparkles,
  Map,
  Target,
  ScanSearch,
  FolderOpen,
  ArrowUpRight,
  ArrowDownRight,
  MousePointerClick,
  ShoppingBag,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  SquarePen,
  SlidersHorizontal,
  Activity,
  GitFork,
} from "lucide-react";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { day, stats, group } from "./model";
export const C = createContext(),
  use = () => useContext(C);
export const pages = [
  ["directory", LayoutGrid, "كل الأدوات", "All tools"],
  ["analyze", ClipboardCheck, "محلّل المنتج", "Product analyzer"],
  ["find", Compass, "اكتشاف الفرص", "Opportunity finder"],
  ["angles", Lightbulb, "الزوايا التسويقية", "Angle generator"],
  ["swipe", BookMarked, "مكتبة الإلهام", "Swipe file"],
  ["daily", AlarmClock, "مخطط اليوم", "Daily planner"],
  ["scale", TrendingUp, "محاكاة التوسع", "Scaling simulator"],
  ["returns", ChartPie, "ربحية المحتوى", "Content ROI"],
];
import {
  BrainCircuit,
  Rocket,
  Workflow,
  Split as Attribution,
  Bot,
} from "lucide-react";
export const proPages = [
  ["intel", BrainCircuit, "ذكاء المنتج", "Product intelligence"],
  ["pilot", Rocket, "مخطط الحملات", "Campaign autopilot"],
  ["canvas", Workflow, "الفانيل المرئي", "Visual funnel"],
  ["revenue", Attribution, "مصادر العمولات", "Revenue attribution"],
  ["manager", Bot, "مدير الأفلييت", "Affiliate manager"],
];
import { Shuffle, Waypoints } from "lucide-react";
export const convertPages = [
  ["tracker", MousePointerClick, "التتبع الذكي", "Smart tracker"],
  ["designer", PanelsTopLeft, "محرّر الهبوط", "Page studio"],
  ["traffic", Shuffle, "توزيع الزيارات", "Link rotator"],
  ["insights", ChartNoAxesCombined, "نتائج الفانيل", "Funnel analytics"],
  ["rules", Waypoints, "قواعد الأتمتة", "Workflows"],
];
import { Film, Layers, Repeat2, ChartSpline } from "lucide-react";
import {
  Trophy as Win8,
  Binoculars as Spy8,
  Radar as Radar8,
  BellRing as Bell8,
} from "lucide-react";
export const intelPages = [
  ["winners", Win8, "فرص المنتجات", "Product finder"],
  ["rivals", Spy8, "تحليل المنافسين", "Competitor research"],
  ["radar", Radar8, "رادار الترندات", "Trend radar"],
  ["watch", Bell8, "مراقبة العروض", "Offer monitor"],
];
export const productionPages = [
  ["batch", Layers, "إنتاج الدفعات", "Batch production"],
  ["ugc", Film, "استوديو UGC", "UGC studio"],
  ["remix", Repeat2, "إعادة توظيف المحتوى", "Repurpose"],
  ["creativeLab", ChartSpline, "تحليل الإبداعات", "Creative lab"],
];
export const nav = [
  ["home", LayoutDashboard, "نظرة عامة", "Overview"],
  ["projects", Layers3, "المشاريع", "Projects"],
  ["products", Package, "المنتجات", "Products"],
  ["accounts", Users, "الحسابات", "Accounts"],
  ["content", Clapperboard, "إدارة المحتوى", "Content"],
  ["calendar", CalendarDays, "التقويم", "Calendar"],
  ["tasks", ListChecks, "المهام", "Tasks"],
  ["links", Link2, "روابط التتبع", "Tracking links"],
  ["assets", GalleryVerticalEnd, "مدير الملفات", "Asset manager"],
  ["records", Wallet, "السجل المالي", "Finance"],
  ["analytics", ChartNoAxesCombined, "تحليل الأداء", "Analytics"],
  ["lab", FlaskConical, "مختبر التجارب", "Experiments"],
  ["doctor", Activity, "تشخيص الحملات", "Diagnostics"],
  ["research", ScanSearch, "مقارنة العروض", "Research"],
  ["plans", Map, "الاستراتيجيات", "Strategies"],
  ["studio", WandSparkles, "مصنع المحتوى", "Content factory"],
  ["forecast", GitFork, "بناء الفانيل", "Funnel builder"],
  ["target", Target, "مخطط الأرباح", "Goal planner"],
  ["advisor", Sparkles, "المستشار الذكي", "AI advisor"],
  ...pages,
  ["market", Compass, "بحث البرامج", "Program search"],
  ["launch", WandSparkles, "تجهيز حملة", "Build campaign"],
  ["queue", CalendarDays, "قائمة النشر", "Publishing queue"],
  ["sync", Wallet, "مزامنة العمولات", "Commission sync"],
  ["pages", PanelsTopLeft, "صانع صفحات البيع", "Page builder"],
  ["slides", GalleryHorizontalEnd, "استوديو الكاروسيل", "Carousel studio"],
  ["report", FileChartColumn, "تقرير المنشورات", "Post report"],
  ...proPages,
  ...convertPages,
  ...productionPages,
  ...intelPages,
  ["autopilot", Radar8, "التشغيل التلقائي", "Autopilot"],
  ["settings", Settings2, "الإعدادات", "Settings"],
];
export const labels = {
  posts: ["عدد المنشورات", "Posts"],
  reach: ["مشاهدات لكل منشور", "Views per post"],
  unit: ["إنتاج المنشور ($)", "Cost per post ($)"],
  refund: ["المرتجعات %", "Reversals %"],
  breakSales: ["مبيعات التعادل", "Break-even sales"],
  breakeven: ["منشورات التعادل", "Break-even posts"],
  cpa: ["التكلفة للبيع", "Cost per sale"],
  trafficEffect: ["أثر حجم النقرات", "Click volume"],
  yieldEffect: ["أثر عائد النقرة", "EPC effect"],
  costEffect: ["أثر التكاليف", "Cost effect"],
  localFile: ["مرفق محلي", "Attachment"],
  report: ["تقرير", "Report"],
  hook: ["الهوك", "Hook"],
  minutes: ["المدة بالدقائق", "Minutes"],
  expiry: ["انتهاء العرض", "Offer expiry"],
  tags: ["الوسوم", "Tags"],
  niche: ["التخصص", "Niche"],
  volume: ["حجم البحث", "Search volume"],
  growth: ["النمو %", "Growth %"],
  traffic: ["المصادر المسموحة", "Allowed channels"],
  kit: ["مواد ترويجية", "Creatives"],
  yes: ["متاحة", "Available"],
  no: ["غير متاحة", "Unavailable"],
  unknown: ["غير معلوم", "Unknown"],
  category: ["بند الإنفاق", "Category"],
  ads: ["إعلانات", "Advertising"],
  subscription: ["اشتراكات", "Subscriptions"],
  productionCost: ["تكلفة إنتاج", "Production cost"],
  misc: ["أخرى", "Other"],
  name: ["الاسم أو العنوان", "Name or title"],
  project: ["المشروع", "Project"],
  product: ["المنتج", "Product"],
  account: ["الحساب", "Account"],
  channel: ["المنصة", "Channel"],
  content: ["المحتوى", "Content"],
  link: ["رابط التتبع", "Link"],
  network: ["شبكة الأفلييت", "Network"],
  market: ["السوق المستهدف", "Market"],
  goal: ["هدف صافي الربح ($)", "Profit goal ($)"],
  price: ["سعر المنتج ($)", "Price ($)"],
  fee: ["العمولة لكل بيعة ($)", "Commission per sale ($)"],
  cookie: ["أيام الكوكيز", "Cookie days"],
  demand: ["الطلب (1–5)", "Demand (1–5)"],
  competition: ["المنافسة (1–5)", "Competition (1–5)"],
  url: ["الرابط الأصلي", "Original URL"],
  source: ["المصدر", "UTM source"],
  medium: ["الوسيط", "UTM medium"],
  campaign: ["الحملة", "UTM campaign"],
  param: ["اسم حقل التتبع", "Sub ID parameter"],
  sub: ["معرّف التتبع", "Sub ID value"],
  notes: ["التفاصيل والملاحظات", "Details and notes"],
  date: ["التاريخ", "Date"],
  angle: ["الزاوية التسويقية", "Marketing angle"],
  priority: ["الأولوية", "Priority"],
  stage: ["مرحلة الإنتاج", "Stage"],
  status: ["الحالة", "Status"],
  amount: ["العمولة الإجمالية ($)", "Total commission ($)"],
  cost: ["المصروفات", "Expenses"],
  views: ["المشاهدات", "Views"],
  clicks: ["النقرات", "Clicks"],
  sales: ["المبيعات", "Sales"],
  revenue: ["العمولات", "Commissions"],
  net: ["صافي الربح", "Net profit"],
  hours: ["ساعات العمل", "Work hours"],
  ctr: ["نسبة النقر %", "CTR %"],
  cvr: ["نسبة التحويل %", "Conversion %"],
  epc: ["العائد للنقرة", "EPC"],
  roi: ["العائد %", "ROI %"],
  rpm: ["العائد لكل ألف مشاهدة", "RPM"],
  hourly: ["الربح بالساعة", "Profit per hour"],
  paid: ["مستلمة", "Paid"],
  approved: ["مؤكدة", "Approved"],
  pending: ["معلّقة", "Pending"],
  rejected: ["مرفوضة", "Rejected"],
  active: ["نشط", "Active"],
  paused: ["متوقف", "Paused"],
  normal: ["عادية", "Normal"],
  high: ["عالية", "High"],
  idea: ["فكرة", "Ideas"],
  research: ["بحث", "Research"],
  script: ["السكريبت", "Script"],
  production: ["الإنتاج", "Production"],
  editing: ["المونتاج", "Editing"],
  scheduled: ["مجدول", "Scheduled"],
  published: ["منشور", "Published"],
  analysis: ["التحليل", "Analysis"],
  recycle: ["إعادة الاستخدام", "Repurpose"],
  kind: ["النوع", "Type"],
  audience: ["الجمهور", "Audience"],
  problem: ["مشكلة الجمهور", "Audience pain point"],
  benefit: ["الميزة الأساسية", "Key benefit"],
  days: ["عدد الأيام", "Days"],
  fixed: ["تكاليف ثابتة ($)", "Fixed costs ($)"],
  cpc: ["تكلفة الزيارة ($)", "Cost per visit ($)"],
  bridge: ["الانتقال للعرض %", "Bridge CTR %"],
  visits: ["الزيارات", "Visits"],
  daily: ["مشاهدات يومية", "Daily views"],
  limit: ["أقصى تكلفة زيارة للتعادل", "Break-even CPC"],
  test: ["اسم التجربة", "Experiment"],
  done: ["مكتملة", "Done"],
  open: ["مطلوبة", "To do"],
  todo: ["قيد التنفيذ", "In progress"],
  inspiration: ["إلهام", "Inspiration"],
  file: ["ملف خارجي", "External file"],
  prompt: ["برومبت", "Prompt"],
  scriptAsset: ["سكريبت", "Script"],
  budget: ["الميزانية ($)", "Budget ($)"],
};
export const num = (n, p = 2) =>
  n == null || !Number.isFinite(+n)
    ? "—"
    : (+n).toLocaleString("en-US", { maximumFractionDigits: p });
export const cash = (n) =>
  n == null ? "—" : (n < 0 ? "−" : "") + "$" + num(Math.abs(n));
export const fmt = (k, v) =>
  ["sales", "clicks", "views", "visits", "daily", "hours"].includes(k)
    ? num(v)
    : ["roi", "ctr", "cvr"].includes(k) && v != null
      ? num(v) + "%"
      : cash(v);
export function Totals({ data, keys }) {
  const { l } = use();
  return (
    <div className="totals">
      {keys.split(" ").map((k) => (
        <div key={k}>
          <small>{l(k)}</small>
          <strong dir="ltr">{fmt(k, data[k])}</strong>
        </div>
      ))}
    </div>
  );
}
export function Zero({ children, action }) {
  const { t } = use();
  return (
    <div className="zero">
      <FolderOpen size={28} />
      {children || t("لا توجد بيانات حتى الآن", "No data yet")}
      {action}
    </div>
  );
}
export function Card({ title, extra, children, cls = "" }) {
  return (
    <section className={"box " + cls}>
      {title && (
        <div className="row spread">
          <h2>{title}</h2>
          {extra}
        </div>
      )}
      {children}
    </section>
  );
}
export function More({ page }) {
  const { t, go, ar } = use(),
    Arrow = ar ? ChevronLeft : ChevronRight;
  return (
    <button className="plain accent" onClick={() => go(page)}>
      {t("عرض الكل", "View all")} <Arrow size={15} />
    </button>
  );
}
export function TaskList({ rows }) {
  const { put, edit, db, t, ar } = use();
  return rows.length ? (
    rows.map((r) => (
      <div className="item row" key={r.id}>
        <button
          aria-label={t("تغيير الحالة", "Toggle task")}
          className={"tick " + (r.done ? "checked" : "")}
          onClick={() => put("tasks", { ...r, done: !r.done })}
        >
          {r.done && <Check size={14} />}
        </button>
        <button
          className={"plain grow " + (r.done ? "strike" : "")}
          onClick={() => edit("tasks", r)}
        >
          {(!ar && r.en) || r.name}
        </button>
        <small>
          {r.date === day()
            ? db.projects.find((p) => p.id === r.project)?.name
            : r.date}
        </small>
      </div>
    ))
  ) : (
    <Zero />
  );
}
export const colors = [
  "#ff2247",
  "#9876ff",
  "#33b5ff",
  "#ffc35a",
  "#26d4ab",
  "#fb88b6",
  "#6480ef",
  "#9aadb9",
  "#c1ec62",
];
export function Platform({ channel }) {
  return (
    <span className="row" dir="ltr">
      <i className={"platform " + channel}>{channel?.[0] || "–"}</i>
      {channel}
    </span>
  );
}
function Split({ rows }) {
  const { t, l } = use(),
    [key, set] = useState("channel"),
    s = stats(rows),
    groups = group(rows, key).filter((g) => g.revenue > 0);
  let end = 0,
    background = groups
      .map(({ revenue }, i) => {
        let start = end;
        end += (revenue / s.revenue) * 100;
        return (
          colors[i % 9] +
          " " +
          start +
          "% " +
          (end - Math.min(0.55, (end - start) / 6)) +
          "%,var(--panel) 0 " +
          end +
          "%"
        );
      })
      .join(",");
  return (
    <Card
      cls="split"
      title={t("مصادر العمولات", "Commission mix")}
      extra={
        <select
          className="mini"
          value={key}
          onChange={(e) => set(e.target.value)}
        >
          {["channel", "network"].map((k) => (
            <option key={k} value={k}>
              {l(k)}
            </option>
          ))}
        </select>
      }
    >
      {groups.length ? (
        <>
          <div
            className="donut"
            style={{ background: "conic-gradient(" + background + ")" }}
          >
            <div>
              <small>{t("الإجمالي", "Total")}</small>
              <strong dir="ltr">{cash(s.revenue)}</strong>
            </div>
          </div>
          <div className="legend">
            {groups.map(({ id, revenue }, i) => (
              <div className="row" key={id}>
                <i className="dot" style={{ background: colors[i % 9] }} />
                <bdi className="grow">{id || "—"}</bdi>
                <b dir="ltr">{cash(revenue)}</b>
                <small dir="ltr">{num((revenue * 100) / s.revenue, 1)}%</small>
              </div>
            ))}
          </div>
        </>
      ) : (
        <Zero />
      )}
    </Card>
  );
}
function Spark({ data, k, color }) {
  const vals = data.map((d) => d[k]),
    low = Math.min(...vals),
    span = Math.max(...vals) - low || 1;
  const line = vals
    .map(
      (v, i) =>
        (i ? "L" : "M") +
        (i * 110) / (vals.length - 1) +
        " " +
        (32 - (28 * (v - low)) / span),
    )
    .join(" ");
  return (
    <svg className="spark" viewBox="0 0 110 40">
      <defs>
        <linearGradient id={k} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor={color} stopOpacity=".25" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={line + " L110 40 H0Z"} fill={"url(#" + k + ")"} />
      <path
        d={line}
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
export function Dashboard() {
  const { t, l, db, rows, previous, days, go, edit, filter, ar } = use(),
    [pair, set] = useState(0),
    s = stats(rows),
    old = stats(previous),
    data = Array.from({ length: days }, (_, i) => {
      let date = day(i - days + 1);
      return { date, ...stats(rows.filter((r) => r.date === date)) };
    }),
    types = [
      ["revenue", "cost"],
      ["net", "revenue"],
      ["clicks", "sales"],
    ][pair];
  const today = filter("tasks")
    .filter((r) => r.date <= day() && (!r.done || r.date === day()))
    .sort((a, b) => a.done - b.done || a.date.localeCompare(b.date));
  return (
    <>
      <div className="metrics">
        {["revenue", "net", "clicks", "sales"].map((k, i) => {
          const Icon = [Wallet, TrendingUp, MousePointerClick, ShoppingBag][i],
            color = ["#ff2448", "#2ed39b", "#9a84ff", "#44baff"][i],
            delta = old[k] ? ((s[k] - old[k]) / Math.abs(old[k])) * 100 : null,
            Arrow = delta < 0 ? ArrowDownRight : ArrowUpRight;
          return (
            <section className="box metric" key={k}>
              <div className="row">
                <span
                  className="ico"
                  style={{ background: color + "16", color }}
                >
                  <Icon size={18} />
                </span>
                {l(k)}
              </div>
              <strong dir="ltr">{fmt(k, s[k])}</strong>
              <Spark data={data.slice(-16)} k={k} color={color} />
              <div className="row change">
                <b className={delta < 0 ? "loss" : "win"} dir="ltr">
                  {delta === null ? (
                    "—"
                  ) : (
                    <>
                      <Arrow size={14} />
                      {num(Math.abs(delta), 1)}%
                    </>
                  )}
                </b>
                {t("عن الفترة السابقة", "vs previous")}
              </div>
            </section>
          );
        })}
      </div>
      <div className="two">
        <Card
          title={t("الأداء بمرور الوقت", "Performance over time")}
          extra={
            <select
              className="mini"
              value={pair}
              onChange={(e) => set(+e.target.value)}
            >
              <option value="0">{t("الدخل والإنفاق", "Income & spend")}</option>
              <option value="1">{l("net")}</option>
              <option value="2">{l("clicks")}</option>
            </select>
          }
        >
          <div className="row keys">
            {types.map((k, i) => (
              <span className="row" key={k}>
                <i
                  className="dot"
                  style={{ background: i ? "#9099a7" : "#ff2144" }}
                />
                {l(k)}
              </span>
            ))}
          </div>
          <div dir="ltr" className="plot">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 10, right: 10, bottom: 0, left: 0 }}
              >
                <defs>
                  <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
                    <stop stopColor="#ff1239" stopOpacity=".35" />
                    <stop offset="1" stopColor="#ff1239" stopOpacity=".015" />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="var(--line)"
                  strokeDasharray="4 5"
                />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v) =>
                    new Date(v + "T12:00").toLocaleDateString(
                      ar ? "ar-EG-u-nu-latn" : "en-GB",
                      { month: "short", day: "numeric" },
                    )
                  }
                  minTickGap={22}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={13}
                  height={38}
                />
                <YAxis
                  width={49}
                  tickFormatter={(v) => (pair === 2 ? "" : "$") + num(v)}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--panel)",
                    border: "1px solid var(--line)",
                    borderRadius: 10,
                  }}
                  formatter={(v, k) => [fmt(k, v), l(k)]}
                />
                {types.map((k, i) => (
                  <Area
                    key={k}
                    dataKey={k}
                    type="monotone"
                    strokeWidth={i ? 2 : 2.8}
                    stroke={i ? "#929aa6" : "#ff2144"}
                    strokeDasharray={i ? "5 5" : ""}
                    fill={i ? "none" : "url(#fill)"}
                    fillOpacity={1}
                    isAnimationActive={false}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Split rows={rows} />
      </div>
      <div className="two">
        <Card
          title={t("أفضل المنتجات", "Top products")}
          extra={<More page="products" />}
        >
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {["product", "network", "sales", "revenue", "epc"].map(
                    (k) => (
                      <th key={k}>{l(k)}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {group(rows, "product")
                  .filter((g) => g.id)
                  .slice(0, 5)
                  .map((g, i) => {
                    const p = db.products.find((x) => x.id === g.id);
                    return (
                      <tr key={g.id} onClick={() => edit("products", p)}>
                        <td>
                          <span className="row">
                            <i
                              className="ico"
                              style={{
                                color: colors[i],
                                background: colors[i] + "18",
                              }}
                            >
                              <Package size={16} />
                            </i>
                            <bdi>{p?.name}</bdi>
                          </span>
                        </td>
                        <td>{p?.network}</td>
                        <td>{g.sales}</td>
                        <td>
                          <b>{cash(g.revenue)}</b>
                        </td>
                        <td>{cash(g.epc)}</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
          {!rows.some((g) => g.product) && <Zero />}
        </Card>
        <Card
          title={t("مهام اليوم", "Today’s tasks")}
          extra={
            <button className="square" onClick={() => edit("tasks")}>
              <Plus size={18} />
            </button>
          }
        >
          <TaskList rows={today.slice(0, 4)} />
          <More page="tasks" />
        </Card>
      </div>
    </>
  );
}
