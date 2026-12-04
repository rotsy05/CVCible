import { MESSAGE_ACTIONS, GENERATION_TYPES } from '../shared/constants.js';
import { getProfile } from '../shared/storage.js';
import { generatePdf, buildHtml } from '../shared/pdf-generator.js';

const jobSection = document.getElementById('job-section');
const noJobSection = document.getElementById('no-job-section');
const actionsSection = document.getElementById('actions-section');
const loadingSection = document.getElementById('loading-section');
const resultSection = document.getElementById('result-section');
const resultTitle = document.getElementById('result-title');
const previewFrame = document.getElementById('preview-frame');
const toastEl = document.getElementById('toast');

const profileWarning = document.getElementById('profile-warning');

const photoOptionEl = document.getElementById('photo-option');
const includePhotoCheckbox = document.getElementById('include-photo');

let currentJobData = null;
let currentType = null;
let currentRawContent = '';

function showToast(message, type = 'success') {
  toastEl.textContent = message;
  toastEl.className = `toast ${type}`;
  setTimeout(() => toastEl.classList.add('hidden'), 3000);
}

function showSection(section) {
  [jobSection, noJobSection, actionsSection, loadingSection, resultSection].forEach((s) =>
    s.classList.add('hidden')
  );
  if (section === 'job') {
    jobSection.classList.remove('hidden');
    actionsSection.classList.remove('hidden');
  } else if (section === 'loading') {
    jobSection.classList.remove('hidden');
    loadingSection.classList.remove('hidden');
  } else if (section === 'result') {
    jobSection.classList.remove('hidden');
    actionsSection.classList.remove('hidden');
    resultSection.classList.remove('hidden');
  } else {
    noJobSection.classList.remove('hidden');
  }
}

function displayJob(job) {
  currentJobData = job;
  const sourceEl = document.getElementById('job-source');
  if (job.siteName) {
    sourceEl.textContent = job.siteName;
    sourceEl.classList.remove('hidden');
  } else {
    sourceEl.classList.add('hidden');
  }
  document.getElementById('job-title').textContent = job.title || 'Sans titre';
  document.getElementById('job-company').textContent = job.company ? `Entreprise: ${job.company}` : '';
  document.getElementById('job-location').textContent = job.location ? `Lieu: ${job.location}` : '';
  document.getElementById('job-contract').textContent = job.contractType ? `Contrat: ${job.contractType}` : '';
  showSection('job');
}

async function loadJobData() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: MESSAGE_ACTIONS.GET_JOB_DATA }, (response) => {
      resolve(response?.data || null);
    });
  });
}

function isProfileEmpty(profile) {
  if (!profile) return true;
  const { fullName, email, phone } = profile;
  return !fullName && !email && !phone;
}

async function checkProfile() {
  const profile = await getProfile();
  if (isProfileEmpty(profile)) {
    profileWarning.classList.remove('hidden');
  } else {
    profileWarning.classList.add('hidden');
  }
}

async function init() {
  await checkProfile();
  const jobData = await loadJobData();
  if (jobData) {
    displayJob(jobData);
  } else {
    showSection('empty');
  }
}

// Render preview into iframe
async function renderPreview() {
  const profile = await getProfile();
  const includePhoto = currentType === GENERATION_TYPES.CV && !photoOptionEl.classList.contains('hidden') && includePhotoCheckbox.checked;
  const html = buildHtml(currentType, currentRawContent, profile, currentJobData, { includePhoto });
  previewFrame.srcdoc = html;
}

// Show/hide photo option
async function updatePhotoOption(type) {
  if (type === GENERATION_TYPES.CV) {
    const profile = await getProfile();
    if (profile?.photo) {
      photoOptionEl.classList.remove('hidden');
      return;
    }
  }
  photoOptionEl.classList.add('hidden');
}

// Live update preview when photo checkbox changes
includePhotoCheckbox.addEventListener('change', () => {
  renderPreview();
});

// Generate buttons
document.querySelectorAll('.btn-generate').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const type = btn.dataset.type;
    currentType = type;

    const labels = {
      [GENERATION_TYPES.CV]: 'CV adapt\u00e9',
      [GENERATION_TYPES.COVER_LETTER]: 'Lettre de motivation',
      [GENERATION_TYPES.MESSAGE]: 'Message de candidature',
    };

    document.getElementById('loading-text').textContent = `G\u00e9n\u00e9ration : ${labels[type] || 'contenu'}...`;
    showSection('loading');

    document.querySelectorAll('.btn-generate').forEach((b) => (b.disabled = true));

    const profile = await getProfile();
    const willIncludePhoto = type === GENERATION_TYPES.CV && !!profile?.photo;
    chrome.runtime.sendMessage({ action: MESSAGE_ACTIONS.GENERATE, type, options: { includePhoto: willIncludePhoto } }, async (response) => {
      document.querySelectorAll('.btn-generate').forEach((b) => (b.disabled = false));

      if (response?.success) {
        resultTitle.textContent = labels[type] || 'R\u00e9sultat';
        currentRawContent = response.content;
        showSection('result');
        await updatePhotoOption(type);
        renderPreview();
      } else {
        showSection('job');
        showToast(response?.error || 'Erreur lors de la g\u00e9n\u00e9ration.', 'error');
      }
    });
  });
});

// Copy raw text
document.getElementById('btn-copy').addEventListener('click', () => {
  navigator.clipboard.writeText(currentRawContent).then(
    () => showToast('Copi\u00e9 dans le presse-papiers !'),
    () => showToast('Erreur lors de la copie.', 'error')
  );
});

// Export PDF (open print dialog)
document.getElementById('btn-export-pdf').addEventListener('click', async () => {
  try {
    const profile = await getProfile();
    const includePhoto = currentType === GENERATION_TYPES.CV && !photoOptionEl.classList.contains('hidden') && includePhotoCheckbox.checked;
    generatePdf(currentType, currentRawContent, profile, currentJobData, { includePhoto });
    showToast('Aper\u00e7u PDF ouvert \u2014 utilisez Imprimer > Enregistrer en PDF');
  } catch (err) {
    showToast('Erreur lors de l\'export PDF: ' + err.message, 'error');
  }
});

// Options
document.getElementById('btn-options').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

// Listen for job updates
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === MESSAGE_ACTIONS.JOB_DETECTED && msg.data) {
    displayJob(msg.data);
  }
  if (msg.action === MESSAGE_ACTIONS.JOB_CLEARED) {
    currentJobData = null;
    showSection('empty');
  }
});

// Profile fill button
document.getElementById('btn-fill-profile').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

init();
