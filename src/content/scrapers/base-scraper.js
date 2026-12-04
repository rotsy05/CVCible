/**
 * Base scraper — shared logic for all job sites.
 * Cascade: JSON-LD → meta → DOM (site-specific selectors) → fallback.
 */

function scrapeJsonLd() {
  const scripts = document.querySelectorAll('script[type="application/ld+json"]');
  for (const script of scripts) {
    try {
      const data = JSON.parse(script.textContent);
      const job = Array.isArray(data)
        ? data.find((d) => d['@type'] === 'JobPosting')
        : data['@type'] === 'JobPosting'
          ? data
          : null;
      if (job) {
        return {
          title: job.title || '',
          company: job.hiringOrganization?.name || '',
          location: job.jobLocation?.address?.addressLocality || '',
          description: job.description || '',
          contractType: job.employmentType || '',
          datePosted: job.datePosted || '',
          source: 'json-ld',
        };
      }
    } catch { /* ignore parse errors */ }
  }
  return null;
}

function scrapeMeta() {
  const get = (name) =>
    document.querySelector(`meta[property="${name}"], meta[name="${name}"]`)?.content || '';
  const title = get('og:title');
  const description = get('og:description') || get('description');
  if (!title) return null;
  return {
    title,
    company: '',
    location: '',
    description,
    contractType: '',
    datePosted: '',
    source: 'meta',
  };
}

function scrapeDom(selectors) {
  if (!selectors) return null;

  const pick = (selectorList) => {
    for (const sel of selectorList) {
      const el = document.querySelector(sel);
      const text = el?.textContent?.trim();
      if (text) return text;
    }
    return '';
  };

  const title = pick(selectors.title || ['h1']);
  if (!title) return null;

  const company = pick(selectors.company || []);
  const location = pick(selectors.location || []);
  const contractType = pick(selectors.contractType || []);

  const descriptionEl = (selectors.description || [])
    .map((sel) => document.querySelector(sel))
    .find((el) => el);
  const description = descriptionEl?.innerText?.trim() || '';

  return { title, company, location, description, contractType, datePosted: '', source: 'dom' };
}

function scrapeFallback() {
  const mainContent =
    document.querySelector('main')?.innerText ||
    document.querySelector('article')?.innerText ||
    document.body.innerText;
  const title = document.querySelector('h1')?.textContent?.trim() || document.title;
  return {
    title,
    company: '',
    location: '',
    description: mainContent?.substring(0, 5000) || '',
    contractType: '',
    datePosted: '',
    source: 'fallback',
  };
}

export function scrapeWithCascade(siteConfig) {
  const data = scrapeJsonLd() || scrapeMeta() || scrapeDom(siteConfig?.domSelectors) || scrapeFallback();
  if (data && siteConfig?.name) {
    data.siteName = siteConfig.name;
  }
  return data;
}
