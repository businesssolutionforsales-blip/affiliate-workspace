import { themes } from "./landing.js";
export function paint(canvas, v, i) {
  const w = 1080,
    h = +v.height;
  const c = canvas.getContext("2d");
  canvas.width = w;
  canvas.height = h;
  const [red, base, , fg, muted] = themes[v.theme];
  const first = i === 0,
    last = i === v.slides.length - 1,
    s = v.slides[i],
    rtl = v.ar,
    x = rtl ? w - 84 : 84;
  const rect = (x, y, a, b, color) => {
    c.fillStyle = color;
    c.fillRect(x, y, a, b);
  };
  rect(0, 0, w, h, base);
  const label = (str, x, y, size, color, bold = 700, right = rtl) => {
    c.direction = y <= 115 || !right ? "ltr" : "rtl";
    c.textAlign = right ? "right" : "left";
    c.fillStyle = color;
    c.font = bold + " " + size + 'px "Cairo Variable",sans-serif';
    c.fillText(str, x, y, y <= 115 ? 690 : 900);
  };
  const layout = (text, size, weight, space) => {
    c.font = weight + " " + size + 'px "Cairo Variable",sans-serif';
    const lines = [];
    for (const p of text.split("\n")) {
      let line = "";
      for (const word of p.trim().split(/\s+/)) {
        const next = line ? line + " " + word : word;
        if (c.measureText(next).width <= space) line = next;
        else {
          if (line) lines.push(line);
          line = "";
          for (const letter of word) {
            if (c.measureText(line + letter).width > space) {
              lines.push(line);
              line = "";
            }
            line += letter;
          }
        }
      }
      lines.push(line);
    }
    return lines;
  };
  if (!first) {
    label(v.brand, x, 111, 36, fg);
    label(
      String(i + 1).padStart(2, "0") +
        "   /   " +
        String(v.slides.length).padStart(2, "0"),
      rtl ? 84 : w - 84,
      108,
      34,
      muted,
      700,
      !rtl,
    );
    rect(84, 158, 912, 3, muted + "55");
    for (let k = 0; k < v.slides.length; k++) {
      let step = 924 / v.slides.length;
      rect(
        84 + (rtl ? v.slides.length - 1 - k : k) * step,
        h - 95,
        step - 12,
        9,
        k <= i ? red : muted + "55",
      );
    }
  }
  const max = first ? h - 300 : h - 410;
  let title, body, total, bs, ts;
  for (ts = first ? 108 : 82; ts >= 34; ts -= 2) {
    bs = Math.round(ts * 0.69);
    title = layout(s.title, ts, 900, 900);
    body = first || !s.body ? [] : layout(s.body, bs, 600, 900);
    total =
      title.length * ts * 1.46 +
      (body.length ? 50 + body.length * bs * 1.64 : 0);
    if (total <= max) break;
  }
  if (total > max) return false;
  let y = (h - total) / 2 + (first ? 0 : 30);
  rect(rtl ? w - 222 : 84, y - 43, 138, 16, red);
  if (first) {
    c.strokeStyle = red;
    c.lineWidth = 8;
    c.beginPath();
    c.arc(rtl ? 0 : w, 0, 242, 0, Math.PI * 2);
    c.stroke();
    rect(rtl ? 0 : w - 275, h - 30, 275, 30, red);
  }
  for (const [j, line] of title.entries()) {
    label(
      line,
      x,
      y + ts * 1.03,
      ts,
      j === title.length - 1 && (first || last)
        ? v.theme === "red"
          ? "#ff4963"
          : red
        : fg,
      900,
    );
    y += ts * 1.46;
  }
  y += 50;
  for (const line of body) {
    label(line, x, y + bs * 1.05, bs, fg, 600);
    y += bs * 1.64;
  }
  return true;
}
export const png = (canvas) =>
  new Promise((ok, fail) =>
    canvas.toBlob((b) => (b ? ok(b) : fail(Error())), "image/png"),
  );
// Uncompressed ZIP entries keep already-compressed PNGs intact.
export async function archive(files) {
  let offset = 0;
  const local = [],
    central = [];
  for (const [path, blob] of files) {
    const data = new Uint8Array(await blob.arrayBuffer()),
      name = new TextEncoder().encode(path);
    let crc = -1;
    for (const b of data) {
      crc ^= b;
      for (let i = 0; i < 8; i++)
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    const header = new Uint8Array(30),
      h = new DataView(header.buffer);
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(12, 33, true);
    h.setUint32(14, ~crc, true);
    h.setUint32(18, data.length, true);
    h.setUint32(22, data.length, true);
    h.setUint16(26, name.length, true);
    const dir = new Uint8Array(46),
      d = new DataView(dir.buffer);
    d.setUint32(0, 0x02014b50, true);
    d.setUint16(4, 20, true);
    dir.set(header.slice(4), 6);
    d.setUint32(42, offset, true);
    local.push(header, name, data);
    central.push(dir, name);
    offset += 30 + name.length + data.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(
    12,
    central.reduce((s, x) => s + x.length, 0),
    true,
  );
  end.setUint32(16, offset, true);
  return new Blob([...local, ...central, end], { type: "application/zip" });
}
