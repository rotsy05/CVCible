import { getProfile, getJobData } from '../shared/storage.js';
import { MESSAGE_ACTIONS } from '../shared/constants.js';

const statusEl = document.getElementById('status');

async function updateStatus() {
  const [profile, jobData] = await Promise.all([
    getProfile(),
    getJobData(),
  ]);

  if (!profile) {
    statusEl.className = 'status no-profile';
    statusEl.textContent = 'Profil non configuré. Cliquez sur "Profil & Options".';
    return;
  }

  if (jobData) {
    statusEl.className = 'status has-job';
    statusEl.textContent = `Offre détectée: ${jobData.title || 'Sans titre'} - ${jobData.company || 'Entreprise inconnue'}`;
  } else {
    statusEl.className = 'status no-job';
    statusEl.textContent = 'Aucune offre détectée. Naviguez vers une offre (JobTeaser, LinkedIn, Indeed).';
  }
}

document.getElementById('btn-sidepanel').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab) {
    chrome.sidePanel.open({ tabId: tab.id });
    window.close();
  }
});

document.getElementById('btn-options').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
  window.close();
});

updateStatus();
