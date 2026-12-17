const printCss = `
  @page { size: A4; margin: 0; }
  html, body, .cv-page, .cv-page * {
    font-family: var(--font-poppins, 'Poppins'), sans-serif !important;
  }
  html, body {
    width: 210mm;
    margin: 0 !important;
    padding: 0 !important;
    background: white !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .cv-page {
    display: block !important;
    width: 210mm !important;
    height: 297mm !important;
    margin: 0 !important;
    box-shadow: none !important;
    border: 0 !important;
    transform: none !important;
    break-inside: avoid;
  }
  .cv-page + .cv-page { break-before: page; }
`;

// Reuse the editor's measured pages and self-hosted fonts. Cloning the DOM
// preserves selectable text and links without parsing user content as HTML.
async function preparePrintDocument(doc: Document, pages: HTMLElement[], title: string) {
  doc.documentElement.className = 'light';
  doc.documentElement.lang = document.documentElement.lang;
  doc.title = title;
  const font = getComputedStyle(document.body).getPropertyValue('--font-poppins');
  if (font) doc.documentElement.style.setProperty('--font-poppins', font);

  const stylesheets: Promise<void>[] = [];
  for (const style of document.querySelectorAll('style, link[rel="stylesheet"]')) {
    const copy = doc.importNode(style, true);
    if (style instanceof HTMLLinkElement) {
      copy.setAttribute('href', style.href);
      stylesheets.push(
        new Promise((resolve, reject) => {
          copy.addEventListener('load', () => resolve(), { once: true });
          copy.addEventListener('error', () => reject(new Error('Brak stylów wydruku')), {
            once: true,
          });
        })
      );
    }
    doc.head.append(copy);
  }
  const overrides = doc.createElement('style');
  overrides.textContent = printCss;
  doc.head.append(overrides);
  doc.body.append(...pages.map((page) => doc.importNode(page, true)));
  await Promise.all(stylesheets);
  // Force layout so document.fonts.ready includes faces used in this document.
  doc.body.getBoundingClientRect();
  await doc.fonts.ready;
}

export async function printCv(viewport: HTMLElement | null, title: string): Promise<boolean> {
  const pages = Array.from(viewport?.querySelectorAll<HTMLElement>('.cv-page') ?? []);
  if (!pages.length) return false;

  const frame = document.createElement('iframe');
  frame.title = 'Wydruk CV';
  frame.tabIndex = -1;
  frame.setAttribute('aria-hidden', 'true');
  Object.assign(frame.style, {
    position: 'fixed',
    top: '0',
    left: '-10000px',
    width: '210mm',
    height: '297mm',
    border: '0',
  });
  document.body.append(frame);
  let timer: number | undefined;
  const cleanup = () => {
    window.clearTimeout(timer);
    frame.remove();
  };
  try {
    const win = frame.contentWindow;
    if (!win) {
      cleanup();
      return false;
    }
    const ready = await Promise.race([
      preparePrintDocument(win.document, pages, title).then(() => true),
      new Promise<false>((resolve) => {
        timer = window.setTimeout(() => resolve(false), 15000);
      }),
    ]);
    window.clearTimeout(timer);
    if (!ready) {
      cleanup();
      return false;
    }
    // Some mobile browsers return from print() while the sheet is still open.
    win.addEventListener('afterprint', cleanup, { once: true });
    timer = window.setTimeout(cleanup, 120000);
    win.print();
    // The browser gives no indication whether the user saved or cancelled.
    return true;
  } catch {
    cleanup();
    return false;
  }
}
