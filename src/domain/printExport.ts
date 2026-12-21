export interface PrintableTable {
  headingFa: string;
  captionFa?: string;
  columnsFa: string[];
  rowsFa: string[][];
  boldColumns?: number[];
  centerColumns?: number[];
}

export interface PrintableClinicalDocument {
  titleFa: string;
  subtitleFa: string;
  badgeFa?: string;
  childSummaryFa?: string;
  generatedAtFa: string;
  metaPairs?: Array<{ labelFa: string; valueFa: string }>;
  tables?: PrintableTable[];
  sections: Array<{
    headingFa: string;
    linesFa: string[];
    tone?: 'default' | 'danger' | 'info';
  }>;
  disclaimerFa: string;
}

export const DEFAULT_PRINT_DISCLAIMER_FA =
  'مانو کید ابزار سازمان‌دهی اطلاعات خانواده و کمک به بازبینی داروساز است و هیچ‌گونه تشخیص پزشکی، تأیید سلامت یا تجویز دارو انجام نمی‌دهد. تصمیم نهایی درمان فقط بر عهده پزشک معالج و داروساز است.';

/**
 * Safe, DOM-only printable A4 RTL document generator (zero innerHTML / zero raw HTML injection).
 * Opens a clean print-ready window using textContent bindings so untrusted parent notes or
 * lab fields can never execute script or inject markup.
 */
