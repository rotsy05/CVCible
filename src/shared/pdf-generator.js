import { GENERATION_TYPES } from './constants.js';

// --- Helpers ---

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function getFullName(profile) {
  return `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim();
}

function getContactParts(profile) {
  return [profile?.email, profile?.phone, profile?.city].filter(Boolean);
}

function contentToParagraphs(content) {
  return content
    .split(/\n\s*\n/)
    .filter((p) => p.trim())
    .map((p) => `<p>${escapeHtml(p.trim())}</p>`)
    .join('\n');
}

function markdownToHtml(content) {
  return content
    .split('\n')
    .map((line) => {
      let trimmed = line.trim();
      if (!trimmed) return '';
      if (trimmed.startsWith('## ')) {
        return `<h2>${escapeHtml(trimmed.slice(3))}</h2>`;
      }
      trimmed = trimmed.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      if (/^[-*•]\s/.test(trimmed)) {
        return `<li>${trimmed.replace(/^[-*•]\s*/, '')}</li>`;
      }
      return `<p>${trimmed}</p>`;
    })
    .join('\n')
    .replace(/(<li>.*?<\/li>\n?)+/g, '<ul>$&</ul>');
}

// --- Content cleaning ---

function stripContentBeforeFirstHeading(content) {
  const lines = content.split('\n');
  const firstH2 = lines.findIndex((l) => l.trim().startsWith('## '));
  return firstH2 > 0 ? lines.slice(firstH2).join('\n') : content;
}

function stripLetterBoilerplate(content, fullName) {
  const nameLower = fullName.toLowerCase();
  return content
    .split('\n')
    .filter((line) => {
      const trimmed = line.trim();
      if (/^\*{0,2}Objet\s*:\*{0,2}/i.test(trimmed)) return false;
      if (fullName && trimmed.replace(/\*/g, '').toLowerCase() === nameLower) return false;
      if (fullName && trimmed.toLowerCase().includes(nameLower) &&
          (trimmed.includes('@') || /\d{10}/.test(trimmed.replace(/\s/g, '')))) return false;
      return true;
    })
    .join('\n');
}

// --- Styles ---

const BASE_STYLES = `
  * { margin: 0; padding: 0; box-sizing: border-box; }
  @page { size: A4; margin: 10mm 14mm; }
  body {
    font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
    color: #222;
    line-height: 1.45;
    font-size: 10.5pt;
    width: 210mm;
    max-width: 210mm;
    padding: 10mm 14mm;
  }
  h2 {
    color: #1a73e8;
    text-transform: uppercase;
    font-size: 11pt;
    font-weight: 700;
    letter-spacing: 0.5px;
    border-bottom: 2px solid #1a73e8;
    padding-bottom: 2px;
    margin-top: 10px;
    margin-bottom: 4px;
  }
  ul { list-style: disc; padding-left: 16px; margin: 2px 0; }
  li { margin-bottom: 1px; font-size: 10pt; line-height: 1.45; }
  p { margin: 2px 0; font-size: 10pt; }
  strong { font-weight: 600; }
  @media print { body { padding: 0; width: auto; max-width: none; } }
`;

// --- HTML builders ---

function htmlPage(title, extraStyles, bodyContent) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(title)}</title>
<style>
  ${BASE_STYLES}
  ${extraStyles}
</style>
</head>
<body>
  ${bodyContent}
</body>
</html>`;
}

function buildCvHtml(content, profile, _jobData, options = {}) {
  const fullName = getFullName(profile);
  const contactParts = getContactParts(profile);
  const showPhoto = options.includePhoto && profile?.photo;
  const bodyHtml = markdownToHtml(stripContentBeforeFirstHeading(content));

  const styles = `
    .header { margin-bottom: ${showPhoto ? '2px' : '4px'}; display: flex; justify-content: space-between; align-items: flex-start; }
    .header-info { flex: 1; }
    .header h1 { font-size: 18pt; color: #222; margin-bottom: 1px; font-weight: 700; }
    .header .contact { color: #555; font-size: 9pt; }
    .header-photo { width: 70px; height: 88px; object-fit: cover; object-position: top; border-radius: 4px; margin-left: 12px; flex-shrink: 0; }
    .accent-line { height: 2px; background: #1a73e8; margin-top: 3px; margin-bottom: 1px; }`;

  const body = `
  <div id="content">
    <div class="header">
      <div class="header-info">
        ${fullName ? `<h1>${escapeHtml(fullName)}</h1>` : ''}
        ${contactParts.length ? `<div class="contact">${contactParts.map(escapeHtml).join('  |  ')}</div>` : ''}
      </div>
      ${showPhoto ? `<img class="header-photo" src="${profile.photo}" alt="Photo">` : ''}
    </div>
    <div class="accent-line"></div>
    ${bodyHtml}
  </div>`;

  return htmlPage(`CV - ${fullName}`, styles, body);
}

