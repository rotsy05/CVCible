import { getProfile, saveProfile, getApiKey, saveApiKey } from '../shared/storage.js';
import * as pdfjsLib from 'pdfjs-dist';

// Configure pdf.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('pdf.worker.min.mjs');

const toast = document.getElementById('toast');

function showToast(message, type = 'success') {
  toast.textContent = message;
  toast.className = `toast ${type}`;
  setTimeout(() => toast.classList.add('hidden'), 3000);
}

function esc(str) {
  const d = document.createElement('div');
  d.textContent = str || '';
  return d.innerHTML;
}

// Dynamic entries
function createExperienceEntry(data = {}) {
  const div = document.createElement('div');
  div.className = 'dynamic-entry';
  div.innerHTML = `
    <div class="row">
      <div class="field"><label>Poste</label><input type="text" class="exp-title" value="${esc(data.title)}"></div>
      <div class="field"><label>Entreprise</label><input type="text" class="exp-company" value="${esc(data.company)}"></div>
    </div>
    <div class="row">
      <div class="field"><label>D\u00e9but</label><input type="text" class="exp-start" placeholder="MM/AAAA" value="${esc(data.startDate)}"></div>
      <div class="field"><label>Fin</label><input type="text" class="exp-end" placeholder="MM/AAAA ou vide" value="${esc(data.endDate)}"></div>
    </div>
    <div class="field"><label>Description</label><textarea class="exp-desc" rows="2">${esc(data.description)}</textarea></div>
    <div class="field comment-field"><label>Commentaire (facultatif)</label><input type="text" class="exp-comment" placeholder="Ex: Mettre en avant le leadership..." value="${esc(data.comment)}"></div>
    <button type="button" class="btn-remove">Supprimer</button>
  `;
  div.querySelector('.btn-remove').addEventListener('click', () => div.remove());
  return div;
}

function createProjectEntry(data = {}) {
  const div = document.createElement('div');
  div.className = 'dynamic-entry';
  div.innerHTML = `
    <div class="row">
      <div class="field"><label>Nom du projet</label><input type="text" class="proj-name" value="${esc(data.name)}"></div>
      <div class="field"><label>Contexte</label><input type="text" class="proj-context" placeholder="Ex: Recherche acad\u00e9mique, personnel..." value="${esc(data.context)}"></div>
    </div>
    <div class="field"><label>Description</label><textarea class="proj-desc" rows="2">${esc(data.description)}</textarea></div>
    <div class="field comment-field"><label>Commentaire (facultatif)</label><input type="text" class="proj-comment" placeholder="Ex: Insister sur les technologies utilis\u00e9es..." value="${esc(data.comment)}"></div>
    <button type="button" class="btn-remove">Supprimer</button>
  `;
  div.querySelector('.btn-remove').addEventListener('click', () => div.remove());
  return div;
}

function createEducationEntry(data = {}) {
  const div = document.createElement('div');
  div.className = 'dynamic-entry';
  div.innerHTML = `
    <div class="row">
      <div class="field"><label>Dipl\u00f4me</label><input type="text" class="edu-degree" value="${esc(data.degree)}"></div>
      <div class="field"><label>\u00c9tablissement</label><input type="text" class="edu-school" value="${esc(data.school)}"></div>
    </div>
    <div class="field"><label>Ann\u00e9e</label><input type="text" class="edu-year" placeholder="AAAA" value="${esc(data.year)}"></div>
    <div class="field comment-field"><label>Commentaire (facultatif)</label><input type="text" class="edu-comment" placeholder="Ex: Mentionner la sp\u00e9cialisation en IA..." value="${esc(data.comment)}"></div>
    <button type="button" class="btn-remove">Supprimer</button>
  `;
  div.querySelector('.btn-remove').addEventListener('click', () => div.remove());
  return div;
}

