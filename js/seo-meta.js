(() => {
  'use strict';
  const en = new URLSearchParams(location.search).get('lang') === 'en';
  const setMeta = (key, value, attr = 'name') => { let n=document.head.querySelector(`meta[${attr}=\"${key}\"]`); if(!n){n=document.createElement('meta');n.setAttribute(attr,key);document.head.append(n);} n.content=value; };
  const setLink = (rel, href, hreflang) => {
    let n = hreflang ? document.head.querySelector(`link[rel=\"${rel}\"][hreflang=\"${hreflang}\"]`) : document.head.querySelector(`link[rel=\"${rel}\"]`);
    if (!n) { n=document.createElement('link'); n.rel=rel; if (hreflang) n.hreflang=hreflang; document.head.append(n); }
    n.href=href;
  };
  document.documentElement.lang = en ? 'en' : 'fa';
  document.documentElement.dir = en ? 'ltr' : 'rtl';
  fetch('data/seo.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(cfg=>{
    if(!cfg)return;
    const site=String(cfg.site_url||'https://faroughalvandi.github.io').replace(/\/$/,'');
    const title = en ? (cfg.portfolio_title_en || cfg.title_en || document.title) : (cfg.portfolio_title_fa || cfg.title_fa || document.title);
    const desc = en ? (cfg.portfolio_description_en || cfg.description_en || '') : (cfg.portfolio_description_fa || cfg.description_fa || '');
    const canonical=site+'/portfolio.html'+(en?'?lang=en':'');
    document.title=title; setMeta('description',desc); setMeta('og:type','profile','property'); setMeta('og:locale',en?'en_US':'fa_IR','property'); setMeta('og:title',title,'property'); setMeta('og:description',desc,'property'); setMeta('og:url',canonical,'property');
    const image=site+'/'+String(cfg.og_image||'assets/images/og/farough-alvandi-social.webp').replace(/^\//,''); setMeta('og:image',image,'property'); setMeta('twitter:card',cfg.twitter_card||'summary_large_image'); setMeta('twitter:image',image); setMeta('twitter:title',title); setMeta('twitter:description',desc);
    setLink('canonical',canonical);
    setLink('alternate',site+'/portfolio.html','fa'); setLink('alternate',site+'/portfolio.html?lang=en','en'); setLink('alternate',site+'/portfolio.html','x-default');
    const ld=document.getElementById('portfolio-jsonld'); if(ld){try{const d=JSON.parse(ld.textContent);d.url=canonical;d.name=title;d.description=desc;d.inLanguage=en?'en':'fa-IR';if(d.mainEntity){d.mainEntity.url=site+'/';d.mainEntity.image=site+'/assets/images/profile/farough-alvandi-profile.jpg';d.mainEntity.jobTitle=en?'Web Developer, WordPress Engineer and Application Security Researcher':'متخصص امنیت برنامه‌های تحت وب و توسعه‌دهنده وب';}ld.textContent=JSON.stringify(d);}catch{}}
  }).catch(()=>{});
})();
