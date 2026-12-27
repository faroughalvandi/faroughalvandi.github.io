'use strict';
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const cfg=JSON.parse(fs.readFileSync(path.join(root,'data/seo.json'),'utf8'));
const base=String(cfg.site_url||'').replace(/\/$/,'');
if(!/^https:\/\//i.test(base)) throw new Error('data/seo.json site_url must start with https://');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const urls=[];
urls.push({loc:base+'/',alts:[['fa',base+'/'],['en',base+'/?lang=en'],['x-default',base+'/']]});
urls.push({loc:base+'/?lang=en',alts:[['fa',base+'/'],['en',base+'/?lang=en'],['x-default',base+'/']]});
urls.push({loc:base+'/portfolio.html',alts:[['fa',base+'/portfolio.html'],['en',base+'/portfolio.html?lang=en'],['x-default',base+'/portfolio.html']]});
urls.push({loc:base+'/portfolio.html?lang=en',alts:[['fa',base+'/portfolio.html'],['en',base+'/portfolio.html?lang=en'],['x-default',base+'/portfolio.html']]});
for(const profile of ['developer','security','hybrid','infrastructure']) for(const lang of ['fa','en']) urls.push({loc:`${base}/resumes/view.html?profile=${profile}&lang=${lang}`,alts:[['fa',`${base}/resumes/view.html?profile=${profile}&lang=fa`],['en',`${base}/resumes/view.html?profile=${profile}&lang=en`],['x-default',`${base}/resumes/view.html?profile=${profile}&lang=en`]]});
for(const lang of ['fa','en']) urls.push({loc:`${base}/resumes/internship-interests.html?lang=${lang}`,alts:[['fa',`${base}/resumes/internship-interests.html?lang=fa`],['en',`${base}/resumes/internship-interests.html?lang=en`],['x-default',`${base}/resumes/internship-interests.html?lang=en`]]});
let xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n';
for(const u of urls){xml+='  <url>\n';xml+=`    <loc>${esc(u.loc)}</loc>\n`;for(const [lang,href] of u.alts)xml+=`    <xhtml:link rel="alternate" hreflang="${lang}" href="${esc(href)}"/>\n`;xml+='  </url>\n';}
xml+='</urlset>\n';fs.writeFileSync(path.join(root,'sitemap.xml'),xml,'utf8');
fs.writeFileSync(path.join(root,'robots.txt'),`User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`,'utf8');
console.log('Generated sitemap.xml and robots.txt for '+base);
