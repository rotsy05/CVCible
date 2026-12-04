export default {
  name: 'LinkedIn',
  hostPatterns: ['linkedin.com'],
  urlPattern: /\/jobs\/view\//,
  domSelectors: {
    title: ['.job-details-jobs-unified-top-card__job-title', '.top-card-layout__title', 'h1'],
    company: ['.job-details-jobs-unified-top-card__company-name', '.topcard__org-name-link', '.top-card-layout__second-subline a'],
    location: ['.job-details-jobs-unified-top-card__bullet', '.topcard__flavor--bullet', '.top-card-layout__second-subline .topcard__flavor:last-child'],
    contractType: ['.job-details-jobs-unified-top-card__workplace-type'],
    description: ['.jobs-description__content', '#job-details', '.jobs-box__html-content', '.description__text'],
  },
  waitForSelector: '.jobs-description__content, #job-details',
  waitTimeout: 5000,
};
