(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const lang = params.get('lang') === 'en' ? 'en' : 'fa';
  const fa = lang === 'fa';
  const root = document.documentElement;
  root.lang = lang; root.dir = fa ? 'rtl' : 'ltr';
  const base = document.body.dataset.base || './';
  let site = 'https://faroughalvandi.github.io';
  const selectorPath = '/';
  let canonical = site + '/' + (lang === 'en' ? '?lang=en' : '');
  const setMeta = (key, value, attr='name') => {
    let node = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (!node) { node = document.createElement('meta'); node.setAttribute(attr,key); document.head.append(node); }
    node.content = value;
  };
  const title = fa ? 'فاروق الوندی | رزومه‌های تخصصی توسعه وب و امنیت وب' : 'Farough Alvandi | Web Development & Application Security Resumes';
  const desc = fa ? 'چهار رزومه تخصصی فاروق الوندی برای فرصت‌های توسعه وب و وردپرس، تست نفوذ برنامه‌های تحت وب و توسعه نرم‌افزار همراه با امنیت.' : 'Explore four role-focused resumes by Farough Alvandi: Web Development & WordPress Engineering, Web Application Penetration Testing, and Software Development & Security Research.';
  document.title = title;
  setMeta('description', desc);
  setMeta('og:type','website','property'); setMeta('og:site_name','Farough Alvandi','property'); setMeta('og:locale', fa ? 'fa_IR' : 'en_US','property');
  setMeta('og:title',title,'property'); setMeta('og:description',desc,'property');
  setMeta('og:url', location.href.split('#')[0], 'property');
  setMeta('og:image',site+'/assets/images/og/farough-alvandi-social.webp','property');
  setMeta('twitter:card','summary_large_image'); setMeta('twitter:title',title); setMeta('twitter:description',desc); setMeta('twitter:image',site+'/assets/images/og/farough-alvandi-social.webp');
  let canonicalNode=document.querySelector('link[rel="canonical"]'); if(!canonicalNode){canonicalNode=document.createElement('link');canonicalNode.rel='canonical';document.head.append(canonicalNode);} canonicalNode.href=canonical;
  const links=[['fa',site+'/'],['en',site+'/?lang=en'],['x-default',site+'/']];
  for(const [hreflang,href] of links){let l=document.head.querySelector(`link[hreflang="${hreflang}"]`);if(!l){l=document.createElement('link');l.rel='alternate';l.hreflang=hreflang;document.head.append(l);}l.href=href;}
  const copy = fa ? {
    eyebrow:'انتخاب رزومه تخصصی', title:'انتخاب رزومه متناسب با فرصت شغلی', intro:'برای مشاهده جزئیات، نسخه متناسب با موقعیت شغلی را انتخاب کنید. در صفحه هر رزومه می‌توانید نسخه فارسی یا انگلیسی را مشاهده و چاپ یا به PDF تبدیل کنید.',
    cards:[
      ['01','توسعه‌دهنده وب و مهندس وردپرس','مناسب فرصت‌های توسعه وب، PHP، WordPress، ساخت افزونه و قالب و توسعه سامانه‌های اختصاصی.',['WordPress','PHP','JavaScript','Django'],'مشاهده رزومه توسعه وب','developer'],
      ['02','متخصص تست نفوذ برنامه‌های تحت وب','مناسب موقعیت‌های Web Pentester، Application Security، Bug Bounty و ارزیابی امنیت API.',['Web Pentest','Burp Suite','OWASP','API Security'],'مشاهده رزومه امنیت','security'],
      ['03','توسعه‌دهنده نرم‌افزار و پژوهشگر امنیت','نسخه ترکیبی برای فرصت‌هایی که توسعه نرم‌افزار، مهندسی وب و امنیت برنامه‌ها را هم‌زمان می‌خواهند.',['Software Engineering','Web Security','WordPress','Python'],'مشاهده رزومه ترکیبی','hybrid'],
      ['04','پشتیبانی فناوری اطلاعات و زیرساخت شبکه','مناسب فرصت‌های IT Support، Help Desk، پشتیبانی سیستم‌ها و شبکه‌های اکتیو و پسیو.',['IT Support','Help Desk','Active Networking','Passive Networking'],'مشاهده رزومه پشتیبانی IT و شبکه','infrastructure']
    ], footer:'فاروق الوندی · توسعه وب، مهندسی نرم‌افزار و امنیت برنامه‌های تحت وب'
  } : {
    eyebrow:'TARGETED PROFESSIONAL RESUMES', title:'Choose a Resume for the Role', intro:'Select the profile that best matches the opportunity. Each resume is available in Persian and English and can be printed or saved as PDF.',
    cards:[
      ['01','Web Developer & WordPress Engineer','For web development, PHP, WordPress plugin and theme engineering, and custom web applications.',['WordPress','PHP','JavaScript','Django'],'View Web Development Resume','developer'],
      ['02','Web Application Penetration Tester','For web pentesting, application security, bug bounty and API security assessment roles.',['Web Pentest','Burp Suite','OWASP','API Security'],'View Security Resume','security'],
      ['03','Software Developer & Security Researcher','A combined profile for roles requiring software development, web engineering and practical application-security awareness.',['Software Engineering','Web Security','WordPress','Python'],'View Combined Resume','hybrid'],
      ['04','IT Support & Network Infrastructure Specialist','For IT Support, Help Desk, computer systems support, and active and passive networking opportunities.',['IT Support','Help Desk','Active Networking','Passive Networking'],'View IT & Networking Resume','infrastructure']
    ], footer:'Farough Alvandi · Web Development, Software Engineering & Application Security'
  };
  const eyebrow=document.getElementById('eyebrow'); if(eyebrow) eyebrow.textContent=copy.eyebrow;
  const titleNode=document.getElementById('pageTitle'); if(titleNode) titleNode.textContent=copy.title;
  const introNode=document.getElementById('pageIntro'); if(introNode) introNode.textContent=copy.intro;
  const footer=document.getElementById('selectorFooter'); if(footer) footer.innerHTML = `${copy.footer} · <a href="${base}portfolio.html">${fa?'وب‌سایت و نمونه‌کارها':'Portfolio & Projects'}</a>`;
  const faLink=document.getElementById('faLink'); const enLink=document.getElementById('enLink');
  const switchPath = selectorPath || '/';
  if(faLink){faLink.href=switchPath+'?lang=fa';faLink.classList.toggle('active',fa);}
  if(enLink){enLink.href=switchPath+'?lang=en';enLink.classList.toggle('active',!fa);}
  const internshipEyebrow=document.getElementById('internshipEyebrow');
  const internshipTitle=document.getElementById('internshipTitle');
  const internshipIntro=document.getElementById('internshipIntro');
  const internshipLink=document.getElementById('internshipLink');
  if(internshipEyebrow) internshipEyebrow.textContent=fa?'فرصت‌های کارآموزی':'INTERNSHIP OPPORTUNITIES';
  if(internshipTitle) internshipTitle.textContent=fa?'علاقه‌مندی‌های تخصصی و شخصی':'Professional & Personal Interests';
  if(internshipIntro) internshipIntro.textContent=fa?'معرفی جداگانه حوزه‌های مورد علاقه برای یادگیری و کسب تجربه عملی، همراه با علاقه‌مندی‌های شخصی.':'A separate profile of professional learning interests and personal interests for internship opportunities.';
  if(internshipLink){internshipLink.href=`${base}resumes/internship-interests.html?lang=${lang}`;internshipLink.textContent=(fa?'مشاهده پروفایل علاقه‌مندی‌ها':'View Internship Interest Profile')+' ↗';}
  const cards=document.getElementById('resumeCards');
  if(cards){cards.replaceChildren(); copy.cards.forEach(c=>{
    const article=document.createElement('article'); article.className='resume-choice';
    const number=document.createElement('div');number.className='choice-number';number.textContent=c[0];
    const h=document.createElement('h2');h.textContent=c[1];
    const p=document.createElement('p');p.textContent=c[2];
    const tags=document.createElement('div');tags.className='choice-tags';c[3].forEach(tag=>{const s=document.createElement('span');s.dir='ltr';s.textContent=tag;tags.append(s);});
    const a=document.createElement('a');a.className='choice-link';a.href=`${base}resumes/view.html?profile=${encodeURIComponent(c[5])}&lang=${lang}`;a.textContent=c[4]+' ↗';
    article.append(number,h,p,tags,a);cards.append(article);
  });}
  const structured={"@context":"https://schema.org","@type":"CollectionPage","name":title,"description":desc,"url":canonical,"inLanguage":lang,"mainEntity":{"@type":"ItemList","itemListElement":[
    {"@type":"ListItem","position":1,"name":"Web Developer & WordPress Engineer","url":site+`/resumes/view.html?profile=developer&lang=${lang}`},
    {"@type":"ListItem","position":2,"name":"Web Application Penetration Tester","url":site+`/resumes/view.html?profile=security&lang=${lang}`},
    {"@type":"ListItem","position":3,"name":"Software Developer & Security Researcher","url":site+`/resumes/view.html?profile=hybrid&lang=${lang}`},
    {"@type":"ListItem","position":4,"name":fa?'علاقه‌مندی‌های تخصصی و شخصی برای کارآموزی':'Professional & Personal Interests for Internship Opportunities',"url":site+`/resumes/internship-interests.html?lang=${lang}`}
  ]}};
  let ld=document.getElementById('selector-jsonld'); if(!ld){ld=document.createElement('script');ld.id='selector-jsonld';ld.type='application/ld+json';document.head.append(ld);}  ld.textContent=JSON.stringify(structured);
  // SEO title, description and social preview remain editable from the admin panel.
  fetch(base+'data/seo.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(cfg=>{
    if(!cfg)return;
    site=String(cfg.site_url||site).replace(/\/$/,'');
    canonical=site+'/' +(lang==='en'?'?lang=en':'');
    const dynamicTitle=fa?(cfg.selector_title_fa||cfg.title_fa||title):(cfg.selector_title_en||cfg.title_en||title);
    const dynamicDesc=fa?(cfg.selector_description_fa||cfg.description_fa||desc):(cfg.selector_description_en||cfg.description_en||desc);
    document.title=dynamicTitle;
    setMeta('description',dynamicDesc); setMeta('og:title',dynamicTitle,'property'); setMeta('og:description',dynamicDesc,'property');
    const image=site+'/'+String(cfg.og_image||'assets/images/og/farough-alvandi-social.webp').replace(/^\//,'');
    setMeta('og:image',image,'property'); setMeta('twitter:image',image); setMeta('og:url',canonical,'property');
    canonicalNode.href=canonical;
    const faAlt=document.head.querySelector('link[hreflang="fa"]'); if(faAlt)faAlt.href=site+'/';
    const enAlt=document.head.querySelector('link[hreflang="en"]'); if(enAlt)enAlt.href=site+'/?lang=en';
    structured.url=canonical; structured.name=dynamicTitle; structured.description=dynamicDesc; ld.textContent=JSON.stringify(structured);
  }).catch(()=>{});
})();
