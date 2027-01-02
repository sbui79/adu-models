// Pixel Layers for this site: the tag format and the color measuring. No models, no recognition, no network, no storage.
// Copied from Pixel Layers 0.2 (layer-engine/schema.mjs, layer-engine/tone.mjs, pipeline.js): keep them the same there and here. site-build/pixel-layers-schema.mjs checks the format.
// Used by tag-room.js in the browser and by the tests in Node.
(function (root, make) { if (typeof module !== "undefined") module.exports = make(); else root.PixelLayers = make(); })(globalThis, function () {
  "use strict";

  // ---------- The document: one picture described as a stack of layers ----------
  const FORMAT = "pixel-layers/document", FORMAT_VERSION = "0.2";

  // ---------- Color, measured in OKLab so that steps match what people see ----------
  function oklch(r, g, b) {
    const f = c => { c /= 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
    r = f(r); g = f(g); b = f(b);
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    const A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
  }
  function colorName(r, g, b) {
    const [L, C, h] = oklch(r, g, b);
    if (L < .24 || L < .32 && C < .035) return "black";
    if (C < .028) return L > .92 ? "white" : L > .72 ? "light gray" : L > .45 ? "gray" : "dark gray";
    if (h >= 45 && h < 110 && L > .8 && C < .085) return "cream";
    if (h < 12 || h >= 345) return L > .68 ? "pink" : "red";
    if (h < 38) return L > .76 ? "pink" : L < .38 ? "dark red" : "red";
    if (h < 72) return L < .6 || C < .1 ? "brown" : "orange";
    if (h < 112) return L < .55 ? h < 90 ? "brown" : "olive" : C < .085 ? "tan" : "yellow";
    if (h < 165) return L < .4 ? "dark green" : "green";
    if (h < 215) return "teal";
    if (h < 285) return L < .36 ? "navy" : L > .78 ? "light blue" : "blue";
    if (h < 325) return "purple";
    return "pink";
  }
  // Counts colors inside the box, favors the middle, and discounts colors that are just as common in a ring around it.
  function describeColor(image, box) {
    const { data, width: W, height: H } = image, inside = {}, outside = {};
    const [x, y, w, h] = [box[0] * W, box[1] * H, box[2] * W, box[3] * H], mx = w * .18, my = h * .18, step = Math.max(1, Math.sqrt((w + 2 * mx) * (h + 2 * my) / 9000));
    let sumIn = 0, sumOut = 0;
    for (let py = Math.max(0, y - my); py < Math.min(H, y + h + my); py += step) for (let px = Math.max(0, x - mx); px < Math.min(W, x + w + mx); px += step) {
      const i = (Math.floor(py) * W + Math.floor(px)) * 4, name = colorName(data[i], data[i + 1], data[i + 2]), u = (px - x) / w - .5, v = (py - y) / h - .5;
      if (Math.abs(u) <= .5 && Math.abs(v) <= .5) { const k = Math.exp(-3.2 * (u * u + v * v)); inside[name] = (inside[name] || 0) + k; sumIn += k; } else { outside[name] = (outside[name] || 0) + 1; sumOut++; }
    }
    const list = Object.entries(inside).map(([name, n]) => { const share = n / sumIn, around = (outside[name] || 0) / (sumOut || 1); return { name, share, score: share - .6 * Math.min(share, around) }; }).sort((a, b) => b.score - a.score);
    const [a, b] = list;
    return !a ? [] : b && b.score > .4 * a.score && b.share > .12 ? [a.name, b.name] : [a.name];
  }

  // Is the picture black and white, or one tint such as sepia? Then naming colors in it would be wrong.
  function oneTone({ data }) {
    const n = data.length / 4, step = Math.max(1, Math.floor(n / 40000)), bin = Array.from({ length: 32 }, () => [0, 0, 0]), px = [];
    for (let i = 0; i < n; i += step) { const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2], k = Math.min(31, (.2126 * r + .7152 * g + .0722 * b) >> 3), t = bin[k]; t[0]++; t[1] += r - g; t[2] += b - g; px.push([k, r - g, b - g, Math.max(r, g, b) - Math.min(r, g, b)]); }
    const near = (v, share) => v.sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * share))], tint = px.reduce((s, p) => s + p[3], 0) / px.length;
    if (near(px.map(p => p[3]), .995) <= 10) return true;
    return tint >= 5 && tint < 70 && bin.filter(t => t[0] > px.length * .005).length > 3 && near(px.map(([k, a, c]) => Math.hypot(a - bin[k][1] / bin[k][0], c - bin[k][2] / bin[k][0])), .99) <= 10;
  }

  // How much to brighten a dim photo before naming colors: compares its brightest tenth, without the very brightest, with a well lit room. 1 = leave it alone, 2 = the most.
  // Checked on 255 pieces in our room pictures whose names say their color: 181 named right with it, 173 without.
  const toLight = v => (v / 255) ** 2.2, toValue = v => 255 * Math.min(1, v) ** (1 / 2.2);
  function dimness({ data }) {
    const all = []; for (let i = 0; i < data.length; i += 4) all.push(.2126 * toLight(data[i]) + .7152 * toLight(data[i + 1]) + .0722 * toLight(data[i + 2]));
    const top = all.sort((a, b) => b - a).slice(Math.floor(all.length * .05), Math.ceil(all.length * .1)); return Math.min(2, Math.max(1, .8 / (top.reduce((s, v) => s + v, 0) / top.length || 1)));
  }
  function brighten(image, by) { if (by > 1) for (let i = 0; i < image.data.length; i++) if (i % 4 < 3) image.data[i] = toValue(toLight(image.data[i]) * by); return image; }

  // Tags that a person, or our page, put on a picture. Recorded, never suggested: no model is involved, so there is no score.
  // groups: [[id, title, [[item id, label, x, y, extra], ...]], ...] with x and y in percent of the picture.
  function tagDocument({ width, height, name, plugin, groups }) {
    return { format: FORMAT, formatVersion: FORMAT_VERSION, photo: { width, height, ...(name ? { name } : {}) }, engine: { version: "0.2" }, reviews: [],
      layers: groups.map(([id, title, items]) => ({ id, title, kind: "recorded", status: items.length ? "ok" : "empty", source: { plugin, models: [], settings: {} },
        items: items.map(([item, label, x, y, extra]) => ({ id: String(item), label, score: null, scoreType: null, region: null, attributes: { at: [+(x / 100).toFixed(4), +(y / 100).toFixed(4)], ...extra } })) })) };
  }

  return { FORMAT, FORMAT_VERSION, colorName, describeColor, oneTone, dimness, brighten, tagDocument };
});
