// Tag your room: a visitor marks the pieces in their own photo and gets a shopping list. Everything stays in this page:
// no upload, no storage, and the file's own data (camera, date, location) is never read. The photo is redrawn smaller, which leaves that data behind, also in the saved picture.
(() => {
  "use strict";
  const $ = id => document.getElementById(id), PL = window.PixelLayers, data = JSON.parse($("tr-data").textContent), items = new Map(data.items.map(r => [r[0], r]));
  const GROUPS = [["furniture", "Furniture"], ["lighting", "Lighting"], ["textiles", "Textiles"], ["decor", "Decor"], ["appliances", "Appliances"]], COLORS = ["white", "cream", "light gray", "gray", "dark gray", "black", "tan", "brown", "orange", "yellow", "olive", "green", "dark green", "teal", "light blue", "blue", "navy", "purple", "pink", "red", "dark red"];
  const SIDE = 1600, MOST = 40, canvas = $("tr-canvas"), ctx = canvas.getContext("2d", { willReadFrequently: true }), layer = $("tr-tags"), list = $("tr-list"), picker = $("tr-pick"), find = $("tr-find"), options = $("tr-options");
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const say = t => { $("tr-status").textContent = t; }, track = n => window.aduTrack && window.aduTrack(n), cap = s => s && s[0].toUpperCase() + s.slice(1);
  let tags = [], group = "all", turn = 0, spot = null, oneTint = false, dim = 1, sample = false, counted = false, nextId = 1;

  // ---------- Opening a photo ----------
  const HELP = { heic: "This browser can’t open HEIC photos. Use Safari, or save the photo as a JPG first and choose that one.", big: "This photo is too large. Choose one under 60 MB and 80 megapixels.", bad: "This file could not be opened as a photo. Choose a JPG, PNG or WebP." };
  async function open(file) {
    if (!file) return; const mine = ++turn; say("Opening your photo…"); let url = null;
    try {
      if (file.size > 60e6) throw "big";
      if (/svg/i.test(file.type)) throw "bad";
      const head = new Uint8Array(await file.slice(4, 12).arrayBuffer()), heic = /^ftyp(hei|hev|mif1|msf1)/.test(String.fromCharCode(...head)) || /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
      const img = new Image(); img.src = url = URL.createObjectURL(file);
      try { await img.decode(); } catch { throw heic ? "heic" : "bad"; }
      if (mine !== turn) return; if (img.naturalWidth * img.naturalHeight > 80e6) throw "big"; if (!img.naturalWidth) throw "bad";
      show(img, false); track("tagroom_photo");
    } catch (e) { if (mine === turn) say(HELP[e] || HELP.bad); } finally { if (url) URL.revokeObjectURL(url); }
  }
  async function openSample() {
    const mine = ++turn, img = new Image(); say("Opening the sample room…"); img.src = "studio/golden-hour.webp";
    try { await img.decode(); if (mine === turn) { show(img, true); track("tagroom_sample"); } } catch { if (mine === turn) say("The sample room could not be opened. Check your connection and try again."); }
  }
  function show(img, isSample) {                                         // an image is drawn the way it should be seen, so turned phone photos come out upright
    const k = Math.min(1, SIDE / Math.max(img.naturalWidth, img.naturalHeight)); canvas.width = Math.max(1, Math.round(img.naturalWidth * k)); canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
    ctx.imageSmoothingQuality = "high"; ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const s = Math.min(1, 200 / Math.max(canvas.width, canvas.height)), small = sheet(Math.max(1, Math.round(canvas.width * s)), Math.max(1, Math.round(canvas.height * s))); small.drawImage(canvas, 0, 0, small.canvas.width, small.canvas.height);
    const view = small.getImageData(0, 0, small.canvas.width, small.canvas.height); oneTint = PL.oneTone(view); dim = PL.dimness(view);
    sample = isSample; tags = []; group = "all"; $("tr-start").hidden = true; $("tr-work").hidden = false; canvas.setAttribute("aria-label", isSample ? "Sample living room, a concept image" : "Your room photo");
    $("tr-hint").textContent = (isSample ? "Sample room: a concept image, not a photo of a real home. " : "") + "Tap a piece to tag it."; say(""); draw(); $("tr-work").scrollIntoView({ block: "start" }); $("tr-add").focus({ preventScroll: true });
  }
  function sheet(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d", { willReadFrequently: true }); }
  function restart() { turn++; tags = []; canvas.width = canvas.height = 1; $("tr-work").hidden = true; $("tr-start").hidden = false; say(""); draw(); }

  // ---------- Color at a spot, measured by Pixel Layers ----------
  function colorAt(x, y) {
    if (oneTint) return ""; const r = Math.max(6, Math.round(Math.min(canvas.width, canvas.height) * .02)), cx = x / 100 * canvas.width, cy = y / 100 * canvas.height, left = Math.max(0, Math.round(cx - 2 * r)), top = Math.max(0, Math.round(cy - 2 * r));
    const w = Math.min(canvas.width - left, 4 * r), h = Math.min(canvas.height - top, 4 * r); if (w < 2 || h < 2) return "";
    return PL.describeColor(PL.brighten(ctx.getImageData(left, top, w, h), dim), [Math.max(0, cx - r - left) / w, Math.max(0, cy - r - top) / h, 2 * r / w, 2 * r / h])[0] || "";
  }
  const fill = (key, c) => { const how = items.get(key)?.[5] || "y"; return how === "n" || how === "a" && !["black", "white"].includes(c) ? "" : c; };
  const link = t => "https://www.amazon.com/s?" + new URLSearchParams({ k: [t.detail, t.color, t.words].map(s => s.trim()).filter(Boolean).join(" "), tag: data.tag });

  // ---------- Tags ----------
  function add(key, x, y, name) {
    if (tags.length >= MOST) return void say(`That is the most one photo can hold: ${MOST} pieces.`);
    const it = items.get(key), t = { id: nextId++, key, name: it ? it[2] : cap(name), words: it ? it[3] : name, group: it ? it[4] : "decor", x, y, measured: colorAt(x, y), detail: "" }; t.color = fill(key, t.measured); tags.push(t); group = "all"; draw();
    if (!counted) { counted = true; track("tagroom_tag"); } return t;
  }
  const label = t => [t.color, t.name.toLowerCase()].filter(Boolean).join(" ");
  const documentNow = () => PL.tagDocument({ width: canvas.width, height: canvas.height, plugin: "visitor", groups: GROUPS.map(([g, title]) => [g, title, tags.filter(t => t.group === g).map(t => [t.id, label(t), t.x, t.y, { color: t.color || null }])]).filter(g => g[2].length) });
  const shown = () => { const l = documentNow().layers.find(l => l.id === group); return l ? tags.filter(t => l.items.some(i => i.id === String(t.id))) : tags; };
  function draw() {
    const on = shown(), pressed = document.activeElement?.closest?.(".tr-tag")?.dataset.id; layer.replaceChildren(...on.map(pin)); if (pressed) layer.querySelector(`[data-id="${pressed}"]`)?.focus({ preventScroll: true });
    list.replaceChildren(...tags.map(row)); $("tr-empty").hidden = tags.length > 0; $("tr-save").hidden = $("tr-see").hidden = !tags.length; $("tr-see").textContent = `See your list (${tags.length})`;
    const layers = documentNow().layers, bar = $("tr-groups"), box = bar.firstElementChild; bar.hidden = layers.length < 2;
    box.replaceChildren(...[{ id: "all", title: "All pieces" }, ...layers].map(l => { const b = el("button", l.title); b.type = "button"; b.dataset.layer = l.id; b.setAttribute("aria-pressed", l.id === group); b.onclick = () => { group = l.id; draw(); bar.querySelector(`[data-layer="${l.id}"]`).focus({ preventScroll: true }); }; return b; }));
  }
  const number = t => tags.indexOf(t) + 1;
  function pin(t) {
    const b = el("button", String(number(t)), "tr-tag"); b.type = "button"; b.dataset.id = t.id; b.style.left = t.x + "%"; b.style.top = t.y + "%"; b.setAttribute("aria-label", `${number(t)}: ${cap(label(t))}. Arrow keys move it.`);
    const move = (x, y) => { t.x = Math.min(99, Math.max(1, x)); t.y = Math.min(99, Math.max(1, y)); b.style.left = t.x + "%"; b.style.top = t.y + "%"; };
    const settle = () => { const c = colorAt(t.x, t.y); if (t.color === fill(t.key, t.measured)) t.color = fill(t.key, c); t.measured = c; draw(); };   // a color the visitor chose is kept
    let drag = null;
    b.onpointerdown = e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, moved: false }; b.setPointerCapture(e.pointerId); };
    b.onpointermove = e => { if (!drag || !drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return; drag.moved = true; const r = canvas.getBoundingClientRect(); move((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); };
    b.onpointerup = () => { const d = drag; drag = null; if (d?.moved) settle(); else if (d) { const li = list.querySelector(`[data-id="${t.id}"]`); li.classList.add("on"); li.scrollIntoView({ block: "nearest" }); setTimeout(() => li.classList.remove("on"), 1600); } };
    b.onpointercancel = () => { drag = null; };
    b.onkeydown = e => { const step = e.shiftKey ? 5 : 1, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key]; if (d) { e.preventDefault(); move(t.x + d[0], t.y + d[1]); } else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); drop(t); } };
    b.onkeyup = e => { if (e.key.startsWith("Arrow")) settle(); };
    return b;
  }
  function drop(t) { tags = tags.filter(x => x !== t); if (!shown().length) group = "all"; draw(); say(`${t.name} removed.`); $("tr-add").focus({ preventScroll: true }); }
  function row(t) {
    const li = el("li"), head = el("div", "", "tr-name"), pick = el("select"), more = el("input"), a = el("a", "Find on Amazon", "btn"), x = el("button", "Remove", "tr-drop"); li.dataset.id = t.id;
    head.append(el("span", String(number(t)), "tr-no"), el("b", t.name), x); x.type = "button"; x.setAttribute("aria-label", "Remove " + t.name.toLowerCase()); x.onclick = () => drop(t);
    pick.append(new Option("Any color", ""), ...COLORS.map(c => new Option(cap(c), c))); pick.value = t.color; pick.setAttribute("aria-label", `Color of the ${t.name.toLowerCase()}`);
    more.type = "text"; more.maxLength = 50; more.value = t.detail; more.placeholder = "Detail: round, oak…"; more.setAttribute("aria-label", `Detail for the ${t.name.toLowerCase()}`); more.autocomplete = "off";
    const fresh = () => { a.href = link(t); const p = layer.querySelector(`[data-id="${t.id}"]`); if (p) p.setAttribute("aria-label", `${number(t)}: ${cap(label(t))}. Arrow keys move it.`); };
    pick.onchange = () => { t.color = pick.value; fresh(); }; more.oninput = () => { t.detail = more.value; fresh(); };
    a.target = "_blank"; a.rel = "sponsored noopener"; a.setAttribute("aria-label", `Find ${t.name.toLowerCase()} on Amazon (opens in new tab)`); fresh(); li.append(head, pick, more, a); return li;
  }

  // ---------- Choosing what a piece is ----------
  function ask(x, y) { spot = [x, y]; find.value = ""; offer(); picker.showModal(); if (matchMedia("(pointer:fine)").matches) find.focus(); else picker.querySelector(".tr-opts button").focus({ preventScroll: true }); options.scrollTop = 0; }
  function offer() {
    const q = find.value.trim().toLowerCase(), choice = (text, go) => { const b = el("button", text); b.type = "button"; b.onclick = go; return b; }, pickOf = r => choice(r[2], () => choose(r[0]));
    const box = (title, rows) => { const s = el("section"), d = el("div", "", "tr-opts"); d.append(...rows); s.append(el("h3", title), d); return s; };
    if (!q) return options.replaceChildren(box("Common pieces", data.quick.map(k => pickOf(items.get(k)))), ...data.rooms.map(([id, title]) => box(title, data.items.filter(r => r[1] === id).map(pickOf))));
    const hit = data.items.filter(r => (r[2] + " " + r[3]).toLowerCase().includes(q)).sort((a, b) => b[2].toLowerCase().startsWith(q) - a[2].toLowerCase().startsWith(q)), own = choice(`Use “${find.value.trim()}”`, () => choose(null));
    options.replaceChildren(box(hit.length ? "Matches" : "Not in our list", [...hit.map(pickOf), own]));
  }
  function choose(key) { const name = find.value.trim(), t = add(key, ...spot, name); picker.close(); if (t) { say(`${t.name} added.`); layer.querySelector(`[data-id="${t.id}"]`)?.focus({ preventScroll: true }); } }
  find.oninput = offer; find.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); if (find.value.trim()) options.querySelector(".tr-opts button")?.click(); } };
  picker.onclick = e => { if (e.target === picker) picker.close(); };

  // ---------- Saving and printing ----------
  function picture() {
    const W = canvas.width, u = Math.max(W, 700) / 100, rows = shown().map(t => [number(t), cap([t.detail, label(t)].filter(Boolean).join(" "))]), two = W > canvas.height && rows.length > 3, per = two ? Math.ceil(rows.length / 2) : rows.length, H = canvas.height, c = sheet(W, Math.round(H + u * (per * 5 + 13)));
    c.fillStyle = "#fbf9f5"; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.drawImage(canvas, 0, 0);
    const dot = (x, y, r, n) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = "#363b2e"; c.fill(); c.lineWidth = r * .16; c.strokeStyle = "#fff"; c.stroke(); c.fillStyle = "#fff"; c.font = `600 ${r * 1.05}px 'Helvetica Neue',Arial,sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(n, x, y + r * .05); };
    for (const t of shown()) dot(t.x / 100 * W, t.y / 100 * H, u * 2.1, number(t));
    rows.forEach(([n, text], i) => { const x = u * 4 + (two && i >= per ? W / 2 : 0), y = H + u * (5.5 + i % per * 5); dot(x, y, u * 1.6, n); c.fillStyle = "#28261f"; c.textAlign = "left"; c.font = `${u * 2.5}px 'Helvetica Neue',Arial,sans-serif`; c.fillText(text, x + u * 3, y, W / (two ? 2 : 1) - u * 9); });
    c.fillStyle = "#655f55"; c.textAlign = "left"; c.font = `${u * 1.8}px 'Helvetica Neue',Arial,sans-serif`; c.fillText((sample ? "Concept image, not a photo of a real home. " : "") + "Made at sbui79.github.io/adu-models · Powered by Pixel Layers", u * 2.4, c.canvas.height - u * 3.2, W - u * 5); return c.canvas;
  }
  async function save() {
    const blob = await new Promise(ok => picture().toBlob(ok, "image/jpeg", .9)); if (!blob) return say("The picture could not be made. Try again."); const file = new File([blob], "my-room-tags.jpg", { type: "image/jpeg" }); track("tagroom_save");
    if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; } }   // on phones the share sheet can save to Photos
    const a = el("a"), url = URL.createObjectURL(blob); a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000); say("Picture saved.");
  }
  async function print() { const img = new Image(); img.alt = ""; img.src = picture().toDataURL("image/jpeg", .9); await img.decode(); $("tr-sheet").replaceChildren(img); track("tagroom_print"); window.print(); }
  addEventListener("afterprint", () => $("tr-sheet").replaceChildren());

  canvas.onclick = e => { const r = canvas.getBoundingClientRect(); ask((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); };
  $("tr-add").onclick = () => { let x = 50, y = 50; while (tags.some(t => Math.hypot(t.x - x, t.y - y) < 6) && y < 90) { x += 8; if (x > 80) { x = 26; y += 10; } } ask(x, y); };
  $("tr-file").onchange = e => { open(e.target.files[0]); e.target.value = ""; }; $("tr-sample").onclick = openSample; $("tr-other").onclick = () => $("tr-file").click(); $("tr-picture").onclick = save; $("tr-print").onclick = print; $("tr-clear").onclick = restart;
  for (const n of ["dragover", "drop"]) addEventListener(n, e => { if (!e.dataTransfer?.types.includes("Files")) return; e.preventDefault(); if (n === "drop") open(e.dataTransfer.files[0]); });
  window.tagRoom = { canvas, add, draw, get tags() { return tags; }, document: documentNow, picture };   // for the page's tests
})();
