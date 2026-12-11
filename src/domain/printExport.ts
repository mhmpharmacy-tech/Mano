export interface PrintableClinicalDocument {
  titleFa: string;
  subtitleFa: string;
  badgeFa?: string;
  childSummaryFa?: string;
  generatedAtFa: string;
  sections: Array<{
    headingFa: string;
    linesFa: string[];
  }>;
  disclaimerFa: string;
}

export const DEFAULT_PRINT_DISCLAIMER_FA =
  'مانو کید ابزار سازمان‌دهی اطلاعات خانواده و کمک به بازبینی داروساز است و هیچ‌گونه تشخیص پزشکی، تأیید سلامت یا تجویز دارو انجام نمی‌دهد. تصمیم نهایی درمان فقط بر عهده پزشک معالج و داروساز است.';

/**
 * Safe, DOM-only printable RTL document generator (zero innerHTML / zero raw HTML injection).
 * Opens a clean print-ready window using textContent bindings so untrusted parent notes or
 * lab fields can never execute script or inject markup.
 */
export function openSafePrintableClinicalSheet(docModel: PrintableClinicalDocument): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const popup = window.open('', '_blank', 'noopener,noreferrer,width=860,height=900');
  if (!popup || !popup.document) {
    // Fallback to printing current page when popups are blocked.
    try {
      window.print();
      return true;
    } catch {
      return false;
    }
  }

  const d = popup.document;
  d.documentElement.setAttribute('lang', 'fa');
  d.documentElement.setAttribute('dir', 'rtl');
  d.title = docModel.titleFa;

  const style = d.createElement('style');
  style.textContent = `
    @font-face { font-family: "Vazirmatn"; src: url("/fonts/vazirmatn.ttf") format("truetype"); font-weight: 400; font-display: swap; }
    @font-face { font-family: "Vazirmatn"; src: url("/fonts/vazirmatn_bold.ttf") format("truetype"); font-weight: 700; font-display: swap; }
    * { box-sizing: border-box; }
    body {
      font-family: "Vazirmatn", system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
      color: #16302B;
      background: #FFFFFF;
      margin: 0;
      padding: 28px;
      line-height: 1.75;
      direction: rtl;
    }
    .sheet {
      max-width: 760px;
      margin: 0 auto;
      border: 1px solid #D5E2DF;
      border-radius: 16px;
      padding: 24px;
    }
    .header {
      border-bottom: 2px solid #0F5C58;
      padding-bottom: 14px;
      margin-bottom: 18px;
    }
    .brand {
      font-size: 12px;
      font-weight: 700;
      color: #0F5C58;
      margin-bottom: 6px;
    }
    h1 {
      font-size: 20px;
      margin: 0 0 6px;
      color: #102B27;
    }
    .meta {
      font-size: 12px;
      color: #4D6662;
    }
    .badge {
      display: inline-block;
      margin-top: 8px;
      padding: 3px 10px;
      border-radius: 999px;
      background: #EAF4F2;
      color: #0F5C58;
      font-size: 12px;
      font-weight: 700;
    }
    .section {
      margin: 16px 0;
      padding: 14px 16px;
      border: 1px solid #E5ECEA;
      border-radius: 12px;
      background: #FAFDFC;
      break-inside: avoid;
    }
    .section h2 {
      font-size: 14px;
      margin: 0 0 8px;
      color: #0F5C58;
    }
    .section ul {
      margin: 0;
      padding: 0 18px 0 0;
      font-size: 13px;
    }
    .section li {
      margin-bottom: 4px;
      white-space: pre-wrap;
    }
    .disclaimer {
      margin-top: 20px;
      padding: 12px 14px;
      border-radius: 10px;
      border: 1px solid #E6C9A8;
      background: #FFF8EE;
      color: #7A4412;
      font-size: 12px;
    }
    .actions {
      margin-top: 18px;
      display: flex;
      gap: 10px;
    }
    .print-btn {
      background: #0F5C58;
      color: #FFFFFF;
      border: none;
      border-radius: 10px;
      padding: 10px 18px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    @media print {
      body { padding: 0; }
      .sheet { border: none; padding: 0; }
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
  brand.textContent = 'مانو کید (MANO Kid) — سند ساختاریافته جهت مرور پزشک و داروساز';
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

  for (const sec of docModel.sections) {
    const cleanLines = sec.linesFa.map((l) => l.trim()).filter(Boolean);
    if (cleanLines.length === 0) continue;
    const box = d.createElement('section');
    box.className = 'section';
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
  printBtn.textContent = 'چاپ یا ذخیره به‌صورت PDF';
  printBtn.addEventListener('click', () => popup.print());
  actions.appendChild(printBtn);
  sheet.appendChild(actions);

  d.body.appendChild(sheet);
  popup.focus();
  popup.print();
  return true;
}
