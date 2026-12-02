/* ==========================================================
   CAREERS — Open Positions loaded from a Google Sheet
   ----------------------------------------------------------
   1. Paste the sheet's "Publish to web" CSV link below.
   2. Load this file on careers.html AFTER script.js.
   If the link is empty or the sheet can't be reached, the
   positions already written in careers.html stay on the page.
========================================================== */

const POSITIONS_SHEET_CSV = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRty0BcD3Pc8uGIfTxJqJrGTu0xOU9-F247djSmA9KWj8BxnKPUcHiu4IFN_9FmTg/pub?gid=1461382389&single=true&output=csv';   // e.g. https://docs.google.com/spreadsheets/d/e/XXXX/pub?gid=0&single=true&output=csv

(() => {
  const grid = document.querySelector('.cr-roles-grid');
  if (!grid || !POSITIONS_SHEET_CSV) return;

  /* ---- CSV → array of rows (handles quotes, commas and line breaks in cells) ---- */
  const parseCSV = (text) => {
    const rows = [];
    let row = [], cell = '', inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') inQuotes = false;
        else cell += ch;
      } else if (ch === '"') inQuotes = true;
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

  /* ---- columns are found by header name, so reordering them is harmless ---- */
  const COLS = {
    dept: 'department', area: 'area', title: 'job title',
    count: 'no. of positions', exp: 'experience', edu: 'education',
    skill: 'expertise', show: 'show on site'
  };

  const toRoles = (rows) => {
    const head = rows[0].map(h => h.trim().toLowerCase());
    const idx = Object.fromEntries(
      Object.entries(COLS).map(([k, name]) => [k, head.indexOf(name)])
    );
    if (idx.dept < 0 || idx.area < 0) throw new Error('Sheet headers not recognised');

    const get = (r, k) => (idx[k] >= 0 ? (r[idx[k]] || '').trim() : '');

    return rows.slice(1)
      .map(r => ({
        dept: get(r, 'dept'), area: get(r, 'area'), title: get(r, 'title'),
        count: get(r, 'count'), exp: get(r, 'exp'), edu: get(r, 'edu'),
        skill: get(r, 'skill'), show: get(r, 'show').toLowerCase()
      }))
      .filter(r => r.dept && r.area && r.show !== 'no');
  };

  /* ---- build the same markup careers.html already uses ---- */
  const roleHTML = (r) => {
    const meta = [
      ['No. of Positions', r.count],
      ['Experience', r.exp],
      ['Education', r.edu],
      ['Expertise', r.skill]
    ].filter(([, v]) => v)
     .map(([k, v]) => `<li><strong>${k}</strong> ${esc(v)}</li>`).join('');

    return `
      <article class="cr-role">
        <span class="cr-role-node"></span>
        <h3>${esc(r.area)}</h3>
        ${r.title ? `<span class="cr-role-title">${esc(r.title)}</span>` : ''}
        ${meta ? `<ul class="cr-role-meta">${meta}</ul>` : ''}
      </article>`;
  };

  const render = (roles) => {
    const depts = new Map();                       // keeps sheet order
    roles.forEach(r => {
      if (!depts.has(r.dept)) depts.set(r.dept, []);
      depts.get(r.dept).push(r);
    });

    grid.innerHTML = [...depts].map(([name, list]) => `
      <div class="cr-dept">
        <span class="cr-dept-tag">${esc(name)}</span>
        <div class="cr-dept-scroll">
          <div class="cr-dept-inner">${list.map(roleHTML).join('')}</div>
        </div>
      </div>`).join('');

    /* re-run the spine-draw animation on the new columns */
    if (window.gsap && window.ScrollTrigger) {
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      grid.querySelectorAll('.cr-dept-scroll').forEach(col => {
        if (reduce) { col.style.setProperty('--spine', 1); return; }
        gsap.fromTo(col, { '--spine': 0 }, {
          '--spine': 1, ease: 'none',
          scrollTrigger: { trigger: col, start: 'top 78%', end: 'bottom 70%', scrub: true }
        });
      });
      ScrollTrigger.refresh();
    }
  };

  /* cache-buster so edits show as soon as Google republishes */
  const url = POSITIONS_SHEET_CSV + (POSITIONS_SHEET_CSV.includes('?') ? '&' : '?') + 't=' + Date.now();

  fetch(url)
    .then(res => { if (!res.ok) throw new Error(res.status); return res.text(); })
    .then(text => {
      const roles = toRoles(parseCSV(text));
      if (roles.length) render(roles);             // an empty sheet never blanks the page
    })
    .catch(err => console.warn('Positions sheet not loaded, keeping built-in list:', err));
})();
