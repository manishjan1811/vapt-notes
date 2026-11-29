/**
 * storage.js — localStorage helpers for the workspace's "Recent targets" list.
 *
 * Stores only the plain target strings the user typed in (opaque text,
 * never validated against or sent to any live service). Capped at 20,
 * deduped, most-recent-first.
 */

(function () {
  "use strict";

  var STORAGE_KEY = "vapt_recent_targets";
  var MAX_ITEMS = 20;

  function getRecentTargets() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (err) {
      return [];
    }
  }

  function saveRecentTarget(target) {
    if (!target) return getRecentTargets();
    var list = getRecentTargets();
    // Dedupe case-sensitively on the exact string; remove existing occurrence.
    list = list.filter(function (t) { return t !== target; });
    list.unshift(target);
    if (list.length > MAX_ITEMS) list = list.slice(0, MAX_ITEMS);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (err) {
      /* storage full or unavailable — fail silently, non-critical feature */
    }
    return list;
  }

  function clearRecentTargets() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (err) { /* no-op */ }
  }

  window.VaptStorage = {
    getRecentTargets: getRecentTargets,
    saveRecentTarget: saveRecentTarget,
    clearRecentTargets: clearRecentTargets
  };
})();
