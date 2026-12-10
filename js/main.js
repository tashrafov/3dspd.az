(function () {
  const S = window.SITE || {}, G = window.GALLERY || [], D = window.I18N;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const LANGS = ['az', 'ru', 'en', 'tr'];
  let lang = 'az', filter = 'all';
  const t = k => (D[lang] && D[lang][k]) ?? D.az[k] ?? k;
  const loc = v => (v && typeof v === 'object' && !Array.isArray(v)) ? (v[lang] || v.az || '') : (v || '');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  /* ---------- links from config ---------- */
  function links() {
    const tel = 'tel:' + String(S.phone || '').replace(/[^\d+]/g, '');
    const wa = `https://wa.me/${String(S.whatsapp || '').replace(/\D/g, '')}?text=${encodeURIComponent(loc(S.whatsappText))}`;
    const ig = `https://www.instagram.com/${String(S.instagram || '').replace(/^@/, '')}/`;
    const tt = `https://www.tiktok.com/@${String(S.tiktok || '').replace(/^@/, '')}`;
    const set = (sel, href, blank) => $$(sel).forEach(a => { a.href = href; if (blank) { a.target = '_blank'; a.rel = 'noopener'; } });
    set('.js-tel', tel); set('.js-wa', wa, true); set('.js-ig', ig, true); set('.js-tt', tt, true);
    $$('.js-phone-text').forEach(a => a.textContent = S.phone || '');
    $$('.js-address').forEach(e => e.textContent = loc(S.address));
    $$('.js-hours').forEach(e => { const h = loc(S.hours); e.innerHTML = (Array.isArray(h) ? h : [h]).map(x => `<span>${esc(x)}</span>`).join(''); });
    const q = encodeURIComponent(S.mapQuery || loc(S.address) || 'Baku');
    $$('.js-maplink').forEach(a => a.href = S.mapLink || `https://www.google.com/maps/search/?api=1&query=${q}`);
    // Google map: searching the business name shows Google's own pin with "3DSPD.AZ" on it;
    // the coordinates keep the map centred on the shop.
    const hl = {az: 'az', ru: 'ru', en: 'en', tr: 'tr'}[lang];
    const coords = /^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$/.test(S.mapQuery || '') ? S.mapQuery.replace(/\s/g, '') : '';
    const mq = encodeURIComponent(S.mapPlace || S.mapQuery || loc(S.address) || 'Baku');
    $$('.js-map').forEach(f => { const src = `https://maps.google.com/maps?q=${mq}${coords ? '&ll=' + coords : ''}&z=17&hl=${hl}&output=embed`; if (f.dataset.src !== src) { f.dataset.src = src; f.src = src; } });
  }

  /* ---------- language ---------- */
  function applyLang(l) {
    lang = LANGS.includes(l) ? l : 'az';
    document.documentElement.lang = lang;
    $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-attr]').forEach(el => el.dataset.i18nAttr.split(',').forEach(pair => { const [attr, key] = pair.split(':'); el.setAttribute(attr, t(key)); }));
    $$('.langs [data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    document.title = t('meta.title');
    $('meta[name="description"]')?.setAttribute('content', t('meta.desc'));
    try { localStorage.setItem('lang', lang); } catch (e) {}
    links(); renderGallery(); animLabel();
  }
  function animLabel() { $$('.anim-toggle').forEach(b => b.setAttribute('aria-label', t(b.getAttribute('aria-pressed') === 'true' ? 'hero.play' : 'hero.pause'))); document.querySelectorAll('canvas[data-anim]').forEach(c => c._redraw && c._redraw()); }
  $('#anim-toggle')?.addEventListener('click', () => setTimeout(animLabel));
  function initialLang() {
    const q = new URLSearchParams(location.search).get('lang');
    if (LANGS.includes(q)) return q;
    try { const s = localStorage.getItem('lang'); if (LANGS.includes(s)) return s; } catch (e) {}
    const n = (navigator.language || '').slice(0, 2);
    return n === 'ru' || n === 'tr' ? n : 'az';   // local audience: Azerbaijani unless the browser is Russian or Turkish
  }
  $$('.langs [data-lang]').forEach(b => b.addEventListener('click', () => applyLang(b.dataset.lang)));

  /* ---------- works gallery ---------- */
  const PAGE = 8;                                   // tiles shown before "Show more"
  let expanded = false, shown = [], cur = -1;
  const cats = it => [].concat(it.category || []);
  const inFilter = it => filter === 'all' || cats(it).includes(filter);
  function tileHtml(it, i) {
    const cap = esc(loc(it.title)), pic = it.thumb || it.poster;
    const media = it.type === 'video'
      ? `${pic ? `<img src="${esc(pic)}" alt="" loading="lazy">` : `<video src="${esc(it.src)}#t=0.5" muted playsinline preload="metadata"></video>`}<span class="play" aria-hidden="true"></span>`
      : `<img src="${esc(pic || it.src)}" alt="${cap}" loading="lazy">`;
    return `<button type="button" class="tile" data-i="${i}" aria-label="${it.type === 'video' ? esc(t('works.play')) + ': ' : ''}${cap}">${media}${cap ? `<span class="cap">${cap}</span>` : ''}</button>`;
  }
  function renderGallery() {
    const grid = $('#grid'), more = $('#works-more'); if (!grid) return;
    if (!G.length) {   // nothing added yet: show the layout with placeholders
      const ph = ['car', 'print', 'scan', 'car', 'design', 'print'];
      grid.innerHTML = ph.filter(c => filter === 'all' || c === filter).map(c => `<div class="tile ph" aria-hidden="true"><span class="cap">${esc(t('works.soon'))}</span><span class="tag">${esc(t('f.' + c))}</span></div>`).join('')
        || `<p class="empty">${esc(t('works.none'))}</p>`;
      if (more) more.hidden = true;
      return;
    }
    // hide filter buttons that have nothing under them
    $$('.filters [data-f]').forEach(b => { b.hidden = b.dataset.f !== 'all' && !G.some(it => cats(it).includes(b.dataset.f)); });
    shown = G.map((it, i) => i).filter(i => inFilter(G[i]));
    const list = expanded ? shown : shown.slice(0, PAGE);
    grid.innerHTML = list.length ? list.map(i => tileHtml(G[i], i)).join('') : `<p class="empty">${esc(t('works.none'))}</p>`;
    if (more) { more.hidden = list.length >= shown.length; more.textContent = t('works.showMore') + ` (${shown.length - list.length})`; }
  }
  $$('.filters [data-f]').forEach(b => b.addEventListener('click', () => {
    filter = b.dataset.f; expanded = false;
    $$('.filters [data-f]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    renderGallery();
  }));
  $('#works-more')?.addEventListener('click', () => {
    const first = $('#grid').children.length;
    expanded = true; renderGallery();
    $('#grid').children[first]?.focus({preventScroll: true});
  });

  /* ---------- lightbox ---------- */
  const lb = $('#lightbox');
  function openItem(i) {
    const it = G[i]; if (!it || !lb) return;
    cur = i;
    $('#lb-body').innerHTML = it.type === 'video'
      ? `<video src="${esc(it.src)}" ${it.poster ? `poster="${esc(it.poster)}"` : ''} controls autoplay muted loop playsinline></video>`
      : `<img src="${esc(it.src)}" alt="${esc(loc(it.title))}">`;
    $('#lb-cap').textContent = loc(it.title);
    const multi = shown.length > 1;
    $$('.lb-nav').forEach(b => { b.hidden = !multi; });
    if (!lb.open) lb.showModal();
  }
  function step(d) {
    const k = shown.indexOf(cur); if (k < 0 || shown.length < 2) return;
    openItem(shown[(k + d + shown.length) % shown.length]);
  }
  function closeLb() { lb.close(); }
  lb?.addEventListener('close', () => { $('#lb-body').innerHTML = ''; const b = $(`#grid .tile[data-i="${cur}"]`); b && b.focus({preventScroll: true}); });
  lb?.addEventListener('click', e => { if (e.target === lb) closeLb(); });
  lb?.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); });
  $('#lb-prev')?.addEventListener('click', () => step(-1));
  $('#lb-next')?.addEventListener('click', () => step(1));
  let tx = null;   // swipe left/right on phones
  lb?.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, {passive: true});
  lb?.addEventListener('touchend', e => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); });
  $('#lb-close')?.addEventListener('click', closeLb);
  $('#grid')?.addEventListener('click', e => { const b = e.target.closest('.tile[data-i]'); if (b) openItem(+b.dataset.i); });

  /* ---------- floating WhatsApp button: only after the hero ---------- */
  const fab = $('.fab'), hero = $('.hero');
  if (fab && hero) new IntersectionObserver(es => fab.classList.toggle('show', !es[0].isIntersecting), {threshold: 0}).observe(hero);

  /* ---------- search engines: business details ---------- */
  const ld = document.createElement('script'); ld.type = 'application/ld+json';
  ld.textContent = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'LocalBusiness', name: S.brand || '3DSPD', url: 'https://3dspd.az/',
    image: 'https://3dspd.az/og-image.png', telephone: S.phone, address: {'@type': 'PostalAddress', streetAddress: loc(S.address), addressLocality: 'Baku', addressCountry: 'AZ'},
    openingHours: S.openingHours, hasMap: S.mapLink,
    ...(/^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(S.mapQuery || '') ? {geo: {'@type': 'GeoCoordinates', latitude: +S.mapQuery.split(',')[0], longitude: +S.mapQuery.split(',')[1]}} : {}),
    sameAs: [S.instagram && `https://www.instagram.com/${S.instagram}/`, S.tiktok && `https://www.tiktok.com/@${S.tiktok}`].filter(Boolean),
    description: D.en['meta.desc']
  });
  document.head.appendChild(ld);

  $('#year').textContent = new Date().getFullYear();
  applyLang(initialLang());
})();
