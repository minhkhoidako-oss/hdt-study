/* HDT Study V2.0 — Anti-FOUC Theme Initializer
 * Load synchronously in <head> before stylesheets render.
 * Supports: 'light' | 'dark' | 'system' (default).
 */
(function () {
  'use strict';
  var KEY = 'hdt-theme';
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var listeners = [];

  function readPref() {
    try {
      var v = localStorage.getItem(KEY);
      if (v === 'light' || v === 'dark' || v === 'system') return v;
    } catch (e) {}
    return 'system';
  }

  function resolve(pref) {
    if (pref === 'dark' || pref === 'light') return pref;
    return mq && mq.matches ? 'dark' : 'light';
  }

  function apply(pref, persist) {
    var p = (pref === 'light' || pref === 'dark' || pref === 'system') ? pref : 'system';
    var resolved = resolve(p);
    var root = document.documentElement;
    if (persist) {
      root.classList.add('hdt-theme-switching');
      setTimeout(function () { root.classList.remove('hdt-theme-switching'); }, 50);
    }
    root.dataset.theme = resolved;
    root.dataset.themePref = p;
    root.style.colorScheme = resolved;

    if (persist) {
      try { localStorage.setItem(KEY, p); } catch (e) {}
    }

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', resolved === 'dark' ? '#0b1220' : '#ffffff');
    }

    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](resolved, p); } catch (e) {}
    }
    return resolved;
  }

  apply(readPref(), false);

  if (mq && mq.addEventListener) {
    mq.addEventListener('change', function () {
      if (readPref() === 'system') apply('system', false);
    });
  }

  window.HDTTheme = {
    getPref: readPref,
    getResolved: function () { return document.documentElement.dataset.theme || resolve(readPref()); },
    setPref: function (pref) { return apply(pref, true); },
    cycle: function () {
      var cur = readPref();
      var next = cur === 'system' ? 'dark' : cur === 'dark' ? 'light' : 'system';
      return apply(next, true);
    },
    subscribe: function (fn) {
      if (typeof fn === 'function') listeners.push(fn);
    }
  };
})();