export function openSafePrintableClinicalSheet(docModel: PrintableClinicalDocument): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  let popup: Window | null = null;
  let d: Document;
  try {
    // Open only a controlled blank document, then sever its opener before
    // inserting any user-visible data. A blocked popup must not print the workspace.
    popup = window.open('about:blank', '_blank', 'popup,width=900,height=920');
    if (!popup) return false;
    popup.opener = null;
    d = popup.document;
  } catch {
    return false;
  }
  d.documentElement.setAttribute('lang', 'fa');
  d.documentElement.setAttribute('dir', 'rtl');
  d.title = docModel.titleFa;

  const style = d.createElement('style');
  style.textContent = `
    @font-face { font-family: "Vazirmatn"; src: url("/fonts/vazirmatn.ttf") format("truetype"); font-weight: 400; font-display: swap; }
    @font-face { font-family: "Vazirmatn"; src: url("/fonts/vazirmatn_bold.ttf") format("truetype"); font-weight: 700; font-display: swap; }
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
      font-family: "Vazirmatn", system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
      color: #122B2A;
      background: #F4F8F7;
      margin: 0;
      padding: 20px;
      line-height: 1.7;
      direction: rtl;
      font-variant-numeric: tabular-nums;
    }
    .sheet {
      max-width: 794px;
      margin: 0 auto;
      background: #FFFFFF;
      border: 1px solid #D5E2DF;
      border-radius: 16px;
      padding: 24px;
      box-shadow: 0 10px 30px rgba(15, 92, 88, 0.08);
    }
    .header {
      background: #0F5C58;
      color: #FFFFFF;
      border-radius: 12px;
      padding: 16px 20px;
      margin-bottom: 16px;
      border-inline-start: 6px solid #5CC6BD;
    }
    .brand {
      font-size: 11px;
      font-weight: 700;
      opacity: 0.9;
      margin-bottom: 4px;
    }
    h1 {
      font-size: 19px;
      margin: 0 0 4px;
      line-height: 1.45;
    }
    .meta {
      font-size: 12px;
      opacity: 0.92;
    }
    .badge {
      display: inline-block;
      margin-top: 8px;
      padding: 2px 10px;
      border-radius: 999px;
      background: #EAF4F2;
      color: #0F5C58;
      font-size: 11.5px;
      font-weight: 700;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 18px;
      background: #EAF4F2;
      border: 1px solid #C1DED9;
      border-radius: 10px;
      padding: 12px 16px;
      margin: 14px 0;
      break-inside: avoid;
    }
    .meta-item { min-width: 0; }
    .meta-label {
      display: block;
      font-size: 11px;
      color: #476260;
    }
    .meta-value {
      display: block;
      font-size: 12.5px;
      font-weight: 700;
      color: #122B2A;
      overflow-wrap: anywhere;
    }
    .table-wrap {
      margin: 16px 0;
    }
    .table-heading {
      font-size: 13.5px;
      font-weight: 700;
      color: #0F5C58;
      margin: 0 0 6px;
    }
    .table-caption {
      font-size: 11px;
      color: #476260;
      margin: 0 0 6px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
      direction: rtl;
    }
    thead { display: table-header-group; }
    tr { break-inside: avoid; }
    th {
      background: #0F5C58;
      color: #FFFFFF;
      font-weight: 700;
      text-align: right;
      padding: 8px 10px;
      border: 1px solid #0F5C58;
    }
    td {
      padding: 7px 10px;
      border: 1px solid #D5E2DF;
      vertical-align: top;
      text-align: right;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
    tbody tr:nth-child(even) td { background: #F6FAF9; }
    .col-bold { font-weight: 700; }
    .col-center { text-align: center; }
    .section {
      margin: 14px 0;
      padding: 12px 16px;
      border: 1px solid #D5E2DF;
      border-inline-start: 4px solid #0F5C58;
      border-radius: 10px;
      background: #FFFFFF;
      break-inside: avoid;
    }
    .section-danger {
      background: #FEF2F2;
      border-color: #F1BDBD;
      border-inline-start-color: #B02A2A;
    }
    .section-info {
      background: #F4F9F8;
      border-color: #C1DED9;
      border-inline-start-color: #0F5C58;
    }
    .section h2 {
      font-size: 13.5px;
      margin: 0 0 6px;
      color: #0F5C58;
    }
    .section-danger h2 { color: #B02A2A; }
    .section ul {
      margin: 0;
      padding: 0 18px 0 0;
      font-size: 12.5px;
    }
    .section li {
      margin-bottom: 4px;
      white-space: pre-wrap;
    }
    .disclaimer {
      margin-top: 18px;
      padding: 10px 14px;
      border-radius: 10px;
      border: 1px solid #E6C9A8;
      background: #FFF8EE;
      color: #7A4412;
      font-size: 11.5px;
      break-inside: avoid;
    }
    .actions {
      margin-top: 16px;
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }
    .print-btn {
      background: #0F5C58;
      color: #FFFFFF;
      border: none;
      border-radius: 10px;
      padding: 10px 20px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .sheet { border: none; padding: 0; box-shadow: none; max-width: none; }
      .actions { display: none; }
    }
  `;
  d.head.appendChild(style);

  const sheet = d.createElement('main');
  sheet.className = 'sheet';

  const header = d.createElement('header');
  header.className = 'header';

  const brand = d.createElement('div');
  brand.className = 'brand';
  brand.textContent = 'مانو کید (MANO Kid) — سند استاندارد راست‌چین جهت ارائه به پزشک و داروساز';
  header.appendChild(brand);

  const title = d.createElement('h1');
  title.textContent = docModel.titleFa;
  header.appendChild(title);

  const sub = d.createElement('div');
  sub.className = 'meta';
  sub.textContent = `${docModel.subtitleFa} · تاریخ تهیه: ${docModel.generatedAtFa}`;
  header.appendChild(sub);

  if (docModel.childSummaryFa) {
    const childMeta = d.createElement('div');
    childMeta.className = 'meta';
    childMeta.textContent = docModel.childSummaryFa;
    header.appendChild(childMeta);
  }

  if (docModel.badgeFa) {
    const badge = d.createElement('span');
    badge.className = 'badge';
    badge.textContent = docModel.badgeFa;
    header.appendChild(badge);
  }

  sheet.appendChild(header);

  if (docModel.metaPairs && docModel.metaPairs.length > 0) {
    const cleanPairs = docModel.metaPairs.filter((p) => p.labelFa.trim() && p.valueFa.trim());
    if (cleanPairs.length > 0) {
      const grid = d.createElement('section');
      grid.className = 'meta-grid';
      for (const pair of cleanPairs) {
        const item = d.createElement('div');
        item.className = 'meta-item';
        const lbl = d.createElement('span');
        lbl.className = 'meta-label';
        lbl.textContent = pair.labelFa;
        const val = d.createElement('span');
        val.className = 'meta-value';
        val.textContent = pair.valueFa;
        item.appendChild(lbl);
        item.appendChild(val);
        grid.appendChild(item);
      }
      sheet.appendChild(grid);
    }
  }

  if (docModel.tables && docModel.tables.length > 0) {
    for (const tblModel of docModel.tables) {
      if (tblModel.columnsFa.length === 0 || tblModel.rowsFa.length === 0) continue;
      const wrap = d.createElement('section');
      wrap.className = 'table-wrap';
      const h2 = d.createElement('h2');
      h2.className = 'table-heading';
      h2.textContent = tblModel.headingFa;
      wrap.appendChild(h2);
      if (tblModel.captionFa) {
        const cap = d.createElement('p');
        cap.className = 'table-caption';
        cap.textContent = tblModel.captionFa;
        wrap.appendChild(cap);
      }
      const table = d.createElement('table');
      const thead = d.createElement('thead');
      const headRow = d.createElement('tr');
      tblModel.columnsFa.forEach((col, colIdx) => {
        const th = d.createElement('th');
        th.textContent = col;
        if (tblModel.centerColumns?.includes(colIdx)) th.className = 'col-center';
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);
      table.appendChild(thead);

      const tbody = d.createElement('tbody');
      for (const row of tblModel.rowsFa) {
        const tr = d.createElement('tr');
        tblModel.columnsFa.forEach((_, colIdx) => {
          const td = d.createElement('td');
          const classes: string[] = [];
          if (tblModel.boldColumns?.includes(colIdx)) classes.push('col-bold');
          if (tblModel.centerColumns?.includes(colIdx)) classes.push('col-center');
          if (classes.length > 0) td.className = classes.join(' ');
          td.textContent = row[colIdx]?.trim() || '—';
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      wrap.appendChild(table);
      sheet.appendChild(wrap);
    }
  }

  for (const sec of docModel.sections) {
    const cleanLines = sec.linesFa.map((l) => l.trim()).filter(Boolean);
    if (cleanLines.length === 0) continue;
    const box = d.createElement('section');
    box.className =
      sec.tone === 'danger'
        ? 'section section-danger'
        : sec.tone === 'info'
          ? 'section section-info'
          : 'section';
    const h2 = d.createElement('h2');
    h2.textContent = sec.headingFa;
    box.appendChild(h2);
    const ul = d.createElement('ul');
    for (const line of cleanLines) {
      const li = d.createElement('li');
      li.textContent = line;
      ul.appendChild(li);
    }
    box.appendChild(ul);
    sheet.appendChild(box);
  }

  const disc = d.createElement('footer');
  disc.className = 'disclaimer';
  disc.textContent = docModel.disclaimerFa || DEFAULT_PRINT_DISCLAIMER_FA;
  sheet.appendChild(disc);

  const actions = d.createElement('div');
  actions.className = 'actions';
  const printBtn = d.createElement('button');
  printBtn.type = 'button';
  printBtn.className = 'print-btn';
  printBtn.textContent = 'چاپ یا ذخیره به‌صورت PDF (A4)';
  printBtn.addEventListener('click', () => popup.print());
  actions.appendChild(printBtn);
  sheet.appendChild(actions);

  d.body.appendChild(sheet);
  popup.focus();
  popup.print();
  return true;
}