function createLanguageEntry(data = {}) {
  const div = document.createElement('div');
  div.className = 'dynamic-entry';
  div.innerHTML = `
    <div class="row">
      <div class="field"><label>Langue</label><input type="text" class="lang-name" value="${esc(data.language)}"></div>
      <div class="field"><label>Niveau</label>
        <select class="lang-level">
          <option value="D\u00e9butant" ${data.level === 'D\u00e9butant' ? 'selected' : ''}>D\u00e9butant</option>
          <option value="Interm\u00e9diaire" ${data.level === 'Interm\u00e9diaire' ? 'selected' : ''}>Interm\u00e9diaire</option>
          <option value="Avanc\u00e9" ${data.level === 'Avanc\u00e9' ? 'selected' : ''}>Avanc\u00e9</option>
          <option value="Courant" ${data.level === 'Courant' ? 'selected' : ''}>Courant</option>
          <option value="Natif" ${data.level === 'Natif' ? 'selected' : ''}>Natif</option>
        </select>
      </div>
    </div>
    <button type="button" class="btn-remove">Supprimer</button>
  `;
  div.querySelector('.btn-remove').addEventListener('click', () => div.remove());
  return div;
}

const expContainer = document.getElementById('experiences-container');
const projContainer = document.getElementById('projects-container');
const eduContainer = document.getElementById('education-container');
const langContainer = document.getElementById('languages-container');

document.getElementById('add-experience').addEventListener('click', () => {
  expContainer.appendChild(createExperienceEntry());
});
document.getElementById('add-project').addEventListener('click', () => {
  projContainer.appendChild(createProjectEntry());
});
document.getElementById('add-education').addEventListener('click', () => {
  eduContainer.appendChild(createEducationEntry());
});
document.getElementById('add-language').addEventListener('click', () => {
  langContainer.appendChild(createLanguageEntry());
});

// --- Photo upload ---
const photoUploadZone = document.getElementById('photo-upload-zone');
const photoFileInput = document.getElementById('photo-file-input');
const photoPreviewContainer = document.getElementById('photo-preview-container');
const photoPreview = document.getElementById('photo-preview');
let profilePhotoBase64 = null;

photoUploadZone.addEventListener('click', () => {
  photoFileInput.click();
});

photoFileInput.addEventListener('change', () => {
  if (photoFileInput.files[0]) handlePhotoFile(photoFileInput.files[0]);
});

document.getElementById('remove-photo').addEventListener('click', () => {
  profilePhotoBase64 = null;
  photoPreviewContainer.classList.add('hidden');
  photoUploadZone.classList.remove('hidden');
  photoFileInput.value = '';
});

function handlePhotoFile(file) {
  if (!file.type.match(/^image\/(jpeg|png)$/)) {
    showToast('Format non support\u00e9. Utilisez JPG ou PNG.', 'error');
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    showToast('Fichier trop volumineux. Maximum 2 Mo.', 'error');
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    profilePhotoBase64 = e.target.result;
    showPhotoPreview();
  };
  reader.readAsDataURL(file);
}

function showPhotoPreview() {
  photoPreview.src = profilePhotoBase64;
  photoPreviewContainer.classList.remove('hidden');
  photoUploadZone.classList.add('hidden');
}

function displayPhoto(base64) {
  if (base64) {
    profilePhotoBase64 = base64;
    showPhotoPreview();
  }
}

// --- File upload / drag & drop ---
const dropzone = document.getElementById('cv-dropzone');
const fileInput = document.getElementById('cv-file-input');
const fileNameEl = document.getElementById('cv-file-name');
const rawCvTextarea = document.getElementById('rawCv');

dropzone.addEventListener('click', () => fileInput.click());

dropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropzone.classList.add('dragover');
});
dropzone.addEventListener('dragleave', () => {
  dropzone.classList.remove('dragover');
});
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  if (file) handleFile(file);
});

fileInput.addEventListener('change', () => {
  if (fileInput.files[0]) handleFile(fileInput.files[0]);
});

