// The local editor is enabled only on localhost. On the public site, enter the deployed
// Cloudflare Worker URL in the login form, or set it below after deploying the Worker.
(() => {
  const host = window.location.hostname;
  const isLocal = host === '127.0.0.1' || host === 'localhost' || host === '::1';
window.ADMIN_CONFIG = {
  local: false,
  api: 'https://faroughalvandi-github-io.faroughalvandi.workers.dev',
  repo: 'faroughalvandi/faroughalvandi.github.io',
  branch: 'main'
};
})();
