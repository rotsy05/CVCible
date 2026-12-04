import jobteaserConfig from './jobteaser.js';
import linkedinConfig from './linkedin.js';
import indeedConfig from './indeed.js';

const configs = [jobteaserConfig, linkedinConfig, indeedConfig];

export function detectSite(hostname) {
  return configs.find((cfg) =>
    cfg.hostPatterns.some((pattern) => hostname.includes(pattern))
  ) || null;
}

export function isJobPage(config, url) {
  return config.urlPattern.test(url);
}

export function getAllConfigs() {
  return configs;
}
