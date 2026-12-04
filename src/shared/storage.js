import { STORAGE_KEYS } from './constants.js';

function get(key) {
  return new Promise((resolve) => {
    chrome.storage.local.get(key, (result) => resolve(result[key] ?? null));
  });
}

function set(key, value) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [key]: value }, resolve);
  });
}

export function getProfile() {
  return get(STORAGE_KEYS.PROFILE);
}

export function saveProfile(profile) {
  return set(STORAGE_KEYS.PROFILE, profile);
}

export function getApiKey() {
  return get(STORAGE_KEYS.API_KEY);
}

export function saveApiKey(apiKey) {
  return set(STORAGE_KEYS.API_KEY, apiKey);
}

export function getJobData() {
  return get(STORAGE_KEYS.JOB_DATA);
}

export function saveJobData(jobData) {
  return set(STORAGE_KEYS.JOB_DATA, jobData);
}

export function getGeneratedContent() {
  return get(STORAGE_KEYS.GENERATED_CONTENT);
}

export function saveGeneratedContent(content) {
  return set(STORAGE_KEYS.GENERATED_CONTENT, content);
}
