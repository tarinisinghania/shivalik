/* ==========================================================
   COMPANY — News & Updates loaded from a Google Sheet
   ----------------------------------------------------------
   1. Paste the sheet's "Publish to web" CSV link below.
   2. Load this file on company.html AFTER script.js.
   If the link is empty or the sheet can't be reached, the
   news already written in company.html stays on the page.
========================================================== */

const NEWS_SHEET_CSV = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQB_C2DKpkGquz2cI_2LXXhKVVCZPc1IUNOfy5xYEtlUWZpG9dn_Cb31pl3Sr1mYg/pub?gid=1970615830&single=true&output=csv';   // e.g. https://docs.google.com/spreadsheets/d/e/XXXX/pub?gid=0&single=true&output=csv

(() => {
  const grid = document.getElementById('newsGrid');
  if (!grid || !NEWS_SHEET_CSV) return;

  const MONTHS = ['January','February','March','April','May','June',
                  'July','August','September','October','November','December'];

  /* ---- CSV → rows (handles quotes, commas and line breaks in cells) ---- */
  const parseCSV = (text) => {
    const rows = [];
    let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') q = false;
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(c => c.trim() !== ''));
  };

  const esc = (s) => String(s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const pad = (n) => String(n).padStart(2, '0');

  /* ---- accept the date formats an office person is likely to type ----
     2026-08-14 · 14/08/2026 · 14-08-2026 · 14 August 2026 · August 14, 2026
     Slashed dates are read day-first (Indian style) unless that's impossible. */
  const parseDate = (raw) => {
    const t = raw.trim();
    let m;
    if ((m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return [+m[1], +m[2], +m[3]];
    if ((m = t.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/))) {
      let d = +m[1], mo = +m[2];
      if (mo > 12 && d <= 12) [d, mo] = [mo, d];
      return [+m[3], mo, d];
    }
    const named = t.replace(/,/g, '').split(/\s+/);
    const mi = named.findIndex(w => MONTHS.some(M => M.toLowerCase().startsWith(w.toLowerCase().slice(0, 3)) && w.length >= 3));
    if (mi >= 0 && named.length === 3) {
      const mo = MONTHS.findIndex(M => M.toLowerCase().startsWith(named[mi].toLowerCase().slice(0, 3))) + 1;
      const nums = named.filter((_, i) => i !== mi).map(Number);
      const year = nums.find(n => n > 31), day = nums.find(n => n <= 31);
      if (year && day) return [year, mo, day];
    }
    return null;
  };

  const COLS = { date: 'date', head: 'headline', sum: 'summary', img: 'image', link: 'link', show: 'show on site' };

  const toItems = (rows) => {
    const head = rows[0].map(h => h.trim().toLowerCase());
    const idx = Object.fromEntries(Object.entries(COLS).map(([k, n]) => [k, head.indexOf(n)]));
    if (idx.date < 0 || idx.head < 0) throw new Error('Sheet headers not recognised');
    const get = (r, k) => (idx[k] >= 0 ? (r[idx[k]] || '').trim() : '');

    return rows.slice(1).map(r => {
      const d = parseDate(get(r, 'date'));
      return {
        date: d, head: get(r, 'head'), sum: get(r, 'sum'),
        img: get(r, 'img'), link: get(r, 'link'), show: get(r, 'show').toLowerCase()
      };
    }).filter(it => it.date && it.head && it.show !== 'no');
  };

  const ARROW = `
    <svg class="brand-arrow-triple" viewBox="0 0 120 48" aria-hidden="true">
      <g class="ch-1"><path d="M4 2 L28 2 L38 22 L14 22 Z"/><path d="M14 26 L38 26 L28 46 L4 46 Z"/></g>
      <g class="ch-2" transform="translate(38,0)"><path d="M4 2 L28 2 L38 22 L14 22 Z"/><path d="M14 26 L38 26 L28 46 L4 46 Z"/></g>
      <g class="ch-3" transform="translate(76,0)"><path d="M4 2 L28 2 L38 22 L14 22 Z"/><path d="M14 26 L38 26 L28 46 L4 46 Z"/></g>
    </svg>`;

  const itemHTML = (it) => {
    const [y, m, d] = it.date;
    const iso = `${y}-${pad(m)}-${pad(d)}`;
    const nice = `${d} ${MONTHS[m - 1]} ${y}`;
    const external = /^https?:\/\//i.test(it.link);

    const body = `
      ${it.img ? `<span class="news-media"><img src="${esc(it.img)}" alt="" loading="lazy"></span>` : ''}
      <span class="news-body">
        <time class="news-date" datetime="${iso}">${nice}</time>
        <h3>${esc(it.head)}</h3>
        ${it.sum ? `<p>${esc(it.sum)}</p>` : ''}
        ${it.link ? `<span class="news-more">Read more${ARROW}</span>` : ''}
      </span>`;

    const card = it.link
      ? `<a class="news-card" href="${esc(it.link)}"${external ? ' target="_blank" rel="noopener"' : ''}>${body}</a>`
      : `<div class="news-card">${body}</div>`;

    return `<article class="news-item" data-date="${iso}">${card}</article>`;
  };

  const url = NEWS_SHEET_CSV + (NEWS_SHEET_CSV.includes('?') ? '&' : '?') + 't=' + Date.now();

  fetch(url)
    .then(res => { if (!res.ok) throw new Error(res.status); return res.text(); })
    .then(text => {
      const items = toItems(parseCSV(text));
      if (!items.length) return;                 // an empty sheet never blanks the section
      grid.innerHTML = items.map(itemHTML).join('');
      window.initNewsFilters?.();                // rebuild Year / Month filters + sort newest first
    })
    .catch(err => console.warn('News sheet not loaded, keeping built-in news:', err));
})();
