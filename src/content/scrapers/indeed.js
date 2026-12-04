export default {
  name: 'Indeed',
  hostPatterns: ['indeed.com', 'indeed.fr'],
  urlPattern: /\/viewjob/,
  domSelectors: {
    title: ['.jobsearch-JobInfoHeader-title', '[data-testid="jobsearch-JobInfoHeader-title"]', 'h1'],
    company: ['[data-testid="inlineHeader-companyName"]', '.jobsearch-InlineCompanyRating-companyHeader a', '.css-1saizt3'],
    location: ['[data-testid="inlineHeader-companyLocation"]', '.jobsearch-JobInfoHeader-subtitle > div:last-child', '.css-6z8o9s'],
    contractType: [],
    description: ['#jobDescriptionText', '.jobsearch-jobDescriptionText', '.jobsearch-JobComponent-description'],
  },
};
