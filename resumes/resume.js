(async () => {
  try {
  const params = new URLSearchParams(location.search);
  const profile = ['developer','security','hybrid','infrastructure'].includes(params.get('profile')) ? params.get('profile') : 'developer';
  const lang = params.get('lang') === 'en' ? 'en' : 'fa';
  const sourceNames = ['resumes','seo','profile','projects','experience','security','skills','education','other','portfolio.en'];
  const loaded = await Promise.all(sourceNames.map(async name => {
    const response = await fetch(`../data/${name}.json`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`${name}.json HTTP ${response.status}`);
    return [name, await response.json()];
  }));
  const source = Object.fromEntries(loaded);
  const allResumeData = source.resumes;
  const seoConfig = source.seo || {};
  const translatedPortfolio = source['portfolio.en'] || {};
  const mainProfile = source.profile || {};
  const findById = (items, id) => (Array.isArray(items) ? items : []).find(item => item && item.id === id);
  function syncResumeFromMain(original, profileKey, language) {
    const result = JSON.parse(JSON.stringify(original));
    const fa = language === 'fa';
    const sourceProjects = source.projects || [];
    const sourceExperience = source.experience || [];
    const sourceFindings = source.security?.findings || [];
    const sourceSkills = source.skills || [];
    const projectMap = new Map(sourceProjects.map(item => [item.id, item]));
    const experienceMap = new Map(sourceExperience.map(item => [item.id, item]));
    const findingMap = new Map(sourceFindings.map(item => [item.id, item]));
    const detailText = details => (Array.isArray(details) ? details : []).map(x => [x.title, x.text].filter(Boolean).join(': ')).filter(Boolean);

    const suffix = fa ? '' : '_en';
    const updateProject = (src, previous = {}) => {
      const details = Array.isArray(src[`details${suffix}`]) ? src[`details${suffix}`] : (fa ? src.details : []);
      const stack = src[`category${suffix}`] || [src.category, ...(src[`tags${suffix}`] || src.tags || [])].filter(Boolean).join(' · ');
      return {
        ...previous,
        sourceId: src.id,
        name: src[`title${suffix}`] || src.title || '',
        state: src[`status${suffix}`] || src.status || '',
        desc: src[`description${suffix}`] || src.description || '',
        bullets: detailText(details),
        stack: stack || ''
      };
    };
    if (profileKey === 'developer' || profileKey === 'hybrid') {
      const oldLinked = new Map((result.projects || []).filter(item => item.sourceId).map(item => [item.sourceId, item]));
      const standalone = (result.projects || []).filter(item => !item.sourceId);
      // Rebuild linked cards in source order so edit, delete and reorder in the main
      // portfolio are reflected identically in both role-focused resumes.
      result.projects = sourceProjects.map(src => updateProject(src, oldLinked.get(src.id) || {})).concat(standalone);
    } else {
      result.projects = (result.projects || []).filter(item => !item.sourceId || projectMap.has(item.sourceId)).map(item => item.sourceId ? updateProject(projectMap.get(item.sourceId), item) : item);
    }

    const oldExperience = (result.experience || []).filter(item => !item.sourceId || experienceMap.has(item.sourceId)).map(item => {
      if (!item.sourceId) return item;
      const src = experienceMap.get(item.sourceId);
      const description = src[`description${suffix}`] || src.description || '';
      const existingBullets = Array.isArray(item.bullets) ? [...item.bullets] : [];
      item.role = src[`title${suffix}`] || src.title || '';
      item.date = src[`period${suffix}`] || src.period || '';
      item.bullets = description ? [description, ...existingBullets.slice(1)] : existingBullets.slice(1);
      item.company = fa ? 'فعالیت مستقل و پروژه‌ای' : 'Independent / Project-Based Work';
      return item;
    });
    const includedExperience = new Set(oldExperience.map(item => item.sourceId).filter(Boolean));
    for (const src of sourceExperience) {
      if (Array.isArray(src.resume_profiles) && src.resume_profiles.includes(profileKey) && !includedExperience.has(src.id)) {
        const description = src[`description${suffix}`] || src.description || '';
        oldExperience.push({ sourceId: src.id, role: src[`title${suffix}`] || src.title || '', company: fa ? 'فعالیت مستقل و پروژه‌ای' : 'Independent / Project-Based Work', date: src[`period${suffix}`] || src.period || '', bullets: description ? [description] : [] });
      }
    }
    result.experience = oldExperience;

    const previousFindings = (result.findings || []).filter(item => !item.sourceId || findingMap.has(item.sourceId));
    const previousFindingMap = new Map(previousFindings.filter(item => item.sourceId).map(item => [item.sourceId, item]));
    const standaloneFindings = previousFindings.filter(item => !item.sourceId);
    if (profileKey === 'security' || profileKey === 'hybrid') {
      result.findings = sourceFindings.map(src => {
        const old = previousFindingMap.get(src.id) || {};
        return { ...old, sourceId: src.id, title: src[`title${suffix}`] || src.title || '', target: src[`organization${suffix}`] || src.organization || '', date: src[`date${suffix}`] || src.date || '', detail: src[`description${suffix}`] || src.description || '' };
      }).concat(standaloneFindings);
    } else result.findings = standaloneFindings;

    const englishSkillLabels = new Map((translatedPortfolio.skills || []).map(item => [item.id, item.category]));
    const allowedSkills = profileKey === 'developer'
      ? ['wordpress-engineering','web-development','data-infrastructure','web-security']
      : profileKey === 'security'
        ? ['web-security','data-infrastructure']
        : ['web-security','wordpress-engineering','web-development','data-infrastructure'];
    const knownSkillIds = ['web-security','wordpress-engineering','web-development','data-infrastructure'];
    if (profileKey !== 'infrastructure') {
      result.skills = sourceSkills.filter(item => allowedSkills.includes(item.id) || !knownSkillIds.includes(item.id)).map(item => ({
        name: fa ? item.category : (item.category_en || englishSkillLabels.get(item.id) || item.category),
        values: (item.items || []).join(' · ')
      }));
    }

    const educationEn = translatedPortfolio.education || {};
    const education = source.education || {};
    result.education = fa ? (education.degree || result.education) : (education.degree_en || educationEn.degree || result.education);
    result.institution = fa ? (education.institution || result.institution) : (education.institution_en || educationEn.institution || result.institution);
    result.period = fa ? (education.period || result.period) : (education.period_en || educationEn.period || result.period);
    if (education.course) {
      const course = education.course;
      const translatedCourse = educationEn.course || {};
      const nextCourse = {
        name: fa ? course.title : (course.title_en || translatedCourse.title || ''),
        provider: fa ? course.provider : (course.provider_en || translatedCourse.provider || ''),
        date: fa ? course.date : (course.date_en || translatedCourse.date || ''),
        url: course.url || ''
      };
      const existingCourse = (result.courses || []).findIndex(item => item.sourceId === 'primary-course' || /django|جنگو/i.test(item.name || ''));
      if (existingCourse >= 0) { result.courses[existingCourse] = { ...result.courses[existingCourse], ...nextCourse, sourceId: 'primary-course' }; }
      else if (nextCourse.name || nextCourse.provider) result.courses.unshift({ ...nextCourse, sourceId: 'primary-course' });
    } else result.courses = (result.courses || []).filter(item => item.sourceId !== 'primary-course');

    const sourceOther = Array.isArray(source.other) ? source.other : [];
    const linkedOtherMap = new Map(sourceOther.map(item => [item.id, item]));
    const customExtras = (Array.isArray(result.extras) ? result.extras : []).filter(item => !item || typeof item !== 'object' || !item.sourceId).map(item => typeof item === 'string' ? item : (item?.text || '')).filter(Boolean);
    const linkedExtras = [];
    const usedOtherIds = new Set();
    for (const entry of (Array.isArray(result.extras) ? result.extras : [])) {
      if (!entry || typeof entry !== 'object' || !entry.sourceId) continue;
      const src = linkedOtherMap.get(entry.sourceId);
      if (!src) continue; // Removed from the main portfolio -> remove from resume.
      usedOtherIds.add(entry.sourceId);
      const text = fa ? (src.text || entry.text || '') : (src.text_en || src.text || entry.text || '');
      if (text) linkedExtras.push(text);
    }
    for (const src of sourceOther) {
      if (!Array.isArray(src.resume_profiles) || !src.resume_profiles.includes(profileKey) || usedOtherIds.has(src.id)) continue;
      const text = fa ? (src.text || '') : (src.text_en || src.text || '');
      if (text) linkedExtras.push(text);
    }
    result.extras = [...customExtras, ...linkedExtras];

    const meta = allResumeData._meta || {};
    meta.photo = mainProfile.photo || meta.photo;
    meta.email = mainProfile.email || meta.email;
    meta.phone = mainProfile.phone_display || mainProfile.phone || meta.phone;
    meta.github = mainProfile.github || meta.github;
    return result;
  }
  const siteUrl = String(seoConfig.site_url || 'https://faroughalvandi.github.io').replace(/\/$/, '');
  const socialImage = siteUrl + '/' + String(seoConfig.og_image || 'assets/images/og/farough-alvandi-social.webp').replace(/^\//, '');
  const storedResume = allResumeData?.[profile]?.[lang];
  if (!storedResume) throw new Error('Resume profile or language is missing.');
  const d = syncResumeFromMain(storedResume, profile, lang);
  const meta = { ...(allResumeData?._meta || {}), photo: mainProfile.photo || allResumeData?._meta?.photo, email: mainProfile.email || allResumeData?._meta?.email, phone: mainProfile.phone_display || mainProfile.phone || allResumeData?._meta?.phone, github: mainProfile.github || allResumeData?._meta?.github };
  const fa = lang === 'fa';
  const labels = fa ? {
    name:'فاروق الوندی', contact:'اطلاعات تماس', email:'ایمیل', phone:'تلفن', github:'گیت‌هاب', focus:'حوزه تخصصی',
    summary:'خلاصه حرفه‌ای', highlights:'شایستگی‌های کلیدی', experience:'سوابق و فعالیت حرفه‌ای', projects:'پروژه‌های منتخب',
    findings:'گزارش‌ها و پژوهش‌های امنیتی', skills:'مهارت‌های فنی', education:'تحصیلات', courses:'دوره‌ها و آموزش‌ها',
    additional:'فعالیت‌ها و دستاوردهای تکمیلی', personal:'علاقه‌مندی‌های شخصی', print:'چاپ / ذخیره به PDF', back:'بازگشت به انتخاب رزومه', language:'English',
    status:'وضعیت', stack:'فناوری‌ها', provider:'برگزارکننده', date:'تاریخ', note:'برای ذخیره PDF، در پنجره چاپ مرورگر گزینه Save as PDF را انتخاب کنید.'
  } : {
    name:'Farough Alvandi',contact:'CONTACT',email:'Email',phone:'Phone',github:'GitHub',focus:'SPECIALIZATION',
    summary:'PROFESSIONAL SUMMARY',highlights:'CORE STRENGTHS',experience:'EXPERIENCE',projects:'SELECTED PROJECTS',
    findings:'SECURITY RESEARCH & VALIDATED FINDINGS',skills:'TECHNICAL SKILLS',education:'EDUCATION',courses:'COURSES & TRAINING',
    additional:'ADDITIONAL ACTIVITIES',personal:'PERSONAL INTERESTS',print:'Print / Save as PDF',back:'All resume profiles',language:'فارسی',
    status:'Status',stack:'Technology',provider:'Provider',date:'Date',note:'To save a PDF, choose “Save as PDF” in your browser print dialog.'
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const list = items => `<ul>${(items || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const section = (title, body, cls='') => `<section class="cv-section ${cls}"><h2>${esc(title)}</h2>${body}</section>`;
  const projects = (d.projects || []).map(p => `<article class="entry"><div class="entry-heading"><h3>${esc(p.name)}</h3><span class="pill">${esc(p.state)}</span></div><p>${esc(p.desc)}</p>${list(p.bullets)}<div class="tech-line"><b>${esc(labels.stack)}:</b> <span dir="ltr">${esc(p.stack)}</span></div></article>`).join('');
  const experience = (d.experience || []).map(e => `<article class="entry"><div class="entry-heading"><h3>${esc(e.role)}</h3><span class="date">${esc(e.date)}</span></div><div class="company">${esc(e.company)}</div>${list(e.bullets)}</article>`).join('');
  const findings = (d.findings || []).map(f => `<article class="finding"><div class="entry-heading"><h3 dir="ltr">${esc(f.title)}</h3><span class="date">${esc(f.date)}</span></div><b>${esc(f.target)}</b><p>${esc(f.detail)}</p></article>`).join('');
  const skills = (d.skills || []).map(s => `<div class="skill-group"><h3>${esc(s.name)}</h3><p dir="ltr">${esc(s.values)}</p></div>`).join('');
  const courses = (d.courses || []).map(c => `<article class="entry compact-entry"><h3>${esc(c.name)}</h3><p>${esc(c.provider)} · ${esc(c.date)}</p>${c.url ? `<a href="${esc(c.url)}" class="cert-link" target="_blank" rel="noopener">${fa?'مشاهده گواهینامه':'View certificate'} ↗</a>`:''}</article>`).join('');
  document.documentElement.lang = lang;
  document.documentElement.dir = fa ? 'rtl' : 'ltr';
  const canonicalUrl = siteUrl + `/resumes/view.html?profile=${profile}&lang=${lang}`;
  const metaDescription = String(d.summary || d.subtitle || (fa ? seoConfig.description_fa : seoConfig.description_en) || '').slice(0, 300);
  document.title = `${d.title} | Farough Alvandi`;
  const setMeta = (key, value, attr = 'name') => { let n = document.head.querySelector(`meta[${attr}=\"${key}\"]`); if (!n) { n = document.createElement('meta'); n.setAttribute(attr, key); document.head.append(n); } n.content = value; };
  let canonicalNode = document.head.querySelector('link[rel=\"canonical\"]'); if (!canonicalNode) { canonicalNode = document.createElement('link'); canonicalNode.rel = 'canonical'; document.head.append(canonicalNode); }
  canonicalNode.href = canonicalUrl;
  setMeta('description', metaDescription); setMeta('author', seoConfig.author || 'Farough Alvandi');
  setMeta('og:type', 'profile', 'property'); setMeta('og:title', document.title, 'property'); setMeta('og:description', metaDescription, 'property'); setMeta('og:url', canonicalUrl, 'property'); setMeta('og:image', socialImage, 'property');
  setMeta('twitter:card', seoConfig.twitter_card || 'summary_large_image'); setMeta('twitter:title', document.title); setMeta('twitter:description', metaDescription); setMeta('twitter:image', socialImage);
  const alternates = [['fa', 'fa'], ['en', 'en']];
  for (const [hreflang, language] of alternates) { let link = document.head.querySelector(`link[hreflang=\"${hreflang}\"]`); if (!link) { link = document.createElement('link'); link.rel = 'alternate'; link.hreflang = hreflang; document.head.append(link); } link.href = siteUrl + `/resumes/view.html?profile=${profile}&lang=${language}`; }
  let xDefault = document.head.querySelector('link[hreflang=\"x-default\"]'); if (!xDefault) { xDefault = document.createElement('link'); xDefault.rel = 'alternate'; xDefault.hreflang = 'x-default'; document.head.append(xDefault); } xDefault.href = siteUrl + `/resumes/view.html?profile=${profile}&lang=en`;
  let personSchema = document.getElementById('resume-jsonld'); if (!personSchema) { personSchema = document.createElement('script'); personSchema.id = 'resume-jsonld'; personSchema.type = 'application/ld+json'; document.head.append(personSchema); }
  personSchema.textContent = JSON.stringify({ '@context':'https://schema.org', '@type':'ProfilePage', name:document.title, description:metaDescription, url:canonicalUrl, inLanguage:fa?'fa-IR':'en', mainEntity:{ '@type':'Person', name:'Farough Alvandi', alternateName:'فاروق الوندی', url:siteUrl+'/', image:siteUrl+'/'+String(meta.photo||'assets/images/farough-alvandi-profile.jpg').replace(/^\//,''), jobTitle:d.title, email:meta.email||'', sameAs:[meta.github||'https://github.com/faroughalvandi'] } });
  const root = document.getElementById('resumeRoot');
  root.dir = fa ? 'rtl' : 'ltr';
  root.className = `resume-sheet ${lang === 'fa' ? 'is-fa' : 'is-en'}`;
  root.innerHTML = `
    <div class="cv-tools no-print">
      <a href="index.html?lang=${lang}" class="tool-link">← ${esc(labels.back)}</a>
      <div><a href="internship-interests.html?lang=${lang}" class="tool-link">${fa?'علاقه‌مندی‌های کارآموزی':'Internship Interests'}</a><a href="view.html?profile=${profile}&lang=${fa?'en':'fa'}" class="tool-link">${esc(labels.language)}</a>
      <button type="button" id="printResume" class="print-cta">${esc(labels.print)} ⎙</button></div>
    </div>
    <div class="cv-page">
      <header class="cv-header">
        <img class="cv-photo" src="../${esc(meta.photo || 'assets/images/farough-alvandi-profile.jpg')}" alt="${esc(labels.name)}" width="420" height="560" fetchpriority="high" decoding="async" />
        <div class="identity">
          <div class="eyebrow">${esc(d.label)}</div>
          <h1>${esc(labels.name)}</h1>
          ${fa ? '<div class="latin-name" dir="ltr">Farough Alvandi</div>' : ''}
          <h2 class="role-title">${esc(d.title)}</h2>
          <p class="subtitle">${esc(d.subtitle)}</p>
        </div>
      </header>
      <div class="cv-contact-strip">
        <span><b>${esc(labels.email)}:</b> <a href="mailto:${esc(meta.email || 'faroughalvandi@gmail.com')}">${esc(meta.email || 'faroughalvandi@gmail.com')}</a></span>
        <span><b>${esc(labels.phone)}:</b> <span dir="ltr">${esc(meta.phone || '+98 918 654 3373')}</span></span>
        <span><b>${esc(labels.github)}:</b> <a href="${esc(meta.github || 'https://github.com/faroughalvandi')}">${esc(String(meta.github || 'https://github.com/faroughalvandi').replace(/^https?:\/\//, ''))}</a></span>
      </div>
      <div class="cv-layout">
        <aside class="cv-rail">
          ${section(labels.focus, `<p>${esc(d.subtitle)}</p>`)}
          ${section(labels.highlights, list(d.highlights))}
          ${profile === 'infrastructure' ? '' : section(labels.skills, skills)}
          ${section(labels.education, `<article class="entry compact-entry"><h3>${esc(d.education)}</h3><p>${esc(d.institution)}</p><span class="date">${esc(d.period)}</span></article>`)}
          ${section(labels.courses, courses)}
          ${Array.isArray(d.personal_interests) && d.personal_interests.length ? section(labels.personal, list(d.personal_interests), 'personal-interests') : ''}
          ${section(labels.additional, list(d.extras))}
        </aside>
        <main class="cv-main">
          ${section(labels.summary, `<p class="summary-text">${esc(d.summary)}</p>`)}
          ${profile === 'infrastructure' ? section(labels.skills, skills) : ''}
          ${section(labels.experience, experience)}
          ${section(labels.projects, projects)}
          ${d.findings?.length ? section(labels.findings, findings) : ''}
        </main>
      </div>
      <footer class="cv-footer"><span>${esc(labels.name)} · <span dir="ltr">Farough Alvandi</span></span><span>${esc(d.title)}</span></footer>
    </div>
    <p class="print-note no-print">${esc(labels.note)}</p>`;
  document.getElementById('printResume')?.addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const images = [...document.images];
      await Promise.all(images.map(img => img.complete ? Promise.resolve() : new Promise(resolve => { img.onload = img.onerror = resolve; })));
      window.print();
    } finally { button.disabled = false; }
  });
  } catch (error) {
    const root = document.getElementById('resumeRoot');
    if (root) root.innerHTML = '<div style="max-width:760px;margin:4rem auto;padding:2rem;font:16px sans-serif;color:#7b1830;background:#fff;border:1px solid #e5cbd2;border-radius:12px"><h2>بارگذاری رزومه با مشکل مواجه شد</h2><p>فایل اطلاعات رزومه در دسترس نیست. صفحه را از طریق سرور محلی یا وب‌سایت میزبانی‌شده باز کنید.</p><p dir="ltr">' + String(error.message || error) + '</p><a href="index.html">بازگشت</a></div>';
    console.error('Resume loading failed:', error);
  }
})();