function buildLetterHtml(content, profile, jobData) {
  const fullName = getFullName(profile);
  const date = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const paragraphs = contentToParagraphs(stripLetterBoilerplate(content, fullName));

  const styles = `
    body { font-size: 10.5pt; line-height: 1.6; }
    .sender { margin-bottom: 8px; }
    .sender .name { font-weight: 700; font-size: 11pt; }
    .sender .info { color: #666; font-size: 10pt; }
    .date { text-align: right; color: #666; font-size: 10pt; margin-bottom: 16px; }
    .objet { text-align: center; font-weight: 700; font-size: 11pt; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1px solid #1a73e8; }
    .body p { margin-bottom: 10px; text-align: justify; }
    .signature { margin-top: 24px; }`;

  const body = `
  <div class="sender">
    ${fullName ? `<div class="name">${escapeHtml(fullName)}</div>` : ''}
    ${profile?.email ? `<div class="info">${escapeHtml(profile.email)}</div>` : ''}
    ${profile?.phone ? `<div class="info">${escapeHtml(profile.phone)}</div>` : ''}
    ${profile?.city ? `<div class="info">${escapeHtml(profile.city)}</div>` : ''}
  </div>
  <div class="date">${escapeHtml(date)}</div>
  ${jobData?.title ? `<div class="objet">Objet : Candidature au poste de ${escapeHtml(jobData.title)}</div>` : ''}
  <div class="body">${paragraphs}</div>
  ${fullName ? `<div class="signature">${escapeHtml(fullName)}</div>` : ''}`;

  return htmlPage(`Lettre de motivation - ${fullName}`, styles, body);
}

function buildMessageHtml(content, profile, _jobData, _options) {
  const fullName = getFullName(profile);
  const contactParts = getContactParts(profile);
  const paragraphs = contentToParagraphs(content);

  const styles = `
    body { font-size: 10.5pt; line-height: 1.55; }
    .header { margin-bottom: 6px; }
    .header h1 { font-size: 15pt; color: #222; margin-bottom: 2px; }
    .header .contact { color: #666; font-size: 9pt; }
    .header .accent-line { height: 1.5px; background: #1a73e8; margin-top: 5px; margin-bottom: 10px; }
    .title { color: #1a73e8; font-size: 12pt; font-weight: 700; margin-bottom: 8px; }
    .body p { margin-bottom: 8px; }`;

  const body = `
  <div class="header">
    ${fullName ? `<h1>${escapeHtml(fullName)}</h1>` : ''}
    ${contactParts.length ? `<div class="contact">${contactParts.map(escapeHtml).join('  |  ')}</div>` : ''}
    <div class="accent-line"></div>
  </div>
  <div class="title">Message de candidature</div>
  <div class="body">${paragraphs}</div>`;

  return htmlPage(`Message de candidature - ${fullName}`, styles, body);
}

// --- Public API ---

const BUILDERS = {
  [GENERATION_TYPES.CV]: buildCvHtml,
  [GENERATION_TYPES.COVER_LETTER]: buildLetterHtml,
  [GENERATION_TYPES.MESSAGE]: buildMessageHtml,
};

export function buildHtml(type, content, profile, jobData, options = {}) {
  const builder = BUILDERS[type] || buildCvHtml;
  return builder(content, profile, jobData, options);
}

// Auto-scale: runs from the opener context on the opened window's document.
// Avoids inline script CSP issues with Manifest V3 blob URLs.
function autoScaleDocument(doc) {
  const content = doc.getElementById('content');
  if (!content) return;

  function addStyle(css) {
    const s = doc.createElement('style');
    s.textContent = css;
    doc.head.appendChild(s);
  }

  // Measure available A4 height (297mm - 2*10mm margins = 277mm)
  const ruler = doc.createElement('div');
  ruler.style.cssText = 'position:absolute;top:0;left:0;height:277mm;visibility:hidden;pointer-events:none';
  doc.body.appendChild(ruler);
  const maxH = ruler.offsetHeight;
  doc.body.removeChild(ruler);

  let h = content.scrollHeight;

  // Phase 1: Progressive CSS reductions if overflow
  if (h > maxH) { addStyle('h2{margin-top:6px!important}'); h = content.scrollHeight; }
  if (h > maxH) { addStyle('body,li{line-height:1.35!important}'); h = content.scrollHeight; }
  if (h > maxH) { addStyle('li,p{font-size:9.5pt!important}ul{margin:1px 0!important}li{margin-bottom:0!important}'); h = content.scrollHeight; }

  // Phase 2: Bidirectional zoom
  h = content.scrollHeight;
  const ratio = maxH / h;
  if (ratio < 0.97) {
    const scale = Math.max(ratio * 0.98, 0.78);
    addStyle('#content{zoom:' + scale + '} @media print{#content{zoom:' + scale + '}}');
  } else if (ratio > 1.03) {
    const scaleUp = Math.min(ratio * 0.97, 1.12);
    addStyle('#content{zoom:' + scaleUp + '} @media print{#content{zoom:' + scaleUp + '}}');
  }
}

export function generatePdf(type, content, profile, jobData, options = {}) {
  const html = buildHtml(type, content, profile, jobData, options);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');

  if (!win) return;

  // Wait for the page to fully load, then scale and print from opener context
  function onReady() {
    try { autoScaleDocument(win.document); } catch (e) { /* ignore */ }
    setTimeout(() => { try { win.print(); } catch (e) { /* ignore */ } }, 300);
  }

  // Check if already loaded or wait for load
  if (win.document.readyState === 'complete') {
    setTimeout(onReady, 100);
  } else {
    win.addEventListener('load', () => setTimeout(onReady, 100));
  }
}
