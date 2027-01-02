/* Event hooks for the ADU calculator and model pages. Sends events to GoatCounter (no cookies) when its script is loaded.
   If GoatCounter is blocked or not loaded, everything still works and events are only kept in memory (window.__aduEvents).
   Events: calc_start, calc_complete, calc_print, cta_kit_click, cta_model_click, cta_builder_click, cta_calc_click (model page button),
           save_click (Save to Pinterest), amazon_click (any Amazon button),
           tagroom_photo, tagroom_sample, tagroom_tag (first tag only), tagroom_save, tagroom_print (Tag your room; nothing about the photo or the pieces).
   Sent to GoatCounter: the event name plus the page path only, e.g. "calc_complete-calculator-san-jose". Event paths never start with "/".
   The referring page address is sent without its query or fragment.
   Never sent: square feet, city/model choices, or any typed text. Those stay in memory (props) for tests only.
   Local testing: GoatCounter ignores localhost. Open any page with ?gclocal=1 to allow it (this file sets allow_local before count.js loads).
   Add ?adudebug=1 to see events in the console. Load this file BEFORE the GoatCounter count.js tag. */
(function (w) {
  'use strict';
  var seen = w.__aduEvents = w.__aduEvents || [];
  var pending = [];
  var debug = /[?&]adudebug=1/.test(w.location.search);
  w.goatcounter = w.goatcounter || {};
  w.goatcounter.no_onload = true; // we send the pageview ourselves, below, so we control what is sent
  if (/[?&]gclocal=1/.test(w.location.search)) w.goatcounter.allow_local = true;

  // count.js sends location.search as "q" with every hit. Our URLs can hold the visitor's choices (city, model, sqft, finish),
  // so we only pass campaign parameters through (utm_*, ref, src, source, campaign) and drop everything else.
  var KEEP = /^(utm_source|utm_medium|utm_campaign|utm_content|utm_term|ref|src|source|campaign)$/i;
  function safeSearch(search) {
    var out = [];
    String(search || '').replace(/^\?/, '').split('&').forEach(function (kv) {
      if (!kv) return; var k = kv.split('=')[0]; try { k = decodeURIComponent(k); } catch (e) { return; }
      if (KEEP.test(k)) out.push(kv);
    });
    return out.length ? '?' + out.join('&') : '';
  }
  w.__aduSafeSearch = safeSearch;
  var booted = false;
  function boot() {
    var gc = w.goatcounter;
    if (booted) return true;
    if (!gc || typeof gc.count !== 'function' || typeof gc.get_data !== 'function') return false;
    booted = true;
    var orig = gc.get_data;
    gc.get_data = function (v) {
      var d = orig.call(gc, v); d.q = safeSearch(w.location.search);
      // The referrer can be one of our calculator addresses, with the visitor's choices in it: send it without query or fragment.
      if (d.r) d.r = String(d.r).split(/[?#]/)[0];
      return d;
    };
    gc.count({ path: w.location.pathname }); // the pageview: explicit path, no query string
    return true;
  }

  function pagePart() {
    // "/adu-models/calculator/san-jose.html" -> "calculator-san-jose" ; hub -> "calculator"
    var p = w.location.pathname.replace(/^\/adu-models\//, '').replace(/^\/+/, '').replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/+$/, '');
    p = p.replace(/[^a-zA-Z0-9_\/-]/g, '').replace(/\//g, '-');
    return p || 'home';
  }
  function send(name) {
    var gc = w.goatcounter;
    if (!booted && !boot()) return false;
    if (!gc || typeof gc.count !== 'function') return false;
    try { gc.count({ path: name + '-' + pagePart(), title: name, event: true }); return true; } catch (e) { return true; }
  }
  function flush() { if (!boot()) return false; var left = []; pending.forEach(function (n) { if (!send(n)) left.push(n); }); pending = left; return !left.length; }
  function schedule() {
    var tries = 0, t = w.setInterval(function () { tries++; if (flush() || tries > 12) w.clearInterval(t); }, 500);
  }

  schedule();

  w.aduTrack = function (name, props) {
    var ev = { name: name, props: props || {}, t: Date.now() };
    try {
      seen.push(ev);
      if (debug && w.console) w.console.log('[adu event]', name, ev.props);
      if (w.CustomEvent && w.dispatchEvent) w.dispatchEvent(new w.CustomEvent('adu:event', { detail: ev }));
      if (!send(name)) { pending.push(name); if (pending.length === 1) schedule(); }
    } catch (e) { /* analytics must never break the page */ }
  };

  // Plain buttons/links on other pages: <a data-adu-event="cta_calc_click">
  w.document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest && e.target.closest('[data-adu-event]');
    if (el) w.aduTrack(el.getAttribute('data-adu-event'), {});
    // Amazon buttons: count that one was tapped on this page. The product, search text and link are never sent.
    var s = e.target && e.target.closest && e.target.closest('a[href^="https://www.amazon.com/"]');
    if (s) w.aduTrack('amazon_click', {});
  }, true);
})(window);
