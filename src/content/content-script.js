import { MESSAGE_ACTIONS } from '../shared/constants.js';
import { scrapeWithCascade } from './scrapers/base-scraper.js';
import { detectSite, isJobPage } from './scrapers/scraper-registry.js';

const siteConfig = detectSite(window.location.hostname);

function scrapeJob() {
  return scrapeWithCascade(siteConfig);
}

function sendJobData() {
  const jobData = scrapeJob();
  if (jobData) {
    chrome.runtime.sendMessage({
      action: MESSAGE_ACTIONS.JOB_DETECTED,
      data: jobData,
    });
  }
}

function waitForSelector(selector, timeout) {
  return new Promise((resolve) => {
    const el = document.querySelector(selector);
    if (el) { resolve(el); return; }

    const timer = setTimeout(() => {
      observer.disconnect();
      resolve(null);
    }, timeout);

    const observer = new MutationObserver(() => {
      const found = document.querySelector(selector);
      if (found) {
        clearTimeout(timer);
        observer.disconnect();
        resolve(found);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
}

async function init() {
  if (!siteConfig) return;

  if (siteConfig.waitForSelector) {
    await waitForSelector(siteConfig.waitForSelector, siteConfig.waitTimeout || 5000);
  }

  sendJobData();
}

init();

// Listen for manual scrape requests
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.action === MESSAGE_ACTIONS.SCRAPE_JOB) {
    const data = scrapeJob();
    sendResponse({ data });
  }
});
