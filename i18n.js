/* D&T language switch: EN source in the markup, RU and KA from strings.js.
   Text is translated node by node, so the markup itself is never rewritten. */
(function () {
  var D = window.DT_STRINGS || {}, LANGS = ['en', 'ru', 'ka'];
  var ATTRS = ['alt', 'aria-label', 'placeholder'];
  var origText = new WeakMap(), origAttr = new WeakMap();
  var titleEn = document.title, metas = [];
  document.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[property="og:description"]').forEach(function (m) { metas.push([m, m.getAttribute('content')]); });

  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  function pick() {
    var q = null;
    try { q = new URLSearchParams(location.search).get('lang'); } catch (e) {}
    if (q === 'ge') q = 'ka';
    if (LANGS.indexOf(q) > -1) return q;
    var n = (navigator.language || 'en').toLowerCase().slice(0, 2);
    return n === 'ru' ? 'ru' : n === 'ka' ? 'ka' : 'en';
  }
  var lang = pick();
  function t(s) {
    if (lang === 'en') return s;
    var d = D[lang] || {};
    return Object.prototype.hasOwnProperty.call(d, s) ? d[s] : s;
  }
  function apply(root) {
    root = root || document.body;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (n) {
      var p = n.parentNode; if (!p || /^(SCRIPT|STYLE)$/.test(p.nodeName) || (p.closest && p.closest('[data-noi18n]'))) return;
      var raw = origText.get(n); if (raw == null) { raw = n.nodeValue; origText.set(n, raw); }
      var key = norm(raw); if (!key) return;
      var c = p.closest && p.closest('[data-ctx]'), ck = c ? c.getAttribute('data-ctx') + '|' + key : null;
      var out = raw.match(/^\s*/)[0] + (ck && t(ck) !== ck ? t(ck) : t(key)) + raw.match(/\s*$/)[0];
      if (n.nodeValue !== out) n.nodeValue = out;
    });
    var els = root.querySelectorAll ? root.querySelectorAll('[alt],[aria-label],[placeholder]') : [];
    Array.prototype.forEach.call(els, function (el) {
      var o = origAttr.get(el); if (!o) { o = {}; origAttr.set(el, o); }
      ATTRS.forEach(function (a) {
        if (!el.hasAttribute(a)) return;
        if (o[a] == null) o[a] = el.getAttribute(a);
        if (o[a]) el.setAttribute(a, t(norm(o[a])));
      });
    });
  }
  function set(l, silent) {
    if (LANGS.indexOf(l) < 0) return;
    lang = l;
    document.documentElement.lang = l;
    apply(document.body);
    document.title = t(titleEn);
    metas.forEach(function (m) { m[0].setAttribute('content', t(m[1])); });
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-lang') === l ? 'true' : 'false'); });
    if (!silent) { try { var u = new URL(location.href); u.searchParams.set('lang', l === 'ka' ? 'ge' : l); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) {} }
    try { document.dispatchEvent(new CustomEvent('dt:lang', { detail: l })); } catch (e) {}
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-lang]') : null;
    if (b) { e.preventDefault(); set(b.getAttribute('data-lang')); }
  });
  window.DT = { t: t, apply: apply, set: set, lang: function () { return lang; } };
  set(lang, true);
})();
