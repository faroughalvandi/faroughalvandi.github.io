'use strict';
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const files=['site','profile','wordpress','projects','security','experience','skills','education','other','resumes','seo','portfolio.en'];
const read=n=>JSON.parse(fs.readFileSync(path.join(root,'data',n+'.json'),'utf8'));
const fail=m=>{console.error('✗ '+m);process.exitCode=1;};
const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
for(const n of files){try{read(n);console.log('✓ data/'+n+'.json')}catch(e){fail('data/'+n+'.json: '+e.message)}}
for(const n of files){let v;try{v=read(n)}catch{continue}if(['projects','wordpress','experience','skills','other'].includes(n)&&!Array.isArray(v))fail(n+'.json must contain an array');if(!['projects','wordpress','experience','skills','other'].includes(n)&&!isObj(v))fail(n+'.json must contain an object');}
try{const en=read('portfolio.en');for(const k of ['site','profile','security','education'])if(!isObj(en[k]))fail('portfolio.en.'+k+' must be an object');for(const k of ['wordpress','experience','skills','other'])if(!Array.isArray(en[k]))fail('portfolio.en.'+k+' must be an array');}catch{}
try{const r=read('resumes');for(const p of ['developer','security','hybrid'])for(const l of ['fa','en']){const d=r[p]?.[l];if(!isObj(d)||!d.title||!Array.isArray(d.highlights)||!Array.isArray(d.experience)||!Array.isArray(d.projects)||!Array.isArray(d.findings)||!Array.isArray(d.skills)||!Array.isArray(d.courses)||!Array.isArray(d.extras))fail(`resumes ${p}.${l} has missing required fields`);}}catch{}
try{const s=read('seo');if(!/^https:\/\//.test(s.site_url||''))fail('seo.site_url must be https');for(const k of ['title_fa','description_fa','title_en','description_en','selector_title_fa','selector_description_fa','selector_title_en','selector_description_en','portfolio_title_fa','portfolio_description_fa','portfolio_title_en','portfolio_description_en'])if(!s[k])fail('seo.'+k+' is required');if(s.portfolio_title_en&&!s.portfolio_description_en)fail('seo.portfolio_description_en is required');if(s.og_image&&!fs.existsSync(path.join(root,s.og_image)))fail('SEO image missing: '+s.og_image);}catch{}
function scan(v,key='root',depth=0){if(depth>6){fail(key+' too deep');return}if(typeof v==='string'){if(v.length>5000)fail(key+' exceeds 5000 chars');if(['photo','image','og_image'].includes(key)&&v&&!/^assets\/images\/[\w\-./]+$/.test(v))fail(key+' has unsafe image path');}else if(Array.isArray(v)){if(v.length>100)fail(key+' has more than 100 items');v.forEach(x=>scan(x,key,depth+1));}else if(isObj(v))Object.entries(v).forEach(([k,x])=>scan(x,k,depth+1));}
for(const n of files){try{scan(read(n),n)}catch{}}
if(!process.exitCode)console.log('All JSON data passed schema checks.');
