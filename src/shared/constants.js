export const CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages';
export const PROXY_API_URL = 'https://cvcible-proxy.repere-extension.workers.dev';
export const CLAUDE_MODEL = 'claude-sonnet-4-20250514';
export const CLAUDE_MAX_TOKENS = 4096;

export const STORAGE_KEYS = {
  PROFILE: 'userProfile',
  API_KEY: 'claudeApiKey',
  JOB_DATA: 'currentJobData',
  GENERATED_CONTENT: 'generatedContent',
};

export const GENERATION_TYPES = {
  CV: 'cv',
  COVER_LETTER: 'coverLetter',
  MESSAGE: 'message',
};

export const MESSAGE_ACTIONS = {
  SCRAPE_JOB: 'scrapeJob',
  JOB_DETECTED: 'jobDetected',
  GENERATE: 'generate',
  GET_JOB_DATA: 'getJobData',
  OPEN_SIDE_PANEL: 'openSidePanel',
  JOB_CLEARED: 'jobCleared',
};
