export default {
  name: 'JobTeaser',
  hostPatterns: ['jobteaser.com'],
  urlPattern: /\/job-offers\//,
  domSelectors: {
    title: ['[data-testid="job-title"]', 'h1'],
    company: ['[data-testid="company-name"]', '.company-name', 'h2'],
    location: ['[data-testid="job-location"]', '.location'],
    contractType: ['[data-testid="contract-type"]', '.contract-type'],
    description: ['[data-testid="job-description"]', '.job-description', 'article', 'main'],
  },
};
