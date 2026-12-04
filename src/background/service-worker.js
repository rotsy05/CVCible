import { MESSAGE_ACTIONS } from '../shared/constants.js';
import { getApiKey, getProfile, saveJobData } from '../shared/storage.js';
import { callClaude } from './claude-api.js';
import { buildPrompt } from './prompt-builder.js';
import { getAllConfigs, detectSite } from '../content/scrapers/scraper-registry.js';

// Store latest job data in memory for quick access
let currentJobData = null;
let currentJobTabId = null;

// On startup, clear stale job data from storage and re-scan open tabs
saveJobData(null);
chrome.tabs.query({}, (tabs) => {
  for (const tab of tabs) {
    try {
      const hostname = new URL(tab.url).hostname;
      const config = detectSite(hostname);
      if (config && config.urlPattern.test(tab.url)) {
        chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content-script.js'],
        }).catch(() => {});
        break; // only need the first matching tab
      }
    } catch { /* ignore tabs without valid URLs */ }
  }
});

// Badge when job detected
function setBadge(tabId) {
  chrome.action.setBadgeText({ text: 'JOB', tabId });
  chrome.action.setBadgeBackgroundColor({ color: '#4CAF50', tabId });
}

function clearBadge(tabId) {
  chrome.action.setBadgeText({ text: '', tabId });
}

// SPA navigation detection for all supported sites
const urlFilters = getAllConfigs().flatMap((cfg) =>
  cfg.hostPatterns.map((host) => ({ hostContains: host }))
);

chrome.webNavigation.onHistoryStateUpdated.addListener(
  (details) => {
    try {
      const hostname = new URL(details.url).hostname;
      const config = detectSite(hostname);
      if (config && config.urlPattern.test(details.url)) {
        chrome.scripting.executeScript({
          target: { tabId: details.tabId },
          files: ['content-script.js'],
        }).catch(() => {});
      }
    } catch { /* ignore invalid URLs */ }
  },
  { url: urlFilters }
);

// Side panel behavior: open on action click
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

// Message handling
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === MESSAGE_ACTIONS.JOB_DETECTED) {
    currentJobData = msg.data;
    currentJobTabId = sender.tab?.id ?? null;
    saveJobData(msg.data);
    if (sender.tab?.id) setBadge(sender.tab.id);
    return;
  }

  if (msg.action === MESSAGE_ACTIONS.GET_JOB_DATA) {
    sendResponse({ data: currentJobData });
    return;
  }

  if (msg.action === MESSAGE_ACTIONS.GENERATE) {
    handleGenerate(msg.type, msg.options).then(
      (result) => sendResponse({ success: true, content: result }),
      (error) => sendResponse({ success: false, error: error.message })
    );
    return true; // async
  }

  if (msg.action === MESSAGE_ACTIONS.OPEN_SIDE_PANEL) {
    if (sender.tab?.id) {
      chrome.sidePanel.open({ tabId: sender.tab.id }).catch(() => {});
    }
    return;
  }
});

// Clear job data when the source tab is closed
chrome.tabs.onRemoved.addListener((tabId) => {
  if (tabId === currentJobTabId) {
    currentJobData = null;
    currentJobTabId = null;
    saveJobData(null);
    chrome.runtime.sendMessage({ action: MESSAGE_ACTIONS.JOB_CLEARED }).catch(() => {});
  }
});

async function handleGenerate(type, options = {}) {
  const [apiKey, profile] = await Promise.all([
    getApiKey(),
    getProfile(),
  ]);
  const jobData = currentJobData;

  if (!profile) throw new Error('Profil non renseign\u00e9. Allez dans les options pour compl\u00e9ter votre profil.');
  if (!jobData) throw new Error('Aucune offre détectée. Naviguez vers une offre d\'emploi (JobTeaser, LinkedIn, Indeed).');

  const { system, userMessage } = buildPrompt(type, profile, jobData, options);
  return callClaude(apiKey, system, userMessage);
}
