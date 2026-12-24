(() => {
  'use strict';
  const DATA = ['site','profile','wordpress','projects','security','experience','skills','education','other'];
  const isEnglish = new URLSearchParams(location.search).get('lang') === 'en';
  const safeUrl = value => {
    try { const u = new URL(String(value || ''), location.href); return ['http:', 'https:', 'mailto:', 'tel:'].includes(u.protocol) ? u.href : ''; }
    catch { return ''; }
  };
  const node = (tag, className, value) => {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (value !== undefined && value !== null) n.textContent = String(value);
    return n;
  };
  const setText = (selector, value) => {
    const n = document.querySelector(selector);
    if (n && value !== undefined && value !== null && String(value) !== '') n.textContent = String(value);
    return n;
  };
  const setSectionHead = (id, data) => {
    if (!data) return;
    const root = document.querySelector(`#${id} .section-title`);
    if (!root) return;
    const k = root.querySelector('.section-kicker');
    const h = root.querySelector('h2');
    if (k && data.kicker) k.textContent = data.kicker;
    if (h && data.title) h.textContent = data.title;
  };
  const appendList = (parent, values, className) => {
    const ul = node('ul', className || '');
    (Array.isArray(values) ? values : []).filter(Boolean).forEach(value => ul.append(node('li', '', value)));
    return ul;
  };
  const mapById = items => new Map((Array.isArray(items) ? items : []).filter(x => x && x.id).map(x => [x.id, x]));

  function makeEnglishData(base, en) {
    const wpMap = mapById(en.wordpress);
    const expMap = mapById(en.experience);
    const skillMap = mapById(en.skills);
    const otherMap = mapById(en.other);
    const findingMap = mapById(en.security?.findings);
    const projectFields = p => ({
      ...p,
      title: p.title_en || p.title,
      subtitle: p.subtitle_en || p.subtitle,
      category: p.category_en || p.category,
      status: p.status_en || (p.status_type === 'progress' ? 'In Development' : 'Implemented'),
      description: p.description_en || p.description,
      details: Array.isArray(p.details_en) ? p.details_en : (p.details || []).map(d => ({ title: d.title_en || d.title, text: d.text_en || d.text })),
      tags: Array.isArray(p.tags_en) ? p.tags_en : p.tags
    });
    // Keep source records visible even before their English translation is added.
    // This is essential for newly-created admin records: English pages must not silently drop them.
    const translatedList = (source, translations, transform) => (Array.isArray(source) ? source : []).map(item => {
      const t = translations.get(item.id) || {};
      return transform ? transform(item, t) : { ...item, ...t };
    });
    const profile = { ...base.profile, ...en.profile, name_fa: base.profile.name_en || en.profile.name_fa, name_en: base.profile.name_en || en.profile.name_en, headline: base.profile.headline_en || en.profile.headline, tagline: base.profile.tagline_en || en.profile.tagline, about: (Array.isArray(base.profile.about_en) && base.profile.about_en.length) ? base.profile.about_en : en.profile.about, photo: base.profile.photo, email: base.profile.email, phone: base.profile.phone, phone_display: base.profile.phone_display, github: base.profile.github };
    if (Array.isArray(base.profile.roles)) profile.roles = base.profile.roles.map((r, i) => ({ fa: r.en || en.profile.roles?.[i]?.fa || r.fa || '', en: en.profile.roles?.[i]?.en || '' }));
    const security = {
      ...base.security, ...en.security,
      intro: base.security.intro_en || en.security.intro,
      findings: translatedList(base.security.findings, findingMap, (source, translated) => ({ ...source, ...translated, title: source.title_en || translated.title, organization: source.organization_en || translated.organization, severity: source.severity_en || translated.severity, date: source.date_en || translated.date, description: source.description_en || translated.description }))
    };
    return {
      site: en.site,
      profile,
      wordpress: translatedList(base.wordpress, wpMap, (source, translated) => ({ ...source, ...translated, title: source.title_en || translated.title, text: source.text_en || translated.text, bullets: source.bullets_en || translated.bullets })),
      projects: (base.projects || []).map(projectFields),
      security,
      experience: translatedList(base.experience, expMap, (source, translated) => ({ ...source, ...translated, title: source.title_en || translated.title, period: source.period_en || translated.period, description: source.description_en || translated.description })),
      skills: translatedList(base.skills, skillMap, (source, translated) => ({ ...source, ...translated, category: source.category_en || translated.category || source.category, items: source.items || [] })),
      education: {
        ...en.education,
        degree: base.education.degree_en || en.education.degree || base.education.degree || '',
        institution: base.education.institution_en || en.education.institution || base.education.institution || '',
        period: base.education.period_en || en.education.period || base.education.period || '',
        course: {
          ...(en.education.course || {}),
          title: base.education.course?.title_en || en.education.course?.title || base.education.course?.title || '',
          provider: base.education.course?.provider_en || en.education.course?.provider || base.education.course?.provider || '',
          date: base.education.course?.date_en || en.education.course?.date || base.education.course?.date || '',
          url: base.education.course?.url || en.education.course?.url || ''
        }
      },
      other: translatedList(base.other, otherMap, (source, translated) => ({ ...source, ...translated, title: source.title_en || translated.title, text: source.text_en || translated.text }))
    };
  }

  function applyLanguageUI(en) {
    document.documentElement.lang = en ? 'en' : 'fa';
    document.documentElement.dir = en ? 'ltr' : 'rtl';
    document.body.classList.toggle('lang-en', en);
    document.body.classList.toggle('lang-fa', !en);
    const nav = document.querySelector('.topbar nav');
    const switchLink = nav?.querySelector('.portfolio-language-switch');
    if (switchLink) { switchLink.href = en ? 'portfolio.html' : 'portfolio.html?lang=en'; switchLink.textContent = en ? 'فارسی' : 'English'; switchLink.setAttribute('lang', en ? 'fa' : 'en'); }
    const internshipProfileLink = document.getElementById('internshipProfileLink');
    if (internshipProfileLink && !en) {
      internshipProfileLink.href = 'resumes/internship-interests.html?lang=fa';
      internshipProfileLink.textContent = 'مشاهده جزئیات علاقه‌مندی‌ها و حوزه‌های یادگیری ↗';
    }
    if (!en) return;
    const ui = window.PORTFOLIO_EN_UI || {};
    setText('#internshipProfileKicker', 'INTERNSHIP & LEARNING');
    setText('#internshipProfileTitle', 'Professional & Personal Interests');
    setText('#internshipProfileText', 'Alongside my current work in web development, software engineering and web application security, I am interested in learning and gaining practical experience in IT infrastructure, Linux and Windows server administration, Cisco networking, active and passive network infrastructure, IT support and offensive security.');
    setText('#internshipProfileNote', 'This profile presents areas I would like to explore through learning and internship opportunities, separately from my current professional experience and skills.');
    if (internshipProfileLink) {
      internshipProfileLink.href = 'resumes/internship-interests.html?lang=en';
      internshipProfileLink.textContent = 'Explore Internship Interests & Learning Areas ↗';
    }
    const sideHeadings = document.querySelectorAll('.side-heading');
    if (sideHeadings[0]) sideHeadings[0].textContent = ui.contactHeading || 'Contact Information';
    if (sideHeadings[1]) sideHeadings[1].textContent = ui.areasHeading || 'Professional Areas';
    setText('.resume-downloads h2', ui.resumesTitle || 'Targeted Resumes');
    setText('.resume-hub-link', ui.resumeLink || 'Choose a Resume & Print PDF ↗');
    const hub = document.querySelector('.resume-hub-link'); if (hub) hub.href = 'resumes/index.html?lang=en';
    setText('#printBtn', ui.printButton || 'Print Portfolio ↗');
    setText('.print-profile-kicker', ui.printKicker || 'PORTFOLIO · PROFESSIONAL PROFILE');
    setText('.print-profile-name', 'Farough Alvandi');
    if (nav) {
      nav.setAttribute('aria-label', ui.contactAria || 'Main navigation');
      const resumeNav = nav.querySelector('a[href="resumes/index.html"]');
      if (resumeNav) resumeNav.href = 'resumes/index.html?lang=en';
      const labels = ui.nav || ['Resume Profiles','About','Experience','Projects','Skills','Contact'];
      [...nav.querySelectorAll('a')].slice(0, 6).forEach((a, i) => { if (labels[i]) a.textContent = labels[i]; });

    }
    const actions = document.querySelectorAll('.hero-actions a');
    (ui.heroActions || ['Choose a Role-focused Resume','View Projects','Contact']).forEach((label, i) => {
      const a = actions[i]; if (!a) return;
      const arrow = a.querySelector('span'); a.textContent = label; if (arrow) a.append(arrow); if (i === 0) a.href = 'resumes/index.html?lang=en';
    });
    const projectLinkLabel = ui.viewProject || 'View Project ↗';
    document.documentElement.dataset.projectLinkLabel = projectLinkLabel;
  }

  function renderProfile(site, profile) {
    setText('.sidebar h1', profile.name_fa || 'Farough Alvandi');
    setText('.sidebar-subtitle', isEnglish ? (profile.sidebar_subtitle || profile.headline || 'Web Developer & Application Security Researcher') : (profile.name_en || 'Farough Alvandi'));
    const availability = document.querySelector('.availability');
    if (availability) { const dot = availability.querySelector('i') || node('i'); availability.replaceChildren(dot, document.createTextNode(site.availability || '')); }
    setText('.hero .section-kicker', site.hero_kicker || '');
    const heroName = document.querySelector('.hero h2');
    if (heroName) {
      heroName.replaceChildren(document.createTextNode(profile.name_fa || 'Farough Alvandi'));
      if (!isEnglish && profile.name_en) heroName.append(node('small', '', profile.name_en));
    }
    setText('.hero-lead', profile.headline || '');
    const tagline = document.querySelector('.hero .muted');
    if (tagline) tagline.textContent = profile.tagline || (Array.isArray(profile.about) ? profile.about[0] : profile.about) || '';
    const roles = Array.isArray(profile.roles) ? profile.roles : [];
    const roleList = document.querySelector('.role-list');
    if (roleList) {
      roleList.replaceChildren();
      roles.forEach((r, i) => {
        const primary = typeof r === 'string' ? r.split('|')[0].trim() : (r.fa || r.title || '');
        const secondary = typeof r === 'string' ? (r.split('|')[1] || '').trim() : (r.en || r.subtitle || '');
        const item = node('div');
        item.append(node('span', '', String(i + 1).padStart(2, '0')), node('b', '', primary), node('small', '', secondary));
        roleList.append(item);
      });
    }
    const about = document.querySelector('.about-card');
    if (about) {
      about.replaceChildren();
      const paragraphs = Array.isArray(profile.about) ? profile.about : String(profile.about || '').split(/\n+/).filter(Boolean);
      paragraphs.forEach(p => about.append(node('p', '', p)));
    }
    const photo = document.querySelector('.profile-photo img');
    const printPhoto = document.querySelector('.print-profile-photo img');
    const applyPhoto = (image, parent) => {
      if (!image || !parent) return;
      const src = String(profile.photo || '').trim();
      parent.classList.toggle('is-empty-photo', !src);
      if (src) {
        image.hidden = false; image.src = src;
        image.alt = `${isEnglish ? 'Portrait of' : 'تصویر پرتره'} ${profile.name_fa || 'Farough Alvandi'}`;
        image.onerror = () => { image.hidden = true; parent.classList.add('is-empty-photo'); };
      } else { image.removeAttribute('src'); image.alt = ''; image.hidden = true; }
    };
    applyPhoto(photo, photo?.closest('.profile-photo'));
    applyPhoto(printPhoto, printPhoto?.closest('.print-profile-photo'));
    setText('.print-profile-name', profile.name_fa || 'Farough Alvandi');
    const latinPrintName = document.querySelector('.print-profile-name-en');
    if (latinPrintName) latinPrintName.textContent = isEnglish ? '' : (profile.name_en || 'Farough Alvandi');
    setText('.print-profile-title', profile.headline || '');
    const printContacts = document.querySelectorAll('.print-profile-contact span');
    if (printContacts[0] && profile.email) printContacts[0].textContent = profile.email;
    if (printContacts[1] && (profile.phone_display || profile.phone)) printContacts[1].textContent = profile.phone_display || profile.phone;
    if (printContacts[2] && profile.github) {
      try { printContacts[2].textContent = new URL(profile.github).host + new URL(profile.github).pathname.replace(/\/$/, ''); }
      catch { printContacts[2].textContent = profile.github; }
    }
    const contact = document.querySelectorAll('.contact-item');
    if (contact[0] && profile.email) { contact[0].href = `mailto:${profile.email}`; const span=contact[0].querySelector('span'); if(span)span.textContent=profile.email; }
    if (contact[1] && profile.phone) { contact[1].href = `tel:${profile.phone}`; const span=contact[1].querySelector('span'); if(span)span.textContent=profile.phone_display || profile.phone; }
    if (contact[2] && profile.github) { const href=safeUrl(profile.github); if(href)contact[2].href=href; }
  }

  function renderWordPress(items) {
    const grid = document.querySelector('#wordpress .feature-grid'); if (!grid) return;
    grid.replaceChildren();
    (Array.isArray(items) ? items : []).forEach(item => {
      const card=node('article','feature-card');
      card.append(node('div','feature-icon',item.icon || '⌘'),node('h3','',item.title || ''),node('p','',item.text || ''));
      if (Array.isArray(item.bullets) && item.bullets.length) card.append(appendList(card,item.bullets));
      grid.append(card);
    });
  }

  function renderProjects(items) {
    const section=document.querySelector('#projects'); if(!section)return;
    section.querySelectorAll('.project-card').forEach(n=>n.remove());
    (Array.isArray(items)?items:[]).forEach((p,index)=>{
      const card=node('article','project-card'+(index%2?' reverse':''));
      const images=Array.isArray(p.images)?p.images.filter(Boolean):[];
      if(images.length){
        const gallery=node('div','project-gallery');
        images.forEach(src=>{const im=node('img');im.src=src;im.alt=`${p.title||'Project'} - ${p.subtitle||''}`;im.loading='lazy';im.decoding='async';im.width=800;im.height=450;im.addEventListener('error',()=>{im.remove();if(!gallery.querySelector('img')){gallery.classList.add('gallery-empty');gallery.textContent=isEnglish?'Project preview is unavailable':'پیش‌نمایش تصویر در دسترس نیست';}});gallery.append(im);});
        card.append(gallery);
      } else {
        const visual=node('div',`project-visual ${p.visual==='rental'?'rental-visual':p.visual==='ajil'?'ajil-visual':'generic-visual'}`);
        if(p.visual==='rental'){visual.append(node('div','rental-symbol','R·P'),node('div','rental-caption','EQUIPMENT RENTAL PLATFORM'));}
        else if(p.visual==='ajil'){visual.append(node('div','ajil-label','AJIL & KHOSHKHBAR'),node('div','ajil-sub','ONLINE STORE'));}
        else visual.append(node('div','rental-caption','PROJECT PREVIEW'));
        card.append(visual);
      }
      const body=node('div','project-body');
      const top=node('div','project-top');top.append(node('span','project-type',p.category||''),node('span',`status ${p.status_type==='progress'?'progress':'live'}`,p.status||''));
      body.append(top,node('h3','',p.title||''),node('h4','',p.subtitle||''),node('p','',p.description||''));
      if(Array.isArray(p.details)&&p.details.length){const details=node('div','project-details');p.details.forEach(d=>{const item=node('div');item.append(node('b','',d.title||''),node('span','',d.text||''));details.append(item);});body.append(details);}
      if(Array.isArray(p.tags)&&p.tags.length){const tags=node('div','tags');p.tags.forEach(t=>tags.append(node('span','',t)));body.append(tags);}
      if(p.url){const href=safeUrl(p.url);if(href){const a=node('a','text-link',isEnglish?'View Project ↗':'مشاهده پروژه ↗');a.href=href;a.target='_blank';a.rel='noopener noreferrer';body.append(a);}}
      card.append(body);section.append(card);
    });
  }

  function renderSecurity(data) {
    const section=document.querySelector('#security');if(!section)return;
    const intro=section.querySelector('.security-intro p');if(intro)intro.textContent=data.intro||'';
    const grid=section.querySelector('.finding-grid');if(grid){grid.replaceChildren();(data.findings||[]).forEach(f=>{
      const sev=String(f.severity|| (isEnglish?'Low':'پایین'));const cls=/critical|high|بحرانی|بالا/i.test(sev)?'high':/medium|متوسط/i.test(sev)?'medium':'low';
      const article=node('article','finding');article.append(node('span',`severity ${cls}`,`${isEnglish?'Severity: ':'شدت '}${sev}`));
      const title=node('h3','',f.title||'');title.dir='ltr';article.append(title,node('b','',f.organization||''),node('p','',`${f.date||''}${f.date?' · ':''}${f.description||''}`));grid.append(article);
    });}
    const row=section.querySelector('.platform-row');if(row){row.replaceChildren(node('span','',data.platforms_label||''));(data.platforms||[]).forEach(p=>row.append(node('b','',p)));}
  }
  function renderExperience(items) {
    const root=document.querySelector('#experience .timeline');if(!root)return;root.replaceChildren();
    (Array.isArray(items)?items:[]).forEach(item=>{const entry=node('article','timeline-item');entry.append(node('span','timeline-dot'));const card=node('div','section-card');card.append(node('span','date-label',item.period||''),node('h3','',item.title||''),node('p','',item.description||''));entry.append(card);root.append(entry);});
  }
  function renderSkills(items) {
    const root=document.querySelector('#skills .skills-grid');if(!root)return;root.replaceChildren();
    (Array.isArray(items)?items:[]).forEach(item=>{const card=node('article','skill-card');card.append(node('h3','',item.category||''));const tags=node('div','tags');(item.items||[]).forEach(v=>tags.append(node('span','',v)));card.append(tags);root.append(card);});
  }
  function renderEducation(data) {
    const root=document.querySelector('#education .education-grid');if(!root)return;root.replaceChildren();
    const degree=node('article','section-card');degree.append(node('span','edu-icon','01'),node('span','date-label',data.period||''),node('h3','',data.degree||''),node('p','',data.institution||''));root.append(degree);
    if(data.course && (data.course.title||data.course.provider)){const c=node('article','section-card');c.append(node('span','edu-icon','02'),node('span','date-label',data.course.date||''),node('h3','',data.course.title||''),node('p','',data.course.provider||''));if(data.course.url){const href=safeUrl(data.course.url);if(href){const a=node('a','text-link',isEnglish?'View Certificate ↗':'مشاهده گواهینامه ↗');a.href=href;a.target='_blank';a.rel='noopener noreferrer';c.append(a);}}root.append(c);}
  }
  function renderOther(items) {
    const root=document.querySelector('#other .feature-grid');if(!root)return;root.replaceChildren();
    (Array.isArray(items)?items:[]).forEach(item=>{const card=node('article','feature-card');card.append(node('div','feature-icon',item.icon||'✦'),node('h3','',item.title||''),node('p','',item.text||''));root.append(card);});
  }
  function renderSite(site) {
    const sections=site.sections||{}; Object.keys(sections).forEach(id=>setSectionHead(id,sections[id]));
    setText('.topbar .eyebrow',site.topbar?.eyebrow||'');setText('.topbar strong',site.topbar?.title||'');
    const availability=document.querySelector('.availability');if(availability){const dot=availability.querySelector('i')||node('i');availability.replaceChildren(dot,document.createTextNode(site.availability||''));}
    const side=document.querySelector('.side-list');if(side){side.replaceChildren();(site.side_areas||[]).forEach(v=>side.append(node('li','',v)));}
    setText('.contact-panel h3',site.contact?.title||'');setText('.contact-panel p',site.contact?.text||'');
    const contactActions=document.querySelectorAll('.contact-actions a');if(contactActions[0]&&site.contact?.email_label)contactActions[0].textContent=site.contact.email_label;if(contactActions[1]&&site.contact?.github_label)contactActions[1].textContent=site.contact.github_label;
    setText('.sidebar-foot',site.copyright||'');
  }

  async function init() {
    try {
      const results=await Promise.all(DATA.map(async name=>{
        const response=await fetch(`data/${name}.json`,{cache:'no-store'});
        if(!response.ok)throw new Error(`${name}.json: HTTP ${response.status}`);
        return [name,await response.json()];
      }));
      let d=Object.fromEntries(results);
      if(isEnglish){
        const response=await fetch('data/portfolio.en.json',{cache:'no-store'});
        if(!response.ok)throw new Error(`portfolio.en.json: HTTP ${response.status}`);
        const en=await response.json();
        d=makeEnglishData(d,en);
        window.PORTFOLIO_EN_UI=en.ui||{};
      }
      applyLanguageUI(isEnglish);
      renderSite(d.site);renderProfile(d.site,d.profile);renderWordPress(d.wordpress);renderProjects(d.projects);
      renderSecurity(d.security);renderExperience(d.experience);renderSkills(d.skills);renderEducation(d.education);renderOther(d.other);
      document.documentElement.dataset.portfolioDataReady='true';
    } catch(error) {
      console.error('Portfolio JSON rendering failed; static fallback remains visible.',error);
      document.documentElement.dataset.portfolioDataError=String(error.message||error);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
