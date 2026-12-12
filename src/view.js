import { unpack, landing } from "./landing.js";
async function view() {
  const key = location.hash.slice(1);
  try {
    const data = await unpack(key);
    if (location.hash.slice(1) !== key) return;
    const page = document.createElement("iframe");
    page.setAttribute(
      "sandbox",
      "allow-scripts allow-popups allow-popups-to-escape-sandbox",
    );
    page.title = document.title = data.headline;
    page.srcdoc = landing(data);
    document.body.replaceChildren(page);
  } catch {
    const p = document.createElement("p");
    p.textContent =
      "رابط الصفحة غير مكتمل أو تالف · Invalid or incomplete page link";
    document.body.replaceChildren(p);
  }
}
addEventListener("hashchange", view);
view();
