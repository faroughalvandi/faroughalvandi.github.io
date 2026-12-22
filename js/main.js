document.getElementById('printBtn')?.addEventListener('click', async () => {
  const button = document.getElementById('printBtn');
  if (button) { button.disabled = true; button.setAttribute('aria-busy', 'true'); }
  try {
    if (document.fonts?.ready) await document.fonts.ready;
    const images = [...document.querySelectorAll('.print-profile-header img, .project-gallery img, .profile-photo img')];
    await Promise.all(images.map(img => img.complete ? Promise.resolve() : new Promise(resolve => {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', resolve, { once: true });
      setTimeout(resolve, 4000);
    })));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    window.print();
  } finally {
    if (button) { button.disabled = false; button.removeAttribute('aria-busy'); }
  }
});

// Smooth anchor navigation with a small active-state cue.
const navLinks = [...document.querySelectorAll('.topbar nav a')];
const sections = navLinks.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`));
      }
    });
  }, { rootMargin: '-20% 0px -65% 0px' });
  sections.forEach(section => observer.observe(section));
}
