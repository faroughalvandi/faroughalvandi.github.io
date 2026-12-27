'use strict';
const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'..');let bad=0;
const check=(ok,msg)=>{if(ok)console.log('✓ '+msg);else{console.error('✗ '+msg);bad++;}};
const exists=p=>fs.existsSync(path.join(root,p));
for(const p of ['robots.txt','sitemap.xml','favicon.svg','site.webmanifest','404.html','index.html','portfolio.html','resumes/index.html','resumes/view.html','resumes/internship-interests.html','data/internship-interests.json','data/seo.json','data/portfolio.en.json','assets/images/og/farough-alvandi-social.webp','js/portfolio-data.js'])check(exists(p),p+' exists');
const seo=JSON.parse(fs.readFileSync(path.join(root,'data/seo.json'),'utf8'));
const site=String(seo.site_url||'').replace(/\/$/,'');
const pages=['index.html','resumes/index.html','portfolio.html','resumes/view.html','resumes/internship-interests.html'];
for(const page of pages){const s=fs.readFileSync(path.join(root,page),'utf8');check(/<title>[^<]{8,}<\/title>/i.test(s),page+' has a meaningful title');check(/<meta[^>]+name="description"[^>]+content="[^"]{40,}"/i.test(s),page+' has a description');check(/rel="canonical"/i.test(s),page+' has canonical');}
const admin=fs.readFileSync(path.join(root,'admin.html'),'utf8');check(/noindex/i.test(admin),'admin page is noindex');
const robots=fs.readFileSync(path.join(root,'robots.txt'),'utf8');check(robots.includes('Sitemap: '+site+'/sitemap.xml'),'robots.txt references configured sitemap URL');check(!/Disallow:\s*\/(admin\.html|api\/)/i.test(robots),'robots.txt does not list admin/API paths');
const map=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');check((map.match(/<url>/g)||[]).length>=12,'sitemap includes selector, portfolio, six resume variants and internship interests');check(map.includes('<loc>'+site+'/</loc>'),'sitemap domain matches SEO settings');check(map.includes(site+'/portfolio.html?lang=en'),'sitemap includes English portfolio URL');check(map.includes(site+'/resumes/internship-interests.html?lang=fa'),'sitemap includes Persian internship interests page');check(map.includes(site+'/resumes/internship-interests.html?lang=en'),'sitemap includes English internship interests page');
check(!/http-equiv="refresh"/i.test(fs.readFileSync(path.join(root,'index.html'),'utf8')),'root page is crawlable content (not a redirect)');
for(const p of ['developer','security','hybrid','infrastructure'])for(const l of ['fa','en'])check(map.includes(`profile=${p}&amp;lang=${l}`),`sitemap includes ${p}/${l}`);
if(bad){console.error(`SEO audit failed: ${bad} issue(s).`);process.exit(1)}console.log('SEO audit passed. Base URL: '+seo.site_url);
