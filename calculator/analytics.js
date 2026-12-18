/* Event hooks for the ADU calculator. NO-OP STUB: it works with no analytics account and sends nothing anywhere.
   Events: calc_start, calc_complete, calc_print, cta_kit_click, cta_model_click, cta_builder_click.
   Properties are limited to city, model, sqft, finish: never personal data.
   Later, steven-infra can connect GoatCounter by loading its script (it defines window.goatcounter); this file then
   forwards each event to goatcounter.count() with no other change. Add ?adudebug=1 to a page URL to see events in the console. */
(function (w) {
  'use strict';
  var seen = w.__aduEvents = w.__aduEvents || [];
  var debug = /[?&]adudebug=1/.test(w.location.search);
  w.aduTrack = function (name, props) {
    var ev = { name: name, props: props || {}, t: Date.now() };
    try {
      seen.push(ev);
      if (debug && w.console) w.console.log('[adu event]', name, ev.props);
      if (w.CustomEvent && w.dispatchEvent) w.dispatchEvent(new w.CustomEvent('adu:event', { detail: ev }));
      if (w.goatcounter && typeof w.goatcounter.count === 'function') {
        w.goatcounter.count({ path: 'event/' + name, title: name, event: true });
      }
    } catch (e) { /* analytics must never break the page */ }
  };
})(window);
