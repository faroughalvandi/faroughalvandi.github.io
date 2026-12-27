(() => {
  'use strict';
  const CFG = Object.assign({ api: '', repo: '', branch: 'main' }, window.ADMIN_CONFIG || {});
  const $ = s => document.querySelector(s);
  const h = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach(c => c != null && n.append(c.nodeType ? c : document.createTextNode(c)));
    return n;
  };

  // ---------------- schema ----------------
  const text = (k, l, o = {}) => ({ t: 'text', k, l, ...o });
  const url = (k, l, o = {}) => ({ t: 'url', k, l, ltr: true, ...o });
  const area = (k, l, o = {}) => ({ t: 'area', k, l, ...o });
  const lines = (k, l, o = {}) => ({ t: 'lines', k, l, help: 'هر خط یک مورد', ...o });
  const img = (k, l, folder) => ({ t: 'img', k, l, folder });
  const sel = (k, l, opts) => ({ t: 'select', k, l, opts });
  const obj = (k, l, fields, o = {}) => ({ t: 'obj', k, l, fields, ...o });
  const list = (k, l, of, o = {}) => ({ t: 'list', k, l, of, ...o });
  const item = (fields, summary, blank) => ({ t: 'obj', fields, summary, blank });

  const stringItems = (key, label) => list(key, label, { t: 'text', l: 'متن مورد', ltr: false }, { add: 'افزودن مورد', blank: () => '' });
  const resumeLanguageFields = () => [
    text('title', 'عنوان رزومه'), text('label', 'برچسب تخصصی'), text('subtitle', 'زیرعنوان'), area('summary', 'خلاصه حرفه‌ای'),
    stringItems('highlights', 'شایستگی‌های کلیدی'),
    stringItems('personal_interests', 'علاقه‌مندی‌های شخصی (فقط موارد شخصی، نه علاقه‌مندی‌های تخصصی)'),
    list('experience', 'سوابق و فعالیت حرفه‌ای', item([
      text('role', 'عنوان نقش'), text('company', 'شرکت / نوع فعالیت'), text('date', 'بازه زمانی'), stringItems('bullets', 'شرح فعالیت‌ها')
    ], 'role', () => ({ role: '', company: '', date: '', bullets: [] })), { add: 'افزودن سابقه' }),
    list('projects', 'پروژه‌های منتخب', item([
      text('name', 'نام پروژه'), text('state', 'وضعیت پروژه'), area('desc', 'شرح پروژه'), stringItems('bullets', 'قابلیت‌ها و دستاوردها'), text('stack', 'فناوری‌ها', { ltr: true })
    ], 'name', () => ({ name: '', state: '', desc: '', bullets: [], stack: '' })), { add: 'افزودن پروژه' }),
    list('findings', 'گزارش‌ها و یافته‌های امنیتی', item([
      text('title', 'عنوان گزارش', { ltr: true }), text('target', 'سازمان / پلتفرم'), text('date', 'تاریخ'), area('detail', 'شرح و وضعیت گزارش')
    ], 'title', () => ({ title: '', target: '', date: '', detail: '' })), { add: 'افزودن گزارش' }),
    list('skills', 'مهارت‌های تخصصی', item([text('name', 'عنوان دسته'), text('values', 'مهارت‌ها', { ltr: true })], 'name', () => ({ name: '', values: '' })), { add: 'افزودن دسته مهارت' }),
    text('education', 'عنوان تحصیلات'), text('institution', 'دانشگاه / مؤسسه'), text('period', 'بازه زمانی تحصیل'),
    list('courses', 'دوره‌ها و آموزش‌ها', item([text('name', 'نام دوره'), text('provider', 'برگزارکننده'), text('date', 'تاریخ'), url('url', 'لینک دوره / گواهی')], 'name', () => ({ name: '', provider: '', date: '', url: '' })), { add: 'افزودن دوره' }),
    list('extras', 'فعالیت‌ها و موارد تکمیلی', item([text('sourceId', 'شناسه منبع (خالی برای متن مستقل)', { ltr: true }), area('text', 'متن فعالیت تکمیلی')], 'text', () => ({ sourceId: '', text: '' })), { add: 'افزودن فعالیت' })
  ];
  const SECTION_IDS = [['about', 'درباره من'], ['wordpress', 'توسعه وردپرس'], ['projects', 'پروژه‌ها'], ['security', 'پژوهش امنیتی'], ['experience', 'سوابق'], ['skills', 'مهارت‌ها'], ['education', 'تحصیلات'], ['other', 'دستاوردها'], ['contact', 'ارتباط']];
  const FILES = {
    resumes: { ic: '▤', title: 'چهار رزومه تخصصی فارسی و انگلیسی', root: obj('v', '', [
      obj('developer', 'رزومه توسعه‌دهنده وب', [obj('fa', 'نسخه فارسی', resumeLanguageFields()), obj('en', 'English version', resumeLanguageFields())]),
      obj('security', 'رزومه متخصص امنیت وب', [obj('fa', 'نسخه فارسی', resumeLanguageFields()), obj('en', 'English version', resumeLanguageFields())]),
      obj('hybrid', 'رزومه ترکیبی توسعه و امنیت', [obj('fa', 'نسخه فارسی', resumeLanguageFields()), obj('en', 'English version', resumeLanguageFields())]),
      obj('_meta', 'اطلاعات مشترک رزومه‌ها', [img('photo', 'تصویر رزومه', 'profile'), text('email', 'ایمیل', { ltr: true }), text('phone', 'تلفن', { ltr: true }), url('github', 'GitHub')])
    ]) },
    portfolio_en: { ic: 'EN', title: 'محتوای انگلیسی صفحه نمونه‌کارها', path: 'data/portfolio.en.json', raw: true, root: obj('v', '', []) },
    'internship-interests': { ic: '✧', title: 'علاقه‌مندی‌های تخصصی و شخصی برای کارآموزی', root: obj('v', '', [
      obj('fa', 'نسخه فارسی', [text('title', 'عنوان فارسی'), text('subtitle', 'زیرعنوان فارسی'), area('intro', 'معرفی فارسی'), text('professional_heading', 'عنوان علاقه‌مندی‌های تخصصی'), list('professional_interests', 'حوزه‌های تخصصی مورد علاقه', item([text('title', 'عنوان حوزه'), area('description', 'توضیحات حوزه')], 'title', () => ({ title: '', description: '' })), { add: 'افزودن حوزه تخصصی' }), text('personal_heading', 'عنوان علاقه‌مندی‌های شخصی'), stringItems('personal_interests', 'علاقه‌مندی‌های شخصی'), area('closing', 'متن پایانی')]),
      obj('en', 'English version', [text('title', 'English title', { ltr: true }), text('subtitle', 'English subtitle', { ltr: true }), area('intro', 'English introduction', { ltr: true }), text('professional_heading', 'Professional interests heading', { ltr: true }), list('professional_interests', 'Professional interest areas', item([text('title', 'Area title', { ltr: true }), area('description', 'Area description', { ltr: true })], 'title', () => ({ title: '', description: '' })), { add: 'Add professional interest' }), text('personal_heading', 'Personal interests heading', { ltr: true }), stringItems('personal_interests', 'Personal interests'), area('closing', 'Closing text', { ltr: true })])
    ]) },
    seo: { ic: '⌕', title: 'سئو و اطلاعات انتشار', root: obj('v', '', [
      url('site_url', 'آدرس اصلی سایت (Canonical base)', { help: 'برای نمونه https://faroughalvandi.github.io' }),
      text('site_name', 'نام وب‌سایت'), text('author', 'نام نویسنده'),
      text('title_fa', 'عنوان اصلی SEO فارسی'), area('description_fa', 'توضیحات اصلی متا فارسی'),
      text('title_en', 'English primary SEO title', { ltr: true }), area('description_en', 'English primary meta description', { ltr: true }),
      text('selector_title_fa', 'عنوان صفحه انتخاب رزومه فارسی'), area('selector_description_fa', 'توضیح صفحه انتخاب رزومه فارسی'),
      text('selector_title_en', 'Resume selector SEO title', { ltr: true }), area('selector_description_en', 'Resume selector meta description', { ltr: true }),
      text('portfolio_title_fa', 'عنوان SEO صفحه نمونه‌کار فارسی'), area('portfolio_description_fa', 'توضیح متا صفحه نمونه‌کار فارسی'), text('portfolio_title_en', 'Portfolio SEO title (English)', { ltr: true }), area('portfolio_description_en', 'Portfolio meta description (English)', { ltr: true }),
      img('og_image', 'تصویر اشتراک‌گذاری شبکه‌های اجتماعی (Open Graph)', 'og'),
      sel('twitter_card', 'نوع کارت Twitter / X', [['summary_large_image', 'تصویر بزرگ'], ['summary', 'خلاصه']])
    ]) },
    site: { ic: '⚙', title: 'تنظیمات عمومی و عنوان بخش‌ها', root: obj('v', '', [
      text('title', 'عنوان صفحه (تب مرورگر)'), area('description', 'توضیح متا برای موتورهای جست‌وجو'),
      obj('topbar', 'نوار بالای صفحه', [text('eyebrow', 'متن کوچک'), text('title', 'عنوان')], { cols: 2 }),
      text('availability', 'متن وضعیت همکاری (نوار سبز سایدبار)'), text('hero_kicker', 'متن بالای نام در بخش اصلی'),
      lines('side_areas', 'حوزه‌های حرفه‌ای (سایدبار)'), text('copyright', 'متن کپی‌رایت پایین صفحه'),
      obj('sections', 'برچسب و عنوان بخش‌ها', SECTION_IDS.map(([id, l]) => obj(id, l, [text('kicker', 'برچسب کوچک', { ltr: true }), text('title', 'عنوان بخش')], { cols: 2 }))),
      obj('contact', 'بخش ارتباط با من', [text('title', 'عنوان'), area('text', 'متن'), text('email_label', 'متن دکمه ایمیل'), text('github_label', 'متن دکمه GitHub')])
    ]) },
    profile: { ic: '◈', title: 'پروفایل و اطلاعات شخصی', root: obj('v', '', [
      img('photo', 'تصویر پروفایل (کادر مستطیلی صفحه نمونه‌کار)', 'profile'),
      obj('', 'نام', [text('name_fa', 'نام فارسی'), text('name_en', 'نام انگلیسی', { ltr: true })], { cols: 2, flat: true }),
      text('headline', 'عنوان حرفه‌ای فارسی (زیر نام در بخش اصلی)'), text('headline_en', 'Professional headline (English)', { ltr: true }), area('tagline', 'جمله کوتاه فارسی زیر عنوان'), area('tagline_en', 'Short tagline (English)', { ltr: true }),
      list('roles', 'نقش‌ها', item([text('fa', 'عنوان فارسی'), text('en', 'عنوان انگلیسی', { ltr: true })], 'fa', () => ({ fa: '', en: '' })), { add: 'افزودن نقش' }),
      list('about', 'متن «درباره من» فارسی (هر پاراگراف یک مورد)', { t: 'area' }, { add: 'افزودن پاراگراف', blank: () => '' }),
      list('about_en', 'About section (English, one paragraph per item)', { t: 'area', ltr: true }, { add: 'Add paragraph', blank: () => '' }),
      obj('', 'اطلاعات تماس', [text('email', 'ایمیل', { ltr: true }), text('phone', 'تلفن (برای لینک تماس)', { ltr: true, help: 'مثل +989123456789' }), text('phone_display', 'تلفن (نمایشی)', { ltr: true }), url('github', 'لینک GitHub')], { cols: 2, flat: true })
    ]) },
    projects: { ic: '▣', title: 'پروژه‌ها و نمونه‌کارها', root: list('v', '', item([
      text('title', 'نام پروژه', { ltr: true }), text('title_en', 'Project name (English)', { ltr: true }), text('subtitle', 'زیرعنوان فارسی'), text('subtitle_en', 'Project subtitle (English)', { ltr: true }), text('category', 'فناوری‌ها (متن کوچک بالای کارت)', { ltr: true }), text('category_en', 'Technology line (English)', { ltr: true }),
      obj('', 'وضعیت', [text('status', 'متن وضعیت فارسی'), text('status_en', 'Project status (English)', { ltr: true }), sel('status_type', 'رنگ وضعیت', [['live', 'سبز (فعال / انجام‌شده)'], ['progress', 'زرد (در حال توسعه)']])], { cols: 2, flat: true }),
      area('description', 'توضیح پروژه فارسی'), area('description_en', 'Project description (English)', { ltr: true }), url('url', 'لینک پروژه (اختیاری)'),
      list('images', 'تصاویر پروژه', { t: 'img', folder: 'projects' }, { add: 'افزودن تصویر', blank: () => '', help: 'اگر تصویری اضافه نکنید، از طرح گرافیکی پیش‌فرض استفاده می‌شود.' }),
      sel('visual', 'طرح گرافیکی (وقتی تصویر ندارد)', [['', 'ساده'], ['rental', 'RentalPro'], ['ajil', 'آجیل و خشکبار']]),
      list('details', 'جزئیات پروژه فارسی', item([text('title', 'عنوان'), area('text', 'توضیح')], 'title', () => ({ title: '', text: '' })), { add: 'افزودن مورد' }),
      list('details_en', 'Project details (English)', item([text('title', 'Heading', { ltr: true }), area('text', 'Description', { ltr: true })], 'title', () => ({ title: '', text: '' })), { add: 'Add detail' }),
      lines('tags', 'برچسب‌ها', { ltr: true }), lines('tags_en', 'Tags (English)', { ltr: true })
    ], 'title', () => ({ id: 'p' + Date.now().toString(36), title: 'پروژه جدید', subtitle: '', category: '', status: 'در حال توسعه', status_type: 'progress', description: '', url: '', images: [], visual: '', details: [], tags: [] })), { add: 'افزودن پروژه' }) },
    wordpress: { ic: '⌘', title: 'توسعه تخصصی وردپرس', root: list('v', '', item([text('id', 'شناسه ثابت (برای همگام‌سازی)', { ltr: true }), text('icon', 'آیکون (یک نماد)', { ltr: true }), text('title', 'عنوان فارسی'), text('title_en', 'Title (English)', { ltr: true }), area('text', 'توضیح فارسی'), area('text_en', 'Description (English)', { ltr: true }), lines('bullets', 'نکات فارسی', { ltr: true }), lines('bullets_en', 'Bullet points (English)', { ltr: true })], 'title', () => ({ id: 'wordpress-' + Date.now().toString(36), icon: '✦', title: '', title_en: '', text: '', text_en: '', bullets: [], bullets_en: [] })), { add: 'افزودن کارت' }) },
    security: { ic: '◆', title: 'پژوهش‌های امنیتی', root: obj('v', '', [
      area('intro', 'متن معرفی'), area('intro_en', 'Security introduction (English)', { ltr: true }),
      list('findings', 'گزارش‌ها', item([text('id', 'شناسه ثابت (برای همگام‌سازی)', { ltr: true }), text('title', 'عنوان آسیب‌پذیری', { ltr: true }), text('title_en', 'Finding title (English)', { ltr: true }), text('organization', 'سازمان / پلتفرم'), text('organization_en', 'Organization (English)', { ltr: true }), sel('severity', 'شدت', [['پایین', 'پایین'], ['متوسط', 'متوسط'], ['بالا', 'بالا'], ['بحرانی', 'بحرانی']]), text('severity_en', 'Severity (English)', { ltr: true }), text('date', 'تاریخ'), text('date_en', 'Date (English)', { ltr: true }), area('description', 'توضیح فارسی'), area('description_en', 'Description (English)', { ltr: true })], 'title', () => ({ id: 'finding-' + Date.now().toString(36), title: '', title_en: '', organization: '', organization_en: '', severity: 'پایین', severity_en: 'Low', date: '', date_en: '', description: '', description_en: '' })), { add: 'افزودن گزارش' }),
      text('platforms_label', 'عنوان ردیف پلتفرم‌ها'), lines('platforms', 'پلتفرم‌های باگ‌بانتی')
    ]) },
    experience: { ic: '◷', title: 'سوابق حرفه‌ای', root: list('v', '', item([text('id', 'شناسه ثابت (برای همگام‌سازی)', { ltr: true }), text('title', 'عنوان شغلی فارسی'), text('title_en', 'Role title (English)', { ltr: true }), text('period', 'بازه زمانی فارسی'), text('period_en', 'Period (English)', { ltr: true }), area('description', 'توضیح فارسی'), area('description_en', 'Description (English)', { ltr: true }), lines('resume_profiles', 'نمایش در رزومه‌ها (developer / security / hybrid / infrastructure)', { ltr: true })], 'title', () => ({ id: 'experience-' + Date.now().toString(36), title: '', title_en: '', period: '', period_en: '', description: '', description_en: '', resume_profiles: ['developer','hybrid'] })), { add: 'افزودن سابقه' }) },
    skills: { ic: '⚒', title: 'مهارت‌ها', root: list('v', '', item([text('id', 'شناسه ثابت', { ltr: true }), text('category', 'دسته‌بندی فارسی'), text('category_en', 'Category (English)', { ltr: true }), lines('items', 'مهارت‌ها', { ltr: true })], 'category', () => ({ id: 'skill-' + Date.now().toString(36), category: '', category_en: '', items: [] })), { add: 'افزودن دسته' }) },
    education: { ic: '▤', title: 'تحصیلات و دوره‌ها', root: obj('v', '', [
      // Keep the public site's established flat education schema (degree/institution/period).
      text('degree', 'مدرک تحصیلی'), text('degree_en', 'Degree (English)', { ltr: true }), text('institution', 'دانشگاه / موسسه'), text('institution_en', 'Institution (English)', { ltr: true }), text('period', 'بازه زمانی'), text('period_en', 'Period (English)', { ltr: true }),
      obj('course', 'دوره آموزشی', [text('title', 'عنوان دوره'), text('title_en', 'Course title (English)', { ltr: true }), text('provider', 'برگزارکننده'), text('provider_en', 'Provider (English)', { ltr: true }), text('date', 'تاریخ'), text('date_en', 'Date (English)', { ltr: true }), url('url', 'لینک گواهینامه')])
    ]) },
    other: { ic: '✦', title: 'دستاوردها و فعالیت‌ها', root: list('v', '', item([text('id', 'شناسه ثابت (برای همگام‌سازی)', { ltr: true }), text('icon', 'آیکون (یک نماد)', { ltr: true }), text('title', 'عنوان فارسی'), text('title_en', 'Title (English)', { ltr: true }), area('text', 'توضیح فارسی'), area('text_en', 'Description (English)', { ltr: true }), lines('resume_profiles', 'نمایش در رزومه‌ها (developer / security / hybrid / infrastructure)', { ltr: true })], 'title', () => ({ id: 'other-' + Date.now().toString(36), icon: '✦', title: '', title_en: '', text: '', text_en: '', resume_profiles: ['developer','hybrid'] })), { add: 'افزودن کارت' }) },
    media: { ic: '🖼', title: 'کتابخانه تصاویر', media: true },
  };
  const FOLDERS = [['profile', 'تصویر پروفایل', 800], ['projects', 'تصاویر پروژه‌ها', 1600], ['general', 'سایر تصاویر', 1600], ['og', 'تصاویر SEO و اشتراک‌گذاری', 1600]];

  // ---------------- state & API ----------------
  let api = CFG.local ? '' : (CFG.api || localStorage.getItem('portfolio_api') || '').replace(/\/$/, '');
  let token = sessionStorage.getItem('portfolio_token') || '';
  let current = 'resumes', sha = null, data = null, dirty = false, rawMode = false;

  async function call(path, options = {}) {
    if (!api && !CFG.local) throw new Error('آدرس سرویس (Worker) تنظیم نشده است.');
    let r;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      r = await fetch(api + path, { ...options, signal: controller.signal, headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(options.headers || {}) } });
    } catch (err) {
      if (err && err.name === 'AbortError') throw new Error('پاسخی از Worker دریافت نشد (مهلت ۲۰ ثانیه تمام شد). آدرس API، روشن بودن Worker و خطای ترمینال را بررسی کنید.');
      throw new Error('ارتباط با سرویس برقرار نشد. آدرس Worker و اینترنت را بررسی کنید.');
    } finally { clearTimeout(timeout); }
    let d; try { d = await r.json(); } catch { throw new Error('پاسخ نامعتبر از سرور'); }
    if (r.status === 401 && token && !path.startsWith('/api/auth/login')) { logout('نشست شما منقضی شد؛ دوباره وارد شوید.'); throw new Error('Unauthorized'); }
    if (!r.ok) throw new Error(d.error || `خطای ${r.status}`);
    return d;
  }
  const say = (sel_, msg, cls = '') => { const e = $(sel_); e.textContent = msg; e.className = 'saved-state ' + cls; };
  const rawUrl = p => /^https?:/.test(p) ? p : (CFG.local ? '/' + String(p).replace(/^\//, '') : `https://raw.githubusercontent.com/${CFG.repo}/${CFG.branch}/${p}`);
  const markDirty = () => { if (!dirty) { dirty = true; say('#state', 'تغییرات ذخیره‌نشده', 'dirty'); } };

  // ---------------- form builder ----------------
  function summaryOf(spec, v) {
    const s = typeof spec.summary === 'function' ? spec.summary(v) : (v && v[spec.summary]);
    return String(s || '').trim() || 'بدون عنوان';
  }
  function build(spec, holder, key) {
    const label = spec.l ? h('span', { class: 'lbl', text: spec.l }) : null;
    const help = spec.help ? h('small', { class: 'help', text: spec.help }) : null;
    const wrap = h('div', { class: 'fld' });
    const cls = spec.ltr ? 'ltr' : '';
    switch (spec.t) {
      case 'text': case 'url': {
        const i = h('input', { type: spec.t === 'url' ? 'url' : 'text', class: cls, dir: spec.ltr ? 'ltr' : 'auto', value: holder[key] ?? '' });
        i.addEventListener('input', () => { holder[key] = i.value; markDirty(); });
        wrap.append(h('label', {}, label, help, i)); return wrap;
      }
      case 'area': {
        const i = h('textarea', { class: cls, dir: spec.ltr ? 'ltr' : 'auto' }); i.value = holder[key] ?? '';
        i.addEventListener('input', () => { holder[key] = i.value; markDirty(); });
        wrap.append(h('label', {}, label, help, i)); return wrap;
      }
      case 'lines': {
        const i = h('textarea', { class: cls, dir: spec.ltr ? 'ltr' : 'auto' }); i.value = (Array.isArray(holder[key]) ? holder[key] : []).join('\n');
        i.addEventListener('input', () => { holder[key] = i.value.split('\n').map(x => x.trim()).filter(Boolean); markDirty(); });
        wrap.append(h('label', {}, label, help, i)); return wrap;
      }
      case 'select': {
        const s = h('select', {}, spec.opts.map(([v, t]) => h('option', { value: v, text: t })));
        s.value = holder[key] ?? spec.opts[0][0];
        if (holder[key] === undefined) holder[key] = s.value;
        s.addEventListener('change', () => { holder[key] = s.value; markDirty(); });
        wrap.append(h('label', {}, label, s)); return wrap;
      }
      case 'img': return imageField(spec, holder, key, label);
      case 'obj': {
        const flat = spec.k === '';
        if (!flat && (typeof holder[key] !== 'object' || holder[key] === null)) holder[key] = {};
        const target = flat ? holder : holder[key];
        const body = h('div', { class: spec.cols === 2 ? 'cols2' : 'grp-body' });
        spec.fields.forEach(f => body.append(build(f, target, f.k)));
        if (spec.k === 'v') { body.classList.add('form-root'); return body; }
        return h('fieldset', { class: 'grp' }, h('legend', { text: spec.l }), body);
      }
      case 'list': return listField(spec, holder, key, label, help);
    }
    return wrap;
  }
  function imageField(spec, holder, key, label) {
    const wrap = h('div', { class: 'fld' });
    const prev = h('div', { class: 'img-prev' });
    const inp = h('input', { type: 'text', dir: 'ltr', class: 'ltr', placeholder: 'assets/images/…', value: holder[key] || '' });
    const paint = () => {
      prev.replaceChildren();
      const v = holder[key];
      if (v) { const i = h('img', { alt: '', src: rawUrl(v) }); i.addEventListener('error', () => { i.src = v; }, { once: true }); prev.append(i); } else prev.textContent = 'بدون تصویر';
    };
    inp.addEventListener('input', () => { holder[key] = inp.value.trim(); markDirty(); });
    inp.addEventListener('change', paint);
    const set = v => { holder[key] = v; inp.value = v; paint(); markDirty(); };
    const folder = spec.folder || 'general';
    const ctl = h('div', { class: 'ctl' }, inp, h('div', { class: 'row' },
      h('button', { type: 'button', class: 'outline', onclick: () => openPicker(folder, set), text: 'انتخاب / آپلود تصویر' }),
      h('button', { type: 'button', class: 'mini danger', onclick: () => set(''), text: 'حذف تصویر' })));
    paint();
    wrap.append(label || '', h('div', { class: 'img-field' }, prev, ctl));
    return wrap;
  }
  function listField(spec, holder, key, label, help) {
    if (!Array.isArray(holder[key])) holder[key] = [];
    const arr = holder[key], box = h('div', { class: 'items' });
    const primitive = spec.of.t !== 'obj';
    const blank = () => spec.blank ? spec.blank() : spec.of.blank ? spec.of.blank() : (primitive ? '' : {});

    const draw = () => {
      box.replaceChildren();
      arr.forEach((val, idx) => {
        const move = direction => {
          const target = idx + direction;
          if (target < 0 || target >= arr.length) return;
          [arr[target], arr[idx]] = [arr[idx], arr[target]];
          markDirty();
          draw();
        };
        const remove = () => {
          if (!confirm('این مورد حذف شود؟')) return;
          arr.splice(idx, 1);
          markDirty();
          draw();
        };

        if (primitive) {
          const row = h('div', { class: 'prim-item' });
          row.append(build(spec.of, arr, idx));
          row.append(h('div', { class: 'row' },
            h('button', { type: 'button', class: 'mini', disabled: idx === 0, title: 'انتقال به بالا', onclick: () => move(-1), text: '↑' }),
            h('button', { type: 'button', class: 'mini', disabled: idx === arr.length - 1, title: 'انتقال به پایین', onclick: () => move(1), text: '↓' }),
            h('button', { type: 'button', class: 'mini danger', title: 'حذف مورد', onclick: remove, text: 'حذف' })
          ));
          box.append(row);
          return;
        }

        if (!val || typeof val !== 'object' || Array.isArray(val)) {
          arr[idx] = val = typeof val === 'string' ? { value: val } : {};
        }
        const title = h('span', { class: 't', text: summaryOf(spec.of, val) });
        const body = h('div', { class: 'body' });
        spec.of.fields.forEach(field => body.append(build(field, val, field.k)));
        body.addEventListener('input', () => { title.textContent = summaryOf(spec.of, val); });

        // Keep action buttons OUTSIDE <summary>. Interactive controls nested in
        // <summary> are inconsistently handled by browsers and can toggle/cancel
        // the disclosure instead of executing edit/delete.
        const details = h('details', { class: 'item' }, h('summary', {}, title), body);
        const actions = h('div', { class: 'item-actions' },
          h('button', { type: 'button', class: 'mini edit-item', title: 'باز کردن فرم ویرایش', onclick: () => {
            details.open = true;
            const first = body.querySelector('input,textarea,select,button');
            if (first) first.focus();
          }, text: 'ویرایش' }),
          h('button', { type: 'button', class: 'mini', disabled: idx === 0, title: 'انتقال به بالا', onclick: () => move(-1), text: '↑' }),
          h('button', { type: 'button', class: 'mini', disabled: idx === arr.length - 1, title: 'انتقال به پایین', onclick: () => move(1), text: '↓' }),
          h('button', { type: 'button', class: 'mini danger', title: 'حذف مورد', onclick: remove, text: 'حذف' })
        );
        const row = h('div', { class: 'item-row' }, details, actions);
        if (arr.length === 1 || val.__new) { details.open = true; delete val.__new; }
        box.append(row);
      });
    };

    draw();
    const add = h('button', { type: 'button', class: 'add', text: '＋ ' + (spec.add || 'افزودن'), onclick: () => {
      const value = blank();
      if (value && typeof value === 'object') value.__new = true;
      arr.push(value);
      markDirty();
      draw();
      const last = box.querySelector('.item-row:last-child');
      const first = last?.querySelector('.item input, .item textarea, .item select');
      first?.focus();
    } });
    const wrap = h('div', { class: 'fld' });
    if (spec.l) wrap.append(h('div', { class: 'list-head' }, label), help || '');
    wrap.append(box, add);
    return wrap;
  }

  // Build an empty value from the section schema while preserving the expected JSON shape.
  function emptyValue(spec) {
    if (spec.t === 'list') return [];
    if (spec.t === 'obj') {
      const out = {};
      for (const field of spec.fields) {
        if (!field.k) { Object.assign(out, emptyValue(field)); continue; }
        out[field.k] = emptyValue(field);
      }
      return out;
    }
    if (spec.t === 'select') return spec.opts?.[0]?.[0] ?? '';
    if (spec.t === 'lines') return [];
    return '';
  }

  // Client-side validation mirrors the local server and Worker rules to prevent malformed JSON writes.
  function validateEditorData(key, value) {
    const isObject = v => v && typeof v === 'object' && !Array.isArray(v);
    const isString = v => typeof v === 'string';
    const scan = (v, name = key, depth = 0) => {
      if (depth > 6) return `ساختار داده در «${name}» بیش از حد تو در تو است.`;
      if (isString(v)) {
        if (v.length > 5000) return `متن «${name}» بیش از ۵۰۰۰ نویسه است.`;
        if (['url','github'].includes(name) && v && !/^(https?:\/\/|mailto:|tel:)/i.test(v)) return `نشانی «${name}» باید با https:// یا http:// شروع شود.`;
        if (['photo','image','og_image'].includes(name) && v && (!/^assets\/images\/[\w\-./]+$/.test(v) || v.includes('..'))) return `مسیر تصویر «${name}» معتبر نیست.`;
        return null;
      }
      if (Array.isArray(v)) { if (v.length > 100) return `تعداد موارد «${name}» از ۱۰۰ بیشتر است.`; for (const x of v) { const e=scan(x,name,depth+1); if(e)return e; } return null; }
      if (isObject(v)) { for (const [k,x] of Object.entries(v)) { const e=scan(x,k,depth+1); if(e)return e; } return null; }
      return v == null || ['number','boolean'].includes(typeof v) ? null : `نوع داده «${name}» پشتیبانی نمی‌شود.`;
    };
    if (!isObject(value) && key !== 'projects' && key !== 'wordpress' && key !== 'experience' && key !== 'skills' && key !== 'other') return 'ساختار اصلی فایل باید یک شیء JSON باشد.';
    if (['projects','wordpress','experience','skills','other'].includes(key) && !Array.isArray(value)) return 'ساختار اصلی این بخش باید آرایه JSON باشد.';
    if (key === 'resumes') {
      for (const profile of ['developer','security','hybrid','infrastructure']) for (const lang of ['fa','en']) {
        if (!isObject(value?.[profile]?.[lang])) return `ساختار ${profile}.${lang} ناقص است.`;
        const item=value[profile][lang];
        for (const field of ['highlights','personal_interests','experience','projects','findings','skills','courses','extras']) if (!Array.isArray(item[field])) return `فیلد ${profile}.${lang}.${field} باید آرایه باشد.`;
        if (!isString(item.title) || !item.title.trim()) return `عنوان رزومه ${profile}.${lang} نباید خالی باشد.`;
      }
      if (value._meta && !isObject(value._meta)) return 'اطلاعات مشترک رزومه معتبر نیست.';
    }
    const idCollections = key === 'security' ? [['security.findings', value.findings || []]] : ['projects','wordpress','experience','skills','other'].includes(key) ? [[key, value]] : [];
    for (const [label, items] of idCollections) {
      const ids = new Set();
      for (const item of items) {
        if (!isObject(item) || !isString(item.id) || !item.id.trim()) return `هر مورد در ${label} باید شناسه ثابت (id) داشته باشد.`;
        if (ids.has(item.id)) return `شناسه تکراری «${item.id}» در ${label} وجود دارد.`;
        ids.add(item.id);
        if (item.resume_profiles !== undefined) {
          if (!Array.isArray(item.resume_profiles) || item.resume_profiles.some(x => !['developer','security','hybrid','infrastructure'].includes(x))) return `resume_profiles در ${label} فقط می‌تواند developer، security، hybrid یا infrastructure باشد.`;
        }
      }
    }
    if (key === 'internship-interests') {
      for (const lang of ['fa','en']) {
        const item = value?.[lang];
        if (!isObject(item) || !isString(item.title) || !item.title.trim()) return `عنوان نسخه ${lang} در پروفایل کارآموزی الزامی است.`;
        if (!Array.isArray(item.professional_interests) || !Array.isArray(item.personal_interests)) return `فهرست علاقه‌مندی‌های تخصصی و شخصی نسخه ${lang} باید آرایه باشد.`;
        if (item.professional_interests.some(x => !isObject(x) || !isString(x.title) || !isString(x.description))) return `ساختار علاقه‌مندی‌های تخصصی نسخه ${lang} معتبر نیست.`;
      }
    }
    if (key === 'seo') {
      if (!/^https:\/\//i.test(value.site_url || '')) return 'آدرس اصلی سایت باید با https:// شروع شود.';
      for (const field of ['title_fa','description_fa','title_en','description_en']) if (!isString(value[field]) || !value[field].trim()) return `فیلد ${field} نباید خالی باشد.`;
    }
    return scan(value);
  }
  function formatJsonError(error, source) {
    const match = String(error.message || '').match(/position\s+(\d+)/i);
    if (!match) return 'خطای JSON: ' + error.message;
    const pos = Number(match[1]), before = source.slice(0,pos), line = before.split('\n').length, col = pos - before.lastIndexOf('\n');
    return `خطای JSON در خط ${line}، ستون ${col}: ${error.message}`;
  }

  // ---------------- content view ----------------
  const stripNew = v => JSON.parse(JSON.stringify(v, (k, x) => k === '__new' ? undefined : x));
  function renderForm() {
    const root = $('#formRoot'); root.replaceChildren();
    const holder = { v: data };
    const spec = FILES[current].root;
    const node = build(spec, holder, 'v');
    root.append(...(node.classList.contains('form-root') ? [...node.childNodes] : [node]));
    data = holder.v;
  }
  function refreshSize() { $('#size').textContent = new Blob([JSON.stringify(data)]).size.toLocaleString('fa-IR') + ' بایت'; }
  // Legacy adapter: map historical field names/shapes to the exact schema
  // consumed by both this editor and js/content.js. Unknown object properties
  // are retained wherever the target is an object.
  const firstArray = (v, keys) => {
    if (Array.isArray(v)) return v;
    if (!v || typeof v !== 'object') return null;
    for (const k of keys) if (Array.isArray(v[k])) return v[k];
    return null;
  };
  const pick = (o, keys, fallback = '') => {
    if (!o || typeof o !== 'object') return fallback;
    for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k];
    return fallback;
  };
  function adaptLegacy(key, input) {
    let value = input;
    if (['projects','wordpress','experience','skills','other'].includes(key)) {
      const aliases = {
        projects: ['items','projects','portfolio','works'],
        wordpress: ['cards','items','wordpress','wordpress_items','wp'],
        experience: ['items','experiences','experience','jobs'],
        skills: ['groups','items','skills','skill_groups'],
        other: ['items','cards','achievements','activities','other']
      };
      value = firstArray(value, aliases[key]) || [];
      const maps = {
        projects: x => ({ ...x, title: pick(x,['title','name','project_name']), subtitle: pick(x,['subtitle','sub_title']), category: pick(x,['category','technology','technologies','tech']), description: pick(x,['description','text','summary']), url: pick(x,['url','link']), images: Array.isArray(x.images) ? x.images : (x.image ? [x.image] : []), details: Array.isArray(x.details) ? x.details : [], tags: Array.isArray(x.tags) ? x.tags : [] }),
        wordpress: x => ({ ...x, icon: pick(x,['icon','symbol'],'⌘'), title: pick(x,['title','name']), text: pick(x,['text','description','content']), bullets: Array.isArray(x.bullets) ? x.bullets : (Array.isArray(x.features) ? x.features : []) }),
        experience: x => ({ ...x, title: pick(x,['title','role','position','job_title']), period: pick(x,['period','date','duration']), description: pick(x,['description','text','details']) }),
        skills: x => ({ ...x, category: pick(x,['category','title','name']), items: Array.isArray(x.items) ? x.items : (Array.isArray(x.skills) ? x.skills : (typeof x.items === 'string' ? x.items.split(/[,،\n]/).map(y=>y.trim()).filter(Boolean) : [])) }),
        other: x => ({ ...x, icon: pick(x,['icon','symbol'],'✦'), title: pick(x,['title','name']), text: pick(x,['text','description','content']) })
      };
      return value.filter(x => x && typeof x === 'object' && !Array.isArray(x)).map(maps[key]);
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      if (key === 'security' && Array.isArray(value)) value = { findings: value };
      else value = {};
    }
    value = { ...value };
    if (key === 'profile') {
      value.name_fa = pick(value,['name_fa','name','full_name_fa']);
      value.name_en = pick(value,['name_en','english_name']);
      value.headline = pick(value,['headline','title','job_title']);
      value.tagline = pick(value,['tagline','summary']);
      if (typeof value.about === 'string') value.about = value.about.split(/\r?\n\s*\r?\n|\r?\n/).map(x=>x.trim()).filter(Boolean);
      if (!Array.isArray(value.about)) value.about = Array.isArray(value.bio) ? value.bio : (value.bio ? String(value.bio).split(/\r?\n/).filter(Boolean) : []);
      if (!Array.isArray(value.roles)) value.roles = value.roles ? [value.roles] : [];
      value.roles = value.roles.map(r => typeof r === 'string' ? ({ fa: r.split('|')[0].trim(), en: (r.split('|')[1] || '').trim() }) : ({ ...r, fa: pick(r,['fa','title','name']), en: pick(r,['en','english','subtitle']) }));
    }
    if (key === 'site') {
      if (!value.sections || typeof value.sections !== 'object') value.sections = {};
      if (!Array.isArray(value.side_areas)) value.side_areas = Array.isArray(value.areas) ? value.areas : [];
      if (!value.contact || typeof value.contact !== 'object') value.contact = {};
    }
    if (key === 'education') {
      const degree = value.degree && typeof value.degree === 'object' ? value.degree : (value.education && typeof value.education === 'object' ? value.education : null);
      if (degree) {
        value.degree = pick(degree,['degree','title','name']);
        value.institution = pick(degree,['institution','university','provider'], value.institution || '');
        value.period = pick(degree,['period','date','duration'], value.period || '');
      } else value.degree = pick(value,['degree','education','qualification']);
      if (!value.course || typeof value.course !== 'object' || Array.isArray(value.course)) value.course = {};
      value.course = { ...value.course, title: pick(value.course,['title','name']), provider: pick(value.course,['provider','institution','organization']), date: pick(value.course,['date','period']), url: pick(value.course,['url','link']) };
    }
    if (key === 'security') {
      value.findings = firstArray(value,['findings','reports','vulnerabilities','items']) || [];
      value.findings = value.findings.map(x => ({ ...x, title: pick(x,['title','name','vulnerability']), organization: pick(x,['organization','company','platform','target']), severity: pick(x,['severity','risk'],'پایین'), date: pick(x,['date','reported_at','period']), description: pick(x,['description','text','details']) }));
      value.platforms = Array.isArray(value.platforms) ? value.platforms : (Array.isArray(value.platform_names) ? value.platform_names : []);
      value.intro = pick(value,['intro','description','about']);
    }
    return value;
  }
  const LEGACY_KEYS = {
    site: ['site','settings'], profile: ['profile'], wordpress: ['wordpress','wordpress_items','wp'],
    projects: ['projects','portfolio'], security: ['security','research'], experience: ['experience','experiences'],
    skills: ['skills'], education: ['education'], other: ['other','achievements']
  };
  async function readLegacyFromProfile(section) {
    const legacy = await call('/api/content?path=' + encodeURIComponent('data/profile.json'));
    const p = legacy.content;
    if (!p || typeof p !== 'object') return null;
    for (const key of (LEGACY_KEYS[section] || [])) {
      if (key !== 'profile' && p[key] !== undefined && p[key] !== null) return p[key];
    }
    if (section === 'education' && (p.education || p.course)) return { education: p.education, course: p.course };
    return null;
  }
  const currentContentPath = () => FILES[current].path || `data/${current}.json`;
  async function load() {
    const f = FILES[current];
    $('#sectionTitle').textContent = f.title;
    $('#contentView').hidden = !!f.media; $('#mediaView').hidden = !f.media;
    if (f.media) { renderMedia(); return; }
    say('#state', 'در حال دریافت…');
    try {
      let d = await call('/api/content?path=' + encodeURIComponent(currentContentPath()));
      let content = d.content;
      let migrationNote = '';
      // If a split v3 file is absent, recover that section from older monolithic
      // profile.json layouts. Existing dedicated files always take precedence.
      if (content == null) {
        const legacyContent = await readLegacyFromProfile(current);
        if (legacyContent != null) {
          content = legacyContent;
          migrationNote = 'محتوای قدیمی این بخش بازیابی شد؛ با ذخیره، در فایل مستقل همین بخش ثبت می‌شود.';
        }
      }
      const beforeNormalize = JSON.stringify(content);
      data = adaptLegacy(current, content ?? (f.root.t === 'list' ? [] : {}));
      if (!migrationNote && beforeNormalize !== JSON.stringify(data)) migrationNote = 'ساختار قدیمی این بخش برای ویرایش سازگار شد؛ با ذخیره، نسخه سازگار ثبت می‌شود.';
      sha = d.sha; dirty = false;
      $('#fileTitle').textContent = currentContentPath();
      $('#fileMeta').textContent = CFG.local ? 'ذخیره‌سازی محلی · فایل قابل ویرایش روی همین رایانه' : (d.sha ? 'متصل به GitHub · شاخه ' + CFG.branch : (migrationNote ? 'محتوای قدیمی شناسایی شد' : 'فایل هنوز در مخزن ایجاد نشده'));
      rawMode = !!f.raw;
      $('#raw').hidden = !rawMode; $('#formRoot').hidden = rawMode; $('#rawToggle').hidden = rawMode; $('#clearSection').hidden = rawMode;
      $('#hint').textContent = current === 'portfolio_en' ? 'محتوای انگلیسی صفحه portfolio.html در این ویرایشگر JSON نگهداری می‌شود. ساختار JSON باید معتبر باقی بماند؛ شناسه هر آیتم (id) را با داده فارسی متناظر هماهنگ نگه دارید.' : current === 'resumes' ? 'هر پروفایل را باز کنید؛ برای افزودن، ویرایش، جابه‌جایی و حذف سوابق، پروژه‌ها، گزارش‌ها، مهارت‌ها و علاقه‌مندی‌های شخصی از فهرست‌های همان بخش استفاده کنید. نمایش JSON خام نیز از دکمه بالا در دسترس است.' : current === 'seo' ? 'عنوان و توضیحات هر زبان، آدرس canonical و تصویر Open Graph را ویرایش کنید. بعد از ذخیره، داده SEO در فایل مستقل data/seo.json ثبت می‌شود.' : '';
      $('#rawToggle').textContent = 'نمایش JSON خام';
      if (rawMode) $('#raw').value = JSON.stringify(stripNew(data), null, 2); else renderForm();
      refreshSize();
      say('#state', migrationNote || (CFG.local ? 'اطلاعات از فایل محلی بارگذاری شد' : 'محتوا بارگذاری شد'), migrationNote ? 'dirty' : '');
      if (migrationNote) dirty = true;
    } catch (e) { if (e.message !== 'Unauthorized') say('#state', e.message, 'err'); }
  }
  async function save() {
    if (rawMode) { try { data = JSON.parse($('#raw').value); } catch (e) { say('#state', formatJsonError(e, $('#raw').value), 'err'); return; } }
    const invalid = validateEditorData(current, data); if (invalid) { say('#state', invalid, 'err'); return; }
    const b = $('#save'); b.disabled = true; b.textContent = 'در حال ذخیره…';
    try {
      const content = stripNew(data);
      const d = await call('/api/content', { method: 'PUT', body: JSON.stringify({ path: currentContentPath(), content, sha }) });
      // Read-after-write verification: do not report success based only on the PUT response.
      const persisted = await call('/api/content?path=' + encodeURIComponent(currentContentPath()));
      if (persisted.sha !== d.sha) throw new Error('ذخیره انجام شد اما نسخه بازخوانی‌شده با نسخه ثبت‌شده یکسان نیست؛ صفحه را تازه‌سازی و وضعیت GitHub را بررسی کنید.');
      sha = persisted.sha; data = adaptLegacy(current, persisted.content); dirty = false;
      if (!rawMode) renderForm(); else $('#raw').value = JSON.stringify(stripNew(data), null, 2);
      refreshSize(); say('#state', CFG.local ? 'ذخیره و بازخوانی از فایل محلی تأیید شد ✓' : 'ذخیره و بازخوانی از GitHub تأیید شد ✓ (انتشار روی سایت ممکن است کمی زمان ببرد)');
    } catch (e) { if (e.message !== 'Unauthorized') say('#state', e.message, 'err'); }
    finally { b.disabled = false; b.textContent = CFG.local ? 'ذخیره تغییرات در رایانه' : 'ذخیره تغییرات در GitHub ↗'; }
  }
  function toggleRaw() {
    if (!rawMode) { $('#raw').value = JSON.stringify(stripNew(data), null, 2); $('#raw').hidden = false; $('#formRoot').hidden = true; rawMode = true; $('#rawToggle').textContent = 'بازگشت به فرم'; return; }
    let parsed; try { parsed = JSON.parse($('#raw').value); } catch (e) { say('#state', formatJsonError(e, $('#raw').value), 'err'); return; }
    const invalid = validateEditorData(current, parsed); if (invalid) { say('#state', invalid, 'err'); return; }
    data = parsed; rawMode = false; $('#raw').hidden = true; $('#formRoot').hidden = false; $('#rawToggle').textContent = 'نمایش JSON خام'; renderForm();
  }
  $('#raw').addEventListener('input', markDirty);

  // ---------------- images ----------------
  const fmtSize = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB';
  async function optimize(file, maxSide) {
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('فقط فایل تصویری PNG، JPG یا WebP انتخاب کنید.');
    if (file.size > 20 * 1024 * 1024) throw new Error('حجم فایل اصلی نباید بیشتر از ۲۰ مگابایت باشد.');

    let bitmap = null;
    try {
      if (typeof createImageBitmap === 'function') bitmap = await createImageBitmap(file);
      else throw new Error('bitmap-unavailable');
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('مرورگر امکان پردازش تصویر را فراهم نکرد.');
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      let blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.86));
      if (!blob || blob.type !== 'image/webp') blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.88));
      if (!blob) throw new Error('بهینه‌سازی تصویر ناموفق بود.');
      if (blob.size > 4 * 1024 * 1024) throw new Error('حجم تصویر پس از بهینه‌سازی هنوز بیشتر از ۴ مگابایت است. تصویر کوچک‌تری انتخاب کنید.');
      return blob;
    } catch (error) {
      if (file.size <= 4 * 1024 * 1024 && error.message === 'bitmap-unavailable') return file;
      throw error.message === 'bitmap-unavailable' ? new Error('مرورگر از پردازش این تصویر پشتیبانی نمی‌کند؛ آن را به JPG یا WebP تبدیل کنید.') : error;
    } finally {
      if (bitmap && typeof bitmap.close === 'function') bitmap.close();
    }
  }
  const toBase64 = blob => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const value = String(reader.result || '');
      const comma = value.indexOf(',');
      if (comma < 0) return reject(new Error('خواندن فایل تصویر ناموفق بود.'));
      resolve(value.slice(comma + 1));
    };
    reader.onerror = () => reject(new Error('خواندن فایل تصویر ناموفق بود.'));
    reader.readAsDataURL(blob);
  });
  function chooseFile() {
    return new Promise(resolve => {
      const input = $('#fileInput');
      input.value = '';
      let settled = false;
      const finish = value => { if (settled) return; settled = true; input.removeEventListener('change', changed); input.removeEventListener('cancel', cancelled); resolve(value); };
      const changed = () => finish(input.files?.[0] || null);
      const cancelled = () => finish(null);
      input.addEventListener('change', changed, { once: true });
      input.addEventListener('cancel', cancelled, { once: true });
      input.click();
    });
  }
  async function uploadTo(folder, statusSel) {
    const file = await chooseFile();
    if (!file) return null;
    const max = (FOLDERS.find(f => f[0] === folder) || [0, 0, 1600])[2];
    try {
      say(statusSel, 'در حال بهینه‌سازی تصویر…');
      const blob = await optimize(file, max);
      say(statusSel, `در حال آپلود ${fmtSize(blob.size)}…`);
      const result = await call('/api/media', {
        method: 'POST',
        body: JSON.stringify({ folder, name: file.name, data: await toBase64(blob) })
      });
      if (!result.path) throw new Error('سرور مسیر تصویر ذخیره‌شده را برنگرداند.');
      say(statusSel, 'آپلود تصویر با موفقیت انجام شد ✓', '');
      return result.path;
    } catch (error) {
      if (error.message !== 'Unauthorized') say(statusSel, error.message, 'err');
      return null;
    }
  }

  async function mediaFolder(folder, label, { onPick, statusSel }) {
    const grid = h('div', { class: 'media-grid' });
    const sec = h('section', { class: 'media-folder' }, h('h4', { text: label }));
    const bar = h('div', { class: 'media-bar' },
      h('button', { type: 'button', class: 'primary save', text: '＋ آپلود تصویر جدید', onclick: async () => { const uploadedPath = await uploadTo(folder, statusSel); if (uploadedPath) { if (onPick) onPick(uploadedPath); else await refresh(); } } }),
      h('button', { type: 'button', class: 'outline', text: '↻ تازه‌سازی فهرست', onclick: refresh })
    );
    sec.append(bar, grid);
    async function refresh() {
      grid.replaceChildren(h('div', { class: 'empty', text: 'در حال دریافت…' }));
      try {
        const d = await call('/api/media?folder=' + folder);
        grid.replaceChildren();
        if (!d.files.length) grid.append(h('div', { class: 'empty', text: 'تصویری وجود ندارد.' }));
        (Array.isArray(d.files) ? d.files : []).forEach(f => {
          const im = h('img', { src: f.url, alt: f.name, loading: 'lazy' });
          const usedBy = Array.isArray(f.usedBy) ? f.usedBy : [];
          const metaText = f.name + ' · ' + fmtSize(f.size) + (usedBy.length ? ' · در حال استفاده' : '');
          const card = h('div', { class: 'mcard' + (onPick ? ' pick' : '') }, im, h('div', { class: 'meta', title: f.path, text: metaText }));
          if (onPick) {
            card.addEventListener('click', () => {
              onPick(f.path);
              say(statusSel, 'تصویر انتخاب شد؛ برای اعمال آن در سایت، تغییرات بخش را ذخیره کن.', 'dirty');
            });
          } else {
            card.append(h('div', { class: 'acts' },
              h('button', { type: 'button', class: 'mini', text: 'کپی مسیر', onclick: async () => { try { await navigator.clipboard.writeText(f.path); say(statusSel, 'مسیر کپی شد'); } catch { say(statusSel, f.path); } } }),
              h('button', { type: 'button', class: 'mini danger', disabled: usedBy.length > 0, title: usedBy.length ? 'ابتدا این تصویر را از محتوای سایت جدا و ذخیره کنید.' : 'حذف تصویر', text: 'حذف', onclick: async () => {
                if (usedBy.length) { say(statusSel, 'این تصویر هنوز در محتوای سایت استفاده می‌شود؛ ابتدا آن را از بخش مربوط حذف و ذخیره کن.', 'err'); return; }
                if (!confirm('این تصویر برای همیشه از مخزن حذف شود؟')) return;
                try { await call('/api/media', { method: 'DELETE', body: JSON.stringify({ path: f.path, sha: f.sha }) }); say(statusSel, 'تصویر حذف شد ✓'); await refresh(); }
                catch (e) { if (e.message !== 'Unauthorized') say(statusSel, e.message, 'err'); }
              } })));
          }
          grid.append(card);
        });
      } catch (e) { grid.replaceChildren(h('div', { class: 'empty', text: e.message })); }
    }
    refresh();
    return sec;
  }
  async function renderMedia() {
    const root = $('#mediaRoot'); root.replaceChildren();
    for (const [folder, label] of FOLDERS) {
      const section = await mediaFolder(folder, label, { statusSel: '#mediaState' });
      root.append(section);
    }
  }
  async function openPicker(folder, onSet) {
    const body = $('#modalBody'); body.replaceChildren();
    const lab = (FOLDERS.find(f => f[0] === folder) || [0, 'تصاویر'])[1];
    const close = () => { $('#modal').hidden = true; };
    body.append(await mediaFolder(folder, lab + ' — برای انتخاب روی تصویر بزنید', { statusSel: '#state', onPick: p => { onSet(p); close(); } }));
    $('#modal').hidden = false;
  }
  $('#modalClose').onclick = () => { $('#modal').hidden = true; };
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') $('#modal').hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#modal').hidden = true; });

  // ---------------- shell ----------------
  function logout(msg) {
    token = ''; sessionStorage.removeItem('portfolio_token'); data = null; dirty = false;
    $('#appView').hidden = true; $('#loginView').hidden = false; $('#password').value = '';
    $('#loginNotice').textContent = msg || '';
  }
  function buildTabs() {
    const nav = $('#tabs'); nav.replaceChildren();
    Object.entries(FILES).forEach(([k, f]) => nav.append(h('button', { type: 'button', 'data-file': k, class: k === current ? 'active' : '', onclick: () => switchTab(k) }, h('span', { class: 'ic', text: f.ic }), h('span', { text: f.title }))));
  }
  function switchTab(k) {
    if (k === current) return;
    if (dirty && !confirm('تغییرات ذخیره‌نشده از بین می‌رود. ادامه می‌دهید؟')) return;
    current = k; dirty = false; buildTabs(); $('#rawToggle').hidden = !!FILES[current].raw; $('#clearSection').hidden = !!FILES[current].raw; load();
  }
  function showApp() { $('#loginView').hidden = true; $('#appView').hidden = false; $('#connection').textContent = CFG.local ? '● ذخیره‌سازی محلی' : '● متصل به Worker'; buildTabs(); load(); }

  $('#apiInput').value = api;
  if (CFG.local) { $('#apiBox').hidden = true; $('#loginNotice').textContent = 'حالت محلی فعال است؛ رمز ورود در ترمینالی که server.js را اجرا می‌کند نمایش داده می‌شود.'; }
  else if (api) $('#apiBox').open = false; else $('#apiBox').open = true;
  $('#save').textContent = CFG.local ? 'ذخیره تغییرات در رایانه' : 'ذخیره تغییرات در GitHub ↗';
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const submit = $('#loginForm button[type=submit]');
    const typed = CFG.local ? '' : $('#apiInput').value.trim().replace(/\/$/, '');
    if (typed) {
      try {
        const parsed = new URL(typed);
        if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) throw new Error();
        api = parsed.origin + parsed.pathname.replace(/\/$/, '');
        localStorage.setItem('portfolio_api', api);
      } catch { $('#loginNotice').textContent = 'آدرس Worker معتبر نیست؛ نمونه: http://127.0.0.1:8787'; $('#apiBox').open = true; return; }
    }
    if (!api && !CFG.local) { $('#loginNotice').textContent = 'آدرس سرویس (Worker) را وارد کنید.'; $('#apiBox').open = true; return; }
    $('#loginNotice').textContent = 'در حال بررسی اطلاعات…';
    submit.disabled = true; submit.textContent = 'در حال بررسی…';
    try {
      const d = await call('/api/auth/login', { method: 'POST', body: JSON.stringify({ password: $('#password').value }) });
      if (!d || typeof d.token !== 'string' || !d.token) throw new Error('پاسخ ورود از Worker معتبر نیست.');
      token = d.token; sessionStorage.setItem('portfolio_token', token); $('#loginNotice').textContent = ''; showApp();
    } catch (err) { $('#loginNotice').textContent = err.message; }
    finally { submit.disabled = false; submit.innerHTML = 'ورود به پنل <span>←</span>'; }
  });
  $('#clearSection').onclick = () => {
    const title = FILES[current].title;
    if (!confirm(`تمام محتوای بخش «${title}» پاک شود؟ این تغییر تا زمانی که ذخیره نکنید در GitHub اعمال نمی‌شود.`)) return;
    data = emptyValue(FILES[current].root);
    dirty = true; rawMode = false; $('#raw').hidden = true; $('#formRoot').hidden = false; $('#rawToggle').textContent = 'نمایش JSON خام';
    renderForm(); refreshSize(); say('#state', 'محتوای این بخش پاک شد؛ برای ثبت نهایی «ذخیره تغییرات» را بزنید.', 'dirty');
  };
  $('#refresh').onclick = () => { if (dirty && !confirm('تغییرات ذخیره‌نشده از بین می‌رود. ادامه می‌دهید؟')) return; load(); };
  $('#save').onclick = save; $('#rawToggle').onclick = toggleRaw; $('#logout').onclick = () => { if (dirty && !confirm('تغییرات ذخیره‌نشده از بین می‌رود. خارج می‌شوید؟')) return; logout(); };
  window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  if ((CFG.local || api) && token) call('/api/auth/me').then(showApp).catch(() => logout());
})();
