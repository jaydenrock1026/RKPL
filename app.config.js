// Extends app.json. EXPO_BASE_URL is set only for the GitHub Pages web build (e.g. /RKPL).
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...(config.experiments || {}), ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : {}) },
});
