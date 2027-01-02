// An exact copy of Pixel Layers' format check, used only by the tests. Keep it the same as layer-engine/schema.mjs there.
// The Pixel Layers document: one photo, described as a stack of independent layers. Ours; no dependencies. Works in Node, pages and workers.
// Regions are fractions of the photo as shown (already turned upright), so they survive resizing.
export const FORMAT = "pixel-layers/document", FORMAT_VERSION = "0.2";
export const STATUS = ["ok", "empty", "withheld", "off", "failed"];   // withheld = the file holds something we chose not to repeat; off = not run unless asked
export const KINDS = ["recorded", "measured", "suggested"];           // read from the file | computed from pixels by our code | a model's guess
export const STATES = ["accepted", "rejected", "edited"];             // what a person said about one entry; kept in document.reviews, never mixed into the layers
const isObj = v => v !== null && typeof v === "object" && !Array.isArray(v), num = v => typeof v === "number" && Number.isFinite(v), unit = v => num(v) && v >= 0 && v <= 1, str = v => typeof v === "string" && v.trim().length > 0, ring = g => Array.isArray(g) && g.length > 2 && g.every(p => Array.isArray(p) && p.length === 2 && p.every(unit));

export function checkRegion(r, at, bad) {
  if (r === null) return;
  if (!isObj(r)) return void bad.push(`${at}: must be null or an object`);
  if (r.shape === "box") { if (![r.x, r.y, r.w, r.h].every(unit)) bad.push(`${at}: box needs x, y, w, h from 0 to 1`); else if (!(r.w > 0 && r.h > 0) || r.x + r.w > 1.0002 || r.y + r.h > 1.0002) bad.push(`${at}: box is empty or leaves the photo`); }
  else if (r.shape === "polygons") { if (!Array.isArray(r.rings) || !r.rings.length || !r.rings.every(ring)) bad.push(`${at}: polygons needs rings of at least 3 [x, y] points from 0 to 1`); }   // several parts, and holes; fill with the even-odd rule
  else bad.push(`${at}: unknown shape ${JSON.stringify(r.shape)}`);
}
// Returns a list of problems; an empty list means the document is valid.
export function validate(d) {
  const bad = [];
  if (!isObj(d)) return ["not an object"];
  if (d.format !== FORMAT) bad.push("format: unknown"); if (d.formatVersion !== FORMAT_VERSION) bad.push("formatVersion: not supported");
  if (!isObj(d.photo) || !(d.photo.width > 0 && d.photo.height > 0)) bad.push("photo: needs width and height");
  if (!isObj(d.engine) || !str(d.engine.version)) bad.push("engine: needs a version");
  if (!Array.isArray(d.layers)) return [...bad, "layers: must be a list"];
  const seen = new Set(), ids = new Set();
  d.layers.forEach((l, i) => {
    const at = `layers[${i}]`;
    if (!isObj(l) || !str(l.id)) return void bad.push(`${at}: needs an id`);
    if (seen.has(l.id)) bad.push(`${at}: repeated id ${l.id}`); seen.add(l.id);
    if (!str(l.title)) bad.push(`${at}: needs a title`); if (!KINDS.includes(l.kind)) bad.push(`${at}: unknown kind`); if (!STATUS.includes(l.status)) bad.push(`${at}: unknown status`);
    const models = isObj(l.source) && Array.isArray(l.source.models) && l.source.models.every(m => isObj(m) && str(m.id) && str(m.revision)) ? l.source.models.map(m => m.id) : null;
    if (!models || !str(l.source.plugin) || !isObj(l.source.settings)) bad.push(`${at}: source needs a plugin, its settings, and models with id and revision`);
    if (l.kind === "suggested" && models && !models.length) bad.push(`${at}: a suggested layer must name its models`);
    if (!Array.isArray(l.items)) return void bad.push(`${at}: items must be a list`);
    if ((l.status === "ok") !== l.items.length > 0) bad.push(`${at}: status ${l.status} does not fit ${l.items.length} items`);
    l.items.forEach((t, k) => {
      const w = `${at}.items[${k}]`;
      if (!isObj(t) || !str(t.id) || !str(t.label)) return void bad.push(`${w}: needs id and label`);
      if (ids.has(t.id)) bad.push(`${w}: repeated id ${t.id}`); ids.add(t.id);
      // Some models give no score. Then both fields are null; a number is never made up.
      if (t.score === null ? t.scoreType !== null : l.kind !== "suggested" || !unit(t.score) || !str(t.scoreType)) bad.push(`${w}: needs a score from 0 to 1 with a scoreType, or null for both; only suggestions have scores`);
      if (l.kind === "suggested" ? !Array.isArray(t.models) || !t.models.length || !t.models.every(m => models?.includes(m)) : t.models !== undefined) bad.push(`${w}: a suggestion must say which of the layer's models it came from`);
      checkRegion(t.region, `${w}.region`, bad); if (!isObj(t.attributes)) bad.push(`${w}: attributes must be an object`);
    });
  });
  if (!Array.isArray(d.reviews)) bad.push("reviews: must be a list");
  else d.reviews.forEach((r, i) => { const at = `reviews[${i}]`; if (!isObj(r) || !ids.has(r.item)) bad.push(`${at}: no such entry`); else { if (!STATES.includes(r.state)) bad.push(`${at}: unknown state`); if (!str(r.by) || !str(r.at) || !Number.isFinite(Date.parse(r.at))) bad.push(`${at}: needs who and when`); if ((r.state === "edited") !== str(r.label)) bad.push(`${at}: an edit needs the new label, and only an edit has one`); } });
  return bad;
}
