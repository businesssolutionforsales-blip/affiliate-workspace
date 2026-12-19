import React, { useEffect, useMemo, useState } from "react";
import { use, Card, Zero } from "./ui";
import { eligible } from "./autopilot.js";
import { Cloud, RefreshCw, Pause, Play, ScanLine, BellRing, ShieldCheck, LogOut, Trash2, Mail, CheckCircle2 } from "lucide-react";
import "./cloud-autopilot.css";

const PROJECT_URL = "https://iiiyrnlrsfbumtdttpbf.supabase.co";
const PUBLIC_KEY = "sb_publishable_qlEcjZwk0tOjEIcttUyOEg_nTnHA1MN";
const FUNCTION_URL = PROJECT_URL + "/functions/v1/affiliate-autopilot";
const SESSION_KEY = "affios.cloud.session";

function readSession() {
  try {
    const value = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    return value?.access_token ? value : null;
  } catch { return null; }
}
function saveSession(data) {
  const expiry = Number(data.expires_at || 0);
  const session = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    token_type: data.token_type || "bearer",
    expires_at: expiry > 1e12 ? expiry : Date.now() + Number(data.expires_in || 3600) * 1000,
  };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}
async function responseJson(response) {
  let data = {};
  try { data = await response.json(); } catch {}
  if (!response.ok) throw new Error(data.msg || data.message || data.error_description || data.error || "Request failed (" + response.status + ")");
  return data;
}
async function refreshSession(session) {
  if (session.expires_at > Date.now() + 60000) return session;
  if (!session.refresh_token) throw new Error("Session expired. Sign in again.");
  const response = await fetch(PROJECT_URL + "/auth/v1/token?grant_type=refresh_token", {
    method: "POST",
    headers: { apikey: PUBLIC_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  });
  return saveSession(await responseJson(response));
}
async function getUser(session) {
  const response = await fetch(PROJECT_URL + "/auth/v1/user", {
    headers: { apikey: PUBLIC_KEY, Authorization: "Bearer " + session.access_token },
  });
  return responseJson(response);
}
async function cloudAction(session, action, payload = {}) {
  const fresh = await refreshSession(session);
  const response = await fetch(FUNCTION_URL, {
    method: "POST",
    headers: { apikey: PUBLIC_KEY, Authorization: "Bearer " + fresh.access_token, "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...payload }),
  });
  return { session: fresh, data: await responseJson(response) };
}
const stamp = (value) => value ? new Date(value).toLocaleString() : "—";

export function CloudAutopilot() {
  const { db, mode, t, auto, switchMode } = use();
  const [session, setSession] = useState(readSession);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [account, setAccount] = useState("");
  const [cloud, setCloud] = useState({ offers: [], alerts: [], runs: [] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const selected = useMemo(
    () => eligible(db, auto.plan).filter((p) => /^https:\/\//i.test(p.url)),
    [db, auto.plan],
  );
  const activeCount = cloud.offers.filter((x) => x.status === "active").length;
  const unread = cloud.alerts.filter((x) => !x.read_at).length;

  async function load(current = session) {
    if (!current) return;
    setBusy(true);
    setError("");
    try {
      const result = await cloudAction(current, "list");
      setSession(result.session);
      const user = await getUser(result.session);
      setAccount(user.email || "");
      setCloud(result.data || { offers: [], alerts: [], runs: [] });
    } catch (e) {
      setError(e.message || t("تعذر تحميل بيانات السحابة", "Could not load cloud data"));
      if (/expired|unauthorized|jwt/i.test(e.message || "")) {
        sessionStorage.removeItem(SESSION_KEY);
        setSession(null);
      }
    } finally { setBusy(false); }
  }

  useEffect(() => {
    if (!session?.access_token) return;
    let cancelled = false;
    (async () => {
      setBusy(true);
      setError("");
      try {
        const fresh = await refreshSession(session);
        if (cancelled) return;
        setSession(fresh);
        const user = await getUser(fresh);
        if (cancelled) return;
        setAccount(user.email || "");
        const result = await cloudAction(fresh, "list");
        if (!cancelled) {
          setSession(result.session);
          setCloud(result.data || { offers: [], alerts: [], runs: [] });
        }
      } catch (e) {
        if (!cancelled) {
          setError(e.message || t("تعذر الاتصال بالسحابة", "Cloud connection failed"));
          if (/expired|unauthorized|jwt/i.test(e.message || "")) {
            sessionStorage.removeItem(SESSION_KEY);
            setSession(null);
          }
        }
      } finally { if (!cancelled) setBusy(false); }
    })();
    return () => { cancelled = true; };
  }, [session?.access_token]);

  async function sendCode() {
    setBusy(true); setError(""); setMessage("");
    try {
      const redirect = window.location.origin + window.location.pathname + "#autopilot";
      const endpoint = PROJECT_URL + "/auth/v1/otp?redirect_to=" + encodeURIComponent(redirect);
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { apikey: PUBLIC_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), create_user: true }),
      });
      await responseJson(response);
      setSent(true);
      setMessage(t("بعتنالك رسالة تحقق. افتح الرابط أو أدخل رمز البريد هنا.", "Verification email sent. Open its link or enter the email code here."));
    } catch (e) {
      setError(e.message || t("تعذر إرسال رسالة التحقق", "Could not send the verification email"));
    } finally { setBusy(false); }
  }

  async function verifyCode() {
    if (!email.trim() || !code.trim()) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(PROJECT_URL + "/auth/v1/verify", {
        method: "POST",
        headers: { apikey: PUBLIC_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ type: "email", email: email.trim(), token: code.trim() }),
      });
      const data = await responseJson(response);
      setSession(saveSession(data));
      setCode(""); setSent(false);
      setMessage(t("تم تسجيل الدخول بأمان.", "Signed in securely."));
    } catch (e) {
      setError(e.message || t("رمز التحقق غير صحيح أو انتهت صلاحيته", "Invalid or expired verification code"));
    } finally { setBusy(false); }
  }

  async function syncSelected() {
    if (!selected.length || selected.length > 25) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const offers = selected.map((p) => ({
        local_offer_id: p.id,
        name: p.name,
        url: p.url,
        project_name: db.projects.find((x) => x.id === p.project)?.name || "",
        network: p.network || "",
        registry_slug: p.registry || "",
        commission_rate: p.registryRate || p.rate || "",
        cookie_days: p.cookie == null || p.cookie === "" ? null : Number(p.cookie),
        fee: p.fee == null || p.fee === "" ? null : Number(p.fee),
      }));
      const result = await cloudAction(session, "sync", {
        interval_minutes: Number(auto.plan.hours || 24) * 60,
        offers,
      });
      setSession(result.session);
      setMessage(t("تمت مزامنة ", "Synced ") + result.data.saved + t(" عرضًا. العروض التي أزلتها من الاختيار توقفت.", " offers. Offers removed from the selection were paused."));
      await load(result.session);
    } catch (e) {
      setError(e.message || t("تعذرت مزامنة العروض", "Could not sync selected offers"));
    } finally { setBusy(false); }
  }

  async function perform(action, payload = {}, success = "") {
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await cloudAction(session, action, payload);
      setSession(result.session);
      if (success) setMessage(success);
      await load(result.session);
    } catch (e) {
      setError(e.message || t("تعذر تنفيذ العملية", "Action failed"));
    } finally { setBusy(false); }
  }

  async function logout() {
    try {
      if (session?.access_token) await fetch(PROJECT_URL + "/auth/v1/logout", {
        method: "POST",
        headers: { apikey: PUBLIC_KEY, Authorization: "Bearer " + session.access_token },
      });
    } catch {}
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null); setCloud({ offers: [], alerts: [], runs: [] }); setAccount("");
    setMessage(t("تم تسجيل الخروج.", "Signed out."));
  }

  if (mode === "demo") {
    return (
      <Card title={t("الأتمتة السحابية للعروض المختارة", "Cloud monitoring · selected offers")}>
        <p>{t("انتقل إلى مساحتك الشخصية أولًا. لن نرسل أي بيانات من مساحة التجربة إلى السحابة.", "Switch to your personal workspace first. Demo data is never sent to the cloud.")}</p>
        <button className="primary" onClick={switchMode}>{t("فتح مساحتي الشخصية", "Open my workspace")}</button>
      </Card>
    );
  }

  return (
    <Card cls="cloudAuto" title={t("الأتمتة السحابية للعروض المختارة", "Cloud monitoring · selected offers")}
      extra={<span className={"cloudState " + (activeCount ? "on" : "")}><Cloud size={15} /> {activeCount} {t("نشط", "active")}</span>}>
      <p className="cloudIntro">
        {t(
          "فحص حقيقي في الخلفية حتى بعد إغلاق المتصفح. يتم رفع بيانات العروض التي اخترتها فقط: الاسم والرابط والشبكة وبيانات العمولة/مدة التتبع. لا نرفع المبيعات أو العمولات المسجلة أو الحملات أو الروابط الشخصية أو ملفاتك.",
          "Checks continue after you close the browser. Only selected offer metadata is synced: name, page URL, network and commission/cookie details. Sales, recorded commissions, campaigns, personal tracking links and files stay local.",
        )}
      </p>
      {!session ? (
        <div className="cloudLogin">
          <div className="row"><ShieldCheck size={19} /><b>{t("دخول آمن بالبريد الإلكتروني", "Secure email sign-in")}</b></div>
          <label>{t("البريد الإلكتروني", "Email")}
            <input dir="ltr" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          <div className="row wrap">
            <button className="primary" disabled={busy || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())} onClick={sendCode}>
              <Mail size={16} /> {busy ? "…" : t("إرسال رابط / رمز الدخول", "Send sign-in link / code")}
            </button>
          </div>
          {sent && <div className="cloudVerify">
            <label>{t("رمز التحقق من البريد (إن ظهر)", "Email verification code (if provided)")}
              <input dir="ltr" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" />
            </label>
            <button disabled={busy || !code.trim()} onClick={verifyCode}>{t("تأكيد الرمز", "Verify code")}</button>
          </div>}
          <small>{t("يمكنك أيضًا الضغط على رابط الدخول داخل رسالة البريد. لا نطلب كلمة مرورك ولا نخزنها.", "You can also open the sign-in link in the email. We never ask for or store your password.")}</small>
        </div>
      ) : (
        <div className="cloudWorkspace">
          <div className="cloudAccount row wrap spread">
            <span><CheckCircle2 size={16} /> {account || t("تم تسجيل الدخول", "Signed in")}</span>
            <button className="plain" disabled={busy} onClick={logout}><LogOut size={15} /> {t("خروج", "Sign out")}</button>
          </div>
          <div className="cloudStats">
            <div><small>{t("العروض المحفوظة", "Saved offers")}</small><b>{cloud.offers.length}</b></div>
            <div><small>{t("الفحوص النشطة", "Active checks")}</small><b>{activeCount}</b></div>
            <div><small>{t("تنبيهات غير مقروءة", "Unread alerts")}</small><b>{unread}</b></div>
            <div><small>{t("آخر فحص", "Last check")}</small><b>{stamp(cloud.offers.reduce((latest, x) => !latest || (x.last_checked_at && x.last_checked_at > latest) ? x.last_checked_at : latest, ""))}</b></div>
          </div>
          <div className="cloudActions row wrap">
            <button className="primary" disabled={busy || !selected.length || selected.length > 25} onClick={syncSelected}><Cloud size={16} /> {t("مزامنة الاختيارات وتشغيل السحابة", "Sync selected & activate cloud")}</button>
            <button disabled={busy || !activeCount} onClick={() => perform("run-now", { offer_ids: cloud.offers.filter((x) => x.status === "active").map((x) => x.id) }, t("اكتمل الفحص الفوري", "Immediate check completed"))}><ScanLine size={16} /> {t("فحص الآن", "Check now")}</button>
            <button disabled={busy || !activeCount} onClick={() => perform("pause", {}, t("تم إيقاف الفحص السحابي", "Cloud checks paused"))}><Pause size={16} /> {t("إيقاف", "Pause")}</button>
            <button disabled={busy || !cloud.offers.some((x) => x.status === "paused")} onClick={() => perform("resume", {}, t("تم استئناف الفحص السحابي", "Cloud checks resumed"))}><Play size={16} /> {t("استئناف", "Resume")}</button>
            <button disabled={busy} onClick={() => load()}><RefreshCw size={16} /> {t("تحديث", "Refresh")}</button>
          </div>
          {selected.length > 25 && <p className="cloudError">{t("يمكن مزامنة 25 عرضًا كحد أقصى. قلّل الاختيارات أولًا.", "You can sync up to 25 offers. Reduce the selection first.")}</p>}
          <small className="cloudNote">{t("عامل الجدولة يعمل كل 5 دقائق، وينفّذ كل عرض عند موعده المختار. أول فحص يحدد خط الأساس؛ التنبيهات تظهر عند التغير بعد ذلك. قد تُحتسب طلبات الصفحات زيارات لدى بعض البرامج.", "The scheduler wakes every 5 minutes and checks each offer at its chosen interval. The first check establishes a baseline; later changes create alerts. Page requests may count as visits with some programs.")}</small>
          <div className="cloudSection">
            <b>{t("العروض في السحابة", "Cloud offers")} · {cloud.offers.length}</b>
            {!cloud.offers.length ? <Zero>{t("لم تتم مزامنة عروض بعد. اختر صفحات في الجدولة المحلية ثم اضغط مزامنة الاختيارات.", "No offers synced yet. Select pages in the local schedule, then sync your selection.")}</Zero> : cloud.offers.map((offer) => (
              <div className="cloudOffer" key={offer.id}>
                <div className="grow">
                  <b>{offer.name}</b><small dir="ltr">{offer.url}</small>
                  <small>{offer.project_name} · {offer.network} · {offer.status === "active" ? t("نشط", "Active") : t("متوقف", "Paused")}</small>
                  <small>{t("آخر فحص", "Last check")}: {stamp(offer.last_checked_at)} · {t("التالي", "Next")}: {stamp(offer.next_check_at)}</small>
                  {offer.last_error && <small className="cloudError">{offer.last_error}</small>}
                  {offer.last_snapshot?.price && <small>{t("السعر", "Price")}: {offer.last_snapshot.price} {offer.last_snapshot.currency || ""} · {t("العمولة", "Commission")}: {offer.last_snapshot.rate || "—"}</small>}
                </div>
                <button className="plain" title={t("حذف العرض وسجله", "Delete offer and history")} disabled={busy} onClick={() => confirm(t("حذف هذا العرض وسجل فحوصه وتنبيهاته؟", "Delete this offer and its check history and alerts?")) && perform("delete-offer", { offer_id: offer.id }, t("تم حذف العرض", "Offer deleted"))}><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
          <div className="cloudSection">
            <div className="row spread wrap"><b><BellRing size={16} /> {t("تنبيهات التغيّر", "Change alerts")} · {unread}</b>
              <button disabled={busy || !unread} onClick={() => perform("mark-read", { alert_ids: cloud.alerts.filter((x) => !x.read_at).map((x) => x.id) }, t("تم تحديد التنبيهات كمقروءة", "Alerts marked as read"))}>{t("تحديد الكل كمقروء", "Mark all read")}</button>
            </div>
            {!cloud.alerts.length ? <Zero>{t("لا توجد تنبيهات حتى الآن. التغييرات ستظهر هنا.", "No alerts yet. Changes will appear here.")}</Zero> : cloud.alerts.map((alert) => (
              <div className={"cloudAlert " + (alert.read_at ? "" : "unread")} key={alert.id}>
                <div className="grow"><small>{stamp(alert.created_at)} · {alert.severity}</small><b>{alert.title}</b><span>{alert.detail}</span></div>
              </div>
            ))}
          </div>
          <div className="cloudSection">
            <b>{t("سجل آخر الفحوص", "Recent check history")}</b>
            {!cloud.runs.length ? <Zero>{t("لم تبدأ الفحوص بعد.", "No checks have run yet.")}</Zero> : cloud.runs.slice(0, 8).map((run) => (
              <div className="cloudRun" key={run.id}>
                <span className={run.status === "success" ? "ok" : "cloudError"}>{run.status === "success" ? t("نجح", "Success") : t("تعذّر", "Failed")}</span>
                <span>{cloud.offers.find((x) => x.id === run.offer_id)?.name || "Offer"}</span>
                <small>{stamp(run.created_at)} · HTTP {run.http_status || "—"} · {run.changed_fields?.length || 0} {t("تغييرات", "changes")}</small>
              </div>
            ))}
          </div>
        </div>
      )}
      {message && <p className="cloudSuccess" role="status">{message}</p>}
      {error && <p className="cloudError" role="alert">{error}</p>}
      {busy && <small>{t("جارٍ الاتصال…", "Working…")}</small>}
      <small className="cloudFoot">{t("يمكنك استخدام السحابة فقط في مساحتك الشخصية. تتم حماية السجلات بحسابك، ويمكنك إيقاف الجدولة أو حذف أي عرض في أي وقت.", "Cloud monitoring is available only in your personal workspace. Records are scoped to your account; pause monitoring or delete any offer at any time.")}</small>
    </Card>
  );
}
