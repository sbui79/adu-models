// Show one group of markers at a time. Reads the Pixel Layers documents on the page (script.pl-doc, made by site-build/room_tags.py).
// The markers themselves, their pop-ups and their links are unchanged and still work if this file does not load.
(() => {
  "use strict";
  const bar = document.querySelector(".pl-bar"), source = document.querySelector("script.pl-doc"); if (!bar || !source) return;
  let docs; try { docs = JSON.parse(source.textContent); } catch { return; }
  const buttons = [...bar.querySelectorAll("button")], scene = document.querySelector(".feature .scene");
  const inLayer = (doc, id) => doc.layers.filter(l => l.id === id).flatMap(l => l.items.map(t => t.id));
  function show(id) {
    for (const b of buttons) b.setAttribute("aria-pressed", b.dataset.layer === id);
    if (scene) {                                                          // a room look: studio/app.js places the markers and decides how many fit
      scene.dataset.show = id === "all" ? "" : inLayer(docs[0], id).join();
      document.dispatchEvent(new Event("pl:show"));
      return;
    }
    if (window.hideHot) window.hideHot(true);
    for (const doc of docs) {                                             // a plan page: one document per picture
      const on = id === "all" ? null : inLayer(doc, id), wrap = document.querySelector(`.gal img[src$="/${CSS.escape(doc.photo.name)}.jpg"]`)?.closest(".hotwrap");
      wrap?.querySelectorAll(".hot").forEach(b => b.classList.toggle("pl-off", !!on && !on.includes(b.dataset.k)));
    }
  }
  bar.addEventListener("click", e => { const b = e.target.closest("button"); if (b) show(b.dataset.layer); });
  // Opening a category in a look's list already shows that category on the picture, so the buttons step back.
  if (scene) document.querySelector(".collection")?.addEventListener("toggle", e => { if (e.target.open && scene.dataset.show) show("all"); }, true);
  bar.hidden = false;
})();
