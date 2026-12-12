import React, { useState, useEffect, useRef } from "react";
import { use, Card } from "./ui";
import { Drafts, initialDesign, Palette } from "./pages";
import { download } from "./manage";
import { paint, png, archive } from "./art";
import { ArrowUp, ArrowDown, Plus, Trash2, Download } from "lucide-react";
function seed(p, t) {
  const name = p?.name || t("المنتج", "the product");
  return [
    [
      t(
        "هتستخدمه فعلًا؟ ولا العرض هو اللي شدّك؟",
        "Will you use it, or did the deal just catch your eye?",
      ),
      "",
    ],
    [
      t("ابدأ بالمشكلة", "Start with the problem"),
      p?.problem ||
        t(
          "اكتب آخر مرة واجهت فيها المشكلة. إيه اللي ضاع منك وقتها؟",
          "Recall the last time it happened. What did it cost you?",
        ),
    ],
    [
      t("جرّب مقارنة عادلة", "Make a fair comparison"),
      t(
        "اختار مهمة واحدة وقارن طريقتك الحالية باستخدام ",
        "Pick a single task. Compare your routine with ",
      ) +
        name +
        t(". احسب وقت التجهيز كمان.", ". Count setup time too."),
    ],
    [
      t("الميزة اللي تفرق معاك", "The feature that matters"),
      p?.benefit ||
        t(
          "حدد حاجة واحدة لازم تتحسن، ودور على مثال حقيقي قبل ما تدفع.",
          "Pick one thing that needs to improve. Look for evidence before paying.",
        ),
    ],
    [
      t("احسب تكلفة الاستخدام", "Calculate the cost per use"),
      t(
        "اقسم السعر الإجمالي على عدد المرات اللي هتستخدمه فيها فعلًا.",
        "Divide the full price by the number of times you will actually use it.",
      ),
    ],
    [
      t("خد قرارك على مهل", "Decide on your terms"),
      t(
        "راجع التفاصيل قبل الشراء من الرابط في البايو. قد أحصل على عمولة من الرابط.",
        "Check the details in my bio before buying. I may earn a commission from the link.",
      ),
    ],
  ].map(([title, body]) => ({ title, body }));
}
export function Slides() {
  const ctx = use(),
    { t, filter, ar, focus, notify, go } = ctx,
    products = filter("products"),
    posts = filter("content");
  const p = products.find((r) => r.id === focus) || products[0];
  const [v, set] = useState(() =>
      initialDesign(ctx, "slides", () => ({
        height: 1350,
        theme: "paper",
        brand: "@moadel_sf",
        ar,
        product: p?.id || "",
        slides: seed(p, t),
      })),
    ),
    [i, choose] = useState(0),
    [busy, wait] = useState(false),
    [valid, check] = useState(false),
    [post, select] = useState("");
  const ref = useRef(),
    s = v.slides[i];
  const project =
    products.find((x) => x.id === v.product)?.project ||
    filter("projects")[0]?.id;
  function change(k, val) {
    set({ ...v, [k]: val });
  }
  function update(k, val) {
    change(
      "slides",
      v.slides.map((o, j) => (i === j ? { ...o, [k]: val } : o)),
    );
  }
  function reorder(step) {
    let a = v.slides.slice();
    a.splice(i + step, 0, a.splice(i, 1)[0]);
    change("slides", a);
    choose(i + step);
  }
  useEffect(() => {
    let active = true;
    document.fonts.ready.then(() => {
      if (active) check(paint(ref.current, v, i));
    });
    return () => {
      active = false;
    };
  }, [v, i]);
  async function output(all) {
    wait(true);
    try {
      await document.fonts.ready;
      const files = [],
        canvas = document.createElement("canvas"),
        grid = document.createElement("canvas"),
        n = v.slides.length,
        cols = Math.min(3, n),
        h = v.height / 3;
      grid.width = cols * 376 + 16;
      grid.height = Math.ceil(n / cols) * (h + 16) + 16;
      const g = grid.getContext("2d");
      g.fillStyle = "#dedfe3";
      g.fillRect(0, 0, grid.width, grid.height);
      for (let j = 0; j < n; j++) {
        if (!all && i !== j) continue;
        if (!v.slides[j].title.trim() || !paint(canvas, v, j)) {
          choose(j);
          notify(
            t(
              "أضف عنوانًا أو اختصر نص الشريحة رقم ",
              "Add a title or shorten slide ",
            ) +
              (j + 1),
          );
          return;
        }
        const blob = await png(canvas);
        if (!all)
          return download("slide-" + (j + 1) + ".png", blob, "image/png");
        files.push([String(j + 1).padStart(2, "0") + ".png", blob]);
        g.drawImage(
          canvas,
          16 + (j % cols) * 376,
          16 + Math.floor(j / cols) * (h + 16),
          360,
          h,
        );
      }
      files.push(["preview.png", await png(grid)]);
      download("carousel.zip", await archive(files), "application/zip");
    } catch {
      notify(t("تعذر التصدير. أعد المحاولة.", "Export failed. Try again."));
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <Drafts
        tool="slides"
        project={project}
        data={v}
        load={(d) => {
          choose(0);
          set(d);
        }}
        name={v.slides[0].title}
      />
      <div className="workdesk">
        <Card cls="deskform" title={t("محتوى الشرائح", "Slide editor")}>
          <label>
            {t("تحويل منتج لكاروسيل", "Turn an offer into slides")}
            <select
              value={v.product}
              onChange={(e) => {
                const product = e.target.value;
                set({
                  ...v,
                  product,
                  slides: seed(
                    products.find((x) => x.id === product),
                    t,
                  ),
                });
                choose(0);
                select("");
              }}
            >
              <option value="">{t("قالب عام", "General template")}</option>
              {products.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <Palette theme={v.theme} change={(z) => change("theme", z)} />
          <div className="fields">
            <label>
              {t("اسم الحساب", "Handle")}
              <input
                dir="auto"
                maxLength={32}
                value={v.brand}
                onChange={(e) => change("brand", e.target.value)}
              />
            </label>
            <label>
              {t("المقاس", "Size")}
              <select
                dir="ltr"
                value={v.height}
                onChange={(e) => change("height", +e.target.value)}
              >
                {[1350, 1080, 1920].map((z) => (
                  <option key={z} value={z}>
                    1080 × {z}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="row wrap">
            {v.slides.map((_, j) => (
              <button
                key={j}
                className={i === j ? "primary" : ""}
                onClick={() => choose(j)}
              >
                {j + 1}
              </button>
            ))}
            <button
              disabled={v.slides.length >= 10}
              onClick={() => {
                change("slides", [...v.slides, { title: "", body: "" }]);
                choose(v.slides.length);
              }}
            >
              <Plus size={15} />
            </button>
          </div>
          <label>
            {i
              ? t("عنوان الشريحة", "Slide title")
              : t("هوك الغلاف", "Cover hook")}
            <textarea
              rows={2}
              maxLength={155}
              dir="auto"
              name="slideTitle"
              value={s.title}
              onChange={(e) => update("title", e.target.value)}
            />
          </label>
          {!!i && (
            <label>
              {t("النص", "Body")}
              <textarea
                rows={4}
                maxLength={390}
                dir="auto"
                name="slideBody"
                value={s.body}
                onChange={(e) => update("body", e.target.value)}
              />
            </label>
          )}
          <div className="row wrap">
            <button onClick={() => change("ar", !v.ar)}>
              {v.ar ? "RTL" : "LTR"}
            </button>
            <button disabled={i < 2} onClick={() => reorder(-1)}>
              <ArrowUp size={16} />
              {t("تقديم", "Earlier")}
            </button>
            <button
              disabled={!i || i === v.slides.length - 1}
              onClick={() => reorder(1)}
            >
              <ArrowDown size={16} />
              {t("تأخير", "Later")}
            </button>
            <button
              disabled={!i || v.slides.length <= 2}
              aria-label={t("حذف", "Remove")}
              onClick={() => {
                change(
                  "slides",
                  v.slides.filter((x, j) => j !== i),
                );
                choose(i - 1);
              }}
            >
              <Trash2 size={15} />
            </button>
          </div>
          <details>
            <summary>
              {t("استيراد من منشور محفوظ", "Import a saved post")}
            </summary>
            <select value={post} onChange={(e) => select(e.target.value)}>
              <option value="">{t("اختار المنشور", "Select post")}</option>
              {posts
                .filter((x) => !v.product || x.product === v.product)
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
            </select>
            <button
              disabled={!post}
              onClick={() => {
                const c = posts.find((x) => x.id === post);
                if (!c) return;
                const a = v.slides.slice();
                a[i] = {
                  title: c.hook || c.name,
                  body: i
                    ? (c.notes || "").replace(c.hook || c.name, "").trim()
                    : "",
                };
                change("slides", a);
              }}
            >
              {t("استخدم في الشريحة الحالية", "Apply to this slide")}
            </button>
          </details>
        </Card>
        <Card
          cls="artboard"
          title={t("المعاينة", "Preview")}
          extra={
            <bdi>
              {i + 1} / {v.slides.length}
            </bdi>
          }
        >
          <canvas ref={ref} aria-label={s.title} />
          {!valid && (
            <p role="alert">
              {t(
                "النص أطول من المساحة. اختصره أو اختر مقاسًا أطول.",
                "Shorten the text or use a taller format.",
              )}
            </p>
          )}
          <div className="row wrap">
            <button
              className="primary"
              disabled={busy}
              onClick={() => output(true)}
            >
              <Download size={15} />
              {busy
                ? "…"
                : t("كل الشرائح + المعاينة ZIP", "Slides + preview ZIP")}
            </button>
            <button disabled={busy || !valid} onClick={() => output(false)}>
              PNG
            </button>
            {v.product && (
              <button onClick={() => go("pages", v.product)}>
                {t("بناء صفحة", "Create page")}
              </button>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
