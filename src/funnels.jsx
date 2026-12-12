import React from "react";
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { use, Card, num } from "./ui";
import { uid } from "./model";
export const conversion = (stages) =>
  100 * stages.reduce((fraction, x) => (fraction * x.rate) / 100, 1);
export function Journey({ stages, setStages, visits }) {
  const { t } = use();
  const templates = [
    ["Direct", []],
    ["Bridge Page", [[t("نقرات زر العرض", "Offer CTA"), 75]]],
    [
      "Quiz",
      [
        [t("بدء الاختبار", "Quiz starts"), 65],
        [t("إكمال الأسئلة", "Completions"), 80],
        [t("اختيار التوصية", "Recommendation clicks"), 45],
      ],
    ],
    [
      "Pinterest",
      [
        [t("قراءة المقال", "Article readers"), 70],
        [t("فتح مقارنة المنتجات", "Comparison views"), 60],
        [t("الانتقال للمنتج", "Product clicks"), 40],
      ],
    ],
    [
      "Email",
      [
        [t("تسجيل البريد", "Opt-ins"), 38],
        [t("فتح الرسالة", "Opens"), 55],
        [t("الضغط على الرابط", "Email clicks"), 12],
      ],
    ],
    [
      "Instagram",
      [
        [t("رسالة خاصة", "DM requests"), 40],
        [t("قراءة الرد", "Reply views"), 80],
        [t("فتح العرض", "Offer clicks"), 35],
      ],
    ],
    [
      "YouTube",
      [
        [t("فتح صفحة المراجعة", "Review views"), 82],
        [t("النقر على المنتج", "Product clicks"), 50],
      ],
    ],
    [
      "UGC Ads",
      [
        [t("مشاهدة العرض التوضيحي", "Demo views"), 65],
        [t("ضغط زر الشراء", "CTA clicks"), 40],
      ],
    ],
    [
      "Comparison",
      [
        [t("استخدام الفلاتر", "Filter users"), 55],
        [t("فتح التفاصيل", "Detail views"), 70],
        [t("زيارة المتجر", "Store visits"), 60],
      ],
    ],
    [
      "Lead Magnet",
      [
        [t("تحميل الدليل", "Downloads"), 40],
        [t("قراءة التوصية", "Readers"), 50],
        [t("فتح الرابط", "Clicks"), 25],
      ],
    ],
  ];
  const move = (i, by) => {
    let a = stages.slice();
    [a[i], a[i + by]] = [a[i + by], a[i]];
    setStages(a);
  };
  function update(i, x) {
    setStages(stages.map((a, j) => (j === i ? { ...a, ...x } : a)));
  }
  let n = visits;
  return (
    <Card
      title={t("بناء مسار العميل", "Customer journey")}
      extra={<b dir="ltr">{num(conversion(stages))}%</b>}
    >
      <div className="row wrap">
        {templates.map(([name, steps]) => (
          <button
            key={name}
            onClick={() =>
              setStages(
                steps.map(([name, rate]) => ({ name, rate, id: uid() })),
              )
            }
          >
            {name}
          </button>
        ))}
      </div>
      <p>
        {t(
          "اختر قالبًا وغيّر مراحله بين أول زيارة وصفحة المنتج. كل نسبة محسوبة من المرحلة السابقة. الأرقام الافتراضية أمثلة للتجربة.",
          "Pick a template and customize the journey between initial visits and product clicks. Rates apply to the previous stage. Defaults are examples.",
        )}
      </p>
      <b>
        {t("الزيارات الأولية", "Initial visits")} · {num(visits)}
      </b>
      {stages.map((s, i) => {
        let before = n;
        n *= s.rate / 100;
        return (
          <div key={s.id} className="item row wrap">
            <input
              aria-label={t("المرحلة", "Stage")}
              className="grow"
              style={{ minWidth: "135px" }}
              value={s.name}
              maxLength={60}
              onChange={(e) => update(i, { name: e.target.value })}
            />
            <input
              aria-label={t("نسبة المرور", "Pass rate")}
              type="number"
              step="any"
              min="0"
              max="100"
              style={{ width: 90 }}
              value={s.rate}
              onChange={(e) =>
                update(i, {
                  rate:
                    e.target.value === ""
                      ? ""
                      : Math.min(100, Math.max(0, +e.target.value)),
                })
              }
            />
            %
            <div className="row">
              <b dir="ltr">{num(n)}</b>
              <small>
                {t("فقد", "Lost")} {num(before - n)}
              </small>
              <button
                type="button"
                disabled={!i}
                className="square"
                onClick={() => move(i, -1)}
              >
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                disabled={i === stages.length - 1}
                className="square"
                onClick={() => move(i, 1)}
              >
                <ArrowDown size={15} />
              </button>
              <button
                type="button"
                className="square danger"
                onClick={() => setStages(stages.filter((x) => x.id !== s.id))}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        );
      })}
      <div className="row spread wrap" style={{ marginTop: 16 }}>
        <button
          onClick={() =>
            setStages([
              ...stages,
              { id: uid(), rate: 50, name: t("مرحلة جديدة", "New step") },
            ])
          }
        >
          <Plus size={15} />
          {t("إضافة مرحلة", "Add stage")}
        </button>
        <b>
          {t("نقرات الأفلييت", "Affiliate clicks")} · {num(n)}
        </b>
      </div>
    </Card>
  );
}
