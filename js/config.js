// Portfolio Admin Configuration
(() => {
  const host = window.location.hostname;
  const isLocal =
    host === '127.0.0.1' ||
    host === 'localhost' ||
    host === '::1';

  window.ADMIN_CONFIG = {
    local: isLocal,
    api: 'https://farough-portfolio-admin.faroughalvandi.workers.dev',
    repo: 'faroughalvandi/faroughalvandi.github.io',
    branch: 'main'
  };
})();