async function handleFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  fileNameEl.textContent = file.name;
  fileNameEl.classList.remove('hidden');

  try {
    let text = '';
    if (ext === 'txt') {
      text = await file.text();
    } else if (ext === 'pdf') {
      text = await extractPdfText(file);
    } else {
      showToast('Format non support\u00e9. Utilisez un fichier PDF ou TXT.', 'error');
      return;
    }
    rawCvTextarea.value = text;
    showToast('Fichier import\u00e9 avec succ\u00e8s !');
  } catch (err) {
    showToast('Erreur lors de la lecture du fichier: ' + err.message, 'error');
  }
}

async function extractPdfText(file) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items.map((item) => item.str);
    pages.push(strings.join(' '));
  }
  return pages.join('\n\n');
}

// Collect form data
function collectProfile() {
  const experiences = [...expContainer.querySelectorAll('.dynamic-entry')].map((el) => ({
    title: el.querySelector('.exp-title').value,
    company: el.querySelector('.exp-company').value,
    startDate: el.querySelector('.exp-start').value,
    endDate: el.querySelector('.exp-end').value,
    description: el.querySelector('.exp-desc').value,
    comment: el.querySelector('.exp-comment').value,
  }));

  const projects = [...projContainer.querySelectorAll('.dynamic-entry')].map((el) => ({
    name: el.querySelector('.proj-name').value,
    context: el.querySelector('.proj-context').value,
    description: el.querySelector('.proj-desc').value,
    comment: el.querySelector('.proj-comment').value,
  }));

  const education = [...eduContainer.querySelectorAll('.dynamic-entry')].map((el) => ({
    degree: el.querySelector('.edu-degree').value,
    school: el.querySelector('.edu-school').value,
    year: el.querySelector('.edu-year').value,
    comment: el.querySelector('.edu-comment').value,
  }));

  const languages = [...langContainer.querySelectorAll('.dynamic-entry')].map((el) => ({
    language: el.querySelector('.lang-name').value,
    level: el.querySelector('.lang-level').value,
  }));

  return {
    firstName: document.getElementById('firstName').value,
    lastName: document.getElementById('lastName').value,
    email: document.getElementById('email').value,
    phone: document.getElementById('phone').value,
    city: document.getElementById('city').value,
    summary: document.getElementById('summary').value,
    experiences,
    projects,
    education,
    skills: document.getElementById('skills').value.split(',').map((s) => s.trim()).filter(Boolean),
    languages,
    rawCv: document.getElementById('rawCv').value,
    photo: profilePhotoBase64 || null,
  };
}

// Load saved data
async function loadSaved() {
  const [profile, apiKey] = await Promise.all([getProfile(), getApiKey()]);

  if (apiKey) document.getElementById('apiKey').value = apiKey;

  if (profile) {
    document.getElementById('firstName').value = profile.firstName || '';
    document.getElementById('lastName').value = profile.lastName || '';
    document.getElementById('email').value = profile.email || '';
    document.getElementById('phone').value = profile.phone || '';
    document.getElementById('city').value = profile.city || '';
    document.getElementById('summary').value = profile.summary || '';
    document.getElementById('skills').value = (profile.skills || []).join(', ');
    document.getElementById('rawCv').value = profile.rawCv || '';

    if (profile.photo) displayPhoto(profile.photo);

    (profile.experiences || []).forEach((exp) => expContainer.appendChild(createExperienceEntry(exp)));
    (profile.projects || []).forEach((proj) => projContainer.appendChild(createProjectEntry(proj)));
    (profile.education || []).forEach((edu) => eduContainer.appendChild(createEducationEntry(edu)));
    (profile.languages || []).forEach((lang) => langContainer.appendChild(createLanguageEntry(lang)));
  }
}

// Save
document.getElementById('save-btn').addEventListener('click', async () => {
  try {
    const apiKey = document.getElementById('apiKey').value.trim();
    const profile = collectProfile();

    await Promise.all([saveApiKey(apiKey), saveProfile(profile)]);
    showToast('Profil enregistr\u00e9 avec succ\u00e8s !');
  } catch (err) {
    showToast('Erreur lors de l\'enregistrement: ' + err.message, 'error');
  }
});

loadSaved();
