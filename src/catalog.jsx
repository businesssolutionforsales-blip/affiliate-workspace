import React, { useState } from "react";
import {
  ArrowUpRight,
  Search,
  Star,
  LayoutGrid,
  Compass,
  Files,
  TrendingUp,
  BookMarked,
  AlarmClock,
  ChartPie,
  Lightbulb,
  ClipboardCheck,
} from "lucide-react";
import { use, nav, Zero } from "./ui";
export const suite = [
  [
    "analyze",
    "استخرج وصف صفحة المنتج وحدد جمهوره واعتراضاته",
    "Inspect a product page and build a buyer brief",
  ],
  [
    "find",
    "فلتر كتالوجات العروض وحدد الفرص المناسبة",
    "Filter catalogs by market, growth and payout",
  ],
  [
    "research",
    "قارن بين عائد العروض المتوقع والمحقق",
    "Compare forecast and actual EPC",
  ],
  [
    "plans",
    "حوّل هدف الشهر إلى 30 مهمة مرتبطة بمنتج",
    "Turn a monthly goal into 30 daily tasks",
  ],
  [
    "forecast",
    "ابنِ المسار وحدد أين تفقد الزيارات",
    "Model funnel drop-off with 10 templates",
  ],
  [
    "target",
    "احسب المشاهدات اللازمة لهدفك المالي",
    "Work back from a profit goal",
  ],
  [
    "studio",
    "أنشئ دفعة محتوى وجدولها في التقويم",
    "Produce and schedule creative batches",
  ],
  [
    "angles",
    "من اعتراض العميل إلى هوك ومشهد واختبار",
    "Turn objections into hooks, shots and tests",
  ],
  [
    "lab",
    "اختبر نسختين وقارن معدلات التحويل",
    "Compare two variations and quantify uncertainty",
  ],
  [
    "swipe",
    "صنّف المراجع وحوّل الفكرة إلى مسودة أصلية",
    "Organize references and adapt a concept",
  ],
  [
    "home",
    "تابع الربح والمبيعات والمشاريع في مكان واحد",
    "Track profit, commissions and projects",
  ],
  [
    "content",
    "حرّك الأفكار خلال تسع مراحل إنتاج",
    "Move ideas through nine production stages",
  ],
  [
    "links",
    "أنشئ روابط UTM وافحص صلاحيتها",
    "Build tracking URLs and check destinations",
  ],
  [
    "daily",
    "رتب المهام حسب الوقت والأولوية",
    "Fit tasks into your available time",
  ],
  [
    "assets",
    "نظّم ملفاتك المحلية واربطها بالمنتجات",
    "Save files and connect them to products",
  ],
  [
    "records",
    "سجل العمولات والمصروفات وحالات الدفع",
    "Reconcile commissions and expenses",
  ],
  [
    "doctor",
    "اكتشف نقاط التسرب وجهّز خطة تصحيح أسبوعية",
    "Diagnose losses and build a seven-day action plan",
  ],
  [
    "scale",
    "اختبر تكلفة النمو وحدود التعادل",
    "Stress-test growth and break-even costs",
  ],
  [
    "returns",
    "اعرف أي منشور يستحق تكراره",
    "Rank creatives by net profit and time",
  ],
  [
    "advisor",
    "راجع أسباب تغيّر الربح وحوّل التوصيات إلى مهام",
    "Explain profit changes and act on insights",
  ],
  [
    "market",
    "ابحث في دليل البرامج وراجع شروط العمولات",
    "Search live programs and review payout terms",
  ],
  [
    "launch",
    "أنشئ نصوص أسبوع وروابطه ومهامه دفعة واحدة",
    "Build a week of copy, links and tasks",
  ],
  [
    "queue",
    "جهّز جدول النشر وصدّر تذكيرات التقويم",
    "Prepare posts and calendar reminders",
  ],
  [
    "sync",
    "طابق معاملات Awin بروابط المنشورات",
    "Match Awin transactions to published links",
  ],
  [
    "pages",
    "شارك صفحة منتج أو مقارنة أو اختبار ترشيح",
    "Share a product page, comparison or quiz",
  ],
  [
    "slides",
    "صمّم شرائح وصدّر الصور والمعاينة في ملف ZIP",
    "Design slides and export PNGs and a contact sheet",
  ],
  [
    "report",
    "سجّل النتائج دفعة واحدة وقارن الفترات واطبع التقرير",
    "Log daily results, compare periods and print reports",
  ],
  [
    "intel",
    "حلّل صفحة العرض ونقطة التعادل والمخاطر",
    "Assess positioning, break-even and risks",
  ],
  [
    "pilot",
    "راجع خطة متكاملة بمحتواها وروابطها ومهامها",
    "Prepare campaign assets and daily assignments",
  ],
  [
    "canvas",
    "ارسم مسار الزائر واختبر التحويل والتسرب",
    "Simulate and edit branching conversion paths",
  ],
  [
    "revenue",
    "تتبّع العمولة للمنشور وعالج التعارضات",
    "Trace commissions and fix mismatches",
  ],
  [
    "manager",
    "حلّل تغيّر الربح وخطّط ليومك",
    "Explain profit changes and prioritize your day",
  ],
  [
    "tracker",
    "أنشئ رابطًا دائمًا وتابع الجلسات والنقرات",
    "Publish a measurable link and track sessions",
  ],
  [
    "designer",
    "اسحب الأقسام وخصّص نسخة الموبايل",
    "Drag page sections and customize mobile layout",
  ],
  [
    "traffic",
    "وزّع الزيارات على عروض ونسخ مختلفة",
    "Split traffic across offers and variants",
  ],
  [
    "insights",
    "قارن الانتقال للعرض بالمبيعات المسجلة",
    "Compare outbound sessions with logged sales",
  ],
  [
    "rules",
    "حوّل شروط الأداء إلى مهام وأفكار",
    "Turn results into tasks and drafts",
  ],
  [
    "batch",
    "جهّز حملة متعددة القنوات وراجع المواعيد والروابط",
    "Plan a multi-channel campaign with individual links",
  ],
  [
    "ugc",
    "صمّم مشاهد الفيديو وصدّر الترجمة وخطة التصوير",
    "Build a shot list and export timed captions",
  ],
  [
    "remix",
    "حوّل نصًا طويلًا إلى مسودات قصيرة وشرائح",
    "Adapt long-form copy to posts and slides",
  ],
  [
    "creativeLab",
    "قارن أداء الافتتاحيات والزوايا والدعوات للفعل",
    "Compare hooks, angles and calls to action",
  ],
  [
    "winners",
    "رتب المنتجات حسب فرص الربح وقوة البيانات",
    "Rank offers and compare margins",
  ],
  [
    "rivals",
    "استخرج الرسائل ومسار الزائر من صفحات المنافسين",
    "Inspect hooks, proof and destinations",
  ],
  [
    "radar",
    "تابع البحث الرائج وقارن الكلمات عبر الزمن",
    "Compare search interest over time",
  ],
  [
    "watch",
    "راقب تغيّر الأسعار والعمولات وصلاحية الروابط",
    "Check price changes, terms and expiring links",
  ],
  [
    "autopilot",
    "جدولة فحص العروض وتنبيهات الأداء ومهام المتابعة",
    "Schedule checks, performance alerts and follow-up tasks",
  ],
];
export function Directory() {
  const { t, go, title, mode } = use(),
    [q, search] = useState(""),
    [group, choose] = useState(-1),
    [stars, set] = useState(() =>
      JSON.parse(localStorage.getItem("stars." + mode) || "[]"),
    );
  const names = [
    t("الكل", "All"),
    t("البحث", "Research"),
    t("التخطيط", "Planning"),
    t("الإنتاج", "Creative"),
    t("التنظيم", "Organize"),
    t("الربحية", "Growth"),
    t("الأتمتة", "Automation"),
    t("النشر والتقارير", "Publishing & reports"),
    t("أدوات القرار", "Decision tools"),
    t("التتبع والتحويل", "Tracking & conversion"),
    t("إنتاج المحتوى", "Production"),
    t("ذكاء السوق", "Market intelligence"),
    t("المفضلة", "Favorites"),
  ];
  const active = suite
    .map(([key, a, b], i) => ({
      key,
      a,
      b,
      i,
      Icon: nav.find(([k]) => key === k)[1],
    }))
    .filter(
      ({ key, a, b, i }) =>
        (group < 0 ||
          (group === 11
            ? stars.includes(key)
            : [3, 6, 10, 15, 20, 24, 27, 32, 37, 41, 46].findIndex(
                (x) => i < x,
              ) === group)) &&
        [a, b, ...nav.find((r) => r[0] === key).slice(2)]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    );
  return (
    <>
      <div className="row wrap">
        <div className="toolsearch row grow">
          <Search size={16} />
          <input
            value={q}
            onChange={(e) => search(e.target.value)}
            placeholder={t(
              "ابحث ضمن " + suite.length + " أداة…",
              "Search " + suite.length + " tools…",
            )}
          />
        </div>
        {names.map((name, i) => (
          <button
            className={i === group + 1 ? "primary" : ""}
            key={name}
            onClick={() => choose(i - 1)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="toolgrid">
        {active.map(({ key, Icon, a, b, i }) => (
          <article key={key} className="toolbox">
            <button
              className="plain star"
              aria-label={names.at(-1)}
              onClick={() => {
                const next = stars.includes(key)
                  ? stars.filter((x) => x !== key)
                  : stars.concat(key);
                localStorage.setItem("stars." + mode, JSON.stringify(next));
                set(next);
              }}
            >
              <Star
                size={17}
                color={stars.includes(key) ? "#ffc75e" : "currentColor"}
                fill={stars.includes(key) ? "#ffc75e" : "none"}
              />
            </button>
            <button className="tile" onClick={() => go(key)} data-tool={key}>
              <span className="row">
                <i className="ico">
                  <Icon size={22} />
                </i>
                <small>{String(i + 1).padStart(2, "0")}</small>
              </span>
              <strong>{title(key)}</strong>
              <span>{t(a, b)}</span>
              <ArrowUpRight size={16} />
            </button>
          </article>
        ))}
      </div>
      {!active.length && <Zero />}
    </>
  );
}
