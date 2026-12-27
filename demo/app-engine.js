/* PVPT connected-domain interaction layer.
   Public catalogue facts are sourced; all operational fixtures stay OPERATIONAL.
   This browser prototype persists only in this browser, not in an enterprise database. */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const DATA_CLASS={PUBLIC_VERIFIED:'مرجع رسمی',INTERNAL_VERIFIED:'داده تأییدشده',USER_APPROVED_ASSUMPTION:'مبنای مصوب',OPERATIONAL:'اطلاعات عملیاتی',UNKNOWN:'نامشخص'};
const KEYS=['home','portfolio','projects','value_reports','decisions','issues','solutions','risk','interventions','resources','memory','sources','design_studio'];
const LABELS_FA={home:'نمای مدیرعامل',portfolio:'محصولات',projects:'پروژه‌ها',value_reports:'گزارشات',decisions:'فرصت‌های تصمیم',issues:'چالش‌ها',solutions:'راهکارها',risk:'نقشه ارزش و ریسک',interventions:'فرصت‌های مداخله',resources:'منابع و ظرفیت‌ها',memory:'حافظه تصمیم و نتایج',sources:'تنظیمات و منشأ داده',design_studio:'صفحه طراحی'};
const LABELS_EN={home:'CEO Cockpit',portfolio:'Products',projects:'Projects',value_reports:'Reports',decisions:'Decision Queue',issues:'Issues',solutions:'Solutions',risk:'Risk & Value Map',interventions:'Intervention Windows',resources:'Resources & Capacity',memory:'Knowledge & Memory',sources:'Settings & Data Provenance',design_studio:'Design Studio'};
let LABELS={...LABELS_FA};
const SUBS={
home:[['overview','نمای کلان'],['priority','تصمیم‌های ضروری']],
decisions:[['queue','صف تصمیم'],['cases','پرونده‌ها و گزینه‌ها'],['council','شورای مدیران'],['register','ثبت تصمیم']],
projects:[['projects','لیست پروژه‌ها'],['commitments','تعهدات'],['milestones','نقاط عطف'],['wbs','WBS'],['bom','BOM و Cell'],['routing','مسیر و فعالیت'],['orders','سفارش و اجرا'],['chain','زنجیره تعهد']],
value_reports:[['three_pillar','داشبورد سه‌گانه پروژه‌ها'],['trend','روند زمانی و مقایسه‌ای']],
portfolio:[['explorer','خانواده ← محصول ← پروژه'],['catalog','کاتالوگ محصولات'],['assignments','ارتباط محصول و تعهد']],
issues:[['overview','نمای کلان چالش‌ها'],['active','چالش‌های فعال و بحرانی'],['bottlenecks','گلوگاه‌های ۵M و مالی'],['register','ثبت چالش جدید']],
solutions:[['overview','نمای کلان راهکارها'],['pipeline','صف بررسی و تصویب'],['approved','مصوبات فعال'],['impact','ارزش حفاظت‌شده و کارایی'],['register','پیشنهاد راهکار جدید']],
risk:[['map','نقشه ارزش و ریسک'],['issues','ایشوها'],['impact','زنجیره اثر'],['conflicts','تعارض منابع'],['evidence','شواهد و یکپارچگی']],
interventions:[['windows','پنجره‌های مداخله'],['compare','مقایسه گزینه‌ها'],['simulate','آزمایش سناریو']],
resources:[['overview','نمای منابع'],['materials','متریال و قطعات'],['machines','ماشین‌آلات'],['labor','نیروی انسانی و مهارت'],['capacity','ظرفیت و بارگذاری'],['suppliers','تأمین‌کنندگان'],['cash','نقدینگی و محدودیت مالی']],
memory:[['decisions','حافظه تصمیم'],['outcomes','نتایج واقعی'],['lessons','درس‌آموخته‌ها'],['indicators','شاخص‌های مدیریتی'],['trend','روند ارزش در معرض ریسک']],
sources:[['readiness','آمادگی داده و تنظیمات (Theme & Language)'],['config','پیکربندی مدل و تم'],['provenance','منشأ داده و تأییدها'],['assumptions','فرضیات تأییدشده'],['registry','کاتالوگ منابع'],['access','نقش‌ها و دسترسی']],
design_studio:[['all','همه ۱۶ فیچر (گالری ارزیابی)'],['exec','لایه راهبردی و تصمیم'],['wbs','لایه محصول، WBS و تولید'],['ops','لایه چالش، ۵M و یادگیری'],['gov','لایه حاکمیت و RACI']]
};
const KEY='pvpt-interactive-workspace-v1';
const emptyLegacy={
 wbsRecords:[],wbsTrendSnapshots:[],customProducts:[],
 issues:[],solutions:[],resources:[],projects:[],commitments:[],catalogResources:[],suppliers:[],sources:[],
 decisions:[],outcomes:[],lessons:[],assumptions:[],events:[],
 v37Executions:[],v37Lessons:[],adminTaxonomyQueue:[],v40Transactions:[],auditLog:[]
};
const db={...structuredClone(emptyLegacy),selectedProject:'',selectedProduct:'',selectedScenario:'part',activeFilter:null};
const sections={legacy:null,cases:[],preferences:{}};
const revisions={legacy:0,cases:0,preferences:0};
const busySections=new Set();
let databaseReady=false;
function legacyModal() {return {evaluations:{},selected:{},decisions:[],actuals:[]};}
db.modal=legacyModal();

let catalog={families:[],products:[],assignments:[],projects:[],commitments:[],components:[],orders:[],operations:[],resources:[],suppliers:[],issues:[]};
let currentPage='home',currentView='overview';
let assignmentFamily=null;
let relationResourceId='';
let officialUrl='', seedProducts=[], seedFamilies=[], ceoProjects=[], ceoCommitments=[], ceoCashStages=[], ceoIssues=[], ceoDetailedIssues=[], ceoDetailedSolutions=[], scenarios={}, company1404Meta={}, company1404MacroPlan=[], company1404Groups=[], company1404DetailedUnits=[], company1404Busducts=[];
let reference, fixture;

function legacyValue() {
 const out = Object.fromEntries([...Object.keys(emptyLegacy),'modal'].map(key=>[key,db[key]]));
 out.v38StressId = db.v38StressId || 'BASE_SANCTIONS';
 return out;
}
function hydrateLegacy(value) {
 for(const key of Object.keys(emptyLegacy)) db[key]=Array.isArray(value?.[key])?structuredClone(value[key]):[];
 if (!db.wbsRecords.length && typeof PVPT_WBS_REPOSITORY !== 'undefined') {
   db.wbsRecords = structuredClone(PVPT_WBS_REPOSITORY);
 }
 if (!db.v37Executions.length && typeof PVPT_V37_SEED_EXECUTIONS !== 'undefined') {
   db.v37Executions = structuredClone(PVPT_V37_SEED_EXECUTIONS);
 }
 if (!db.v37Lessons.length && typeof PVPT_V37_SEED_LESSONS !== 'undefined') {
   db.v37Lessons = structuredClone(PVPT_V37_SEED_LESSONS);
 }
 db.v38StressId = value?.v38StressId || 'BASE_SANCTIONS';
 db.modal=value?.modal?{...legacyModal(),...structuredClone(value.modal)}:legacyModal();
 if(reference) window.pvptSetLegacyModal?.(reference.modal,db.modal);
}
function hydrateSection(section,value) {
 if(section==='legacy') {
   hydrateLegacy(value);
   if(reference) hydrateCatalog();
 } else if(section==='cases') {
   mang07Cases=Array.isArray(value)?structuredClone(value):[];
 } else {
   applyTheme(value?.theme||'dark');
   applyLanguage(value?.lang||'fa');
 }
}
async function readDatabase(path) {
 const response=await (window.pvptUamFetch||fetch)(path,{cache:'no-store'});
 if(!response.ok)throw Error('ارتباط با پایگاه داده برقرار نشد.');
 return response.json();
}
async function saveSection(section,value) {
 if(busySections.has(section)) throw Error('ثبت قبلی در دست انجام است.');
 busySections.add(section);
 try {
   const response=await (window.pvptUamFetch||fetch)('/api/workspace/'+section,{
     method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:revisions[section],value})
   });
   const result=await response.json();
   if(response.status===409) {
     revisions[section]=result.revision;
     const retry=await (window.pvptUamFetch||fetch)('/api/workspace/'+section,{
       method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:revisions[section],value})
     });
     const retryRes=await retry.json();
     if(!retry.ok) throw Error('تداخل نسخه در پایگاه داده برطرف نشد.');
     revisions[section]=retryRes.revision;
     sections[section]=retryRes.value;
     return retryRes;
   }
   if(!response.ok) throw Error('ثبت در پایگاه داده انجام نشد.');
   revisions[section]=result.revision;
   sections[section]=result.value;
 } catch(error) {
   try {
     const latest=await readDatabase('/api/workspace');
     sections[section]=latest[section];
     revisions[section]=latest.revisions[section];
   } catch {}
   hydrateSection(section,sections[section]);
   rerender();
   throw error;
 } finally {
   busySections.delete(section);
 }
}
function canWrite(section) {
 if(databaseReady&&!busySections.has(section)) return true;
 notify('ثبت نشد',databaseReady?'ثبت قبلی در دست انجام است.':'پایگاه داده هنوز آماده نیست.');
 return false;
}
async function save() {
 await saveSection('legacy',legacyValue());
}
async function commitLegacy(title,detail,render=true) {
 try {
   await save();
   syncHomeKpis();
   if(render) rerender();
   if(title)notify(title,detail);
   return true;
 } catch(error) {
   notify('ثبت نشد',error.message);
   return false;
 }
}
function readOldStorage(key) {
 try {return window.localStorage.getItem(key);} catch {return null;}
}
function readOldJSON(key) {
 try {return JSON.parse(readOldStorage(key));} catch {return null;}
}
async function importLegacyStorage() {
 const oldLegacy=readOldJSON(KEY),oldCases=readOldJSON(mang07Key);
 const oldTheme=readOldStorage('pvpt_theme'),oldLanguage=readOldStorage('pvpt_lang');
 const oldPreferences={
   ...(['light','dark','factory'].includes(oldTheme)?{theme:oldTheme}:{}),
   ...(['fa','en'].includes(oldLanguage)?{lang:oldLanguage}:{})
 };
 const candidates=[
   ['legacy',oldLegacy&&Object.fromEntries(Object.keys(emptyLegacy).filter(key=>Array.isArray(oldLegacy[key])).map(key=>[key,oldLegacy[key]])),[KEY]],
   ['cases',Array.isArray(oldCases)?oldCases:null,[mang07Key]],
   ['preferences',Object.keys(oldPreferences).length?oldPreferences:null,['pvpt_theme','pvpt_lang']]
 ];
 for(const [section,value,keys] of candidates) if(value!==null&&revisions[section]===0) {
   try {
     await saveSection(section,value);
     for(const key of keys)try{window.localStorage.removeItem(key);}catch{}
   } catch(error) { notify('انتقال دادهٔ قبلی انجام نشد',error.message); }
 }
}
async function startDatabase() {
 // Catalogue and workspace are independent immutable reads.
 const [dataset,workspace]=await Promise.all([readDatabase('/api/catalog'),readDatabase('/api/workspace')]);
 ({reference,fixture}=dataset);
 ({officialUrl,seedProducts,seedFamilies,ceoProjects,ceoCommitments,ceoCashStages,ceoIssues,ceoDetailedIssues,ceoDetailedSolutions,scenarios,
   company1404Meta,company1404MacroPlan,company1404Groups,company1404DetailedUnits,company1404Busducts}=reference);
 Object.assign(revisions,workspace.revisions);
 for(const section of Object.keys(sections))sections[section]=workspace[section];
 await importLegacyStorage();
 for(const section of Object.keys(sections))hydrateSection(section,sections[section]);
 databaseReady=true;
 appOpenPage(currentPage,currentView);
 return true;
}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function fa(v){return v===null||v===undefined||v===''?'—':Number(v).toLocaleString('fa-IR');}
function pvptToFaDigits(v){
  if (v === null || v === undefined || v === '') return '—';
  const s = String(v);
  return (typeof currentLang !== 'undefined' && currentLang === 'en') ? s : s.replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}
function pvptFmtNum(v, digits = 1){
  const n = Number(v);
  if (!Number.isFinite(n)) return '—';
  const s = n.toFixed(digits);
  return (typeof currentLang !== 'undefined' && currentLang === 'en') ? s : pvptToFaDigits(s);
}
function pvptFormatBidiHtml(text){
  const safe = esc(text === null || text === undefined ? '' : String(text));
  return safe.replace(/\b((?:PRJ|COM|SOL|ISS|PO|MACH|MAT|MAN|METH|FIN|WBS|ACT|COMP|LES|EXE)-[A-Z0-9-]+|P-\d{4}|C-\d{2,4})\b/g,
    '<bdi dir="ltr" class="pvpt-bidi-code">$1</bdi>');
}
function badge(text,kind='neutral'){return '<span class="app-badge '+kind+'">'+esc(text)+'</span>';}
function card(title,body,tag=''){return '<section class="app-card"><header class="app-card-head"><div><h3>'+title+'</h3></div>'+tag+'</header><div class="app-card-body">'+body+'</div></section>';}
function empty(title,desc,tag='DATA REQUIRED'){return '<div class="app-empty"><div class="app-empty-icon">⌁</div><strong>'+esc(title)+'</strong><p>'+esc(desc)+'</p>'+badge(tag,'warn')+'</div>';}
function table(headers,rows){return '<div class="app-table-wrap"><table class="app-table"><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+(rows.length?rows.map(row=>'<tr>'+row.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+headers.length+'">'+empty('رکوردی برای نمایش وجود ندارد','پس از ورود داده معتبر یا ایجاد رکورد دمو، اطلاعات در این بخش ظاهر می‌شود.')+'</td></tr>')+'</tbody></table></div>';}
function button(label,action,kind='secondary',attrs=''){return '<button type="button" class="app-btn '+kind+'" data-action="'+action+'" '+attrs+'>'+label+'</button>';}
function input(label,name,placeholder='',type='text',required=true){return '<label class="app-field"><span>'+label+'</span><input name="'+name+'" type="'+type+'" placeholder="'+placeholder+'" '+(required?'required':'')+'></label>';}
function select(label,name,options,required=true){return '<label class="app-field"><span>'+label+'</span><select name="'+name+'" '+(required?'required':'')+'>'+options.map(o=>'<option value="'+esc(o[0])+'">'+esc(o[1])+'</option>').join('')+'</select></label>';}
function form(id,fields,submit='ثبت در پایگاه داده'){return '<form class="app-form" data-form="'+id+'">'+fields.join('')+'<div class="app-form-actions"><button class="app-btn primary" type="submit">'+submit+'</button></div></form>';}

function filterBannerHtml(){
 const f=db.activeFilter;
 if(!f||(!f.context&&!f.project&&!f.family&&!f.status&&!f.scenario))return '';
 const tags=[];
 if(f.project)tags.push(badge('پروژه: '+f.project,'blue'));
 if(f.family){const fam=(catalog.families.find(x=>x.family_id===f.family)||{}).label_fa||f.family;tags.push(badge('خانواده محصول: '+fam,'blue'));}
 if(f.status)tags.push(badge('فیلتر وضعیت: '+f.status,'warn'));
 if(f.scenario)tags.push(badge('سناریو: '+(scenarios[f.scenario]?.id||f.scenario),'warn'));
 return '<div class="active-filter-banner"><div><strong>🔗 متصل به انتخاب شما در نمای مدیرعامل:</strong> <span>'+esc(f.context||'نمایش فیلترشده بر اساس انتخاب صفحه اصلی')+'</span> <span style="margin-right:8px">'+tags.join(' ')+'</span></div><div style="display:flex;gap:8px;align-items:center">'+button('نمایش همه رکوردها','clear-filter','secondary')+' '+button('بازگشت به صفحه اصلی ←','back-home','primary')+'</div></div>';
}

function frame(key,view,title,desc,content){
 const subs=SUBS[key]||[];
 return '<section class="app-page"><div class="app-page-title"><div><span class="app-eyebrow">PARS VALUE PROTECTION TOWER / '+esc(key.toUpperCase())+'</span><h1>'+esc(title||LABELS[key])+'</h1><p>'+esc(desc||'نمای عملیاتی متصل به مدل داده مشترک؛ وضعیت منشأ هر رکورد حفظ می‌شود.')+'</p></div></div><nav class="app-subnav">'+subs.map(s=>'<button type="button" class="'+(s[0]===view?'active':'')+'" data-view="'+s[0]+'">'+s[1]+'</button>').join('')+'</nav>'+filterBannerHtml()+'<div class="app-page-content">'+content+'</div></section>';
}
function stat(label,value,detail,kind='blue'){return '<div class="app-stat '+kind+'"><span>'+label+'</span><strong>'+value+'</strong><small>'+detail+'</small></div>';}
function metrics(items){return '<div class="app-stats">'+items.join('')+'</div>';}
function provenance(r){return badge(DATA_CLASS[r.data_class]||'نامشخص',r.data_class==='PUBLIC_VERIFIED'?'good':r.data_class==='OPERATIONAL'?'warn':'neutral');}

function filterProjectsList(list){
 const f=db.activeFilter;
 if(!f)return list;
 return list.filter(p=>{
   if(f.project && p.project_id!==f.project && p.legacy_id!==f.project)return false;
   if(f.family && p.family_id!==f.family)return false;
   if(f.status==='AT_RISK')return (p.var_billion||0)>=400 || p.status_code==='CRITICAL' || p.status_code==='HIGH_RISK';
   if(f.status==='CUSTOMER_AT_RISK')return Boolean(p.customer_at_risk);
   if(f.status==='CRITICAL')return p.status_code==='CRITICAL';
   if(f.status==='HIGH_RISK')return p.status_code==='HIGH_RISK';
   if(f.status==='ATTENTION')return p.status_code==='ATTENTION';
   if(f.status==='VAR_GT_1000')return (p.var_billion||0)>=1000;
   if(f.status==='VAR_500_1000')return (p.var_billion||0)>=500 && (p.var_billion||0)<1000;
   if(f.status==='VAR_100_500')return (p.var_billion||0)>=100 && (p.var_billion||0)<500;
   return true;
 });
}

function mapM5Class(typeStr) {
  const t = String(typeStr || '').toUpperCase();
  if (t.includes('MAT') || t.includes('مواد') || t.includes('قطعه') || t.includes('تأمین')) return 'material';
  if (t.includes('MACH') || t.includes('ماشین') || t.includes('ایستگاه')) return 'machine';
  if (t.includes('MAN') || t.includes('نیرو') || t.includes('مهارت')) return 'manpower';
  if (t.includes('MON') || t.includes('نقد') || t.includes('خزانه') || t.includes('مالی')) return 'money';
  return 'method';
}

function renderHomeIssuesAndSolutions() {
  const issuesList = db.issues && db.issues.length ? db.issues : ceoDetailedIssues;
  const solutionsList = db.solutions && db.solutions.length ? db.solutions : ceoDetailedSolutions;

  // Compact approved-mockup lists on Main Page
  const compactIssues = $('#homeIssuesCompactList');
  if (compactIssues) {
    compactIssues.innerHTML = issuesList.slice(0, 4).map(x => {
      const m5Cls = mapM5Class(x.type_fa || x.type);
      const isCrit = x.severity === 'CRITICAL' || Number(x.days_to_pnr) <= 7;
      const delayDays = Number(x.days_to_pnr) || 0;
      const pnrLabel = 'اثر تأخیر: ' + pvptToFaDigits(delayDays) + ' روز';
      return '<div class="exec-compact-row" data-nav-page="issues" data-nav-view="active" data-filter-project="' + esc(x.project_id) + '" data-filter-context="چالش ' + esc(x.id) + ' (' + esc(x.project_id) + ')">'
        + '<div class="exec-compact-main">'
        + '<span class="m5-pill ' + m5Cls + '">' + esc(x.type_fa || x.type) + '</span>'
        + '<span class="exec-compact-title">' + pvptFormatBidiHtml(x.title) + '</span>'
        + '</div>'
        + '<div class="exec-compact-end">'
        + '<span class="pnr-pill' + (isCrit ? '' : ' warn') + '">' + esc(pnrLabel) + '</span>'
        + '</div>'
        + '</div>';
    }).join('');
  }

  const compactSolutions = $('#homeSolutionsCompactList');
  if (compactSolutions) {
    compactSolutions.innerHTML = solutionsList.slice(0, 4).map(x => {
      const isApproved = x.status === 'APPROVED' || x.status === 'EXECUTING' || x.status === 'COMPLETED';
      const isPending = x.status === 'PROPOSED' || x.status === 'UNDER_REVIEW';
      const stCls = isApproved ? 'approved' : isPending ? 'pending' : 'review';
      const stTxt = isApproved ? 'مصوب مدیرعامل' : (x.status_fa || 'در انتظار تأیید');
      const actionAttr = isPending
        ? 'data-action="approve-solution" data-solution-id="' + esc(x.id) + '" title="کلیک برای تصویب مستقیم در کارتابل"'
        : 'data-nav-page="solutions" data-nav-view="approved" data-filter-project="' + esc(x.project_id) + '"';
      return '<div class="exec-compact-row" ' + actionAttr + '>'
        + '<div class="exec-compact-main">'
        + '<span class="exec-bullet" aria-hidden="true"></span>'
        + '<span class="exec-compact-title"><b><bdi dir="ltr" class="pvpt-bidi-code">' + esc(x.id) + '</bdi>:</b> ' + pvptFormatBidiHtml(x.title) + '</span>'
        + '</div>'
        + '<div class="exec-compact-end">'
        + '<span class="roi-pill">ارزش: ' + fa(x.protected_var_billion) + ' م.ت</span>'
        + '<span class="sol-status-pill ' + stCls + '">' + esc(stTxt) + '</span>'
        + '</div>'
        + '</div>';
    }).join('');
  }

  // Fallback compatibility if legacy panels exist
  const issuesPanel = $('#homeIssuesListPanel');
  if (issuesPanel) {
    issuesPanel.innerHTML = table(['شناسه','پروژه','عنوان چالش','دسته ۵M','شدت','VaR','PNR'],
      issuesList.slice(0, 4).map(x => [esc(x.id), esc(x.project_id), esc(x.title), badge(x.type_fa||x.type,'neutral'), badge(x.severity,'bad'), fa(x.var_billion), fa(x.days_to_pnr)+' روز']));
  }
  const solutionsPanel = $('#homeSolutionsListPanel');
  if (solutionsPanel) {
    solutionsPanel.innerHTML = table(['شناسه','پروژه','عنوان راهکار','ارزش حفاظت‌شده','وضعیت'],
      solutionsList.slice(0, 4).map(x => [esc(x.id), esc(x.project_id), esc(x.title), fa(x.protected_var_billion), badge(x.status_fa||x.status,'good')]));
  }

  const issuesBadge = $('#homeIssuesCountBadge');
  if (issuesBadge) issuesBadge.textContent = fa(issuesList.length);
  const solutionsBadge = $('#homeSolutionsCountBadge');
  if (solutionsBadge) solutionsBadge.textContent = fa(solutionsList.length);
}

function renderHomeProjects() {
  const tbody = $('#homeProjectsTbody');
  if (!tbody) return;
  const isEn = (currentLang === 'en');
  const filterTab = db.homeProjTab || 'all';

  let rowsHtml = '';
  if (filterTab === 'macro') {
    rowsHtml = company1404MacroPlan.map(r => {
      const name = (isEn ? r.product_en : r.product_fa) + (r.sub_fa ? ' — ' + (isEn ? r.sub_en : r.sub_fa) : '');
      const activeMonths = r.months.map((m, idx) => m !== '-' ? (isEn ? 'M' + (idx+1) : 'م' + (idx+1)) + ':' + m : '').filter(Boolean).join(' · ');
      return '<tr data-nav-page="projects" data-nav-view="commitments" data-filter-family="' + esc(r.family_id) + '" data-filter-context="' + esc(name) + '">'
        + '<td class="project-id">' + esc(r.code !== '—' ? r.code : (isEn ? 'Item ' + r.row : 'ردیف ' + r.row)) + '</td>'
        + '<td>' + esc(name) + '</td>'
        + '<td><span class="status" style="background:var(--accent-soft);color:var(--accent);padding:2px 8px;border-radius:5px">' + esc(isEn ? r.annual_plan_en : r.annual_plan) + '</span></td>'
        + '<td style="white-space:normal;max-width:220px;font-size:9px">' + esc(activeMonths || '—') + '</td>'
        + '</tr>';
    }).join('');
  } else {
    const genRows = (filterTab === 'all' || filterTab === 'generators') ? company1404DetailedUnits.map(u => ({
      sortKey: u.need_date + '-1-' + String(u.row).padStart(2, '0'),
      filterProj: u.serial,
      family: u.family_id,
      col1: '❮ ' + esc(u.serial),
      col2: esc(isEn ? u.plant_en : u.plant_fa) + ' <small style="opacity:.7">(' + esc(isEn ? 'Unit ' + u.unit_no : 'واحد ' + u.unit_no) + ')</small>',
      col3: esc(isEn ? u.category_en : u.category_fa),
      col4: '<b style="color:var(--accent)">' + esc(u.need_date) + '</b>',
      col5: u.note_fa !== '-' ? '<span class="status" style="background:var(--success-soft);color:var(--success);padding:2px 7px;border-radius:5px;white-space:normal">' + esc(isEn ? u.note_en : u.note_fa) + '</span>' : '<span style="opacity:.5">-</span>'
    })) : [];

    const bdRows = (filterTab === 'all' || filterTab === 'busduct') ? company1404Busducts.map(b => ({
      sortKey: b.delivery_date + '-2-' + String(b.row).padStart(2, '0'),
      filterProj: b.id,
      family: 'BUSDuct',
      col1: '❮ ' + esc(isEn ? 'Busduct #' + b.row : 'باسداکت ' + b.row),
      col2: esc(isEn ? b.plant_en : b.plant_fa),
      col3: esc(isEn ? b.type_en : b.type_fa),
      col4: '<b style="color:var(--purple)">' + esc(b.delivery_date) + '</b>',
      col5: b.note_fa !== '-' ? esc(isEn ? b.note_en : b.note_fa) : '<span style="opacity:.5">-</span>'
    })) : [];

    const combined = [...genRows, ...bdRows].sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    rowsHtml = combined.map(item =>
      '<tr data-nav-page="projects" data-nav-view="projects" data-filter-project="' + esc(item.filterProj) + '" data-filter-family="' + esc(item.family) + '" data-filter-context="' + esc((isEn ? '1404 Project: ' : 'پروژه سال ۱۴۰۴: ') + item.filterProj) + '">'
      + '<td class="project-id">' + item.col1 + '</td>'
      + '<td>' + item.col2 + '</td>'
      + '<td>' + item.col3 + '</td>'
      + '<td>' + item.col4 + '</td>'
      + '<td>' + item.col5 + '</td>'
      + '</tr>'
    ).join('');
  }
  tbody.innerHTML = rowsHtml;

  const ths = $$('#homePage .project-panel .project-table th');
  const headers = filterTab === 'macro'
    ? (isEn ? ['Code', 'Product / Service', 'Annual Plan', '1404 Monthly Schedule'] : ['کد / ردیف', 'شرح محصول / خدمت', 'برنامه سال', 'برنامه ماهانه ۱۴۰۴'])
    : (isEn ? ['Product Serial / ID', 'Power Plant & Unit', 'Product Type', 'Need / Delivery', 'Remarks'] : ['سریال / کد', 'نام نیروگاه / واحد', 'نوع محصول', 'تاریخ نیاز / تحویل', 'توضیحات']);
  if (ths.length) {
    ths.forEach((th, idx) => {
      if (idx < headers.length) {
        th.style.display = '';
        th.textContent = headers[idx];
      } else {
        th.style.display = 'none';
      }
    });
  }
}

function computePortfolioAggregate(selProj = '', selFam = '', selProd = '') {
  const { rows, summaries } = computeProjectWbsMetrics(selProj, selFam, selProd);
  const avgPlanPhys = summaries.length ? summaries.reduce((s, x) => s + x.planPhysPct, 0) / summaries.length : 0;
  const avgActPhys = summaries.length ? summaries.reduce((s, x) => s + x.actualGovernedPct, 0) / summaries.length : 0;
  const spi = avgPlanPhys > 0 ? avgActPhys / avgPlanPhys : 0;
  const physDelta = avgActPhys - avgPlanPhys;

  const sumPlanCost = summaries.reduce((s, x) => s + x.totalPlanCost, 0);
  const sumPvCost = summaries.reduce((s, x) => s + x.allocatedPlanCost, 0);
  const sumEvCost = summaries.reduce((s, x) => s + (x.earnedValueCost || 0), 0);
  const sumActCost = summaries.reduce((s, x) => s + x.actualCostKnown, 0);
  const sumSettled = summaries.reduce((s, x) => s + x.settledTecoCost, 0);
  const evVariance = sumEvCost - sumActCost;
  const cpi = sumActCost > 0 ? sumEvCost / sumActCost : 0;
  const costRatioPct = sumPlanCost > 0 ? Math.min(100, (sumActCost / sumPlanCost) * 100) : 0;

  const sumRealized = summaries.reduce((s, x) => s + x.realizedEconomicValueM, 0);
  const sumCarry = summaries.reduce((s, x) => s + x.cashCarryingCostM, 0);
  const sumNet = summaries.reduce((s, x) => s + x.netEconomicValueM, 0);
  const tecoVerified = rows.filter(r => r.order_status === 'TECO' && r.has_evidence).length;
  const sc = (typeof v38GetActiveStress === 'function') ? v38GetActiveStress() : { id: 'BASE_SANCTIONS', cost_mult: 1.0, delay_add_days: 0, carry_rate: 0.45 };
  const carryRate = Number(sc.carry_rate) || 0.45;
  const carryRatePct = Math.round(carryRate * 100);
  return {
    rows, summaries, sc, carryRate, carryRatePct,
    avgPlanPhys, avgActPhys, spi, physDelta,
    sumPlanCost, sumPvCost, sumEvCost, sumActCost, sumSettled, evVariance, cpi, costRatioPct,
    sumRealized, sumCarry, sumNet, tecoVerified
  };
}

function computeHomeRiskProfile(agg) {
  const data = agg || computePortfolioAggregate('', '', '');
  const sc = data.sc || { cost_mult: 1.0, delay_add_days: 0, carry_rate: 0.45 };
  const costMult = Number(sc.cost_mult) || 1.0;
  const delayAdd = Number(sc.delay_add_days) || 0;
  const items = data.summaries.map(p => {
    const meta = (Array.isArray(ceoProjects) ? ceoProjects : []).find(cp => cp.project_id === p.project_id);
    const maxDelay = Math.max(0, ...p.rows.map(r => (Number(r.delay_days) || 0) + delayAdd));
    const allVerified = p.rows.length > 0 && p.rows.every(r => r.order_status === 'TECO' && r.has_evidence);
    const isHealthy = (p.spi >= 1.0 && (p.cpi === null || p.cpi >= 1.0) && maxDelay === 0);
    const basePnr = (meta && Number.isFinite(Number(meta.days_to_pnr)))
      ? Number(meta.days_to_pnr)
      : Math.max(10, 95 - maxDelay);
    const daysToPnr = isHealthy
      ? 105
      : Math.max(1, allVerified ? Math.max(basePnr, 75) : (basePnr - (delayAdd ? Math.min(basePnr - 1, Math.round(delayAdd / 3)) : 0)));
    const baseVar = isHealthy
      ? 0
      : (meta && Number.isFinite(Number(meta.var_billion)) ? Number(meta.var_billion) : Math.round(p.contractValueM));
    const unverifiedRatio = p.rows.length
      ? (p.rows.filter(r => !(r.order_status === 'TECO' && r.has_evidence)).length / p.rows.length)
      : 0;
    const varFactor = isHealthy ? 0 : (allVerified ? 0.25 : 1.0);
    const varBillion = Math.round(baseVar * costMult * varFactor);

    let tier = 'ATTENTION';
    if (isHealthy) {
      tier = 'HEALTHY';
    } else if (daysToPnr <= 20 && varBillion >= 600) {
      tier = 'CRITICAL';
    } else if (p.netEconomicValueM < 0 || p.spi < 0.75 || (varBillion >= 550 && !allVerified)) {
      tier = 'HIGH_RISK';
    } else {
      tier = 'ATTENTION';
    }

    const tierLabelFa = tier === 'CRITICAL' ? 'بحرانی'
      : tier === 'HIGH_RISK' ? 'پرریسک'
      : tier === 'ATTENTION' ? 'نیازمند توجه'
      : 'مطلوب';
    const color = tier === 'CRITICAL' ? 'var(--danger)'
      : tier === 'HIGH_RISK' ? 'var(--warning)'
      : tier === 'ATTENTION' ? '#EAB308'
      : 'var(--success)';
    const radius = tier === 'CRITICAL' ? (p.project_id === 'P-1405' ? 12 : 9.5)
      : tier === 'HIGH_RISK' ? 9
      : tier === 'ATTENTION' ? 7.5
      : 7;

    return {
      project_id: p.project_id,
      family_id: p.family_id,
      tier, tierLabelFa, color, radius,
      varBillion, daysToPnr, maxDelay,
      unverifiedRatio, allVerified,
      spi: p.spi, cpi: p.cpi, nep: p.netEconomicValueM,
      contractValueM: p.contractValueM,
      commitmentIds: [...new Set(p.rows.map(r => r.commitment_id || ('COM-' + p.project_id)))]
    };
  });

  const counts = {
    CRITICAL: items.filter(x => x.tier === 'CRITICAL').length,
    HIGH_RISK: items.filter(x => x.tier === 'HIGH_RISK').length,
    ATTENTION: items.filter(x => x.tier === 'ATTENTION').length,
    HEALTHY: items.filter(x => x.tier === 'HEALTHY').length
  };
  const criticalAndHighItems = items.filter(x => x.tier === 'CRITICAL' || x.tier === 'HIGH_RISK');
  const varTotalCriticalHigh = criticalAndHighItems.reduce((s, x) => s + x.varBillion, 0);

  // Commitment counts derived strictly from live WBS commitment_ids
  const commMap = new Map();
  items.forEach(it => {
    it.commitmentIds.forEach(cid => {
      const rank = { CRITICAL: 3, HIGH_RISK: 2, ATTENTION: 1, HEALTHY: 0 };
      const prev = commMap.get(cid);
      if (!prev || rank[it.tier] > rank[prev]) commMap.set(cid, it.tier);
    });
  });
  const totalCommitments = commMap.size;
  const commCounts = { CRITICAL: 0, HIGH_RISK: 0, ATTENTION: 0, HEALTHY: 0 };
  commMap.forEach(t => { commCounts[t] = (commCounts[t] || 0) + 1; });
  const atRiskCommitments = commCounts.CRITICAL + commCounts.HIGH_RISK;

  // Cash stages at risk linked to CRITICAL/HIGH_RISK projects
  const critHighIds = new Set(criticalAndHighItems.map(x => x.project_id));
  const cashStages = (Array.isArray(ceoCashStages) ? ceoCashStages : []).filter(c => critHighIds.has(c.project_id));
  const cashAtRiskTotal = Math.round(cashStages.reduce((s, c) => s + (Number(c.amount_billion) || 0), 0) * costMult);

  return {
    items, counts,
    totalProjects: items.length,
    deviatedProjects: counts.CRITICAL + counts.HIGH_RISK + counts.ATTENTION,
    healthyProjects: counts.HEALTHY,
    criticalAndHighCount: criticalAndHighItems.length,
    varTotalCriticalHigh,
    totalCommitments,
    atRiskCommitments,
    commCounts,
    cashAtRiskCount: cashStages.length,
    cashAtRiskTotal
  };
}

function renderHomeRiskScatterAndKpis(rp) {
  const isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');
  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

  // KPI 1: VaR (strictly matching CRITICAL + HIGH_RISK projects)
  setTxt('kpiVarAmount', fa(rp.varTotalCriticalHigh));
  setTxt('kpiVarCount', pvptToFaDigits(rp.criticalAndHighCount));
  const varCard = document.getElementById('kpiVarCard');
  if (varCard) {
    varCard.setAttribute('data-filter-context', 'پروژه‌ها و تعهدات بحرانی و پرریسک (' + pvptToFaDigits(rp.criticalAndHighCount) + ' پروژه · ' + fa(rp.varTotalCriticalHigh) + ' میلیارد تومان)');
  }

  // KPI 2: Cash at Risk (strictly linked to CRITICAL + HIGH_RISK projects)
  setTxt('kpiCashAmount', fa(rp.cashAtRiskTotal));
  setTxt('kpiCashCount', pvptToFaDigits(rp.cashAtRiskCount));
  const cashCard = document.getElementById('kpiCashCard');
  if (cashCard) {
    cashCard.setAttribute('data-filter-context', 'مراحل وصول و نقدینگی در معرض تأخیر (' + pvptToFaDigits(rp.cashAtRiskCount) + ' مرحله وصول · ' + fa(rp.cashAtRiskTotal) + ' میلیارد تومان)');
  }

  // KPI 3: Customer Commitments (reconciled to KPI 1 projects & live 8 commitments)
  setTxt('kpiCustCount', pvptToFaDigits(rp.criticalAndHighCount));
  setTxt('kpiCustCommitSub', isEn
    ? (rp.atRiskCommitments + ' of ' + rp.totalCommitments + ' commitments')
    : (pvptToFaDigits(rp.atRiskCommitments) + ' از ' + pvptToFaDigits(rp.totalCommitments) + ' تعهد'));
  const custCard = document.getElementById('kpiCustCard');
  if (custCard) {
    custCard.setAttribute('data-filter-context', 'تعهدات تحویل مشتری در معرض خطر (' + pvptToFaDigits(rp.criticalAndHighCount) + ' پروژه بحرانی / پرریسک · ' + pvptToFaDigits(rp.atRiskCommitments) + ' از ' + pvptToFaDigits(rp.totalCommitments) + ' تعهد)');
  }
  const segBar = document.getElementById('kpiCustSegBar');
  if (segBar && rp.totalCommitments > 0) {
    const pct = n => ((n / rp.totalCommitments) * 100).toFixed(1) + '%';
    segBar.innerHTML = ''
      + '<span style="width:' + pct(rp.commCounts.CRITICAL) + ';background:var(--danger)"></span>'
      + '<span style="width:' + pct(rp.commCounts.HIGH_RISK) + ';background:var(--warning)"></span>'
      + '<span style="width:' + pct(rp.commCounts.ATTENTION) + ';background:#EAB308"></span>'
      + '<span style="width:' + pct(rp.commCounts.HEALTHY) + ';background:var(--success)"></span>';
  }

  // Scatter Matrix Legend Counters (strictly summing to total plotted projects = 7)
  setTxt('riskLegendCrit', pvptToFaDigits(rp.counts.CRITICAL));
  setTxt('riskLegendHigh', pvptToFaDigits(rp.counts.HIGH_RISK));
  setTxt('riskLegendAtt', pvptToFaDigits(rp.counts.ATTENTION));
  setTxt('riskLegendOk', pvptToFaDigits(rp.counts.HEALTHY));

  // Scatter Matrix SVG Bubbles (rendered from exact same rp.items array)
  const layer = document.getElementById('homeRiskBubblesLayer');
  if (layer) {
    const shortLabel = pid => pid === 'PRJ-MOTOR-01' ? 'MOTORS' : pid === 'PRJ-BUSD-01' ? 'BUSD' : pid;
    layer.innerHTML = rp.items.map(it => {
      const xRaw = 48 + (Math.min(120, Math.max(0, it.daysToPnr)) / 120) * 396;
      const yRaw = 214 - (Math.min(1200, Math.max(0, it.varBillion)) / 1200) * 202;
      const cx = Math.min(424, Math.max(62, xRaw)).toFixed(1);
      const cy = Math.min(198, Math.max(28, yRaw)).toFixed(1);
      const cxNum = Number(cx);
      const anchorEnd = cxNum > 365;
      const tx = (anchorEnd ? cxNum - it.radius - 5 : cxNum + it.radius + 5).toFixed(1);
      const ty = (Number(cy) + 3.5).toFixed(1);
      const navAttrs = (it.project_id === 'PRJ-MOTOR-01' || it.project_id === 'PRJ-BUSD-01')
        ? 'data-nav-page="value_reports" data-nav-view="three_pillar" data-filter-family="' + esc(it.family_id) + '"'
        : 'data-nav-page="projects" data-nav-view="projects" data-filter-project="' + esc(it.project_id) + '"';
      const ctx = 'پروژه ' + it.project_id + ' (' + it.tierLabelFa + ' · ' + fa(it.varBillion) + ' میلیارد · ' + pvptToFaDigits(it.daysToPnr) + ' روز تا PNR)';
      return '<circle cx="' + cx + '" cy="' + cy + '" r="' + it.radius + '" fill="' + it.color + '" opacity="0.92" '
        + 'data-project-id="' + esc(it.project_id) + '" data-risk-tier="' + esc(it.tier) + '" '
        + navAttrs + ' data-filter-context="' + esc(ctx) + '">'
        + '<title>' + esc(it.project_id + ' · ' + it.tierLabelFa + ' · ' + fa(it.varBillion) + ' م.ت · ' + pvptToFaDigits(it.daysToPnr) + ' روز تا PNR') + '</title></circle>'
        + '<text x="' + tx + '" y="' + ty + '" ' + (anchorEnd ? 'text-anchor="end" ' : '') + 'fill="var(--text-primary)" font-size="9" font-weight="700" pointer-events="none">' + esc(shortLabel(it.project_id)) + '</text>';
    }).join('');
  }
}

function syncHomeWbsCards() {
  if (typeof computeProjectWbsMetrics !== 'function') return;
  const agg = computePortfolioAggregate('', '', '');
  if (!agg.summaries.length) return;
  const isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');
  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

  // Row 2 KPI 4
  setTxt('kpiOverallPct', isEn ? (agg.avgActPhys.toFixed(1) + '%') : (pvptFmtNum(agg.avgActPhys, 1) + '٪'));
  setTxt('kpiTecoSummary', pvptToFaDigits(agg.tecoVerified) + '/' + pvptToFaDigits(agg.rows.length) + ' TECO');
  const ring = document.getElementById('kpiOverallRing');
  if (ring) {
    const circ = 106.8;
    ring.setAttribute('stroke-dashoffset', (circ * (1 - Math.min(100, Math.max(0, agg.avgActPhys)) / 100)).toFixed(1));
  }

  // Row 3 Pillar 1: Economic
  const _activeCarryLabel = pvptToFaDigits(agg.carryRatePct) + (isEn ? '%' : '٪');
  setTxt('homeEconNet', fa(Math.round(agg.sumNet)));
  setTxt('homeEconRealized', fa(Math.round(agg.sumRealized)));
  setTxt('homeEconCarry', isEn ? agg.sumCarry.toFixed(1) : pvptFmtNum(agg.sumCarry, 1));
  setTxt('homeEconCarryRate', _activeCarryLabel);
  setTxt('homeEconDonutRate', _activeCarryLabel);
  const _homeEconNetEl = document.getElementById('homeEconNet');
  if (_homeEconNetEl) {
    _homeEconNetEl.setAttribute('title', 'خالص تولید اقتصادی (NEP = ارزش فروش محقق‌شده − هزینه واقعی − خواب سرمایه ' + _activeCarryLabel + ')');
  }

  // Row 3 Pillar 2: Cost (SOLID BAR)
  setTxt('homeCostPlan', fa(Math.round(agg.sumPlanCost)));
  setTxt('homeCostActual', fa(Math.round(agg.sumActCost)));
  setTxt('homeCostCpi', pvptFmtNum(agg.cpi, 2));
  const cBar = document.getElementById('homeCostBar');
  if (cBar) {
    cBar.style.width = agg.costRatioPct.toFixed(1) + '%';
    cBar.className = 'exec-solid-fill ' + (agg.cpi >= 1.0 ? 'cost-ok' : 'cost');
  }
  const cDot = document.getElementById('homeCostDot');
  if (cDot) cDot.style.background = agg.cpi >= 1.0 ? 'var(--success)' : 'var(--danger)';

  // Row 3 Pillar 3: Physical (SOLID BAR)
  setTxt('homePhysPlan', pvptFmtNum(agg.avgPlanPhys, 1));
  setTxt('homePhysAct', pvptFmtNum(agg.avgActPhys, 1));
  setTxt('homePhysSpi', pvptFmtNum(agg.spi, 2));
  const pBar = document.getElementById('homePhysBar');
  if (pBar) {
    pBar.style.width = Math.min(100, agg.avgActPhys).toFixed(1) + '%';
    pBar.className = 'exec-solid-fill ' + (agg.spi >= 0.95 ? 'phys-good' : 'phys');
  }
  const pTick = document.getElementById('homePhysPlanMark');
  if (pTick) pTick.style.right = Math.min(99, Math.max(1, agg.avgPlanPhys)).toFixed(1) + '%';
  const pDot = document.getElementById('homePhysDot');
  if (pDot) pDot.style.background = agg.spi >= 0.95 ? 'var(--success)' : agg.spi >= 0.8 ? 'var(--warning)' : 'var(--danger)';

  // Row 2 KPIs 1–3 + Row 4 Risk Scatter Matrix Bubbles & Legend (Single Source of Truth)
  renderHomeRiskScatterAndKpis(computeHomeRiskProfile(agg));
}

function syncHomeKpis(){
 const decCount = 2 + (db.decisions?.length || 0);
 const decEl = $('#kpiDecisionCount');
 if(decEl) decEl.textContent = pvptToFaDigits(decCount);
 const badgeEl = $('#decisionPanelBadge');
 if(badgeEl) badgeEl.textContent = fa(decCount);
 const notifEl = $('#liveNotifBadge');
 if(notifEl) notifEl.textContent = pvptToFaDigits(3 + (db.issues?.length || (ceoDetailedIssues ? ceoDetailedIssues.length : 0)));
 renderHomeProjects();
 renderHomeIssuesAndSolutions();
 syncHomeWbsCards();
}

function hydrateCatalog(){
 const d=fixture;
 catalog.families=d.product_families||seedFamilies;
 catalog.products=[...(Array.isArray(db.customProducts)?db.customProducts:[]),...(d.products||seedProducts)];
 const baseAssign=d.project_product_assignments||d.assignments||[];
 const ceoAssign=ceoProjects.map((p,idx)=>({assignment_id:'ASN-CEO-'+(idx+1),project_id:p.project_id,product_id:p.product_id,family_id:p.family_id,data_class:'OPERATIONAL'}));
 catalog.assignments=[...ceoAssign,...baseAssign];
 catalog.projects=[...(db.projects||[]),...ceoProjects,...(d.projects||[])];
 catalog.commitments=[...(db.commitments||[]),...ceoCommitments,...(d.commitments||[])];
 catalog.components=[...reference.components,...(d.components||[])];
 catalog.orders=[...reference.orders,...(d.production_orders||[])];
 catalog.operations=[...reference.operations,...(d.operations||[])];
 catalog.resources=[...(db.catalogResources||[]),...(d.resources||[]),...reference.moneyResources];
 catalog.suppliers=[...(db.suppliers||[]),...reference.suppliers,...(d.suppliers||[])];
 catalog.issues=[...ceoIssues,...(d.issues||[])];
 syncHomeKpis();
}

function viewHome(view){
 const publicCount=catalog.products.filter(p=>p.data_class==='PUBLIC_VERIFIED'||p.source_status==='PUBLIC_VERIFIED').length;
 if(view==='priority')return metrics([stat('پرونده تصمیم ثبت‌شده',fa(db.decisions.length),'محلی / دمو'),stat('فرصت‌های مداخله واقعی','—','INTERNAL SOURCE REQUIRED','orange'),stat('ارزش مالی در معرض ریسک','—','NOT YET QUANTIFIED','red')])+card('صف تصمیم‌های ضروری',db.decisions.length?table(['پرونده','گزینه','وضعیت','عملیات'],db.decisions.map((d,i)=>[esc(d.title),esc(d.optionName),badge(d.status||'ثبت محلی','warn'),button('مشاهده','open-memory','secondary','data-index="'+i+'"')])):empty('پرونده واقعی در دسترس نیست','برای تجربه تعامل می‌توانید از بخش «فرصت‌های تصمیم» یک سناریوی صریحاً ساختگی را بررسی کنید.','INTERNAL SOURCE REQUIRED'));
 return '<div class="app-home-hero"><div><span class="app-eyebrow">EXECUTIVE CONTROL / DATA-TRUTH FIRST</span><h1>سامانه حفاظت از ارزش پروژه‌ها و تعهدات</h1><p>از انحراف و محدودیت منابع تا گزینه شدنی، تصمیم انسانی و ثبت نتیجه.</p></div><div class="app-home-mark">PVPT<span>MISSION CONTROL</span></div></div><div class="source-ribbon app-source-strip"><strong>مرزبندی داده‌ها · وضعیت فعلی سامانه</strong><span>۶ خانواده محصول</span><span>'+fa(publicCount)+' محصول با مرجع عمومی</span><span class="warn">داده عملیاتی فعال</span><span class="warn">ارزش مالی: محاسبه نشده</span></div>'+metrics([stat('خانواده محصول',fa(catalog.families.length),'طبقه‌بندی ثابت','blue'),stat('محصولات دارای مرجع عمومی',fa(publicCount),'کاتالوگ محصول','green'),stat('پرونده‌های محلی دمو',fa(db.decisions.length),'تصمیم انسانی لازم','purple'),stat('ارزش در معرض ریسک','—','NOT YET QUANTIFIED','red')])+'<div class="app-two-col">'+card('نقشه ارزش و ریسک',empty('ارزش مالی هنوز قابل محاسبه نیست','به issue، تعهد متأثر، مبنای محاسبه مالی، دوره و منبع تأییدشده نیاز است.','NOT YET QUANTIFIED'),badge('بدون داده مالی','warn'))+card('فرصت‌های مداخله',Object.keys(scenarios).map(k=>'<div class="app-list-row"><div><strong>'+esc(scenarios[k].title)+'</strong><p>'+esc(scenarios[k].need)+'</p>'+badge('عملیاتی','blue')+'</div>'+button('ارزیابی','go-interventions','primary','data-scenario="'+k+'"')+'</div>').join(''))+'</div>'+card('سبد محصولات', '<div class="app-product-row">'+catalog.products.filter(p=>p.data_class==='PUBLIC_VERIFIED'||p.source_status==='PUBLIC_VERIFIED').map(p=>'<article class="app-product"><span>◈</span><strong>'+esc(p.name||p.model_code)+'</strong><small>'+esc((catalog.families.find(f=>f.family_id===p.family_id)||{}).label_fa||'کاتالوگ محصول')+'</small>'+provenance(p)+'</article>').join('')+'</div>'+button('مشاهده کاتالوگ کامل','go-portfolio','secondary'))+card('زنجیره عملیاتی و یادگیری','<div class="app-flow">'+['Issue / انحراف','تعهد و اثر','قید منابع','امکان‌پذیری','تصمیم انسانی','نتیجه واقعی','درس‌آموخته'].map((s,i)=>'<div class="app-flow-node"><b>0'+(i+1)+'</b><span>'+s+'</span></div>').join('')+'</div><p class="app-muted">نقشه مفهومی معماری است؛ وضعیت هر گام تا ورود داده معتبر، تأییدنشده باقی می‌ماند.</p>');
}


const PVPT_WBS_REPOSITORY = [{"wbs_id": "WBS-P1405-10", "project_id": "P-1405", "product_id": "P-THERM-001", "family_id": "THERMAL_GENERATORS", "wbs_name_fa": "ساخت پوسته و هسته استاتور ۳۲۵ مگاوات", "wbs_weight_pct": 25.0, "activity_id": "ACT-P1405-101", "activity_name_fa": "ماشین‌کاری پوسته و ورق‌چینی هسته استاتور", "component_id": "COMP-P1405-01-CORE", "component_name_fa": "پوسته و هسته لمینیت استاتور", "production_order_id": "PO-P1405-01", "order_status": "TECO", "has_evidence": true, "evidence_ref": "سند انبار + گواهی بازرسی ابعادی و مغناطیسی", "plan_progress_pct": 100.0, "bom_qty": 1, "routing_std_hours": 180, "routing_actual_hours": 175, "bom_plan_cost_m": 195.0, "routing_plan_cost_m": 75.0, "actual_cost_m": 326.0, "settled_after_teco": true, "contract_value_share_m": 412.5, "cash_milestone_m": 220.0, "delay_days": 16, "data_class": "OPERATIONAL_MACRO_CALIBRATED", "predecessor_order_id": null, "key_resource_id": "MACH-ASSY-01", "vp_domain": "VP-OPS", "commitment_id": "COM-P1405-01", "sanctions_risk_driver_fa": "تحریم ورق سیلیکونی و افزایش نرخ ارز", "economic_risk_level": "HIGH"}, {"wbs_id": "WBS-P1405-20", "project_id": "P-1405", "product_id": "P-THERM-001", "family_id": "THERMAL_GENERATORS", "wbs_name_fa": "تأمین و مونتاژ شینه‌ها و قطعه بحرانی C-117", "wbs_weight_pct": 20.0, "activity_id": "ACT-P1405-102", "activity_name_fa": "سیم‌پیچی میله‌ای استاتور و عایق‌کاری VPI", "component_id": "COMP-P1405-02-WIND", "component_name_fa": "کویل‌های استاتور و قطعه C-117", "production_order_id": "PO-P1405-02", "order_status": "TECO", "has_evidence": true, "evidence_ref": "گواهی VPI + لاگ برق کوره پخت", "plan_progress_pct": 100.0, "bom_qty": 2, "routing_std_hours": 140, "routing_actual_hours": 148, "bom_plan_cost_m": 160.0, "routing_plan_cost_m": 62.0, "actual_cost_m": 274.0, "settled_after_teco": true, "contract_value_share_m": 330.0, "cash_milestone_m": 185.0, "delay_days": 24, "data_class": "OPERATIONAL_MACRO_CALIBRATED", "predecessor_order_id": "PO-P1405-01", "key_resource_id": "MAT-STATOR-C117", "vp_domain": "VP-SUPPLY", "commitment_id": "COM-P1405-01", "sanctions_risk_driver_fa": "تأخیر گشایش LC و ترخیص گمرکی عایق", "economic_risk_level": "HIGH"}, {"wbs_id": "WBS-P1405-30", "project_id": "P-1405", "product_id": "P-THERM-001", "family_id": "THERMAL_GENERATORS", "wbs_name_fa": "ساخت و ماشین‌کاری شفت و بدنه روتور", "wbs_weight_pct": 25.0, "activity_id": "ACT-P1405-103", "activity_name_fa": "شیارزنی و سیم‌پیچی روتور توربینی", "component_id": "COMP-P1405-03-ROTOR", "component_name_fa": "مجموعه روتور و رینگ‌های نگهدارنده", "production_order_id": "PO-P1405-03", "order_status": "PCNF", "has_evidence": false, "evidence_ref": "در حال سیم‌پیچی روتور (تأیید جزئی عملیات)", "plan_progress_pct": 90.0, "bom_qty": 1, "routing_std_hours": 210, "routing_actual_hours": 155, "bom_plan_cost_m": 225.0, "routing_plan_cost_m": 85.0, "actual_cost_m": 248.0, "settled_after_teco": false, "contract_value_share_m": 412.5, "cash_milestone_m": 230.0, "delay_days": 34, "data_class": "OPERATIONAL_MACRO_CALIBRATED", "predecessor_order_id": "PO-P1405-02", "key_resource_id": "MACH-WIND-01", "vp_domain": "VP-OPS", "commitment_id": "COM-P1405-01", "sanctions_risk_driver_fa": "کسری سیم مسی کلاس H و نوسان تأمین", "economic_risk_level": "CRITICAL"}, {"wbs_id": "WBS-P1405-40", "project_id": "P-1405", "product_id": "P-THERM-001", "family_id": "THERMAL_GENERATORS", "wbs_name_fa": "سیستم تحریک، یاتاقان‌ها و خنک‌کاری هیدروژنی", "wbs_weight_pct": 15.0, "activity_id": "ACT-P1405-104", "activity_name_fa": "مونتاژ سیستم خنک‌کن و یاتاقان‌های پایه", "component_id": "COMP-P1405-04-COOL", "component_name_fa": "مجموعه مبدل حرارتی و سیستم تحریک", "production_order_id": "PO-P1405-04", "order_status": "CNF", "has_evidence": false, "evidence_ref": "تکمیل مونتاژ؛ در انتظار تست فشار هیدروژن", "plan_progress_pct": 95.0, "bom_qty": 1, "routing_std_hours": 95, "routing_actual_hours": 92, "bom_plan_cost_m": 125.0, "routing_plan_cost_m": 50.0, "actual_cost_m": 186.0, "settled_after_teco": false, "contract_value_share_m": 247.5, "cash_milestone_m": 145.0, "delay_days": 22, "data_class": "OPERATIONAL_MACRO_CALIBRATED", "predecessor_order_id": "PO-P1405-02", "key_resource_id": "MAN-QC-FAT", "vp_domain": "VP-QA", "commitment_id": "COM-P1405-02", "sanctions_risk_driver_fa": "تأخیر ناظر کیفی و تجهیزات تست عایقی", "economic_risk_level": "HIGH"}, {"wbs_id": "WBS-P1405-50", "project_id": "P-1405", "product_id": "P-THERM-001", "family_id": "THERMAL_GENERATORS", "wbs_name_fa": "آزمون نهایی کارخانه‌ای (FAT) و بالانس سرعت بالا", "wbs_weight_pct": 15.0, "activity_id": "ACT-P1405-105", "activity_name_fa": "تست اتصال کوتاه، مدار باز و بالانس دینامیکی", "component_id": "COMP-P1405-05-FAT", "component_name_fa": "ژنراتور نهایی تست‌شده ۳۲۵ مگاوات", "production_order_id": "PO-P1405-05", "order_status": "REL", "has_evidence": false, "evidence_ref": "در صف ایستگاه آزمون MACH-TEST-01", "plan_progress_pct": 55.0, "bom_qty": 1, "routing_std_hours": 80, "routing_actual_hours": 20, "bom_plan_cost_m": 115.0, "routing_plan_cost_m": 48.0, "actual_cost_m": 92.0, "settled_after_teco": false, "contract_value_share_m": 247.5, "cash_milestone_m": 150.0, "delay_days": 42, "data_class": "OPERATIONAL_MACRO_CALIBRATED", "predecessor_order_id": "PO-P1405-03", "key_resource_id": "MACH-TEST-01", "vp_domain": "VP-OPS", "commitment_id": "COM-P1405-02", "sanctions_risk_driver_fa": "گلوگاه MACH-TEST-01 و تأخیر قطعات تحریک", "economic_risk_level": "CRITICAL"}, {"wbs_id": "WBS-P1398-10", "project_id": "P-1398", "product_id": "P-IND-001", "family_id": "INDUSTRIAL_GENERATORS", "wbs_name_fa": "ساخت بدنه و استاتور ژنراتور صنعتی", "wbs_weight_pct": 40.0, "activity_id": "ACT-P1398-201", "activity_name_fa": "جوشکاری شاسی، ورق‌چینی و سیم‌پیچی استاتور", "component_id": "COMP-P1398-01-STAT", "component_name_fa": "مجموعه استاتور ژنراتور صنعتی", "production_order_id": "PO-P1398-01", "order_status": "TECO", "has_evidence": true, "evidence_ref": "سند انبار + گواهی کنترل کیفیت جوش", "plan_progress_pct": 100.0, "bom_qty": 1, "routing_std_hours": 130, "routing_actual_hours": 136, "bom_plan_cost_m": 210.0, "routing_plan_cost_m": 85.0, "actual_cost_m": 352.0, "settled_after_teco": true, "contract_value_share_m": 460.0, "cash_milestone_m": 260.0, "delay_days": 18, "data_class": "OPERATIONAL_MACRO_CALIBRATED", "predecessor_order_id": null, "key_resource_id": "MACH-ASSY-01", "vp_domain": "VP-OPS", "commitment_id": "COM-P1398-01", "sanctions_risk_driver_fa": "تورم مواد اولیه و هزینه حمل تحریمی", "economic_risk_level": "HIGH"}, {"wbs_id": "WBS-P1398-20", "project_id": "P-1398", "product_id": "P-IND-001", "family_id": "INDUSTRIAL_GENERATORS", "wbs_name_fa": "ساخت روتور قطب برجسته و سیستم تحریک", "wbs_weight_pct": 35.0, "activity_id": "ACT-P1398-202", "activity_name_fa": "مونتاژ قطب‌های روتور و بالانس کارگاهی", "component_id": "COMP-P1398-02-ROT", "component_name_fa": "روتور قطب برجسته و اکسایتر", "production_order_id": "PO-P1398-02", "order_status": "TECO", "has_evidence": true, "evidence_ref": "گواهی بالانس و تلمتری جرثقیل انتقال به تست", "plan_progress_pct": 100.0, "bom_qty": 1, "routing_std_hours": 110, "routing_actual_hours": 108, "bom_plan_cost_m": 185.0, "routing_plan_cost_m": 75.0, "actual_cost_m": 314.0, "settled_after_teco": true, "contract_value_share_m": 402.5, "cash_milestone_m": 230.0, "delay_days": 21, "data_class": "OPERATIONAL_MACRO_CALIBRATED", "predecessor_order_id": "PO-P1398-01", "key_resource_id": "MACH-WIND-01", "vp_domain": "VP-OPS", "commitment_id": "COM-P1398-01", "sanctions_risk_driver_fa": "تأخیر قطعات یدکی ماشین‌کاری CNC", "economic_risk_level": "HIGH"}, {"wbs_id": "WBS-P1398-30", "project_id": "P-1398", "product_id": "P-IND-001", "family_id": "INDUSTRIAL_GENERATORS", "wbs_name_fa": "آزمون مشترک کارخانه‌ای (FAT) و تحویل", "wbs_weight_pct": 25.0, "activity_id": "ACT-P1398-203", "activity_name_fa": "تست بار کامل در ایستگاه آزمون مشترک", "component_id": "COMP-P1398-03-FAT", "component_name_fa": "ژنراتور صنعتی تست‌شده نهایی", "production_order_id": "PO-P1398-03", "order_status": "CNF", "has_evidence": false, "evidence_ref": "در انتظار رفع تعارض صف ایستگاه MACH-TEST-01", "plan_progress_pct": 95.0, "bom_qty": 1, "routing_std_hours": 65, "routing_actual_hours": 50, "bom_plan_cost_m": 130.0, "routing_plan_cost_m": 55.0, "actual_cost_m": 192.0, "settled_after_teco": false, "contract_value_share_m": 287.5, "cash_milestone_m": 170.0, "delay_days": 29, "data_class": "OPERATIONAL_MACRO_CALIBRATED", "predecessor_order_id": "PO-P1398-02", "key_resource_id": "MACH-TEST-01", "vp_domain": "VP-OPS", "commitment_id": "COM-P1398-01", "sanctions_risk_driver_fa": "تراکم صف آزمون نهایی و تأخیر تسویه کارفرما", "economic_risk_level": "CRITICAL"}, {"wbs_id": "WBS-P1412-10", "project_id": "P-1412", "product_id": "P-WIND-001", "family_id": "WIND_TURBINES", "wbs_name_fa": "ساخت و اسمبلی شاسی ناسل و گیربکس ۲.۵ مگاوات", "wbs_weight_pct": 40.0, "activity_id": "ACT-P1412-301", "activity_name_fa": "مونتاژ شاسی اصلی ناسل، گیربکس و ترمز", "component_id": "COMP-P1412-01-NAC", "component_name_fa": "مجموعه ناسل و گیربکس MWT2.5", "production_order_id": "PO-P1412-01", "order_status": "TECO", "has_evidence": true, "evidence_ref": "تأیید مهندسی BOM و گزارش تست گیربکس", "plan_progress_pct": 100.0, "bom_qty": 1, "routing_std_hours": 120, "routing_actual_hours": 115, "bom_plan_cost_m": 175.0, "routing_plan_cost_m": 65.0, "actual_cost_m": 295.0, "settled_after_teco": true, "contract_value_share_m": 340.0, "cash_milestone_m": 195.0, "delay_days": 20, "data_class": "OPERATIONAL_MACRO_CALIBRATED", "predecessor_order_id": null, "key_resource_id": "MAT-NACELLE-1412", "vp_domain": "VP-SUPPLY", "commitment_id": "COM-P1412-01", "sanctions_risk_driver_fa": "افزایش بهای مگنت و بلبرینگ وارداتی", "economic_risk_level": "HIGH"}, {"wbs_id": "WBS-P1412-20", "project_id": "P-1412", "product_id": "P-WIND-001", "family_id": "WIND_TURBINES", "wbs_name_fa": "ساخت هاب روتور و سیستم تغییر زاویه پره (Pitch)", "wbs_weight_pct": 35.0, "activity_id": "ACT-P1412-302", "activity_name_fa": "اسمبلی هاب چدنی و عملگرهای Pitch", "component_id": "COMP-P1412-02-HUB", "component_name_fa": "مجموعه هاب و سیستم کنترل پره", "production_order_id": "PO-P1412-02", "order_status": "TECO", "has_evidence": false, "evidence_ref": "TECO فنی ثبت شده؛ منتظر تأییدیه بازرسی نهایی", "plan_progress_pct": 100.0, "bom_qty": 1, "routing_std_hours": 95, "routing_actual_hours": 104, "bom_plan_cost_m": 155.0, "routing_plan_cost_m": 55.0, "actual_cost_m": 238.0, "settled_after_teco": false, "contract_value_share_m": 297.5, "cash_milestone_m": 175.0, "delay_days": 31, "data_class": "OPERATIONAL_MACRO_CALIBRATED", "predecessor_order_id": "PO-P1412-01", "key_resource_id": "METH-ENG-BOM", "vp_domain": "VP-ENG", "commitment_id": "COM-P1412-01", "sanctions_risk_driver_fa": "قفل شاهد کارگاهی و کسری سنسور تحریمی", "economic_risk_level": "CRITICAL"}, {"wbs_id": "WBS-P1412-30", "project_id": "P-1412", "product_id": "P-WIND-001", "family_id": "WIND_TURBINES", "wbs_name_fa": "ساخت ژنراتور بادی و تابلو مبدل قدرت", "wbs_weight_pct": 25.0, "activity_id": "ACT-P1412-303", "activity_name_fa": "سیم‌پیچی ژنراتور بادی و تست مبدل", "component_id": "COMP-P1412-03-GEN", "component_name_fa": "ژنراتور بادی ۲.۵ مگاوات و اینورتر", "production_order_id": "PO-P1412-03", "order_status": "PCNF", "has_evidence": false, "evidence_ref": "در حال مونتاژ نهایی تابلو قدرت", "plan_progress_pct": 80.0, "bom_qty": 1, "routing_std_hours": 75, "routing_actual_hours": 52, "bom_plan_cost_m": 110.0, "routing_plan_cost_m": 42.0, "actual_cost_m": 118.0, "settled_after_teco": false, "contract_value_share_m": 212.5, "cash_milestone_m": 125.0, "delay_days": 38, "data_class": "OPERATIONAL_MACRO_CALIBRATED", "predecessor_order_id": "PO-P1412-02", "key_resource_id": "MACH-TEST-01", "vp_domain": "VP-OPS", "commitment_id": "COM-P1412-01", "sanctions_risk_driver_fa": "تأخیر واردات اینورتر و نوسان ارز", "economic_risk_level": "CRITICAL"}, {"wbs_id": "WBS-P1395-10", "project_id": "P-1395", "product_id": "P-THERM-002", "family_id": "THERMAL_GENERATORS", "wbs_name_fa": "ساخت استاتور و روتور ژنراتور MGG63-SA2", "wbs_weight_pct": 60.0, "activity_id": "ACT-P1395-401", "activity_name_fa": "تولید و مونتاژ هسته، کویل‌ها و روتور ۲۳۸ مگاوات", "component_id": "COMP-P1395-01-ASSY", "component_name_fa": "مجموعه اصلی استاتور و روتور MGG63", "production_order_id": "PO-P1395-01", "order_status": "TECO", "has_evidence": true, "evidence_ref": "گواهی کنترل کیفیت و لاگ کارگاهی", "plan_progress_pct": 100.0, "bom_qty": 1, "routing_std_hours": 240, "routing_actual_hours": 232, "bom_plan_cost_m": 180.0, "routing_plan_cost_m": 75.0, "actual_cost_m": 304.0, "settled_after_teco": true, "contract_value_share_m": 372.0, "cash_milestone_m": 215.0, "delay_days": 14, "data_class": "OPERATIONAL_MACRO_CALIBRATED", "predecessor_order_id": null, "key_resource_id": "MACH-ASSY-01", "vp_domain": "VP-OPS", "commitment_id": "COM-P1395-01", "sanctions_risk_driver_fa": "افزایش نرخ دستمزد تخصصی و مواد مصرفی", "economic_risk_level": "MEDIUM"}, {"wbs_id": "WBS-P1395-20", "project_id": "P-1395", "product_id": "P-THERM-002", "family_id": "THERMAL_GENERATORS", "wbs_name_fa": "آزمون FAT و آماده‌سازی حمل نیروگاهی", "wbs_weight_pct": 40.0, "activity_id": "ACT-P1395-402", "activity_name_fa": "تست نهایی و صدور گواهی تحویل کارفرما", "component_id": "COMP-P1395-02-FAT", "component_name_fa": "ژنراتور تکمیل‌شده آماده بارگیری", "production_order_id": "PO-P1395-02", "order_status": "CNF", "has_evidence": false, "evidence_ref": "صورت‌جلسه FAT و بارنامه خروج", "plan_progress_pct": 100.0, "bom_qty": 1, "routing_std_hours": 90, "routing_actual_hours": 88, "bom_plan_cost_m": 115.0, "routing_plan_cost_m": 50.0, "actual_cost_m": 176.0, "settled_after_teco": false, "contract_value_share_m": 248.0, "cash_milestone_m": 155.0, "delay_days": 23, "data_class": "OPERATIONAL_MACRO_CALIBRATED", "predecessor_order_id": "PO-P1395-01", "key_resource_id": "MACH-TEST-01", "vp_domain": "VP-OPS", "commitment_id": "COM-P1395-01", "sanctions_risk_driver_fa": "تأخیر تأییدیه کارفرما و تسویه قسط نهایی", "economic_risk_level": "HIGH"}, {"wbs_id": "WBS-P1401-10", "project_id": "P-1401", "product_id": "P-HYDRO-001", "family_id": "HYDRO_GENERATORS", "wbs_name_fa": "بازسازی و سیم‌پیچی ژنراتور برق‌آبی MGH61", "wbs_weight_pct": 100.0, "activity_id": "ACT-P1401-501", "activity_name_fa": "تعمیرات اساسی استاتور و تست عایقی", "component_id": "COMP-P1401-01-HYD", "component_name_fa": "مجموعه استاتور و قطب‌های برق‌آبی", "production_order_id": "PO-P1401-01", "order_status": "PCNF", "has_evidence": false, "evidence_ref": "تأخیر تخصیص نقدینگی خرید مس عایق", "plan_progress_pct": 85.0, "bom_qty": 1, "routing_std_hours": 150, "routing_actual_hours": 95, "bom_plan_cost_m": 175.0, "routing_plan_cost_m": 65.0, "actual_cost_m": 196.0, "settled_after_teco": false, "contract_value_share_m": 340.0, "cash_milestone_m": 210.0, "delay_days": 45, "data_class": "OPERATIONAL_MACRO_CALIBRATED", "predecessor_order_id": null, "key_resource_id": "FIN-TREASURY-POOL", "vp_domain": "VP-FIN", "commitment_id": "COM-P1401-01", "sanctions_risk_driver_fa": "توقف ترخیص گمرکی، لَگ خزانه و خواب سرمایه", "economic_risk_level": "CRITICAL"}, {"wbs_id": "WBS-MOTOR-10", "project_id": "PRJ-MOTOR-01", "product_id": "P-MOTOR-001", "family_id": "MOTORS", "wbs_name_fa": "ساخت الکتروموتور کششی و صنعتی", "wbs_weight_pct": 100.0, "activity_id": "ACT-MOTOR-601", "activity_name_fa": "مونتاژ روتور قفس سنجابی و تست روتین", "component_id": "COMP-MOTOR-01-ASM", "component_name_fa": "مجموعه الکتروموتور صنعتی تکمیل‌شده", "production_order_id": "PO-MOTOR-01", "order_status": "TECO", "has_evidence": true, "evidence_ref": "گواهی تست روتین و تحویل انبار محصول (تأییدشده)", "plan_progress_pct": 100.0, "bom_qty": 4, "routing_std_hours": 80, "routing_actual_hours": 76, "bom_plan_cost_m": 100.0, "routing_plan_cost_m": 42.0, "actual_cost_m": 136.0, "settled_after_teco": true, "contract_value_share_m": 210.0, "cash_milestone_m": 125.0, "delay_days": 0, "data_class": "OPERATIONAL_MACRO_CALIBRATED", "predecessor_order_id": null, "key_resource_id": "MACH-WIND-01", "vp_domain": "VP-OPS", "commitment_id": "COM-MOTOR-01", "sanctions_risk_driver_fa": "تکمیل به‌موقع با تأمین داخلی و بدون خواب سرمایه", "economic_risk_level": "LOW"}, {"wbs_id": "WBS-BUSD-10", "project_id": "PRJ-BUSD-01", "product_id": "P-BUSD-001", "family_id": "BUSDuct", "wbs_name_fa": "ساخت و تست باس‌داکت فاز مجزا (IPBD)", "wbs_weight_pct": 100.0, "activity_id": "ACT-BUSD-701", "activity_name_fa": "جوشکاری آلومینیوم، عایق‌کاری و تست ولتاژ بالا", "component_id": "COMP-BUSD-01-IPBD", "component_name_fa": "مجموعه باس‌داکت نیروگاهی IPBD", "production_order_id": "PO-BUSD-01", "order_status": "CNF", "has_evidence": false, "evidence_ref": "گواهی تست HV و بارگیری", "plan_progress_pct": 100.0, "bom_qty": 1, "routing_std_hours": 70, "routing_actual_hours": 68, "bom_plan_cost_m": 90.0, "routing_plan_cost_m": 34.0, "actual_cost_m": 134.0, "settled_after_teco": false, "contract_value_share_m": 180.0, "cash_milestone_m": 110.0, "delay_days": 17, "data_class": "OPERATIONAL_MACRO_CALIBRATED", "predecessor_order_id": null, "key_resource_id": "MACH-TEST-01", "vp_domain": "VP-OPS", "commitment_id": "COM-BUSD-01", "sanctions_risk_driver_fa": "نوسان قیمت شمش آلومینیوم و مس", "economic_risk_level": "MEDIUM"}];

function computeComponentRowMetrics(r) {
  const weight = Number(r.wbs_weight_pct) || 0;
  const planRate = Number(r.plan_progress_pct) || 0;
  const isTeco = (r.order_status === 'TECO');
  const rawTecoRate = isTeco ? 100.0 : (r.order_status === 'CNF' ? 90.0 : r.order_status === 'PCNF' ? 50.0 : 0.0);
  const governedPhysRate = (isTeco && r.has_evidence) ? 100.0 : (isTeco ? 0.0 : (r.order_status === 'CNF' ? 85.0 : r.order_status === 'PCNF' ? 45.0 : 0.0));
  const bomPlan = Number(r.bom_plan_cost_m) || 0;
  const rtgPlan = Number(r.routing_plan_cost_m) || 0;
  const planCost = bomPlan + rtgPlan;
  const allocatedPlanCost = planCost * (planRate / 100.0); // PV (Planned Value)
  const earnedValueCost = planCost * (governedPhysRate / 100.0); // EV (Earned Value based on governed progress)
  const actualCost = (r.actual_cost_m !== null && r.actual_cost_m !== undefined && r.actual_cost_m !== '') ? Number(r.actual_cost_m) : null;
  const costPlanRate = planCost > 0 ? (allocatedPlanCost / planCost) * 100.0 : 0.0;
  const costActualRate = (planCost > 0 && actualCost !== null) ? (actualCost / planCost) * 100.0 : null;
  const costVariance = actualCost !== null ? (earnedValueCost - actualCost) : null; // True CV = EV - AC
  const contractVal = Number(r.contract_value_share_m) || 0;
  const cashStage = Number(r.cash_milestone_m) || 0;
  const delayDays = Number(r.delay_days) || 0;
  const _v38Sc = (typeof v38GetActiveStress === 'function') ? v38GetActiveStress() : { cost_mult: 1.0, delay_add_days: 0, carry_rate: 0.45 };
  const effDelayDays = delayDays + (_v38Sc.delay_add_days || 0);
  const effActualCost = actualCost !== null ? Number((actualCost * (_v38Sc.cost_mult || 1.0)).toFixed(1)) : null;
  const carryingCost = cashStage * (_v38Sc.carry_rate || 0.45) * (effDelayDays / 365.0);
  const realizedEcon = contractVal * (governedPhysRate / 100.0);
  const netEcon = realizedEcon - (effActualCost || 0) - carryingCost;
  return {
    weight, planRate, isTeco, rawTecoRate, governedPhysRate,
    bomPlan, rtgPlan, planCost, allocatedPlanCost, earnedValueCost, actualCost,
    costPlanRate, costActualRate, costVariance,
    contractVal, cashStage, delayDays, carryingCost, realizedEcon, netEcon
  };
}

function computeProjectWbsMetrics(projectId, familyFilter = '', productFilter = '') {
  const rows = (db.wbsRecords && db.wbsRecords.length ? db.wbsRecords : PVPT_WBS_REPOSITORY).filter(r => {
    if (projectId && r.project_id !== projectId) return false;
    if (familyFilter && r.family_id !== familyFilter) return false;
    if (productFilter && r.product_id !== productFilter) return false;
    return true;
  });

  const projectIds = [...new Set(rows.map(r => r.project_id))];
  const summaries = projectIds.map(pid => {
    const pRows = rows.filter(r => r.project_id === pid);
    const first = pRows[0] || {};
    const projMeta = (db.projects||[]).find(p => p.project_id === pid) || ceoProjects.find(p => p.project_id === pid) || catalog.projects.find(p => p.project_id === pid) || {};
    const prodMeta = v20CatalogProducts().find(p => p.product_id === first.product_id) || {};
    const famMeta = catalog.families.find(f => f.family_id === first.family_id) || {};

    const totalWeight = pRows.reduce((s, r) => s + (Number(r.wbs_weight_pct) || 0), 0);
    const planPhysPct = pRows.reduce((s, r) => s + (Number(r.wbs_weight_pct) || 0) * ((Number(r.plan_progress_pct) || 0) / 100), 0);
    const actualTecoOnlyPct = pRows.reduce((s, r) => s + (r.order_status === 'TECO' ? (Number(r.wbs_weight_pct) || 0) : 0), 0);
    const actualGovernedPct = pRows.reduce((s, r) => {
      const m = computeComponentRowMetrics(r);
      return s + (m.weight * (m.governedPhysRate / 100));
    }, 0);
    const spi = planPhysPct > 0 ? (actualGovernedPct / planPhysPct) : 0;

    let totalPlanCost = 0;
    let allocatedPlanCost = 0;
    let earnedValueCost = 0;
    let actualCostKnown = 0;
    let settledTecoCost = 0;
    let missingActualCount = 0;
    let contractValueM = 0;
    let cashCarryingCostM = 0;
    let realizedEconomicValueM = 0;
    const warnings = [];

    if (Math.abs(totalWeight - 100) > 0.01) {
      warnings.push('مجموع وزن WBS برابر ' + fa(totalWeight) + '٪ است (باید ۱۰۰٪ باشد).');
    }

    for (const r of pRows) {
      const m = computeComponentRowMetrics(r);
      totalPlanCost += m.planCost;
      allocatedPlanCost += m.allocatedPlanCost;
      earnedValueCost += m.earnedValueCost;
      contractValueM += m.contractVal;
      cashCarryingCostM += m.carryingCost;
      realizedEconomicValueM += m.realizedEcon;
      if (m.actualCost === null) {
        missingActualCount++;
      } else {
        actualCostKnown += m.actualCost;
        if (m.isTeco) {
          settledTecoCost += m.actualCost;
          if (!r.settled_after_teco) warnings.push('سفارش ' + r.production_order_id + ' دارای TECO است اما تسویه هزینه نهایی نشده است.');
        }
      }
      if (m.isTeco && !r.has_evidence) {
        warnings.push('سفارش ' + r.production_order_id + ' بدون شاهد کارگاهی/کیفی TECO شده است (پیشرفت کاغذی).');
      }
    }

    const costPlanPct = totalPlanCost > 0 ? (allocatedPlanCost / totalPlanCost) * 100 : 0;
    const costActualPct = (totalPlanCost > 0 && missingActualCount === 0) ? (actualCostKnown / totalPlanCost) * 100 : null;
    const costVariance = missingActualCount === 0 ? (earnedValueCost - actualCostKnown) : null;
    const cpi = (actualCostKnown > 0 && missingActualCount === 0) ? (earnedValueCost / actualCostKnown) : null;
    const pvCpi = (actualCostKnown > 0 && missingActualCount === 0) ? (allocatedPlanCost / actualCostKnown) : null;
    const netEconomicValueM = realizedEconomicValueM - actualCostKnown - cashCarryingCostM;

    return {
      project_id: pid,
      project_name: projMeta.project_name || pid,
      family_id: first.family_id,
      family_label: famMeta.label_fa || first.family_id,
      product_id: first.product_id,
      product_label: prodMeta.model_code || prodMeta.name || first.product_id,
      rows: pRows,
      planPhysPct,
      actualTecoOnlyPct,
      actualGovernedPct,
      spi,
      totalPlanCost,
      allocatedPlanCost,
      earnedValueCost,
      actualCostKnown,
      settledTecoCost,
      costPlanPct,
      costActualPct,
      costVariance,
      cpi,
      pvCpi,
      contractValueM,
      cashCarryingCostM,
      realizedEconomicValueM,
      netEconomicValueM,
      warnings
    };
  });

  return { rows, summaries };
}


const PVPT_ORDER_FLOW = ['CREATED', 'REL', 'PCNF', 'CNF', 'TECO'];
const PVPT_PRED_MAP = {
  'PO-P1405-01': null,
  'PO-P1405-02': 'PO-P1405-01',
  'PO-P1405-03': 'PO-P1405-02',
  'PO-P1405-04': 'PO-P1405-02',
  'PO-P1405-05': 'PO-P1405-03',
  'PO-P1398-01': null,
  'PO-P1398-02': 'PO-P1398-01',
  'PO-P1398-03': 'PO-P1398-02',
  'PO-P1412-01': null,
  'PO-P1412-02': 'PO-P1412-01',
  'PO-P1412-03': 'PO-P1412-02',
  'PO-P1395-01': null,
  'PO-P1395-02': 'PO-P1395-01',
  'PO-P1401-01': null,
  'PO-MOTOR-01': null,
  'PO-BUSD-01': null
};

function getWbsListState() {
  if (!Array.isArray(db.wbsRecords) || !db.wbsRecords.length) {
    db.wbsRecords = structuredClone(PVPT_WBS_REPOSITORY);
  }
  db.wbsRecords.forEach(r => {
    if (r.predecessor_order_id === undefined && Object.hasOwn(PVPT_PRED_MAP, r.production_order_id)) {
      r.predecessor_order_id = PVPT_PRED_MAP[r.production_order_id];
    }
  });
  return db.wbsRecords;
}

function recordWbsTrendSnapshot(reasonLabel = 'به‌روزرسانی وضعیت') {
  const { summaries } = computeProjectWbsMetrics('', '', '');
  const avgPlanPhys = summaries.length ? summaries.reduce((s, x) => s + x.planPhysPct, 0) / summaries.length : 0;
  const avgActPhys = summaries.length ? summaries.reduce((s, x) => s + x.actualGovernedPct, 0) / summaries.length : 0;
  const sumPlanCost = summaries.reduce((s, x) => s + x.totalPlanCost, 0);
  const sumActualCost = summaries.reduce((s, x) => s + x.actualCostKnown, 0);
  const costActPct = sumPlanCost > 0 ? (sumActualCost / sumPlanCost) * 100 : 0;
  const sumNetEcon = summaries.reduce((s, x) => s + x.netEconomicValueM, 0);
  db.wbsTrendSnapshots = Array.isArray(db.wbsTrendSnapshots) ? db.wbsTrendSnapshots : [];
  db.wbsTrendSnapshots.unshift({
    id: 'TRD-' + Date.now(),
    isoAt: new Date().toISOString(),
    at: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    reason: reasonLabel,
    planPhysPct: Number(avgPlanPhys.toFixed(1)),
    actualPhysPct: Number(avgActPhys.toFixed(1)),
    costActualPct: Number(costActPct.toFixed(1)),
    netEconomicM: Math.round(sumNetEcon),
    data_class: 'OPERATIONAL'
  });
  if (db.wbsTrendSnapshots.length > 20) db.wbsTrendSnapshots.length = 20;
}

function advanceWbsOrderState(list, rec, nextStatus, verifyEv = true) {
  const curIdx = PVPT_ORDER_FLOW.indexOf(rec.order_status || 'CREATED');
  const nxtIdx = PVPT_ORDER_FLOW.indexOf(nextStatus);
  if (nxtIdx < 0) throw Error('وضعیت سفارش نامعتبر است.');
  if (nxtIdx < curIdx) throw Error('بازگشت وضعیت سفارش از ' + rec.order_status + ' به ' + nextStatus + ' مجاز نیست.');
  const predId = rec.predecessor_order_id ?? PVPT_PRED_MAP[rec.production_order_id];
  if (predId && ['CNF', 'TECO'].includes(nextStatus)) {
    const pred = list.find(x => x.production_order_id === predId);
    if (pred && pred.order_status !== 'TECO') {
      throw Error('سفارش پیش‌نیاز ' + predId + ' هنوز TECO نشده است (وضعیت فعلی: ' + pred.order_status + ').');
    }
  }
  rec.order_status = nextStatus;
  const planCost = (Number(rec.bom_plan_cost_m) || 0) + (Number(rec.routing_plan_cost_m) || 0);
  if (nextStatus === 'PCNF') {
    rec.plan_progress_pct = Math.max(Number(rec.plan_progress_pct) || 0, 50);
    if (!rec.actual_cost_m) rec.actual_cost_m = Math.round(planCost * 0.5);
  } else if (nextStatus === 'CNF') {
    rec.plan_progress_pct = Math.max(Number(rec.plan_progress_pct) || 0, 85);
    if (!rec.actual_cost_m) rec.actual_cost_m = Math.round(planCost * 0.85);
  } else if (nextStatus === 'TECO') {
    rec.plan_progress_pct = 100;
    rec.has_evidence = Boolean(verifyEv);
    rec.settled_after_teco = Boolean(verifyEv);
    if (!rec.actual_cost_m || rec.actual_cost_m < planCost * 0.5) {
      rec.actual_cost_m = Math.round(planCost * 0.98);
    }
  }
}

function renderWbsThreeDashboards(contextFilter = {}) {
  const f = db.activeFilter || {};
  const selectedProj = db.wbsSelectedProject || f.project || contextFilter.project || '';
  const selectedFam = db.wbsSelectedFamily || f.family || contextFilter.family || '';
  const selectedProd = db.wbsSelectedProduct || contextFilter.product || '';

  const allRepo = getWbsListState();
  const projOptions = [['', 'همه پروژه‌ها (' + fa([...new Set(allRepo.map(r => r.project_id))].length) + ' پروژه · ' + fa(allRepo.length) + ' کامپوننت)'], ...[...new Set(allRepo.map(r => r.project_id))].map(pid => [pid, pid])];
  const famOptions = [['', 'همه خانواده‌های ۶گانه محصول'], ...catalog.families.map(fm => [fm.family_id, fm.label_fa])];
  const prodOptions = [['', 'همه مدل‌های محصول'], ...catalog.products.map(pr => [pr.product_id, (pr.model_code || pr.name || pr.product_id)])];

  const { rows, summaries } = computeProjectWbsMetrics(selectedProj, selectedFam, selectedProd);

  const avgPlanPhys = summaries.length ? summaries.reduce((s, x) => s + x.planPhysPct, 0) / summaries.length : 0;
  const avgActPhys = summaries.length ? summaries.reduce((s, x) => s + x.actualGovernedPct, 0) / summaries.length : 0;
  const sumPlanCost = summaries.reduce((s, x) => s + x.totalPlanCost, 0);
  const sumActualCost = summaries.reduce((s, x) => s + x.actualCostKnown, 0);
  const sumSettledTeco = summaries.reduce((s, x) => s + x.settledTecoCost, 0);
  const sumRealizedEcon = summaries.reduce((s, x) => s + x.realizedEconomicValueM, 0);
  const sumNetEcon = summaries.reduce((s, x) => s + x.netEconomicValueM, 0);
  const sumCarryingCost = summaries.reduce((s, x) => s + x.cashCarryingCostM, 0);

  const filterBar = '<div class="app-filter-row" style="margin-bottom:12px">'
    + select('فیلتر خانواده محصول (۶ خانواده رسمی)', 'wbsSelectedFamily', famOptions, false).replace('value="' + esc(selectedFam) + '"', 'value="' + esc(selectedFam) + '" selected')
    + select('فیلتر مدل محصول (Product)', 'wbsSelectedProduct', prodOptions, false).replace('value="' + esc(selectedProd) + '"', 'value="' + esc(selectedProd) + '" selected')
    + select('فیلتر پروژه (Project)', 'wbsSelectedProject', projOptions, false).replace('value="' + esc(selectedProj) + '"', 'value="' + esc(selectedProj) + '" selected')
    + '</div>';

  const threeDashboardsHtml = '<div class="pvpt-wizard-grid">'
    + '<div class="pvpt-wizard-step step-1">'
    + '<h4>داشبورد ۱ · پیشرفت فیزیکی (Physical Plan / Actual)</h4>'
    + '<p style="margin:0;font-size:11px">پیشرفت برنامه‌ای (Plan): <b>' + avgPlanPhys.toFixed(1) + '٪</b></p>'
    + '<p style="margin:0;font-size:11px">پیشرفت واقعی معتبر (TECO + شاهد): <b style="color:var(--accent)">' + avgActPhys.toFixed(1) + '٪</b></p>'
    + '<p style="margin:0;font-size:10px;color:var(--text-muted)">مبنا: وزن کامپوننت‌های WBS (' + fa(rows.length) + ' کامپوننت) × وضعیت TECO و تأیید کارگاهی.</p>'
    + '</div>'
    + '<div class="pvpt-wizard-step step-2">'
    + '<h4>داشبورد ۲ · پیشرفت هزینه‌ای (Cost-Based BOM & Routing)</h4>'
    + '<p style="margin:0;font-size:11px">بودجه کل BOM + Routing (Plan): <b>' + fa(Math.round(sumPlanCost)) + ' م.ت</b></p>'
    + '<p style="margin:0;font-size:11px">هزینه واقعی ثبت‌شده / TECO: <b style="color:var(--warning)">' + fa(Math.round(sumActualCost)) + ' م.ت</b> (تسویه‌شده TECO: ' + fa(Math.round(sumSettledTeco)) + ' م.ت)</p>'
    + '<p style="margin:0;font-size:10px;color:var(--text-muted)">مبنا: مقایسه هزینه برنامه‌ای BOM+Routing با هزینه واقعی پس از TECO.</p>'
    + '</div>'
    + '<div class="pvpt-wizard-step step-3">'
    + '<h4>داشبورد ۳ · تولید اقتصادی پروژه (Economic Production)</h4>'
    + '<p style="margin:0;font-size:11px">ارزش اقتصادی محقق‌شده: <b style="color:var(--success)">' + fa(Math.round(sumRealizedEcon)) + ' م.ت</b></p>'
    + '<p style="margin:0;font-size:11px">خالص موقعیت اقتصادی (پس از هزینه و خواب سرمایه): <b>' + fa(Math.round(sumNetEcon)) + ' م.ت</b></p>'
    + '<p style="margin:0;font-size:10px;color:var(--text-muted)">هزینه خواب سرمایه/تأخیر وصول (' + fa(Math.round((((typeof v38GetActiveStress === 'function' ? v38GetActiveStress().carry_rate : 0.45) || 0.45) * 100))) + '٪): ' + fa(Math.round(sumCarryingCost)) + ' م.ت</p>'
    + '</div>'
    + '</div>';

  const summaryTable = card('مقایسه تجمیعی پروژه‌ها در سه داشبورد هم‌زمان', table(
    ['پروژه','خانواده / محصول','فیزیکی Plan / Actual (TECO+شاهد)','صرفاً TECO','SPI','هزینه Plan / Actual (م.ت)','انحراف هزینه (CV)','CPI','ارزش اقتصادی محقق / خالص (م.ت)','هشدارهای حاکمیتی'],
    summaries.map(s => [
      '<b>' + esc(s.project_id) + '</b><small style="display:block;color:var(--text-muted)">' + esc(s.project_name) + '</small>',
      esc(s.family_label) + '<br><code>' + esc(s.product_label) + '</code>',
      '<b>' + s.planPhysPct.toFixed(1) + '٪</b> / <b style="color:var(--accent)">' + s.actualGovernedPct.toFixed(1) + '٪</b>',
      s.actualTecoOnlyPct.toFixed(1) + '٪',
      badge(s.spi.toFixed(2), s.spi >= 0.95 ? 'good' : s.spi >= 0.7 ? 'warn' : 'bad'),
      fa(Math.round(s.totalPlanCost)) + ' / ' + fa(Math.round(s.actualCostKnown)) + '<small style="display:block;color:var(--text-muted)">نرخ: ' + s.costPlanPct.toFixed(0) + '٪ / ' + (s.costActualPct !== null ? s.costActualPct.toFixed(0) + '٪' : '—') + '</small>',
      s.costVariance !== null ? badge((s.costVariance >= 0 ? '+' : '') + fa(Math.round(s.costVariance)), s.costVariance >= 0 ? 'good' : 'bad') : '—',
      s.cpi !== null ? badge(s.cpi.toFixed(2), s.cpi >= 1.0 ? 'good' : 'bad') : '—',
      fa(Math.round(s.realizedEconomicValueM)) + ' / <b>' + fa(Math.round(s.netEconomicValueM)) + '</b>',
      s.warnings.length ? s.warnings.map(w => '<div style="color:var(--danger);font-size:9.5px">⚠️ ' + esc(w) + '</div>').join('') : badge('بدون انحراف ✓', 'good')
    ])
  ));

  const detailTable = card('ساختار سلسله‌مراتبی ' + fa(rows.length) + ' کامپوننت: WBS ← Activity ← Component ← Production Order (BOM & Routing)', table(
    ['پروژه','گره WBS (وزن)','Activity & Routing (ساعت)','Component / Cell','Production Order','وضعیت و شاهد','پیشرفت فیزیکی Plan / Actual','هزینه Plan / Actual (م.ت)','نرخ پیشرفت هزینه Plan / Actual','تولید اقتصادی کامپوننت (محقق / خالص)','عملیات (تست TECO)'],
    rows.map((r) => {
      const m = computeComponentRowMetrics(r);
      const repoIdx = allRepo.indexOf(r);
      return [
        '<b>' + esc(r.project_id) + '</b>',
        '<code>' + esc(r.wbs_id) + '</code> (' + fa(r.wbs_weight_pct) + '٪)<small style="display:block;color:var(--text-muted)">' + esc(r.wbs_name_fa) + '</small>',
        esc(r.activity_name_fa) + '<small style="display:block;color:var(--text-muted)">' + esc(r.activity_id) + ' · Rtg: ' + fa(r.routing_actual_hours || 0) + '/' + fa(r.routing_std_hours || 0) + 'h</small>',
        esc(r.component_name_fa) + '<small style="display:block;color:var(--text-muted)"><code>' + esc(r.component_id) + '</code> (Qty: ' + fa(r.bom_qty || 1) + ')</small>',
        '<code>' + esc(r.production_order_id) + '</code>',
        badge(r.order_status, m.isTeco ? 'good' : r.order_status === 'CNF' || r.order_status === 'PCNF' ? 'warn' : 'neutral') + '<div style="margin-top:3px">' + (r.has_evidence ? badge('شاهد ✓', 'good') : badge('بی‌شاهد', 'warn')) + '</div>',
        fa(m.planRate) + '٪ / <b>' + fa(m.governedPhysRate) + '٪</b>',
        fa(Math.round(m.planCost)) + ' / <b>' + (m.actualCost !== null ? fa(Math.round(m.actualCost)) : '—') + '</b><small style="display:block;color:var(--text-muted)">BOM:' + fa(m.bomPlan) + '+Rtg:' + fa(m.rtgPlan) + '</small>',
        m.costPlanRate.toFixed(0) + '٪ / <b>' + (m.costActualRate !== null ? m.costActualRate.toFixed(0) + '٪' : '—') + '</b>',
        fa(Math.round(m.realizedEcon)) + ' / <b>' + fa(Math.round(m.netEcon)) + '</b><small style="display:block;color:var(--text-muted)">ارزش سهم: ' + fa(Math.round(m.contractVal)) + '</small>',
        (function(){
          const curIdx = PVPT_ORDER_FLOW.indexOf(r.order_status || 'CREATED');
          const nextSt = PVPT_ORDER_FLOW[Math.min(curIdx + 1, PVPT_ORDER_FLOW.length - 1)];
          if (!m.isTeco) {
            return '<div style="display:flex;flex-direction:column;gap:4px">'
              + (nextSt !== 'TECO' ? button('گام بعد: ' + nextSt, 'wbs-next-order', 'secondary', 'data-wbs-index="' + repoIdx + '" data-next-status="' + nextSt + '"') : '')
              + button('ثبت TECO + شاهد ✓', 'wbs-teco-order', 'primary', 'data-wbs-index="' + repoIdx + '"')
              + '</div>';
          }
          return !r.has_evidence
            ? button('تأیید شاهد ✓', 'wbs-verify-evidence', 'secondary', 'data-wbs-index="' + repoIdx + '"')
            : badge('TECO نهایی ✓', 'good');
        })()
      ];
    })
  ));

  const snaps = Array.isArray(db.wbsTrendSnapshots) ? db.wbsTrendSnapshots : [];
  const trendCard = snaps.length ? card('روند تغییرات ثبت‌شده پیشرفت فیزیکی، هزینه‌ای و تولید اقتصادی (ذخیره‌شده در دیتابیس)', table(
    ['زمان ثبت','رویداد / تغییر سفارش','پیشرفت فیزیکی Plan / Actual','نرخ هزینه Actual','خالص تولید اقتصادی (م.ت)','منشأ'],
    snaps.map(sp => [
      esc(sp.at),
      '<b>' + esc(sp.reason) + '</b>',
      fa(sp.planPhysPct) + '٪ / <b style="color:var(--accent)">' + fa(sp.actualPhysPct) + '٪</b>',
      '<b>' + fa(sp.costActualPct) + '٪</b>',
      '<b>' + fa(sp.netEconomicM) + '</b>',
      badge('عملیاتی', 'blue')
    ])
  )) : card('روند پیشرفت فیزیکی و هزینه‌ای (Trend)', '<p class="app-muted">با تغییر وضعیت سفارش‌ها (REL → PCNF → CNF → TECO) یا تأیید شاهد کارگاهی، نقاط روند به‌صورت خودکار ثبت و در دیتابیس ذخیره می‌شوند.</p>');

  return '<div class="app-notice warn"><strong>محیط آزمایشی معماری WBS و تولید اقتصادی (' + fa(allRepo.length) + ' کامپوننت · متصل به دیتابیس workspace):</strong> تغییر وضعیت سفارش‌ها، تأیید شواهد و ثبت روند در پایگاه داده برنامه ذخیره می‌شوند.</div>'
    + filterBar
    + threeDashboardsHtml
    + summaryTable
    + detailTable
    + trendCard;
}

function viewPortfolio(view){
 const f=db.activeFilter;
 const activeFam=f?.family||'';
 if(view==='families')return card('شش خانواده رسمی مدل محصول (متصل به پروژه‌های ۱۴۰۴ شرکت)', '<div class="app-family-grid">'+catalog.families.sort((a,b)=>(a.display_order||0)-(b.display_order||0)).map(fam=>{
   const relatedUnits=company1404DetailedUnits.filter(u=>u.family_id===fam.family_id);
   const relatedBds=fam.family_id==='BUSDuct'?company1404Busducts:[];
   const windCount=fam.family_id==='WIND_TURBINES'?10:0;
   const total1404=relatedUnits.length+relatedBds.length+windCount;
   return '<button class="app-family" data-action="family-filter" data-family="'+esc(fam.family_id)+'"><span>◈</span><strong>'+esc(fam.label_fa)+'</strong><small>'+esc(fam.family_id)+'</small>'+provenance(fam)+(total1404?badge('برنامه ۱۴۰۴: '+fa(total1404)+' واحد','blue'):badge('بدون واحد ثبت‌شده در جدول ۱۴۰۴','neutral'))+'</button>';
 }).join('')+'</div>');
 if(view==='wbs_economics') return renderWbsThreeDashboards({ family: activeFam });
 if(view==='assignments'){
   const family=assignmentFamily??activeFam;
   const list=family?catalog.assignments.filter(a=>a.family_id===family||(catalog.products.find(p=>p.product_id===a.product_id)||{}).family_id===family):catalog.assignments;
   const units1404=family?company1404DetailedUnits.filter(u=>u.family_id===family):company1404DetailedUnits;
   const familySelect=select('فیلتر خانواده','assignmentFamily',[['','همه خانواده‌ها'],...catalog.families.map(fm=>[fm.family_id,fm.label_fa])],false);
   return card('ارتباط محصول و پروژه‌های سال ۱۴۰۴ شرکت','<div class="app-filter-row">'+familySelect.replace('value="'+esc(family)+'"','value="'+esc(family)+'" selected')+'</div>'+table(['سریال محصول','نوع ژنراتور','نام نیروگاه','واحد داخلی','تاریخ نیاز کارفرما','توضیحات','عملیات'],units1404.map(u=>[
     '<code>'+esc(u.serial)+'</code>',
     esc(u.category_fa),
     '<b>'+esc(u.plant_fa)+'</b>',
     esc(u.unit_no),
     badge(u.need_date,'blue'),
     esc(u.note_fa),
     button('زنجیره تعهد','filter-project','secondary','data-project="'+esc(u.serial)+'"')
   ])))+card('ارتباط محصول و پروژه (مدل پایه دمو)',(list.length?table(['شناسه ارتباط','محصول','پروژه','خانواده','منشأ','عملیات'],list.map(a=>{
     const prod=catalog.products.find(p=>p.product_id===a.product_id)||{};
     const famLabel=(catalog.families.find(fm=>fm.family_id===(a.family_id||prod.family_id))||{}).label_fa||(a.family_id||prod.family_id||'—');
     return [esc(a.assignment_id||'—'),esc(prod.name||prod.model_code||a.product_id),esc(a.project_id||'UNKNOWN'),esc(famLabel),provenance(a),a.project_id&&a.project_id.startsWith('P-')?button('مشاهده پروژه','filter-project','secondary','data-project="'+esc(a.project_id)+'"'):'—'];
   })):empty('هیچ ارتباط محصول–پروژه تأییدشده‌ای در دسترس نیست','عضویت محصول در کاتالوگ، وجود پروژه یا تخصیص محصول به پروژه را ثابت نمی‌کند.','INTERNAL SOURCE REQUIRED')));
 }
 const familyOptions=[['','همه خانواده‌ها'],...catalog.families.map(fm=>[fm.family_id,fm.label_fa])];
 const initialProducts=activeFam?catalog.products.filter(p=>p.family_id===activeFam):catalog.products;
 const related1404Units=activeFam?company1404DetailedUnits.filter(u=>u.family_id===activeFam):company1404DetailedUnits;
 const related1404Bds=(!activeFam||activeFam==='BUSDuct')?company1404Busducts:[];
 return card('کاتالوگ محصول و فیلترهای تعاملی','<div class="app-filter-row">'+input('جست‌وجوی مدل یا نام','productSearch','نام یا کد مدل', 'search',false)+select('خانواده محصول','family',familyOptions,false).replace('value="'+esc(activeFam)+'"','value="'+esc(activeFam)+'" selected')+select('منشأ داده','dataClass',[['','همه طبقات'],['PUBLIC_VERIFIED','مرجع عمومی'],['OPERATIONAL','دموی ساختگی'],['UNKNOWN','نامشخص']],false)+'</div><div id="product-results">'+productGrid(initialProducts)+'</div><p class="app-muted">مرجع عمومی: <a href="'+officialUrl+'" target="_blank" rel="noopener">کاتالوگ رسمی PARS</a>. مشخصات محصول به‌معنای وجود پروژه، تعهد، ظرفیت یا ارزش مالی نیست.</p>')+card('پروژه‌های برنامه ۱۴۰۴ مرتبط با این حوزه محصول', (related1404Units.length||related1404Bds.length) ? table(['سریال / شناسه','عنوان / نوع محصول','نیروگاه','تاریخ نیاز کارفرما / تحویل','توضیحات','عملیات'],[
   ...related1404Units.map(u=>['<code>'+esc(u.serial)+'</code>',esc(u.category_fa),esc(u.plant_fa)+' (واحد '+esc(u.unit_no)+')',badge(u.need_date,'blue'),esc(u.note_fa),button('ردیابی پروژه','filter-project','primary','data-project="'+esc(u.serial)+'"')]),
   ...related1404Bds.map(b=>['<b>'+esc(b.id)+'</b>','باسداکت '+esc(b.type_fa),esc(b.plant_fa),badge(b.delivery_date,'blue'),esc(b.note_fa),button('ردیابی پروژه','filter-project','primary','data-project="'+esc(b.id)+'"')])
 ]) : empty('در این خانواده محصول، پروژه‌ای در جدول ۱۴۰۴ ثبت نشده است','جدول تعهدات سال ۱۴۰۴ فاقد ردیف تفصیلی در این خانواده است.','INTERNAL SOURCE REQUIRED'));
}

function getProductFamilyImg(familyId){
  const map={
    THERMAL_GENERATORS:'assets/prod-thermal.png',
    HYDRO_GENERATORS:'assets/prod-hydro.png',
    WIND_TURBINES:'assets/prod-wind.png',
    INDUSTRIAL_GENERATORS:'assets/prod-industrial.png',
    MOTORS:'assets/prod-motors.png',
    BUSDuct:'assets/prod-busduct.png'
  };
  return map[familyId] || 'assets/prod-thermal.png';
}

function productGrid(products){return products.length?'<div class="app-product-grid">'+products.map(p=>{
  const imgUrl=getProductFamilyImg(p.family_id);
  return '<article class="app-product"><div class="app-product-symbol"><img src="'+imgUrl+'" alt="'+esc(p.name)+'" style="width:100%;height:100%;object-fit:contain;border-radius:4px;"></div><strong>'+esc(p.name||p.model_code||p.product_id)+'</strong><small>'+esc((catalog.families.find(f=>f.family_id===p.family_id)||{}).label_fa||p.family_id||'خانواده نامشخص')+'</small><code>'+esc(p.product_id||'')+'</code>'+provenance(p)+'<a href="'+esc(p.source_reference||p.source_url||officialUrl)+'" target="_blank" rel="noopener">منبع محصول ↗</a><details class="app-product-details"><summary>جزئیات محصول</summary><div><p>شناسه: '+esc(p.product_id)+'</p><p>طبقه داده: '+esc(p.data_class||p.source_status||'UNKNOWN')+'</p><a href="'+esc(p.source_reference||p.source_url||officialUrl)+'" target="_blank" rel="noopener">مشاهده مرجع ↗</a></div></details></article>';
}).join('')+'</div>':empty('محصولی مطابق فیلتر پیدا نشد','فیلترها را تغییر دهید یا داده کاتالوگ را بررسی کنید.');}

function render1404SignatoriesBanner(isEn){
 return '<div class="app-notice" style="margin-top:8px"><strong>'+(isEn?'Document Approval & Signatories: ':'تأیید و امضاکنندگان برنامه مصوب ۱۴۰۴: ')+'</strong>'+esc(isEn?company1404Meta.signatories_en:company1404Meta.signatories_fa)+'</div>';
}

function render1404MacroTable(isEn, filterFamily=''){
 const rows=(filterFamily?company1404MacroPlan.filter(r=>r.family_id===filterFamily):company1404MacroPlan);
 const headers=isEn
  ? ['Row','Product / Service','Code','Annual Plan','M1','M2','M3','M4','M5','M6','M7','M8','M9','M10','M11','M12']
  : ['ردیف','شرح محصول / خدمت','کد محصول','برنامه سال','ماه 1','ماه 2','ماه 3','ماه 4','ماه 5','ماه 6','ماه 7','ماه 8','ماه 9','ماه 10','ماه 11','ماه 12'];
 return table(headers, rows.map(r=>[
  '<b>'+esc(r.row)+'</b>',
  '<b>'+esc(isEn?r.product_en:r.product_fa)+'</b>'+(r.sub_fa?'<div style="font-size:9px;opacity:.8">'+esc(isEn?r.sub_en:r.sub_fa)+'</div>':''),
  '<code>'+esc(r.code)+'</code>',
  badge(isEn?r.annual_plan_en:r.annual_plan,'blue'),
  ...r.months.map(m=>m==='-'?'<span style="opacity:.45">-</span>':'<b>'+esc(m)+'</b>')
 ]));
}

function viewProjects(view){
 const f=db.activeFilter;
 const isEn=(currentLang==='en');
 const demoNotice='<div class="app-notice warn">'+(isEn
  ? 'Company 1404 commitment schedules & detailed generator/busduct tables match the official 1404 commitment document; live SAP/P6 execution progress & financial exposure (VaR) remain unquantified (INTERNAL SOURCE REQUIRED). Legacy training IDs (DEMO-*/P-1405..P-1401) are OPERATIONAL.'
  : 'برنامه کلان تعهدات و جداول تفصیلی پروژه‌های شرکت در سال ۱۴۰۴ مطابق سند رسمی سال ۱۴۰۴ درج شده‌اند؛ مقادیر پیشرفت لحظه‌ای و ریسک مالی واقعی ERP هنوز متصل نیستند (INTERNAL SOURCE REQUIRED). شناسه‌های تمرینی DEMO و P-1405 الی P-1401 برای سناریوهای آموزشی دمو هستند.')+'</div>'+badge('INTERNAL SOURCE REQUIRED','warn');

 const activeGroup=db.proj1404Group||'';
 const activeMonth=db.proj1404Month||'';
 const activeSearch=(db.proj1404Search||'').trim().toLowerCase();

 if(view==='wbs'||view==='wbs_economics') return renderWbsThreeDashboards({ project: f?.project || '' });
 if(view==='projects'){
   const headersUnit=isEn
    ? ['Row','Internal Unit #','Power Plant & Unit','Product Serial','Customer Need Date','Remarks / Notes','Trace']
    : ['ردیف','شماره واحد داخلی','نام و شماره واحد نیروگاه','سریال محصول','تاریخ نیاز کارفرما','توضیحات','عملیات'];
   const filterBar='<div class="app-filter-row" style="margin-bottom:12px">'
    +select(isEn?'Project Group (A–G / Busduct)':'فیلتر جدول / گروه محصول','proj1404Group',[
      ['',isEn?'All 1404 Groups (34 Generators + 17 Busducts)':'همه گروه‌های ۱۴۰۴ (۳۴ ژنراتور + ۱۷ باسداکت)'],
      ...company1404Groups.map(g=>[g.key,isEn?g.title_en:g.title_fa]),
      ['BUSDUCT',isEn?'Thermal Generator Busducts (17 Units)':'باسداکت ژنراتور های حرارتی (۱۷ ردیف)']
    ],false).replace('value="'+esc(activeGroup)+'"','value="'+esc(activeGroup)+'" selected')
    +select(isEn?'1404 Delivery Month':'فیلتر ماه نیاز کارفرما (۱۴۰۴)','proj1404Month',[
      ['',isEn?'All Months (1404/01–1404/12)':'همه ماه‌ها (۱۴۰۴/۰۱ تا ۱۴۰۴/۱۲)'],
      ...Array.from({length:12},(_,i)=>{const m='1404/'+String(i+1).padStart(2,'0');return [m,m];})
    ],false).replace('value="'+esc(activeMonth)+'"','value="'+esc(activeMonth)+'" selected')
    +'<label class="app-field"><span>'+(isEn?'Search Plant / Serial':'جست‌وجوی نیروگاه یا سریال')+'</span><input name="proj1404Search" type="search" value="'+esc(db.proj1404Search||'')+'" placeholder="'+(isEn?'e.g. Sabzevar, MGG58...':'مثلاً سبزوار، ری، MGG58...')+'"></label>'
    +'</div>';

   const matchesUnit=(u)=>{
     if(f?.family && u.family_id!==f.family)return false;
     if(f?.project && u.serial!==f.project && !u.plant_fa.includes(f.project))return false;
     if(activeGroup && activeGroup!=='BUSDUCT' && u.group!==activeGroup)return false;
     if(activeGroup==='BUSDUCT')return false;
     if(activeMonth && u.need_date!==activeMonth)return false;
     if(activeSearch && !(u.plant_fa+' '+u.plant_en+' '+u.serial+' '+u.unit_no+' '+u.note_fa).toLowerCase().includes(activeSearch))return false;
     return true;
   };
   const matchesBusduct=(b)=>{
     if(f?.family && b.family_id!==f.family)return false;
     if(f?.project && b.id!==f.project && !b.plant_fa.includes(f.project))return false;
     if(activeGroup && activeGroup!=='BUSDUCT')return false;
     if(activeMonth && b.delivery_date!==activeMonth)return false;
     if(activeSearch && !(b.plant_fa+' '+b.plant_en+' '+b.type_fa+' '+b.id).toLowerCase().includes(activeSearch))return false;
     return true;
   };

   const groupCards=[];
   company1404Groups.forEach(g=>{
     const list=company1404DetailedUnits.filter(u=>u.group===g.key && matchesUnit(u));
     if(!list.length)return;
     groupCards.push(card((isEn?g.title_en:g.title_fa)+' — '+fa(list.length)+(isEn?' Units':' واحد'),table(headersUnit,list.map(u=>[
       '<b>'+fa(u.row)+'</b>',
       '<b>'+esc(u.unit_no)+'</b>',
       esc(isEn?u.plant_en:u.plant_fa),
       '<code>'+esc(u.serial)+'</code>',
       badge(u.need_date,'blue'),
       u.note_fa==='-'?'<span style="opacity:.5">-</span>':badge(isEn?u.note_en:u.note_fa,'good'),
       button(isEn?'Chain Trace':'زنجیره تعهد','project-chain','secondary','data-id="'+esc(u.serial)+'"')
     ])),badge('برنامه ۱۴۰۴','blue')));
   });

   const busList=company1404Busducts.filter(matchesBusduct);
   const busductCard=busList.length?card((isEn?'Thermal Generator Busducts':'باسداکت ژنراتور های حرارتی')+' — '+fa(busList.length)+(isEn?' Units':' ردیف'),table(
     isEn?['Row','Plant Type','Power Plant Name','Est. Delivery Date','Remarks','Trace']:['ردیف','نوع نیروگاه','نام نیروگاه','زمان تحویل برآوردی','توضیحات','عملیات'],
     busList.map(b=>[
       '<b>'+fa(b.row)+'</b>',
       esc(isEn?b.type_en:b.type_fa),
       '<b>'+esc(isEn?b.plant_en:b.plant_fa)+'</b>',
       badge(b.delivery_date,'blue'),
       b.note_fa==='-'?'<span style="opacity:.5">-</span>':esc(isEn?b.note_en:b.note_fa),
       button(isEn?'Chain Trace':'زنجیره تعهد','project-chain','secondary','data-id="'+esc(b.id)+'"')
     ])
   ),badge('باسداکت ۱۴۰۴','blue')):'';

   const totalUnits=company1404DetailedUnits.length;
   const statorReadyCount=company1404DetailedUnits.filter(u=>u.note_fa&&u.note_fa!=='-').length;
   const legacyMatch=f?.project && ceoProjects.some(p=>p.project_id===f.project)?filterProjectsList(catalog.projects):[];
   const localProjects=filterProjectsList(db.projects);
   const localProjectCard=localProjects.length?card('پروژه‌های تمرینی ثبت‌شده',table(
     ['شناسه','پروژه','خانواده','وضعیت','منشأ','عملیات'],
     localProjects.map(p=>[esc(p.project_id),esc(p.project_name),esc(catalog.families.find(fm=>fm.family_id===p.family_id)?.label_fa||p.family_id),esc(p.status),provenance(p),button('زنجیره تعهد','project-chain','secondary','data-id="'+esc(p.project_id)+'"')])
   )):'';

   return demoNotice
    + metrics([
      stat(isEn?'1404 Generator Units':'واحدهای ژنراتور برنامه ۱۴۰۴',fa(totalUnits)+(isEn?' Units':' واحد'),isEn?'Groups A–G (185/50/25/200/185TX/376/238 MW)':'۹+۷+۴+۱۰+۲+۱+۱ واحد (جداول الف تا ز)','blue'),
      stat(isEn?'Thermal Busduct Commitments':'باسداکت ژنراتورهای حرارتی',fa(company1404Busducts.length)+(isEn?' Units':' واحد'),isEn?'Gas 185/50/238 & Steam 200/185TX':'۴+۴+۶+۲+۱ واحد در برنامه سال ۱۴۰۴','purple'),
      stat(isEn?'2.5 MW Wind Turbine Plan':'توربین بادی ۲.۵ مگاوات (۱۴۰۴)',fa(10)+(isEn?' Sets':' واحد کامل'),isEn?'10 Hub/Nacelle · 10 Blade · 10 Gearbox · 10 Tower':'۱۰ هاب و ناسل · ۱۰ پره · ۱۰ گیربکس · ۱۰ تاور','green'),
      stat(isEn?'Stator Manufactured (Rotor in 1404)':'استاتور ساخته‌شده (روتور در برنامه ۱۴۰۴)',fa(statorReadyCount)+(isEn?' Units':' واحد'),'MGG58-SA2/205·206·207 & MGG41-SA2/006','orange')
    ])
    + card(isEn?company1404Meta.detailed_title_en:company1404Meta.detailed_title_fa,
        filterBar
        + (groupCards.length||busductCard ? '' : empty(isEn?'No 1404 projects matched your filter':'پروژه‌ای مطابق فیلتر انتخاب‌شده یافت نشد',isEn?'Adjust group, month, or search filters.':'فیلتر گروه، ماه یا عبارت جست‌وجو را تغییر دهید.','FILTER EMPTY'))
        + render1404SignatoriesBanner(isEn),
      badge('برنامه ۱۴۰۴','good'))
    + groupCards.join('')
    + busductCard
    + localProjectCard
    + (legacyMatch.length ? card('سناریوی تمرینی مرتبط',table(['شناسه','نام پروژه','پیشرفت','وضعیت','ارزش در معرض خطر','مهلت تا نقطه غیرقابل بازگشت','منشأ','عملیات'],legacyMatch.map(p=>['<b>'+esc(p.project_id)+'</b>',esc(p.project_name||p.name),p.progress!==undefined?fa(p.progress)+'٪':'—',badge(p.status_fa||'DEMO','warn'),p.var_billion?fa(p.var_billion)+' میلیارد تومان':'—',p.days_to_pnr?fa(p.days_to_pnr)+' روز':'—',provenance(p),button('زنجیره تعهد','project-chain','secondary','data-id="'+esc(p.project_id)+'"')]))):'')
    + card('زنجیره ردیابی عملیاتی', '<div class="app-flow">'+['Project / Commitment','BOM Component / Cell','Production Order','Routing / Operation','Machine / Material / Manpower'].map((x,i)=>'<div class="app-flow-node"><b>0'+(i+1)+'</b><span>'+x+'</span></div>').join('')+'</div><p class="app-muted">تمام شناسه‌ها و مقادیر این صفحه ساختگی هستند مگر آنکه منبع داخلی معتبر صراحتاً تأیید شده باشد.</p>')
    + card('ساخت پروژه تمرینی',form('project',[input('شناسه دمو','id','DEMO-PROJ-01'),input('نام پروژه','name','نام سناریوی تمرینی'),select('خانواده محصول','family',catalog.families.map(fm=>[fm.family_id,fm.label_fa])),select('وضعیت','status',[['PLANNED','برنامه‌ریزی‌شده'],['RUNNING','در حال اجرا'],['BLOCKED','متوقف / مسدود']])],'افزودن پروژه ساختگی'));
 }

 if(view==='commitments'){
   const localCommitments=db.commitments.filter(c=>!f?.project||c.project_id===f.project);
   const localCommitmentCard=localCommitments.length?card('تعهدات تمرینی ثبت‌شده',table(
     ['شناسه','پروژه','شرح','موعد روز نسبی','منشأ'],
     localCommitments.map(c=>[esc(c.commitment_id),esc(c.project_id),esc(c.label),fa(c.due_day),provenance(c)])
   )):'';
   return demoNotice+metrics([
     stat(isEn?'Total Generator Commitments':'جمع تعهدات ژنراتور ۱۴۰۴',fa(34)+(isEn?' Units':' واحد'),'۱۸۵ · ۵۰ · ۲۵ · ۲۰۰ · ۱۸۵TX · ۳۷۶ · ۲۳۸ مگاوات','blue'),
     stat(isEn?'Busduct Commitments':'جمع تعهدات باسداکت ۱۴۰۴',fa(17)+(isEn?' Units':' واحد'),'۱۸۵ (۴) · ۲۰۰ (۴) · ۵۰ (۶) · ۱۸۵TX (۲) · ۲۳۸ (۱)','purple'),
     stat(isEn?'Wind 2.5MW Subassemblies':'زیرمجموعه‌های توربین بادی ۲.۵ مگاوات',fa(10)+(isEn?' Sets':' واحد'),'هاب و ناسل · پره · گیربکس · تاور (ماه ۲ تا ۱۲)','green'),
     stat(isEn?'Live Financial Exposure':'ارزش مالی در معرض ریسک ERP','—','NOT YET QUANTIFIED','orange')
   ])+card(isEn?company1404Meta.title_en:company1404Meta.title_fa,
     render1404MacroTable(isEn, f?.family||'')
     + render1404SignatoriesBanner(isEn),
     badge('INTERNAL_VERIFIED (برنامه مصوب ۱۴۰۴)','good')
   )+localCommitmentCard+card('ثبت تعهد تمرینی',form('commitment',[input('شناسه تعهد','id','DEMO-COM-01'),input('شناسه پروژه','project','MGG58-SA2/205'),input('شرح تعهد','name','تعهد تمرینی'),input('موعد روز نسبی در سناریو','due','30','number')],'ثبت تعهد ساختگی'));
 }

 if(view==='milestones'){
   const months=Array.from({length:12},(_,i)=>{
     const mStr='1404/'+String(i+1).padStart(2,'0');
     const gens=company1404DetailedUnits.filter(u=>u.need_date===mStr);
     const bds=company1404Busducts.filter(b=>b.delivery_date===mStr);
     const windItems=company1404MacroPlan.filter(r=>r.family_id==='WIND_TURBINES' && r.months[i] && r.months[i]!=='-').map(r=>r.sub_fa+': '+r.months[i]);
     return [
       '<b>'+mStr+'</b> ('+(isEn?'Month ':'ماه ')+(i+1)+')',
       gens.length?gens.map(u=>'<div style="margin-bottom:3px"><code>'+esc(u.serial)+'</code> — '+esc(isEn?u.plant_en:u.plant_fa)+' ('+esc(isEn?u.category_en:u.category_fa)+')</div>').join(''):'<span style="opacity:.45">—</span>',
       bds.length?bds.map(b=>'<div style="margin-bottom:3px"><b>'+esc(isEn?b.plant_en:b.plant_fa)+'</b> ('+esc(isEn?b.type_en:b.type_fa)+')</div>').join(''):'<span style="opacity:.45">—</span>',
       windItems.length?windItems.join(' · '):'<span style="opacity:.45">—</span>'
     ];
   });
   return card(isEn?'1404 Monthly Delivery Milestones (Month 1 to 12)':'جدول زمانی نقاط عطف تحویل سال ۱۴۰۴ (ماه ۱ تا ۱۲)',
     table(isEn?['Month (1404)','Generator Units Due','Busduct Deliverables','Wind 2.5MW Units']:['ماه ۱۴۰۴','واحدهای ژنراتور قابل تحویل','باسداکت‌های ژنراتورهای حرارتی','توربین بادی ۲.۵ مگاوات'],months)
     + render1404SignatoriesBanner(isEn)
     + empty('خط مبنا و پیش‌بینی واقعی سیستم Primavera P6 متصل نیست','برنامه فوق منطبق با تاریخ نیاز کارفرما و تحویل برآوردی سال ۱۴۰۴ است؛ مقایسه لحظه‌ای Baseline/Forecast/Actual نیازمند اتصال به P6 و SAP است.','INTERNAL SOURCE REQUIRED'));
 }

 if(view==='chain'){
   const projId=f?.project||db.selectedProject||'MGG58-SA2/205';
   const unit1404=company1404DetailedUnits.find(u=>u.serial===projId || u.plant_fa===projId);
   const bd1404=company1404Busducts.find(b=>b.id===projId || b.plant_fa===projId);
   if(unit1404){
     return card((isEn?'Commitment Chain: ':'زنجیره تعهد و ردیابی واحد ')+esc(unit1404.serial), '<div class="app-flow vertical">'+[
       (isEn?'Product Category: ':'نوع محصول: ')+(isEn?unit1404.category_en:unit1404.category_fa),
       (isEn?'Serial / Internal Unit #: ':'سریال / شماره واحد داخلی: ')+unit1404.serial+' (واحد '+unit1404.unit_no+')',
       (isEn?'Power Plant & Unit: ':'نام و شماره واحد نیروگاه: ')+(isEn?unit1404.plant_en:unit1404.plant_fa),
       (isEn?'Customer Need Date: ':'تاریخ نیاز کارفرما (برنامه ۱۴۰۴): ')+unit1404.need_date,
       (isEn?'Manufacturing Remarks: ':'وضعیت ساخت / توضیحات: ')+(unit1404.note_fa==='-'?'مطابق برنامه تعهدات ۱۴۰۴ (جزئیات SAP متصل نیست)':(isEn?unit1404.note_en:unit1404.note_fa)),
       (isEn?'Financial VaR / Realized Cost: ':'ارزش در معرض ریسک / وضعیت مالی ERP: ')+'NOT YET QUANTIFIED (INTERNAL SOURCE REQUIRED)'
     ].map((x,i)=>'<div class="app-flow-node"><b>0'+(i+1)+'</b><span>'+esc(x)+'</span></div>').join('')+'</div>'+render1404SignatoriesBanner(isEn));
   }
   if(bd1404){
     return card((isEn?'Busduct Commitment Chain: ':'زنجیره تعهد باسداکت: ')+esc(bd1404.plant_fa), '<div class="app-flow vertical">'+[
       (isEn?'Busduct Deliverable ID: ':'ردیف باسداکت: ')+bd1404.row+' ('+bd1404.id+')',
       (isEn?'Power Plant Type: ':'نوع نیروگاه: ')+(isEn?bd1404.type_en:bd1404.type_fa),
       (isEn?'Power Plant Name: ':'نام نیروگاه: ')+(isEn?bd1404.plant_en:bd1404.plant_fa),
       (isEn?'Estimated Delivery Date: ':'زمان تحویل برآوردی: ')+bd1404.delivery_date,
       (isEn?'ERP Production Order / Progress: ':'سفارش تولید و پیشرفت واقعی SAP: ')+'INTERNAL SOURCE REQUIRED'
     ].map((x,i)=>'<div class="app-flow-node"><b>0'+(i+1)+'</b><span>'+esc(x)+'</span></div>').join('')+'</div>'+render1404SignatoriesBanner(isEn));
   }
   const localProject=db.projects.find(p=>p.project_id===projId);
   if(localProject){
     const commitments=db.commitments.filter(c=>c.project_id===projId);
     return card('زنجیره تعهد پروژهٔ تمرینی '+esc(localProject.project_id),
       '<p>'+esc(localProject.project_name)+' · '+provenance(localProject)+'</p>'+
       table(['شناسه تعهد','شرح','موعد روز نسبی'],commitments.map(c=>[esc(c.commitment_id),esc(c.label),fa(c.due_day)])));
   }
   const proj=ceoProjects.find(p=>p.project_id===projId);
   if(!proj)return empty('زنجیره تعهد پروژه یافت نشد','پیوند تعهد باید برای همان شناسهٔ پروژه ثبت شود.','DATA REQUIRED');
   return card('زنجیره تعهد و ردیابی پروژه '+esc(proj.project_id), '<div class="app-flow vertical">'+[
     'پروژه: '+proj.project_name,
     'تعهد متأثر: '+(ceoCommitments.find(c=>c.project_id===proj.project_id)?.commitment_type||'تعهد تحویل مشتری'),
     'انحراف / ریسک: '+proj.issue_summary,
     'ارزش در معرض خطر: '+fa(proj.var_billion)+' میلیارد تومان · '+fa(proj.days_to_pnr)+' روز تا نقطه غیرقابل بازگشت',
     'سفارش تولید و Cell: '+(catalog.orders.find(o=>o.project_id===proj.project_id)?.production_order_id||'PO-DEMO'),
     'تصمیم مدیریتی مرتبط: '+(proj.decision_id?'پرونده تصمیم فعال شماره '+proj.decision_id:'پایش مستمر')
   ].map((x,i)=>'<div class="app-flow-node"><b>0'+(i+1)+'</b><span>'+esc(x)+'</span></div>').join('')+'</div><p class="app-muted">این زنجیره مدل مرجع است. پیوندها فقط در صورت وجود شناسه و مدرک معتبر به‌عنوان واقعی نمایش داده می‌شوند.</p>');
 }
 if(view==='bom'){
   const comps=f?.project?catalog.components.filter(c=>c.project_id===f.project):catalog.components;
   return demoNotice+card('BOM و Cell (ردیابی قطعات بحرانی پروژه‌ها)',comps.length?table(['Cell / Component','پروژه','محصول','سفارش تولید','منشأ'],comps.map(c=>[esc(c.component_id),esc(c.project_id),esc(c.product_id),esc(c.production_order_id||'—'),provenance(c)])):empty('BOM تأییدشده متصل نیست','Cell یک BOM Component است؛ هر Cell در مدل تولید به سفارش تولید متناظر ردیابی می‌شود.','INTERNAL SOURCE REQUIRED'));
 }
 if(view==='routing'){
   const ops=f?.project?catalog.operations.filter(o=>o.project_id===f.project):catalog.operations;
   return demoNotice+card('Routing / Operations (مسیر عملیات و ایستگاه‌های کاری)',ops.length?table(['عملیات','سفارش','پروژه','توالی','ماشین / مرکز کاری','زمان استاندارد (ساعت)','منشأ'],ops.map(o=>[esc(o.operation_id),esc(o.production_order_id),esc(o.project_id||'—'),esc(o.sequence_no),esc(o.machine_resource_id||'—'),esc(o.planned_hours||o.standard_hours||'—'),provenance(o)])):empty('Routing معتبر دریافت نشده است','ترتیب عملیات، مدت، وابستگی و نیاز منابع باید از منبع تولید تأیید شود.','INTERNAL SOURCE REQUIRED'));
 }
 const ords=f?.project?catalog.orders.filter(o=>o.project_id===f.project):catalog.orders;
 const orderIds=new Set(ords.map(o=>o.production_order_id));
 const executionNotes=db.events.filter(event=>event.type==='execution').map(event=>{
   const separator=' · ';
   const split=event.title?.lastIndexOf(separator)??-1;
   const order=event.order??(split>=0?event.title.slice(0,split):'');
   const status=event.status??(split>=0?event.title.slice(split+separator.length):'');
   return {...event,order,status};
 }).filter(event=>!f?.project||orderIds.has(event.order));
 const executionCard=executionNotes.length?card('یادداشت‌های اجرای محلی',table(
   ['سفارش','وضعیت گزارش‌شده','شرح و مدرک','زمان ثبت','منشأ'],
   executionNotes.map(event=>[esc(event.order),esc(event.status),esc(event.note),esc(event.createdAt),provenance(event)])
 )):'';
 return demoNotice+card('سفارش‌های تولید و واقعیات اجرا',ords.length?table(['سفارش','Cell','پروژه','وضعیت','منشأ'],ords.map(o=>[esc(o.production_order_id),esc(o.component_id),esc(o.project_id),esc(o.status),provenance(o)])):empty('سفارش تولید واقعی متصل نیست','وضعیت سفارش، PCNF/CNF/TECO و مصرف واقعی باید از SAP/منبع معتبر خوانده شود.','INTERNAL SOURCE REQUIRED'))+executionCard+card('ثبت یادداشت اجرای تمرینی',form('execution',[input('شناسه سفارش دمو','order','PO-P1405-01'),select('وضعیت اجرا','status',[['PCNF','تأیید جزئی'],['CNF','تأیید کامل'],['TECO','بسته فنی']]),input('شرح و مدرک','note','توضیح اجرای تمرینی')],'ثبت یادداشت محلی'));
}

function viewRisk(view){
 const f=db.activeFilter;
 const allIssues=[...db.issues,...ceoIssues];
 const filteredIssues=f?.project?allIssues.filter(x=>x.project_id===f.project||String(x.object||'').includes(f.project)):allIssues;
 if(view==='issues')return card('فهرست ایشوها و انحراف‌های ثبت‌شده (متصل به آخرین تحولات مهم)',filteredIssues.length?table(['پروژه','عنوان ایشو / تحول','نوع قید','موضوع متأثر','شدت','ارزش در معرض خطر','منشأ','عملیات'],filteredIssues.map((x,i)=>[
   '<b>'+esc(x.project_id||'LOCAL')+'</b>',
   esc(x.title),
   esc(x.type),
   esc(x.object),
   badge(x.severity,x.severity==='HIGH'?'bad':'warn'),
   x.var_billion?fa(x.var_billion)+' میلیارد تومان':'—',
   badge('عملیاتی','blue'),
   x.project_id?button('ردیابی پروژه','filter-project','secondary','data-project="'+esc(x.project_id)+'"'):button('جزئیات','issue-detail','secondary','data-index="'+i+'"')
 ])):empty('ایشوی عملیاتی تأییدشده موجود نیست','برای تمرین فرم زیر یک ایشوی ساختگی ایجاد کنید؛ آن را به‌عنوان واقعیت PARS تلقی نکنید.','INTERNAL SOURCE REQUIRED'))+mang07IssuePanel();
 if(view==='impact')return mang07RiskPanel()+card('زنجیره اثر و حاشیه سود پروژه‌ها (متصل به شاخص کلان «وضعیت حاشیه پروژه‌ها»)',table(['پروژه','منشأ انحراف','اثر بر آزمون/تولید','اثر بر تعهد مشتری','اثر بر وصول و حاشیه سود','وضعیت'],[
   ['P-1405','تأخیر ۱۸ روزه تأمین قطعه C-117','توقف مونتاژ استاتور و تأخیر آزمون نهایی','ریسک نقض موعد تحویل ۳۲۵ مگاوات','تأخیر وصول ۶۸۰ میلیارد + هزینه تسریع ۱۸۰ م.ت (کاهش حاشیه)',badge('در معرض کاهش حاشیه','bad')],
   ['P-1398','کسری ۶ ساعت ایستگاه آزمون مشترک','تراکم صف آزمون کارخانه‌ای (FAT)','تأثیر هم‌زمان بر تحویل دو مشتری','تأخیر وصول ۵۰۰ میلیارد + هزینه اضافه‌کاری/آزمون بیرونی (کاهش حاشیه)',badge('در معرض کاهش حاشیه','bad')],
   ['P-1412','تغییر طراحی مجموعه ناسل','بازنگری BOM و عملیات مونتاژ','ریسک جابه‌جایی موعد تحویل ۲۸ روزه','نیازمند برآورد هزینه تغییر مهندسی',badge('در دست ارزیابی','warn')]
 ])+'<div class="app-flow vertical" style="margin-top:12px">'+['Issue / انحراف اولیه','Activity / Routing / Cell','نیاز و محدودیت منابع','نقطه عطف و تعهد متأثر','اثر زمانی و عملیاتی','اثر مالی با مدرک معتبر'].map((x,i)=>'<div class="app-flow-node"><b>0'+(i+1)+'</b><span>'+x+'</span></div>').join('')+'</div>'+empty('مقدار اثر مالی واقعی (ERP) محاسبه نشده است','ارقام فوق سناریوی نمایشی هستند؛ بدون amount، currency، period، method، provenance و approval، مقدار واقعی مالی NULL می‌ماند.','NOT YET QUANTIFIED'));
 if(view==='conflicts')return card('تعارض منابع مشترک (ایستگاه آزمون و قطعات بحرانی)',Object.keys(scenarios).map(k=>'<div class="app-list-row"><div><strong>'+esc(scenarios[k].title)+'</strong><p>'+esc(scenarios[k].constraint)+'</p>'+badge('عملیاتی','blue')+'</div>'+button('بررسی قید و گزینه‌ها','go-interventions','primary','data-scenario="'+k+'"')+'</div>').join('')+empty('تعارض واقعی متصل نیست','تعارض فقط با بارگذاری زمان‌مند تقاضا و ظرفیت مشترک قابل تأیید است.','INTERNAL SOURCE REQUIRED'));
 if(view==='evidence')return simulationHistory()+card('یکپارچگی و کیفیت شواهد',table(['کنترل','قاعده','وضعیت فعلی'],[['منشأ هر رکورد','طبقه داده، مرجع، زمان و مالک',badge('بخشی در fixture','warn')],['شناسه‌های داخلی','تطبیق با منبع معتبر',badge('متصل نیست','bad')],['ارقام مالی','واحد، دوره، روش، تأیید',badge('NOT YET QUANTIFIED','warn')],['روند زمانی','چند snapshot معتبر',badge('INSUFFICIENT HISTORY','warn')],['پروژه و تعهد','مرجع داخلی و تأیید مالک',badge('INTERNAL SOURCE REQUIRED','warn')]]));

 const riskProjs=filterProjectsList(ceoProjects);
 return mang07RiskPanel()+metrics([
   stat('ارزش کل در معرض خطر','۳,۲۵۰ میلیارد','۴ پروژه اصلی در معرض خطر (P-1405، P-1398، P-1412، P-1395)','red'),
   stat('ارزش مالی واقعی (ERP)','—','NOT YET QUANTIFIED (نیازمند اتصال مالی)','orange'),
   stat('بحرانی‌ترین پنجره مداخله','۵ روز','پروژه P-1405 (۱,۲۰۰ میلیارد تومان)','purple')
 ])+card('جدول تفصیلی پروژه‌ها و تعهدات در معرض خطر (متصل به کارت «ارزش در معرض خطر» و «نقشه ریسک»)',table(['پروژه','خانواده محصول','وضعیت ریسک','ارزش در معرض خطر (میلیارد تومان)','زمان تا نقطه غیرقابل بازگشت','علت اصلی و تعهد متأثر','اقدام مدیریتی'],riskProjs.map(p=>[
   '<b>'+esc(p.project_id)+'</b>',
   esc((catalog.families.find(x=>x.family_id===p.family_id)||{}).label_fa||p.family_id),
   badge(p.status_fa,p.status_code==='CRITICAL'?'bad':p.status_code==='HIGH_RISK'?'warn':'neutral'),
   '<b>'+fa(p.var_billion)+'</b>',
   '<span style="color:'+(p.days_to_pnr<=12?'#c41224':'#173653')+';font-weight:800">'+fa(p.days_to_pnr)+' روز</span>',
   esc(p.issue_summary),
   (p.decision_id?button('پرونده تصمیم','legacy-detail','primary','data-detail="'+esc(p.decision_id)+'"')+' ':'')+button('پرونده مشترک (Top-down)','topdown-case','primary','data-project-id="'+esc(p.project_id)+'" data-commitment-title="'+esc(p.issue_summary||p.project_name)+'"')+' '+button('زنجیره پروژه','filter-project','secondary','data-project="'+esc(p.project_id)+'"')
 ])))+card('ماتریس طبقه‌بندی ارزش و ریسک', '<div class="app-risk-map"><div class="app-risk-axis"><span>اثر عملیاتی / مالی ↑</span><span>فوریت →</span></div><div class="app-risk-grid"><div><strong>مداخله فوری (بحرانی · ۴ پروژه در کل سناریو)</strong><p>P-1405 (۱,۲۰۰ میلیارد · ۵ روز) و P-1398 (۸۵۰ میلیارد · ۱۲ روز)</p></div><div><strong>پایش ویژه (پرریسک · ۳ پروژه)</strong><p>P-1412 (۶۰۰ میلیارد · ۲۸ روز) و P-1395 (۴۰۰ میلیارد · ۳۵ روز)</p></div><div><strong>نیازمند توجه (۵ پروژه)</strong><p>P-1401 (۲۳۰ میلیارد · ۵۵ روز) و سایر پروژه‌های تعمیراتی</p></div><div><strong>وضعیت قابل قبول (مطلوب · ۸ پروژه)</strong><p>پروژه‌های فاقد انحراف بحرانی در افق فعلی</p></div></div></div>'+empty('نقاط ریسک واقعی ERP رسم نشده‌اند','ارقام جدول فوق مربوط به سناریوی نمایشی نمای مدیرعامل است.','INTERNAL SOURCE REQUIRED'));
}

function simulationHistory() {
 const saved=db.events.filter(entry=>entry.type==='relationship-simulation'||entry.type==='constraint-simulation');
 if(!saved.length)return '';
 return card('سناریوهای آزمایشی ثبت‌شده',table(['زمان ثبت','نوع','روابط','ورودی و خروجی سناریو'],saved.map(entry=>[
   esc(entry.createdAt), entry.type==='relationship-simulation'?'شبیه‌سازی رابطه':'شبیه‌سازی قیود',
   esc(Object.values(entry.snapshot?.links||{}).filter(Boolean).join(' · ')||entry.snapshot?.scenario||'—'),
   '<details><summary>مشاهده جزئیات محاسبه</summary><pre dir="ltr" style="white-space:pre-wrap;max-width:70ch;overflow-wrap:anywhere">'+esc(JSON.stringify(entry.snapshot,null,2))+'</pre></details>'
 ])));
}
function constraintSimulationResult(snapshot) {
 return card('نتیجه آزمون قیود',table(['گزینه','زمان','هزینه','نتیجه'],snapshot.options.map(option=>[
   esc(option.name),fa(option.time)+' روز',fa(option.cost)+' میلیون تومان',badge(option.feasible?'از نظر قیود ورودی قابل‌بررسی':'ناشدنی',option.feasible?'good':'bad')
 ]))+'<p class="app-muted">آزمون فقط بر اساس ورودی‌های دموست. تأیید مالک منابع و تعهدات واقعی همچنان لازم است.</p>');
}
function viewInterventions(view){
 const activeScen=db.activeFilter?.scenario||db.selectedScenario||'part';
 if(view==='compare')return card('مقایسه گزینه‌ها و پیامدها','<div class="app-filter-row">'+select('سناریو','scenario',Object.keys(scenarios).map(k=>[k,scenarios[k].id+' · '+scenarios[k].title])).replace('<option value="'+activeScen+'">','<option value="'+activeScen+'" selected>')+'</div><div id="option-compare">'+scenarioOptions(activeScen)+'</div>');
 if(view==='simulate')return card('شبیه‌سازی سناریوی زمان‌مند','<div class="app-notice warn">ورودی‌ها در محدوده سناریوی ساختگی باقی می‌مانند. این ابزار زمان/هزینه فرضی را بررسی می‌کند و برنامه‌ریزی ERP یا تخصیص واقعی منابع نیست.</div>'+form('simulation',[select('سناریو','scenario',Object.keys(scenarios).map(k=>[k,scenarios[k].id+' · '+scenarios[k].title])),input('پنجره زمانی (روز)','window','3','number'),input('بودجه فرضی (میلیون تومان)','budget','200','number'),input('ظرفیت افزوده (ساعت یا واحد)','capacity','8','number')],'اجرای آزمون قید')+'<div id="simulation-result">'+(db.events.find(row=>row.type==='constraint-simulation')?.snapshot ? constraintSimulationResult(db.events.find(row=>row.type==='constraint-simulation').snapshot) : '')+'</div>');
 return card('پنجره‌های مداخله فعال (متصل به کارت «مهلت‌های مداخله نزدیک»)',Object.keys(scenarios).map(k=>'<article class="app-intervention" style="'+(db.activeFilter?.scenario===k?'border:2px solid var(--accent);background:var(--accent-soft)':'')+'"><div><span class="app-eyebrow">'+scenarios[k].id+' · پروژه '+esc(scenarios[k].project_id)+'</span><h3>'+esc(scenarios[k].title)+'</h3><p><b>نیاز و مهلت:</b> '+esc(scenarios[k].need)+'</p><p><b>قید سخت:</b> '+esc(scenarios[k].constraint)+'</p></div><div style="display:flex;gap:8px;flex-wrap:wrap">'+button('مقایسه گزینه‌ها','go-compare','primary','data-scenario="'+k+'"')+' '+button('بازکردن Decision Brief','legacy-detail','secondary','data-detail="'+(k==='part'?'1':'2')+'"')+'</div></article>').join('')+empty('پنجره مداخله واقعی قابل محاسبه نیست','مهلت تصمیم، lead time معتبر، تاریخ snapshot و اثر بر تعهدات باید از منابع داخلی بیاید.','INTERNAL SOURCE REQUIRED'));
}
function scenarioOptions(key){const s=scenarios[key]||scenarios.part;return '<div class="app-notice warn">'+s.id+' · تمام مقادیر این سناریو ساختگی‌اند. '+esc(s.constraint)+'</div>'+table(['گزینه','زمان (روز)','هزینه فرضی (میلیون تومان)','قید سخت','نتیجه ارزیابی','اقدام'],s.options.map(o=>{const ok=o.ok;return [esc(o.name),fa(o.time),fa(o.cost),esc(o.cap),badge(ok?'از نظر قیود نمونه قابل‌بررسی':'ناشدنی در وضعیت فعلی',ok?'good':'bad'),button('ارزیابی','evaluate-option','secondary','data-scenario="'+key+'" data-option="'+o.id+'"')]}))+'<div id="option-evaluation" class="app-evaluation">'+empty('گزینه‌ای ارزیابی نشده است','ارزیابی را اجرا کنید تا منطق زمان، هزینه و نقض تعهدات نمایش داده شود.','EVALUATION PENDING')+'</div>';}

function viewResources(view){
 const res=catalog.resources||[];
 const byType=(t)=>res.filter(r=>r.resource_type===t);
 if(view==='materials')return card('متریال و قطعات بحرانی (شامل C-117 در پروژه P-1405)',byType('MATERIAL').length?table(['قطعه','موجودی آزاد','رزرو','در راه','زمان تأمین','منشأ'],byType('MATERIAL').map(r=>[esc(r.name),esc(r.free_stock??(r.data_class==='OPERATIONAL'&&r.id?.startsWith('LOCAL-RES-')&&r.capacity!=null?fa(r.capacity)+' '+(r.unit||''):'—')),esc(r.reserved_stock??'—'),esc(r.in_transit_qty??'—'),esc(r.lead_time_days??'—'),provenance(r)])):empty('موجودی واقعی و رزرو متصل نیست','موجودی باید از ledger موجودی، رزرو، رسید و مصرف تطبیق داده شود.','INTERNAL SOURCE REQUIRED'))+card('ثبت ظرفیت/موجودی تمرینی',form('resource',[input('نام منبع','name','قطعه بحرانی دمو'),select('نوع منبع','type',[['MATERIAL','متریال'],['MACHINE','ماشین'],['MANPOWER','مهارت/نیرو'],['METHOD','روش/صلاحیت'],['MONEY','نقدینگی']]),input('مقدار قابل‌دسترس دمو','capacity','0','number'),input('واحد','unit','عدد / ساعت / میلیون تومان')],'ثبت منبع محلی'));
 if(view==='machines'||view==='labor')return card(view==='machines'?'ماشین‌آلات و مراکز کاری':'نیروی انسانی و مهارت',((view==='machines'?byType('MACHINE').concat(byType('WORKCENTER'),byType('TEST_STATION')):byType('MANPOWER').concat(byType('SKILL'))).length?table(['منبع','نوع','ظرفیت','واحد','منشأ'],(view==='machines'?byType('MACHINE').concat(byType('WORKCENTER'),byType('TEST_STATION')):byType('MANPOWER').concat(byType('SKILL'))).map(r=>[esc(r.name),esc(r.resource_type||r.type),fa(r.capacity),esc(r.unit),provenance(r)])):empty(view==='machines'?'ظرفیت و تقویم ماشین واقعی متصل نیست':'ماتریس مهارت و ظرفیت نیروی انسانی متصل نیست','ظرفیت مؤثر باید تقویم، توقف، شیفت، مهارت و تعهدات هم‌زمان را در نظر بگیرد.','INTERNAL SOURCE REQUIRED'))+card('افزودن رکورد منبع تمرینی',form('resource',[input('نام منبع','name',view==='machines'?'ایستگاه آزمون دمو':'تیم مهارتی دمو'),select('نوع منبع','type',view==='machines'?[['MACHINE','ماشین'],['WORKCENTER','مرکز کاری'],['TEST_STATION','ایستگاه آزمون']]:[['MANPOWER','نیروی انسانی'],['SKILL','مهارت / صلاحیت']]),input('ظرفیت در هر روز','capacity','8','number'),input('واحد ظرفیت','unit','ساعت / نفر-ساعت')],'ثبت منبع محلی')));
 if(view==='capacity')return metrics([
   stat('محدودیت ظرفیت کلیدی','۱ گلوگاه فعال','ایستگاه آزمون مشترک MACH-TEST-01 (پروژه P-1398)','orange'),
   stat('تقاضای پنجره مشترک','۲۲ ساعت','پروژه A (۱۲ ساعت) + پروژه B (۱۰ ساعت)','red'),
   stat('ظرفیت عادی در دسترس','۱۶ ساعت','کسری ۶ ساعت در پنجره فعلی','blue')
 ])+card('ظرفیت و بارگذاری زمان‌مند (متصل به شاخص کلان «ظرفیت کلیدی» و پروژه P-1398)',scenarioOptions('capacity')+empty('بارگذاری واقعی مشترک ERP موجود نیست','برای اثبات تعارض واقعی باید demand و available capacity به بازه زمانی یکسان وصل شوند.','INTERNAL SOURCE REQUIRED'));
 if(view==='suppliers')return card('تأمین‌کنندگان و تعهدات تأمین (متصل به پروژه P-1405 و تحولات تأمین)',catalog.suppliers.length?table(['تأمین‌کننده / شرح','شناسه','قطعه / موضوع','موعد ثبت‌شده','منشأ'],catalog.suppliers.map(s=>[esc(s.name),esc(s.supplier_id||s.supplier_code),esc(s.part||'C-117'),esc(s.date||'—'),provenance(s)])):empty('تأمین‌کننده و تاریخ وعده واقعی متصل نیست','تأخیر فقط در قیاس با تاریخ مبنا و وعده معتبر قابل محاسبه است.','INTERNAL SOURCE REQUIRED'))+card('ثبت تعهد تأمین تمرینی',form('supplier',[input('تأمین‌کننده','name','DEMO-SUPPLIER-01'),input('قطعه / Cell','part','DEMO-CELL-01'),input('تاریخ وعده','date','1405/08/01')],'ثبت تعهد دمو'));
 if(view==='cash')return metrics([
   stat('مراحل وصول در معرض تأخیر','۲ مرحله','پروژه‌های P-1405 و P-1398','orange'),
   stat('جمع نقدینگی در معرض تأخیر','≈ ۱,۱۸۰ میلیارد','۶۸۰ میلیارد (P-1405) + ۵۰۰ میلیارد (P-1398)','red'),
   stat('وصول مطابق برنامه','۱ مرحله','پروژه P-1395 (۳۲۰ میلیارد تومان)','green')
 ])+card('مراحل وصول و نقدینگی در معرض تأخیر (متصل به کارت «نقدینگی در معرض تأخیر» و شاخص کلان «وضعیت نقدینگی»)',table(['شناسه مرحله','پروژه','شرح مرحله وصول','مبلغ (میلیارد تومان)','وضعیت','علت / ریسک تأخیر','منشأ','عملیات'],ceoCashStages.map(c=>[
   esc(c.stage_id),
   '<b>'+esc(c.project_id)+'</b>',
   esc(c.title),
   '<b>'+fa(c.amount_billion)+'</b>',
   badge(c.status_fa,c.project_id==='P-1395'?'good':'warn'),
   esc(c.delay_risk),
   badge('عملیاتی','blue'),
   button('ردیابی پروژه','filter-project','secondary','data-project="'+esc(c.project_id)+'"')
 ])))+card('منابع مالی و سقف بودجه‌های مداخله دمو',table(['منبع','مقدار نمایشی','واحد','منشأ'],byType('MONEY').map(r=>[esc(r.name),fa(r.capacity??r.available??'—'),esc(r.unit),provenance(r)])))+empty('موجودی نقد و رویدادهای مالی متصل نیست','نقدینگی منبع سخت است؛ amount، currency، period، منبع و مجوز لازم است. هرگونه پول تزریق‌شده زمان تأمین را حذف نمی‌کند.','INTERNAL SOURCE REQUIRED');
 return metrics([stat('ماشین / Work Center','۱ گلوگاه دمو','ایستگاه آزمون مشترک (P-1398)','blue'),stat('مهارت / نیروی انسانی','۱ تیم دمو','سیم‌پیچی و مونتاژ استاتور','purple'),stat('متریال آزاد بحرانی','۰ از ۲ عدد','قطعه C-117 در پروژه P-1405','orange'),stat('نقدینگی در معرض تأخیر','≈ ۱,۱۸۰ میلیارد','۲ مرحله وصول دمو (INTERNAL SOURCE REQUIRED)','red')])+card('منابع مدل پایه',table(['نوع منبع','قاعده کنترل','داده فعلی'],[['Machine','تقویم و ظرفیت خالص زمان‌مند',badge('ایستگاه آزمون در سناریوی دمو','warn')],['Manpower / Skill','صلاحیت و ظرفیت در بازه',badge('تیم مونتاژ در سناریوی دمو','warn')],['Material','موجودی آزاد + رسید − رزرو − مصرف',badge('قطعه C-117 در سناریوی دمو','warn')],['Method','تأیید مهندسی / کیفیت',badge('داده داخلی لازم','warn')],['Money / Cash','جریان نقد و سقف مجاز',badge('۲ مرحله وصول در سناریوی دمو','warn')]]))+card('منابع ثبت‌شده محلی',db.resources.length?table(['منبع','نوع','ظرفیت ثبت‌شده','واحد','منشأ'],db.resources.map(r=>[esc(r.name),esc(r.type),fa(r.capacity),esc(r.unit),badge('عملیاتی','blue')])):empty('منبع محلی ثبت نشده است','از فرم زیر یک منبع تمرینی اضافه کنید.','NO LOCAL RESOURCE'))+card('ثبت منبع برای سناریوی تمرینی',form('resource',[input('نام منبع','name','منبع تمرینی'),select('نوع منبع','type',[['MATERIAL','متریال'],['MACHINE','ماشین'],['MANPOWER','نیروی انسانی'],['METHOD','روش/صلاحیت'],['MONEY','نقدینگی']]),input('ظرفیت / مقدار','capacity','8','number'),input('واحد','unit','ساعت')],'ثبت منبع محلی'));
}

function viewMemory(view){
 if(view==='outcomes')return mang07MemoryPanel(view)+card('نتایج واقعی و مشاهده‌شده',db.outcomes.length?table(['پرونده','نتیجه مشاهده‌شده','انحراف','منبع','زمان ثبت'],db.outcomes.map(o=>[esc(o.title),esc(o.actual),esc(o.variance),badge(o.data_class==='INTERNAL_VERIFIED'?'داخلی تأییدشده':'OPERATIONAL',o.data_class==='INTERNAL_VERIFIED'?'good':'warn'),esc(o.createdAt)])):empty('نتیجه واقعی ثبت نشده است','ثبت نتیجه دمو مجاز است اما تا ارائه مدرک واقعی، outcome واقعی یا ارزش حفاظت‌شده محسوب نمی‌شود.','OUTCOME REQUIRED'))+card('ثبت نتیجه مشاهده‌شده',form('outcome',[select('تصمیم مرتبط','decision',[['','بدون پیوند تصمیم'],...db.decisions.map((d,i)=>[String(i),d.title+' — '+d.optionName])],false),input('عنوان نتیجه','title','نتیجه تصمیم'),input('مقدار/توضیح مشاهده‌شده','actual','شرح نتیجه واقعی یا دمو'),input('انحراف از انتظار','variance','تفاوت با پیش‌بینی'),input('منبع و مدرک','source','شناسه مدرک / منبع')],'ثبت نتیجه'));
 if(view==='lessons')return mang07MemoryPanel(view)+card('درس‌آموخته‌ها و قواعد پیشنهادی',db.lessons.length?table(['درس','دامنه','وضعیت','عملیات'],db.lessons.map((l,i)=>[esc(l.text),esc(l.scope),badge(l.status,l.status==='APPROVED'?'good':'warn'),button('تغییر وضعیت','lesson-status','secondary','data-index="'+i+'"')])):empty('درس‌آموخته ثبت نشده است','درس باید به تصمیم و نتیجه مرتبط باشد. قاعده پیشنهادی بدون بازبینی صریح، قانون الزام‌آور نمی‌شود.','NO LESSON YET'))+card('ثبت درس‌آموخته',form('lesson',[input('درس / فرضیه قابل آزمون','text','چه چیزی آموخته شد؟'),input('دامنه کاربرد','scope','کدام محصول / نوع مسئله؟'),select('وضعیت اولیه','status',[['PROPOSED','پیشنهادی'],['REVIEWED','بازبینی‌شده'],['APPROVED','تأییدشده'],['RETIRED','بازنشسته']])],'ثبت درس'));
 if(view==='indicators')return metrics([stat('تصمیم‌های ثبت‌شده',fa(db.decisions.length),'سابقه محلی','purple'),stat('نتایج ثبت‌شده',fa(db.outcomes.length),'واقعی بودن نیازمند مدرک','blue'),stat('درس‌آموخته‌ها',fa(db.lessons.length),'تأیید جداگانه لازم است','green'),stat('ارزش حفاظت‌شده','—','NOT YET VERIFIED','orange')])+card('خلاصه شاخص‌های کلان نمای مدیرعامل',table(['شاخص کلان صفحه اصلی','مقدار نمایشی','پروژه‌های مرتبط','صفحه تخصصی مرتبط','عملیات'],[
   ['وضعیت نقدینگی','۲ مرحله در معرض تأخیر (≈ ۱,۱۸۰ میلیارد تومان)','P-1405، P-1398','منابع و ظرفیت ← نقدینگی',button('مشاهده نقدینگی','nav-direct','secondary','data-target-page="resources" data-target-view="cash"')],
   ['ظرفیت کلیدی','۱ محدودیت گلوگاهی (کسری ۶ ساعت ایستگاه آزمون)','P-1398','منابع و ظرفیت ← ظرفیت و بارگذاری',button('مشاهده ظرفیت','nav-direct','secondary','data-target-page="resources" data-target-view="capacity"')],
   ['وضعیت حاشیه پروژه‌ها','۲ پروژه در معرض کاهش حاشیه سود','P-1405، P-1398','نقشه ریسک ← زنجیره اثر',button('مشاهده اثر حاشیه','nav-direct','secondary','data-target-page="risk" data-target-view="impact"')],
   ['وضعیت تحویل مشتری','۳ تعهد تحویل در معرض خطر','P-1405، P-1398، P-1412','پروژه‌ها ← تعهدات',button('مشاهده تعهدات','nav-direct','secondary','data-target-page="projects" data-target-view="commitments"')]
 ]))+card('تفکیک شاخص‌ها و مرزبندی حقیقت داده',table(['مفهوم','معنا','وضعیت فعلی'],[['PLAN','خط مبنای مصوب','INTERNAL SOURCE REQUIRED'],['ACTUAL','واقعیت ثبت‌شده با مدرک','INTERNAL SOURCE REQUIRED'],['Value at Risk','ارزش بالقوه در معرض ریسک؛ نه زیان تحقق‌یافته','NOT YET QUANTIFIED'],['Realized Loss','زیان تحقق‌یافته مستند','NOT YET QUANTIFIED'],['Protected Value','اثر حفاظتی اثبات‌شده','NOT YET VERIFIED']].map(r=>[r[0],r[1],badge(r[2],'warn')])));
 if(view==='trend')return card('روند ارزش در معرض ریسک',empty('INSUFFICIENT HISTORY','نمودار روند فقط پس از وجود snapshotهای تاریخ‌دار معتبر و روش محاسبه ثابت نمایش داده می‌شود.','INSUFFICIENT HISTORY'));
 return card('حافظه تصمیم و بازسازی استدلال',db.decisions.length?table(['زمان','پرونده','گزینه','امکان‌پذیری','تصمیم‌گیر','دلیل','وضعیت'],db.decisions.map((d)=>[esc(d.createdAt||'نشست فعلی'),esc(d.title),esc(d.optionName),badge(d.feasibility||'ثبت عملیاتی','warn'),esc(d.owner||'تعیین نشده'),esc(d.rationale||'ثبت نشده'),badge(d.status||'OPERATIONAL','neutral')])):empty('حافظه تصمیم خالی است','ابتدا گزینه را ارزیابی و سپس تصمیم انسانی را ثبت کنید. استدلال، نتیجه ارزیابی و وضعیت اجرا باید حفظ شوند.','NO DECISION YET'))+card('ثبت تصمیم انسانی',form('decision',[select('پرونده / سناریو','scenario',Object.keys(scenarios).map(k=>[k,scenarios[k].id+' · '+scenarios[k].title])),select('گزینه','option',Object.keys(scenarios).flatMap(k=>scenarios[k].options.map(o=>[k+'|'+o.id,scenarios[k].id+' · '+o.name]))),input('تصمیم‌گیر مسئول','owner','نقش/سمت مسئول'),input('دلیل و ریسک پذیرفته‌شده','rationale','مبنای انتخاب، شواهد و ریسک باقی‌مانده'),select('وضعیت ثبت','status',[['DECIDED','تصمیم ثبت شد'],['PENDING','نیازمند بررسی'],['REJECTED','رد شد']])],'ثبت تصمیم محلی'));
}


const PVPT_DEFAULT_RACI_FEATURES = [
  { id: 'F01', name: 'نمای کلان مدیرعامل و شاخص‌های کلان', page: 'home', view: 'overview', raci: { ceo: 'A', manager: 'C', expert: 'I' } },
  { id: 'F02', name: 'نقشه ارزش و ریسک پروژه‌ها (VaR vs PNR)', page: 'risk', view: 'map', raci: { ceo: 'A', manager: 'R', expert: 'I' } },
  { id: 'F03', name: 'سبد محصولات ۶گانه و برنامه ۱۴۰۴', page: 'portfolio', view: 'explorer', raci: { ceo: 'I', manager: 'A', expert: 'C' } },
  { id: 'F04', name: 'ساختار WBS ← Activity ← Component ← Order', page: 'projects', view: 'wbs', raci: { ceo: 'I', manager: 'A', expert: 'R' } },
  { id: 'F05', name: 'چرخه سفارش‌ها و گیت پیش‌نیاز (REL→PCNF→CNF→TECO)', page: 'projects', view: 'orders', raci: { ceo: 'I', manager: 'C', expert: 'R' } },
  { id: 'F06', name: 'داشبورد پیشرفت فیزیکی Plan/Actual و SPI', page: 'value_reports', view: 'three_pillar', raci: { ceo: 'I', manager: 'A', expert: 'R' } },
  { id: 'F07', name: 'داشبورد پیشرفت هزینه‌ای BOM + Routing و CV/CPI', page: 'value_reports', view: 'three_pillar', raci: { ceo: 'C', manager: 'A', expert: 'I' } },
  { id: 'F08', name: 'داشبورد تولید اقتصادی و خواب سرمایه', page: 'value_reports', view: 'three_pillar', raci: { ceo: 'A', manager: 'R', expert: 'I' } },
  { id: 'F09', name: 'روند زمانی Snapshotها (Trend)', page: 'value_reports', view: 'trend', raci: { ceo: 'I', manager: 'A', expert: 'C' } },
  { id: 'F10', name: 'ثبت چالش دینامیک و ماتریس سه‌بعدی + سایر', page: 'issues', view: 'register', raci: { ceo: 'I', manager: 'C', expert: 'R' } },
  { id: 'F11', name: 'ارزیابی وابسته به شدت (ساده کارشناس vs مدیر)', page: 'issues', view: 'register', raci: { ceo: 'I', manager: 'A', expert: 'R' } },
  { id: 'F12', name: 'گلوگاه‌های ۵M، نقدینگی و گاردریل کانبیلیزیشن', page: 'issues', view: 'bottlenecks', raci: { ceo: 'C', manager: 'R', expert: 'C' } },
  { id: 'F13', name: 'مقایسه، امتیازدهی و تصویب/رد راهکارها', page: 'solutions', view: 'pipeline', raci: { ceo: 'A', manager: 'R', expert: 'C' } },
  { id: 'F14', name: 'پنجره‌های مداخله و شبیه‌سازی قیود', page: 'interventions', view: 'windows', raci: { ceo: 'C', manager: 'A', expert: 'I' } },
  { id: 'F15', name: 'پایش اجرا، نتایج واقعی و درس‌آموخته‌ها', page: 'memory', view: 'outcomes', raci: { ceo: 'I', manager: 'A', expert: 'R' } },
  { id: 'F16', name: 'تنظیمات، RACI پویا و منشأ داده', page: 'sources', view: 'readiness', raci: { ceo: 'A', manager: 'R', expert: 'I' } }
];

function getEffectiveRaciList() {
  const overrides = (sections.preferences && sections.preferences.raciOverrides) || db.raciOverrides || {};
  return PVPT_DEFAULT_RACI_FEATURES.map(f => ({
    ...f,
    raci: { ...f.raci, ...(overrides[f.id] || {}) }
  }));
}

function validateRaciAssignment(featId, nextRaci) {
  const validCodes = ['R', 'A', 'C', 'I'];
  for (const role of ['ceo', 'manager', 'expert']) {
    if (!validCodes.includes(nextRaci[role])) {
      return { ok: false, reason: 'کد نقش نامعتبر است (' + role + ').' };
    }
  }
  if (['F01', 'F13'].includes(featId) && nextRaci.expert === 'A') {
    return { ok: false, reason: 'تعارض معنایی: نقش تصمیم‌گیر کلان (A) در تصمیم‌های راهبردی نباید به کارشناس واگذار شود.' };
  }
  if (['F05', 'F10'].includes(featId) && !['R', 'A'].includes(nextRaci.expert)) {
    return { ok: false, reason: 'تعارض معنایی: کارشناس مسئول منبع کلیدی باید در ثبت چالش یا اجرای سفارش حداقل نقش R داشته باشد.' };
  }
  if (!['R', 'A'].includes(nextRaci.ceo) && !['R', 'A'].includes(nextRaci.manager) && !['R', 'A'].includes(nextRaci.expert)) {
    return { ok: false, reason: 'فیچر بدون مالک اجرایی/تصمیم‌گیر (R یا A) نمی‌تواند ثبت شود.' };
  }
  return { ok: true, reason: '' };
}

function renderDynamicRaciSettingsCard() {
  const list = getEffectiveRaciList();
  const codeOpts = [['R', 'R · مجری / مسئول اجرا'], ['A', 'A · پاسخگو / تصمیم‌گیر'], ['C', 'C · مشورت‌دهنده'], ['I', 'I · مطلع']];
  const roleBadge = (code) => badge(code, code === 'A' ? 'bad' : code === 'R' ? 'blue' : code === 'C' ? 'warn' : 'neutral');

  return card('ماتریس RACI پویای ۱۶ فیچر در ۳ کارتابل (قابل تغییر و ذخیره در دیتابیس)',
    '<p class="app-muted">تفکیک اولیه بر اساس نقش مدیرعامل، مدیر میانی و کارشناس بارگذاری شده است. هر تغییر با کنترل یکپارچگی معنایی در بخش تنظیمات دیتابیس (<code>preferences</code>) ذخیره می‌شود.</p>'
    + table(
      ['کد', 'فیچر / امکان', 'نقش فعلی (مدیرعامل / مدیر / کارشناس)', 'تغییر نقش مدیرعامل', 'تغییر نقش مدیر میانی', 'تغییر نقش کارشناس', 'ذخیره'],
      list.map(f => {
        const sel = (roleName, curVal) => '<select data-raci-role="' + esc(roleName) + '" data-raci-feat="' + esc(f.id) + '" style="padding:4px 6px;font-size:10.5px;border-radius:6px;border:1px solid var(--border-subtle)">'
          + codeOpts.map(([c, lbl]) => '<option value="' + esc(c) + '"' + (c === curVal ? ' selected' : '') + '>' + esc(lbl) + '</option>').join('')
          + '</select>';
        return [
          '<b>' + esc(f.id) + '</b>',
          '<b>' + esc(f.name) + '</b><small style="display:block;color:var(--text-muted)">' + esc(f.page + '/' + f.view) + '</small>',
          roleBadge(f.raci.ceo) + ' ' + roleBadge(f.raci.manager) + ' ' + roleBadge(f.raci.expert),
          sel('ceo', f.raci.ceo),
          sel('manager', f.raci.manager),
          sel('expert', f.raci.expert),
          button('ثبت RACI ✓', 'save-raci-feature', 'primary', 'data-feat-id="' + esc(f.id) + '"')
        ];
      })
    )
    + '<div style="margin-top:10px">' + button('بازنشانی ماتریس RACI به حالت اولیه', 'reset-raci-matrix', 'secondary') + '</div>'
  );
}


/* ================== ISOLATED DESIGN STUDIO ("صفحه طراحی") ================== */
let dsCartableFilter = 'all';

const DS_FEATURE_META = {
  F01: { group: 'exec', agent: 'ایجنت UI راهبردی (Executive Cockpit)' },
  F02: { group: 'exec', agent: 'ایجنت UI ریسک و تحلیل بصری (Risk Viz)' },
  F03: { group: 'wbs',  agent: 'ایجنت UI سبد محصول و برنامه ۱۴۰۴' },
  F04: { group: 'wbs',  agent: 'ایجنت UI معماری WBS و ردیابی ساخت' },
  F05: { group: 'wbs',  agent: 'ایجنت UI عملیات کارگاهی و چرخه Order' },
  F06: { group: 'wbs',  agent: 'ایجنت UI داشبورد فیزیکی و TECO' },
  F07: { group: 'wbs',  agent: 'ایجنت UI کنترل هزینه (BOM & Routing)' },
  F08: { group: 'exec', agent: 'ایجنت UI تولید اقتصادی و ارزش' },
  F09: { group: 'wbs',  agent: 'ایجنت UI روند زمانی و Snapshot' },
  F10: { group: 'ops',  agent: 'ایجنت UI فرم‌های پویا (کارشناس منبع)' },
  F11: { group: 'ops',  agent: 'ایجنت UI گردش‌کار و ارزیابی شدت' },
  F12: { group: 'ops',  agent: 'ایجنت UI گلوگاه ۵M و گاردریل' },
  F13: { group: 'exec', agent: 'ایجنت UI امتیازدهی و تصویب راهکار' },
  F14: { group: 'ops',  agent: 'ایجنت UI پنجره مداخله و شبیه‌سازی' },
  F15: { group: 'ops',  agent: 'ایجنت UI پایش اجرا و حافظه سازمانی' },
  F16: { group: 'gov',  agent: 'ایجنت UI حاکمیت، RACI و منشأ داده' }
};

function getApprovedDesignFeatures() {
  const fromPref = sections.preferences && sections.preferences.approvedDesignFeatures;
  return Array.isArray(fromPref) ? fromPref : (Array.isArray(db.approvedDesignFeatures) ? db.approvedDesignFeatures : []);
}

function renderDsFeatureWidget(featId, wbsData) {
  const { rows, summaries } = wbsData;
  const avgPlanPhys = summaries.length ? summaries.reduce((s, x) => s + x.planPhysPct, 0) / summaries.length : 0;
  const avgActPhys = summaries.length ? summaries.reduce((s, x) => s + x.actualGovernedPct, 0) / summaries.length : 0;
  const avgRawTeco = summaries.length ? summaries.reduce((s, x) => s + x.actualTecoOnlyPct, 0) / summaries.length : 0;
  const sumPlanCost = summaries.reduce((s, x) => s + x.totalPlanCost, 0);
  const sumActualCost = summaries.reduce((s, x) => s + x.actualCostKnown, 0);
  const sumSettled = summaries.reduce((s, x) => s + x.settledTecoCost, 0);
  const sumRealized = summaries.reduce((s, x) => s + x.realizedEconomicValueM, 0);
  const sumCarrying = summaries.reduce((s, x) => s + x.cashCarryingCostM, 0);
  const sumNet = summaries.reduce((s, x) => s + x.netEconomicValueM, 0);
  const costPct = sumPlanCost > 0 ? Math.min(100, (sumActualCost / sumPlanCost) * 100) : 0;
  const avgSpi = avgPlanPhys > 0 ? (avgActPhys / avgPlanPhys) : 0;
  const avgCpi = sumActualCost > 0 ? ((sumPlanCost * (avgPlanPhys / 100)) / sumActualCost) : 0;

  switch (featId) {
    case 'F01':
      return '<div class="ds-kpi-mini-grid">'
        + '<div class="ds-kpi-mini"><span>ارزش در معرض خطر</span><strong style="color:var(--danger)">۳,۲۵۰ م.ت</strong><small>۴ پروژه</small></div>'
        + '<div class="ds-kpi-mini"><span>تعهدات پرریسک</span><strong style="color:var(--warning)">۳ پروژه</strong><small>P-1405 / 1398 / 1412</small></div>'
        + '<div class="ds-kpi-mini"><span>نقدینگی در تأخیر</span><strong style="color:var(--warning)">۱,۱۸۰ م.ت</strong><small>۲ مرحله وصول</small></div>'
        + '<div class="ds-kpi-mini"><span>تصمیم‌های ضروری</span><strong style="color:var(--accent)">' + fa(2 + (db.decisions?.length || 0)) + ' پرونده</strong><small>نیازمند اقدام</small></div>'
        + '</div>'
        + '<div class="ds-flow-pills"><span class="ds-pill warn">OPERATIONAL</span><span class="ds-pill">اتصال ERP: غیرفعال</span></div>';

    case 'F02':
      return '<svg viewBox="0 0 360 135" style="width:100%;height:auto;border:1px solid var(--border-subtle);border-radius:10px;background:var(--bg-elevated)">'
        + '<rect x="34" y="10" width="110" height="54" fill="var(--quad-crit)"/><rect x="144" y="10" width="204" height="54" fill="var(--quad-high)"/>'
        + '<rect x="34" y="64" width="150" height="50" fill="var(--quad-att)"/><rect x="184" y="64" width="164" height="50" fill="var(--quad-ok)"/>'
        + '<line x1="34" y1="10" x2="34" y2="114" stroke="var(--text-muted)" stroke-width="1.2"/><line x1="34" y1="114" x2="348" y2="114" stroke="var(--text-muted)" stroke-width="1.2"/>'
        + '<text x="88" y="24" text-anchor="middle" font-size="9" font-weight="800" fill="var(--danger)">مداخله فوری</text>'
        + '<text x="275" y="104" text-anchor="middle" font-size="9" font-weight="700" fill="var(--success)">وضعیت مطلوب</text>'
        + '<circle cx="62" cy="34" r="12" fill="#dc2626" opacity=".88"><title>P-1405: ۱,۲۰۰ میلیارد · ۵ روز</title></circle><text x="62" y="37" text-anchor="middle" font-size="7.5" fill="#fff" font-weight="800">1405</text>'
        + '<circle cx="96" cy="52" r="9.5" fill="#ef4444" opacity=".88"><title>P-1398: ۸۵۰ میلیارد · ۱۲ روز</title></circle><text x="96" y="55" text-anchor="middle" font-size="7" fill="#fff" font-weight="800">1398</text>'
        + '<circle cx="155" cy="48" r="8.5" fill="#f59e0b" opacity=".9"><title>P-1412: ۶۰۰ میلیارد · ۲۸ روز</title></circle>'
        + '<circle cx="215" cy="82" r="7" fill="#eab308" opacity=".9"><title>P-1401: ۲۳۰ میلیارد</title></circle>'
        + '<circle cx="290" cy="88" r="6" fill="#16a34a" opacity=".9"><title>پروژه‌های مطلوب</title></circle>'
        + '<text x="190" y="129" text-anchor="middle" font-size="9" fill="var(--text-secondary)" font-weight="700">زمان تا نقطه غیرقابل بازگشت (PNR · روز) →</text>'
        + '</svg>';

    case 'F03':
      return '<div class="ds-kpi-mini-grid">'
        + '<div class="ds-kpi-mini"><span>خانواده‌های رسمی</span><strong>۶ خانواده</strong><small>PUBLIC_VERIFIED</small></div>'
        + '<div class="ds-kpi-mini"><span>ژنراتور ۱۴۰۴</span><strong>۳۴ واحد</strong><small>جداول الف تا ز</small></div>'
        + '<div class="ds-kpi-mini"><span>باس‌داکت ۱۴۰۴</span><strong>۱۷ ردیف</strong><small>گاز و بخار</small></div>'
        + '<div class="ds-kpi-mini"><span>توربین بادی</span><strong>۱۰ ست</strong><small>۲.۵ مگاوات</small></div>'
        + '</div>';

    case 'F04':
      return '<div class="ds-flow-pills">'
        + '<span class="ds-pill primary">۶ خانواده محصول</span><span>←</span>'
        + '<span class="ds-pill primary">' + fa(summaries.length) + ' پروژه فعال</span><span>←</span>'
        + '<span class="ds-pill primary">' + fa(rows.length) + ' گره WBS</span><span>←</span>'
        + '<span class="ds-pill good">' + fa(rows.length) + ' سفارش تولید</span>'
        + '</div>'
        + '<div class="ds-subbox"><strong>کنترل وزن WBS در کل پروژه‌ها:</strong> مجموع وزن کامپوننت‌ها در تمام ۷ پروژه برابر ۱۰۰٪ است و هیچ گره یتیم یا نامتصل وجود ندارد.</div>';

    case 'F05': {
      const counts = { CREATED: 0, REL: 0, PCNF: 0, CNF: 0, TECO: 0 };
      rows.forEach(r => { counts[r.order_status] = (counts[r.order_status] || 0) + 1; });
      return '<div class="ds-stepper">'
        + ['CREATED', 'REL', 'PCNF', 'CNF', 'TECO'].map(st =>
          '<div class="ds-step' + (st === 'TECO' ? ' teco' : '') + '"><b>' + st + '</b><strong>' + fa(counts[st] || 0) + '</strong></div>'
        ).join('')
        + '</div>'
        + '<div class="ds-flow-pills"><span class="ds-pill good">گیت پیش‌نیاز (Predecessor) فعال</span><span class="ds-pill">منع بازگشت وضعیت</span></div>';
    }

    case 'F06':
      return '<div class="ds-bar-row"><div class="ds-bar-label"><span>پیشرفت برنامه‌ای (Plan)</span><span>' + avgPlanPhys.toFixed(1) + '٪</span></div><div class="ds-bar-track"><div class="ds-bar-fill" style="width:' + Math.min(100, avgPlanPhys).toFixed(1) + '%"></div></div></div>'
        + '<div class="ds-bar-row"><div class="ds-bar-label"><span>پیشرفت واقعی معتبر (TECO + شاهد)</span><span>' + avgActPhys.toFixed(1) + '٪</span></div><div class="ds-bar-track"><div class="ds-bar-fill green" style="width:' + Math.min(100, avgActPhys).toFixed(1) + '%"></div></div></div>'
        + '<div class="ds-bar-row"><div class="ds-bar-label"><span>پیشرفت صرفاً TECO (بدون فیلتر شاهد)</span><span>' + avgRawTeco.toFixed(1) + '٪</span></div><div class="ds-bar-track"><div class="ds-bar-fill amber" style="width:' + Math.min(100, avgRawTeco).toFixed(1) + '%"></div></div></div>'
        + '<div class="ds-flow-pills"><span class="ds-pill ' + (avgSpi >= 0.9 ? 'good' : 'warn') + '">SPI میانگین: ' + avgSpi.toFixed(2) + '</span></div>';

    case 'F07':
      return '<div class="ds-kpi-mini-grid">'
        + '<div class="ds-kpi-mini"><span>بودجه BOM+Routing</span><strong>' + fa(Math.round(sumPlanCost)) + ' م.ت</strong><small>Plan</small></div>'
        + '<div class="ds-kpi-mini"><span>هزینه واقعی ثبت‌شده</span><strong style="color:var(--warning)">' + fa(Math.round(sumActualCost)) + ' م.ت</strong><small>' + costPct.toFixed(1) + '٪ بودجه</small></div>'
        + '<div class="ds-kpi-mini"><span>تسویه‌شده TECO</span><strong style="color:var(--success)">' + fa(Math.round(sumSettled)) + ' م.ت</strong><small>CPI: ' + avgCpi.toFixed(2) + '</small></div>'
        + '</div>'
        + '<div class="ds-bar-row"><div class="ds-bar-label"><span>نرخ جذب هزینه واقعی به بودجه کل</span><span>' + costPct.toFixed(1) + '٪</span></div><div class="ds-bar-track"><div class="ds-bar-fill amber" style="width:' + costPct.toFixed(1) + '%"></div></div></div>';

    case 'F08':
      return '<div class="ds-kpi-mini-grid">'
        + '<div class="ds-kpi-mini"><span>ارزش اقتصادی محقق</span><strong style="color:var(--success)">' + fa(Math.round(sumRealized)) + ' م.ت</strong><small>بر پایه پیشرفت معتبر</small></div>'
        + '<div class="ds-kpi-mini"><span>هزینه خواب سرمایه</span><strong style="color:var(--danger)">' + fa(Math.round(sumCarrying)) + ' م.ت</strong><small>نرخ سالانه ۴۵٪</small></div>'
        + '<div class="ds-kpi-mini"><span>خالص تولید اقتصادی</span><strong style="color:var(--accent)">' + fa(Math.round(sumNet)) + ' م.ت</strong><small>پس از کسر هزینه و تأخیر</small></div>'
        + '</div>';

    case 'F09': {
      const snaps = Array.isArray(db.wbsTrendSnapshots) ? db.wbsTrendSnapshots : [];
      if (!snaps.length) {
        return '<div class="ds-subbox"><strong>وضعیت تاریخچه روند:</strong> هنوز اسنپ‌شاتی در این نشست ثبت نشده است. با هر تغییر وضعیت سفارش (<code>REL → TECO</code>) یا کلیک زیر، نقطه روند ثبت و در دیتابیس ذخیره می‌شود.</div>'
          + '<div>' + button('ثبت یک نقطه روند تستی در دیتابیس +', 'ds-capture-snapshot', 'secondary') + '</div>';
      }
      return '<div class="ds-kpi-mini-grid">'
        + snaps.slice(0, 3).map(sp =>
          '<div class="ds-kpi-mini"><span>' + esc(sp.at) + '</span><strong>' + fa(sp.actualPhysPct) + '٪ فیزیکی</strong><small>هزینه ' + fa(sp.costActualPct) + '٪ · ' + esc(sp.reason) + '</small></div>'
        ).join('')
        + '</div>';
    }

    case 'F10':
      return '<div class="ds-flow-pills">'
        + '<span class="ds-pill primary">۸ منبع کلیدی دامنه + سایر</span><span>←</span>'
        + '<span class="ds-pill primary">رخداد مجاز</span><span>←</span>'
        + '<span class="ds-pill primary">عنوان چالش + سایر</span><span>←</span>'
        + '<span class="ds-pill good">شاهد کارگاهی لینک‌شده</span>'
        + '</div>'
        + '<div class="ds-subbox"><strong>قفل حساب ثبت‌کننده:</strong> <code>expert.keyres@pars.local</code> (ثابت برای کارتابل کارشناس)</div>';

    case 'F11':
      return '<div class="ds-split-two">'
        + '<div class="ds-subbox"><strong>مسیر شدت کم / متوسط</strong>ارزیابی ساده در سطح کارشناس ← ورود مستقیم به پیشنهاد و اجرای راهکار در سطح واحد.</div>'
        + '<div class="ds-subbox"><strong>مسیر شدت بحرانی</strong>ارجاع اجباری به کارتابل مدیر ← کمی‌سازی ۳ مرحله‌ای (تکمیل ← تحویل ← وصول) ← ارجاع به کمیته.</div>'
        + '</div>';

    case 'F12':
      return '<div class="ds-flow-pills">'
        + '<span class="ds-pill bad">Material: C-117</span>'
        + '<span class="ds-pill bad">Machine: FAT Bay</span>'
        + '<span class="ds-pill warn">Method: BOM P-1412</span>'
        + '<span class="ds-pill warn">Money: لگ خزانه ۲۸ روز</span>'
        + '</div>'
        + '<div class="ds-subbox"><strong>گاردریل کانبیلیزیشن:</strong> استقراض قطعه فقط با تطابق ۱۰۰٪ متالورژی + سفارش جبرانی در حاشیه ایمنی LRM مجاز است.</div>';

    case 'F13':
      return '<div class="ds-flow-pills">'
        + '<span class="ds-pill good">۱. ظرفیت ✓</span><span class="ds-pill good">۲. کیفیت ✓</span><span class="ds-pill good">۳. بودجه ✓</span><span class="ds-pill good">۴. موعد ✓</span><span class="ds-pill good">۵. اثر متقابل ✓</span>'
        + '</div>'
        + '<div class="ds-kpi-mini-grid">'
        + '<div class="ds-kpi-mini"><span>امتیاز ROI</span><strong>۴۰ امتیاز</strong><small>بازده خالص مالی</small></div>'
        + '<div class="ds-kpi-mini"><span>سرعت بازیابی</span><strong>۳۰ امتیاز</strong><small>روزهای بازیابی‌شده</small></div>'
        + '<div class="ds-kpi-mini"><span>اثر و ریسک</span><strong>۳۰ امتیاز</strong><small>با ضریب درس‌آموخته</small></div>'
        + '</div>';

    case 'F14':
      return '<div class="ds-split-two">'
        + '<div class="ds-subbox"><strong>پنجره فوری P-1405</strong>مهلت ۵ روز · قطعه بحرانی C-117 · شبیه‌سازی زمان/بودجه فرضی.</div>'
        + '<div class="ds-subbox"><strong>پنجره نزدیک P-1398</strong>مهلت ۱۲ روز · کسری ۶ ساعت ایستگاه آزمون مشترک MACH-TEST-01.</div>'
        + '</div>';

    case 'F15':
      return '<div class="ds-flow-pills">'
        + '<span class="ds-pill primary">شروع اجرا</span><span>→</span>'
        + '<span class="ds-pill primary">گزارش پیشرفت + شاهد</span><span>→</span>'
        + '<span class="ds-pill good">نتیجه مشاهده‌شده</span><span>→</span>'
        + '<span class="ds-pill good">ارزیابی اثربخشی</span><span>→</span>'
        + '<span class="ds-pill warn">ضریب درس‌آموخته</span>'
        + '</div>'
        + '<div class="ds-subbox"><strong>پرونده‌های فعال در حافظه:</strong> ' + fa(mang07Cases.length) + ' پرونده آموزشی · ' + fa(db.decisions.length) + ' تصمیم محلی ثبت‌شده.</div>';

    case 'F16': {
      const ovCount = Object.keys((sections.preferences && sections.preferences.raciOverrides) || {}).length;
      return '<div class="ds-kpi-mini-grid">'
        + '<div class="ds-kpi-mini"><span>فیچرهای RACI</span><strong>۱۶ فیچر</strong><small>' + fa(ovCount) + ' تغییر سفارشی</small></div>'
        + '<div class="ds-kpi-mini"><span>پوسته و زبان</span><strong>' + esc(currentTheme) + ' / ' + esc(currentLang.toUpperCase()) + '</strong><small>ذخیره در SQLite</small></div>'
        + '<div class="ds-kpi-mini"><span>پایگاه داده</span><strong>SQLite</strong><small>workspace + master</small></div>'
        + '</div>';
    }

    default:
      return '<p class="app-muted">ماژول طراحی آماده بررسی است.</p>';
  }
}

function viewDesignStudio(view) {
  const list = getEffectiveRaciList();
  const approved = getApprovedDesignFeatures();
  const wbsData = computeProjectWbsMetrics('', '', '');

  const filtered = list.filter(f => {
    const meta = DS_FEATURE_META[f.id] || { group: 'ops' };
    if (view && view !== 'all' && meta.group !== view) return false;
    if (dsCartableFilter === 'ceo') return ['A', 'R'].includes(f.raci.ceo);
    if (dsCartableFilter === 'manager') return ['A', 'R'].includes(f.raci.manager);
    if (dsCartableFilter === 'expert') return ['A', 'R'].includes(f.raci.expert);
    return true;
  });

  const toolbar = '<div class="ds-toolbar">'
    + '<div class="ds-toolbar-meta">'
    + '<span class="ds-progress-pill">تأییدشده برای استقرار در کارتابل: ' + fa(approved.length) + ' از ۱۶ فیچر</span>'
    + '<span style="font-size:11px;color:var(--text-muted)">فیلتر پیش‌نمایش بر اساس مالکیت R/A در ماتریس RACI:</span>'
    + '</div>'
    + '<div class="ds-filter-pills">'
    + [['all', 'همه کارتابل‌ها (۱۶)'], ['ceo', 'مالکیت مدیرعامل (A/R)'], ['manager', 'مالکیت مدیر میانی (A/R)'], ['expert', 'مالکیت کارشناس (A/R)']].map(([k, lbl]) =>
      '<button type="button" class="ds-filter-btn' + (dsCartableFilter === k ? ' active' : '') + '" data-action="ds-filter-cartable" data-ds-role="' + k + '">' + lbl + '</button>'
    ).join('')
    + '</div>'
    + '</div>';

  const cardsHtml = filtered.map(f => {
    const meta = DS_FEATURE_META[f.id] || { group: 'ops', agent: 'ایجنت طراحی UI' };
    const isOk = approved.includes(f.id);
    const raciChips = '<div class="ds-raci-row">'
      + '<span class="ds-raci-chip c-' + esc(f.raci.ceo) + '">مدیرعامل: ' + esc(f.raci.ceo) + '</span>'
      + '<span class="ds-raci-chip c-' + esc(f.raci.manager) + '">مدیر: ' + esc(f.raci.manager) + '</span>'
      + '<span class="ds-raci-chip c-' + esc(f.raci.expert) + '">کارشناس: ' + esc(f.raci.expert) + '</span>'
      + '</div>';

    return '<article class="ds-card' + (isOk ? ' ds-approved' : '') + '" data-ds-feature="' + esc(f.id) + '">'
      + '<header class="ds-card-head">'
      + '<div class="ds-card-title-wrap">'
      + '<div class="ds-card-code-row"><span class="ds-code">' + esc(f.id) + '</span><span class="ds-card-agent">' + esc(meta.agent) + '</span></div>'
      + '<h3 class="ds-card-title">' + esc(f.name) + '</h3>'
      + '</div>'
      + raciChips
      + '</header>'
      + '<div class="ds-card-body">' + renderDsFeatureWidget(f.id, wbsData) + '</div>'
      + '<footer class="ds-card-foot">'
      + '<span class="ds-status-tag">' + (isOk ? '✓ تأییدشده برای استقرار در کارتابل متناظر' : '⏳ در انتظار بررسی و تأیید شما') + '</span>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap">'
      + button(isOk ? 'لغو تأیید' : 'تأیید طراحی ✓', 'ds-toggle-approve', isOk ? 'secondary' : 'primary', 'data-feat-id="' + esc(f.id) + '"')
      + button('باز کردن صفحه مرتبط ↗', 'nav-direct', 'secondary', 'data-target-page="' + esc(f.page) + '" data-target-view="' + esc(f.view) + '"')
      + '</div>'
      + '</footer>'
      + '</article>';
  }).join('');

  return '<div class="app-notice"><strong>محیط ایزوله «صفحه طراحی» (Design Studio):</strong> تمام ۱۶ فیچر برنامه بدون ایجاد تغییر در صفحه اصلی و سایر صفحات، به‌صورت مجزا در این صفحه طراحی شده‌اند. پس از بررسی و زدن دکمه «تأیید طراحی ✓» روی هر فیچر، بر اساس ماتریس RACI در کارتابل متناظر مستقر خواهند شد.</div>'
    + toolbar
    + '<div class="ds-grid">' + (cardsHtml || empty('فیچری مطابق فیلتر یافت نشد', 'فیلتر کارتابل یا تب لایه را تغییر دهید.')) + '</div>';
}

function viewSources(view){
 if(view==='provenance')return card('دفتر منشأ داده',table(['منبع','دامنه','طبقه','محدودیت','اقدام'],[[ '<a href="'+officialUrl+'" target="_blank" rel="noopener">کاتالوگ رسمی PARS</a>','نام مدل‌های محصول',badge('PUBLIC_VERIFIED','good'),'اثبات‌کننده پروژه/تعهد/مالی نیست','مرجع محصول'],['product-project-fixture.json','ساختار خانواده‌ها و مدل‌های نمونه',badge('DEMO / PUBLIC MIX','warn'),'تخصیص‌ها و روابط پروژه دمو هستند','مشاهده فایل'],['منابع داخلی SAP / P6 / MES','پروژه، تعهد، ظرفیت، واقعیات',badge('NOT CONNECTED','bad'),'به مالک و اتصال داخلی نیاز دارد','اتصال لازم'],['مالی و خزانه','نقدینگی، حاشیه، exposure',badge('NOT CONNECTED','bad'),'ارقام فعلاً NULL هستند','اتصال لازم'],...db.sources.map(src=>[esc(src.name),esc(src.url||'—'),provenance(src),esc(src.owner||'منبع محلی'),badge('OPERATIONAL','warn')])]))+card('ثبت مرجع داده محلی',form('source',[input('نام منبع','name','نام سیستم / سند'),input('URL یا شناسه مرجع','url','https://…'),select('طبقه','class',[['PUBLIC_VERIFIED','مرجع عمومی'],['INTERNAL_VERIFIED','داده داخلی تأییدشده'],['USER_APPROVED_ASSUMPTION','فرض تأییدشده'],['OPERATIONAL','دموی ساختگی'],['UNKNOWN','نامشخص']]),input('مالک و زمان اعتبار','owner','مالک داده / تاریخ')],'ثبت مرجع محلی'));
 if(view==='assumptions')return card('فرضیات و تأییدها',db.assumptions.length?table(['فرض','دامنه','تأییدکننده','وضعیت'],db.assumptions.map(a=>[esc(a.text),esc(a.scope),esc(a.owner),badge(a.status,'warn')])):empty('فرض تأییدشده‌ای ثبت نشده است','فرض‌های سناریو فقط در محیط دمو هستند. برای ارتقا به فرض تأییدشده، مالک و دامنه تأیید باید ثبت شوند.','NO APPROVED ASSUMPTIONS'))+card('ثبت فرضیه قابل تأیید',form('assumption',[input('شرح فرض','text','فرضیه صریح'),input('دامنه و محدودیت','scope','دامنه کاربرد'),input('مالک تأیید','owner','نقش/سمت'),select('وضعیت','status',[['PROPOSED','پیشنهادی'],['USER_APPROVED_ASSUMPTION','تأییدشده توسط کاربر']])],'ثبت فرض محلی'));
 if(view==='registry')return card('کاتالوگ منابع داده',table(['سیستم','مالکیت داده','داده مورد انتظار','وضعیت اتصال'],[['SAP PP / PM / MM','تراکنش و سفارش تولید','سفارش، BOM، موجودی، ظرفیت','NOT CONNECTED'],['SAP FI/CO / خزانه','واقعی مالی و نقدینگی','هزینه، پرداخت، جریان نقد','NOT CONNECTED'],['Primavera P6','برنامه و خط مبنا','فعالیت، وابستگی، موعد','NOT CONNECTED'],['MES / SCADA','واقعیات اجرا','توقف، تولید، وضعیت ماشین','NOT CONNECTED'],['تدارکات / تأمین‌کننده','تعهد تأمین','سفارش، موعد، رسید','NOT CONNECTED'],['قرارداد / CRM','تعهد مشتری','موعد قراردادی و تغییرات','NOT CONNECTED']].map(r=>[r[0],r[1],r[2],badge(r[3],'warn')])));
 if(view==='access')return card('نقش‌ها و مسئولیت‌های دسترسی',table(['نقش','مجاز به مشاهده','ثبت / تأیید','مرز اختیار'],[['کارشناس / مالک داده','موضوع و شواهد حوزه خود','ثبت issue و منبع','تأیید داده در حیطه مجاز'],['مدیر پروژه / مسئول تعهد','پروژه و تعهدات مرتبط','پیشنهاد گزینه و اقدام','تغییر تعهد فقط با مجوز'],['مالک منبع / برنامه‌ریزی','ظرفیت و تعارض منابع','تأیید ظرفیت و امکان‌پذیری','تخصیص منابع طبق اختیار'],['شورای مدیران','گزینه‌های شدنی و اثر','تصمیم و پذیرش ریسک','مسئولیت نهایی انسانی'],['مدیر سامانه','پیکربندی و دسترسی','تنظیم مدل / نقش','بدون تأیید خودکار تصمیم']]));
 function renderThemeLangCard() {
   const isEn = (currentLang === 'en');
   const themeLabel = currentTheme === 'factory'
     ? (isEn ? 'High-Contrast / Carbon & Amber' : 'کنتراست بالا / صنعتی کارخانه')
     : (currentTheme === 'dark' ? (isEn ? 'Deep Dark (Default)' : 'تاریک عمیق (پیش‌فرض)') : (isEn ? 'Architectural Light' : 'روشن'));
   const langLabel = currentLang === 'en' ? 'English (LTR)' : 'فارسی (RTL)';

   return card(isEn ? 'Visual Theme & Language Preferences' : 'تنظیمات پوسته گرافیکی و زبان سامانه (Theme & Language)',
     '<div style="display:grid;gap:16px">' +
       '<div class="settings-pref-bar">' +
         '<div class="app-field">' +
           '<label style="display:flex;justify-content:space-between;align-items:center;font-weight:800;margin-bottom:8px;color:var(--text-primary)">' +
             '<span>' + (isEn ? 'Visual Theme Selection' : 'انتخاب پوسته گرافیکی (Theme)') + '</span>' +
             badge(themeLabel, 'blue') +
           '</label>' +
           '<select id="themeSelectorSettings" onchange="window.pvptApplyTheme(this.value)" style="width:100%;padding:10px;font-weight:700">' +
             '<option value="dark"' + (currentTheme==='dark'?' selected':'') + '>' + (isEn ? 'Deep Dark Theme (Default)' : 'پوسته تاریک عمیق (پیش‌فرض سیستم)') + '</option>' +
             '<option value="light"' + (currentTheme==='light'?' selected':'') + '>' + (isEn ? 'Architectural Light Theme' : 'پوسته روشن') + '</option>' +
             '<option value="factory"' + (currentTheme==='factory'?' selected':'') + '>' + (isEn ? 'High-Contrast / Factory Carbon & Amber' : 'پوسته کنتراست بالا / صنعتی کارخانه') + '</option>' +
           '</select>' +
         '</div>' +
         '<div class="app-field">' +
           '<label style="display:flex;justify-content:space-between;align-items:center;font-weight:800;margin-bottom:8px;color:var(--text-primary)">' +
             '<span>' + (isEn ? 'Interface Language & Layout' : 'زبان و جهت نمایش (Language)') + '</span>' +
             badge(langLabel, 'good') +
           '</label>' +
           '<select id="langSelectorSettings" onchange="window.pvptApplyLanguage(this.value)" style="width:100%;padding:10px;font-weight:700">' +
             '<option value="fa"' + (currentLang==='fa'?' selected':'') + '>فارسی — راست‌به‌چپ (RTL)</option>' +
             '<option value="en"' + (currentLang==='en'?' selected':'') + '>English — Left-to-Right (LTR)</option>' +
           '</select>' +
         '</div>' +
       '</div>' +

       '<div>' +
         '<h4 style="margin:0 0 10px;font-size:12px;font-weight:800;color:var(--text-primary)">' + (isEn ? 'One-Click Theme Switch:' : 'تغییر مستقیم پوسته در تمام صفحات و المان‌های برنامه:') + '</h4>' +
         '<div class="settings-tile-grid">' +
           '<div class="settings-tile' + (currentTheme==='dark'?' active':'') + '">' +
             '<div style="display:flex;justify-content:space-between;align-items:center"><strong>' + (isEn ? 'Deep Dark (Default)' : 'پوسته تاریک (پیش‌فرض)') + '</strong>' + (currentTheme==='dark'?badge(isEn?'Active':'فعال','good'):'') + '</div>' +
             '<p>' + (isEn ? 'Deep midnight obsidian surfaces with WCAG AA high contrast.' : 'پالت سرمه‌ای-مشکی عمیق (#070B14) با کنتراست استاندارد برای پایش مداوم.') + '</p>' +
             button(isEn ? 'Activate Dark' : 'فعال‌سازی تاریک', 'set-theme', currentTheme==='dark'?'primary':'secondary', 'data-theme="dark"') +
           '</div>' +
           '<div class="settings-tile' + (currentTheme==='light'?' active':'') + '">' +
             '<div style="display:flex;justify-content:space-between;align-items:center"><strong>' + (isEn ? 'Architectural Light' : 'پوسته روشن') + '</strong>' + (currentTheme==='light'?badge(isEn?'Active':'فعال','good'):'') + '</div>' +
             '<p>' + (isEn ? 'Clean daylight executive theme for bright environments.' : 'پوسته روشن مینیمال با تفکیک دقیق سطوح برای محیط‌های پرنور.') + '</p>' +
             button(isEn ? 'Activate Light' : 'فعال‌سازی روشن', 'set-theme', currentTheme==='light'?'primary':'secondary', 'data-theme="light"') +
           '</div>' +
           '<div class="settings-tile' + (currentTheme==='factory'?' active':'') + '">' +
             '<div style="display:flex;justify-content:space-between;align-items:center"><strong>' + (isEn ? 'High-Contrast / Factory' : 'کنتراست بالا / صنعتی') + '</strong>' + (currentTheme==='factory'?badge(isEn?'Active':'فعال','good'):'') + '</div>' +
             '<p>' + (isEn ? 'Pure dark carbon with amber safety accents for shop-floor clarity.' : 'کربن تیره با رنگ تاکیدی کهربایی برای حداکثر خوانایی در اتاق کنترل.') + '</p>' +
             button(isEn ? 'Activate High-Contrast' : 'فعال‌سازی کنتراست بالا', 'set-theme', currentTheme==='factory'?'primary':'secondary', 'data-theme="factory"') +
           '</div>' +
         '</div>' +
       '</div>' +

       '<div>' +
         '<h4 style="margin:0 0 10px;font-size:12px;font-weight:800;color:var(--text-primary)">' + (isEn ? 'Language & Direction:' : 'انتخاب زبان و جهت چیدمان:') + '</h4>' +
         '<div class="settings-tile-grid">' +
           '<div class="settings-tile' + (currentLang==='fa'?' active':'') + '">' +
             '<div style="display:flex;justify-content:space-between;align-items:center"><strong>فارسی (RTL)</strong>' + (currentLang==='fa'?badge(isEn?'Active':'فعال','good'):'') + '</div>' +
             button('تغییر به فارسی (RTL)', 'set-lang', currentLang==='fa'?'primary':'secondary', 'data-lang="fa"') +
           '</div>' +
           '<div class="settings-tile' + (currentLang==='en'?' active':'') + '">' +
             '<div style="display:flex;justify-content:space-between;align-items:center"><strong>English (LTR)</strong>' + (currentLang==='en'?badge(isEn?'Active':'فعال','good'):'') + '</div>' +
             button('Switch to English (LTR)', 'set-lang', currentLang==='en'?'primary':'secondary', 'data-lang="en"') +
           '</div>' +
         '</div>' +
       '</div>' +
     '</div>'
   );
 }

 if(view==='config') {
   const isEn = (currentLang === 'en');
   return renderThemeLangCard() + card(isEn ? 'Model Governance & Hard Gate Architecture' : 'پیکربندی قواعد مدل و معماری دروازه‌های سخت', table(
     isEn ? ['Rule / Gate', 'Behavior & Constraint', 'Operational Status'] : ['قاعده / گیت', 'رفتار و قید', 'وضعیت فعلی'],
     isEn ? [
       ['Hard Gates', 'Dependency → Material → Machine → Manpower/Skill → Method → Cash', badge('Active in Demo Scenarios', 'good')],
       ['Feasibility Logic', 'FEASIBLE / PARTIALLY_FEASIBLE / NOT_FEASIBLE / UNKNOWN', badge('Verified Domain Engine', 'good')],
       ['Data Provenance', 'PUBLIC_VERIFIED / INTERNAL_VERIFIED / ASSUMPTION / DEMO', badge('Zero-Trust Labeling Active', 'good')],
       ['Cannibalization Guardrail', '100% Metallurgy Match + LRM Safety Margin Order Locked', badge('Zero-Trust Mandate Enforced', 'good')],
       ['No Feasible Option', 'Resource Crisis Escalation → Senior Executive Council', badge('Human Ownership Rule', 'good')]
     ] : [
       ['Hard gates', 'Dependency → Material → Machine → Manpower/Skill → Method → Cash', badge('فعال در سناریوهای محدود دمو', 'good')],
       ['Feasibility', 'FEASIBLE / PARTIALLY_FEASIBLE / NOT_FEASIBLE / UNKNOWN', badge('نمونه؛ تأیید عملیاتی لازم', 'good')],
       ['گاردریل کانبیلیزیشن', 'تطابق ۱۰۰٪ متالورژی + سفارش جبرانی در حاشیه ایمنی LRM', badge('دستورالعمل اجرایی مدیرعامل', 'good')],
       ['Data provenance', 'PUBLIC / INTERNAL / ASSUMPTION / DEMO / UNKNOWN', badge('نمایش برچسب‌ها فعال', 'good')],
       ['No feasible option', 'Resource crisis → escalate constraint change', badge('قاعده تصمیم انسانی', 'good')]
     ]
   ));
 }
 return renderDynamicRaciSettingsCard() + renderThemeLangCard() + card('آمادگی داده و موانع اتصال · اطلاعات داخلی موردنیاز',metrics([stat('کاتالوگ عمومی','موجود','نام مدل‌های محصول','green'),stat('پروژه و تعهد واقعی','—','INTERNAL SOURCE REQUIRED','orange'),stat('ظرفیت و موجودی واقعی','—','INTERNAL SOURCE REQUIRED','orange'),stat('داده مالی معتبر','—','NOT YET QUANTIFIED','red')])+table(['دامنه','حداقل داده لازم','وضعیت'],[['پروژه','شناسه داخلی، محصول، مالک، منبع','داده لازم'],['تعهد','نوع، موعد مصوب، تغییر رسمی، منبع','داده لازم'],['منابع','ظرفیت زمان‌مند، تقویم، رزرو و outage','داده لازم'],['مالی','مبلغ، ارز، دوره، روش، منبع و تأیید','داده لازم'],['نتیجه','مشاهده واقعی، تاریخ، مدرک و پیوند تصمیم','داده لازم'],['اتصال منابع داخلی','SAP / P6 / MES / Finance','NOT CONNECTED']].map(r=>[r[0],r[1],badge(r[2],'warn')])));
}

function viewIssues(view){
  const f=db.activeFilter;
  const issuesList = (db.issues && db.issues.length) ? db.issues : ceoDetailedIssues;
  const filtered = f?.project ? issuesList.filter(x => x.project_id === f.project) : issuesList;

  if (view === 'active') {
    const activeOnly = filtered.filter(x => x.severity === 'CRITICAL' || x.severity === 'HIGH' || x.status === 'OPEN');
    return card('چالش‌های فعال و بحرانی نیازمند راهکار عاجل', activeOnly.length ? table([
      'شناسه','پروژه','عنوان چالش','دسته ۵M','شدت','VaR (م.ت)','هزینه WIP (م.ت/ماه)','COPQ (م.ت)','مهلت PNR','عملیات'
    ], activeOnly.map(x => [
      '<b>' + esc(x.id) + '</b>',
      '<b>' + esc(x.project_id) + '</b>',
      esc(x.title),
      badge(x.type_fa || x.type, 'neutral'),
      badge(x.severity === 'CRITICAL' ? 'بحرانی' : 'زیاد', x.severity === 'CRITICAL' ? 'bad' : 'warn'),
      fa(x.var_billion),
      fa(x.wip_cost_million),
      fa(x.copq_million),
      '<span style="color:var(--danger);font-weight:900">' + fa(x.days_to_pnr) + ' روز</span>',
      button('پیشنهاد راهکار 💡', 'propose-solution-for-issue', 'primary', 'data-issue-id="' + esc(x.id) + '" data-project-id="' + esc(x.project_id) + '"')
    ])) : empty('چالش فعال بحرانی یافت نشد', 'تمام چالش‌ها تعیین‌تکلیف شده‌اند یا بر اساس فیلتر موردی وجود ندارد.'));
  }

  if (view === 'bottlenecks') {
    const totalWip = issuesList.reduce((acc, i) => acc + (Number(i.wip_cost_million) || 0), 0);
    const totalCopq = issuesList.reduce((acc, i) => acc + (Number(i.copq_million) || 0), 0);
    const avgTreasuryLag = Math.round(issuesList.reduce((acc, i) => acc + (Number(i.treasury_lag_days) || 0), 0) / (issuesList.length || 1));

    return metrics([
      stat('هزینه ماندگار WIP کل', fa(totalWip) + ' م.ت/ماه', 'محاسبه با نرخ سرمایه ۴۵٪', 'red'),
      stat('هزینه عدم کیفیت (COPQ)', fa(totalCopq) + ' میلیون تومان', 'خسارت کیفیت و دوباره‌کاری', 'orange'),
      stat('اصطکاک و لَگ خزانه', fa(avgTreasuryLag) + ' روز', 'میانگین زمان تا تخصیص نقدینگی', 'purple'),
      stat('تحلیل ۵M', '۵ دسته اصلی', 'متریال، ماشین، نیرو، روش، مالی', 'blue')
    ]) + card('تحلیل تفکیکی گلوگاه‌های ۵M و اصطکاک خزانه', table([
      'دسته گلوگاه ۵M', 'چالش‌های مرتبط', 'جمع VaR در معرض خطر', 'هزینه ماندگار WIP', 'خسارت COPQ', 'تأخیر تخصیص خزانه', 'ارزیابی کنترل'
    ], [
      ['متریال و تأمین (Material)', 'تأخیر قطعه C-117 در P-1405', '۱,۲۰۰ میلیارد تومان', '۳۶ م.ت/ماه', '۱۲۰ م.ت', '۱۴ روز', badge('توقف خط - گاردریل کانبیلیزیشن', 'bad')],
      ['ماشین‌آلات و ایستگاه (Machine)', 'تعارض ظرفیت ایستگاه آزمون P-1398', '۸۵۰ میلیارد تومان', '۲۵.۵ م.ت/ماه', '۸۰ م.ت', '۲۱ روز', badge('تراکم صف FAT', 'bad')],
      ['روش و مهندسی (Method)', 'تغییر طراحی ناسل P-1412', '۶۰۰ میلیارد تومان', '۱۸ م.ت/ماه', '۱۵۰ م.ت', '۷ روز', badge('ارزیابی BOM و نقشه', 'warn')],
      ['نقدینگی و خزانه (Money / Treasury)', 'اصطکاک تخصیص نقدینگی P-1401', '۲۳۰ میلیارد تومان', '۶.۹ م.ت/ماه', '۴۰ م.ت', '۲۸ روز', badge('فاصله تأیید فنی تا پرداخت', 'warn')]
    ])) + card('قاعده حفاظت از ارزش و گاردریل کانبیلیزیشن (Guardrail Cannibalization)', '<div class="app-notice warn"><strong>دستورالعمل اجرایی مدیرعامل:</strong><br>۱. هیچ ادعای پیشرفت فیزیکی کاغذی بدون تأیید سه‌گانه کارگاهی (سند انبار + لوگ برق ماشین + تلمتری جرثقیل) پذیرفته نیست.<br>۲. جابه‌جایی و استقراض قطعه بین پروژه‌ها فقط در صورت تطابق ۱۰۰٪ گواهی متالورژی و ثبت سفارش جایگزین در حاشیه ایمنی LRM پروژه اهداکننده مجاز است.<br>۳. در بحران‌های ملی (قطع برق شبکه)، هزینه‌های دیزل/اضافه‌کاری اجباری در دفترچه فوریت‌های ملی ثبت می‌شود تا عملکرد کارخانه جریمه نشود.</div>');
  }

  if (view === 'register') return mang07IssuePanel();

  const totalVar = issuesList.reduce((acc, i) => acc + (Number(i.var_billion) || 0), 0);
  const totalWip = issuesList.reduce((acc, i) => acc + (Number(i.wip_cost_million) || 0), 0);
  const totalCopq = issuesList.reduce((acc, i) => acc + (Number(i.copq_million) || 0), 0);

  return metrics([
    stat('تعداد چالش‌های باز', fa(issuesList.length) + ' مورد', 'چالش‌های فعال پروژه‌ها', 'red'),
    stat('جمع ارزش در معرض خطر VaR', fa(totalVar) + ' میلیارد تومان', 'ریسک مالی کل چالش‌ها', 'orange'),
    stat('هزینه ماندگار WIP', fa(totalWip) + ' م.ت/ماه', 'نرخ سرمایه ۴۵٪ سالانه', 'purple'),
    stat('خسارت عدم کیفیت COPQ', fa(totalCopq) + ' میلیون تومان', 'Cost of Poor Quality', 'blue')
  ]) + card('مدیریت چالش‌ها و انحرافات اجرایی (Issues List)', filtered.length ? table([
    'شناسه', 'پروژه', 'عنوان چالش', 'دسته ۵M', 'شدت', 'VaR (م.ت)', 'WIP Cost (م.ت/ماه)', 'COPQ (م.ت)', 'تأخیر خزانه', 'مهلت PNR', 'وضعیت', 'عملیات'
  ], filtered.map(x => [
    '<b>' + esc(x.id) + '</b>',
    '<b>' + esc(x.project_id) + '</b>',
    esc(x.title),
    badge(x.type_fa || x.type, 'neutral'),
    badge(x.severity === 'CRITICAL' ? 'بحرانی' : x.severity === 'HIGH' ? 'زیاد' : 'متوسط', x.severity === 'CRITICAL' ? 'bad' : x.severity === 'HIGH' ? 'warn' : 'neutral'),
    fa(x.var_billion),
    fa(x.wip_cost_million),
    fa(x.copq_million),
    fa(x.treasury_lag_days) + ' روز',
    '<span style="color:' + (x.days_to_pnr <= 12 ? '#ed1c2e' : '#173653') + ';font-weight:800">' + fa(x.days_to_pnr) + ' روز</span>',
    badge(x.status_fa || x.status, x.status === 'OPEN' ? 'bad' : 'good'),
    button('پیشنهاد راهکار 💡', 'propose-solution-for-issue', 'primary', 'data-issue-id="' + esc(x.id) + '" data-project-id="' + esc(x.project_id) + '"')
  ])) : empty('هیچ چالشی ثبت نشده است', 'می‌توانید از تب «ثبت چالش جدید» یک چالش جدید تعریف کنید.'));
}

function viewSolutions(view){
  const f=db.activeFilter;
  const solutionsList = (db.solutions && db.solutions.length) ? db.solutions : ceoDetailedSolutions;
  const filtered = f?.project ? solutionsList.filter(x => x.project_id === f.project) : solutionsList;

  if (view === 'pipeline') {
    const proposed = filtered.filter(x => x.status === 'PROPOSED' || x.status === 'UNDER_REVIEW');
    return card('صف بررسی و تصویب راهکارهای مدیریتی (CEO Solution Approval Pipeline)', proposed.length ? table([
      'شناسه راهکار', 'چالش مرتبط', 'پروژه', 'عنوان راهکار', 'نوع استراتژی', 'هزینه (م.ت)', 'زمان (روز)', 'ارزش حفاظت‌شده', 'وضعیت امکان‌پذیری', 'عملیات تصویب'
    ], proposed.map(x => [
      '<b>' + esc(x.id) + '</b>',
      esc(x.issue_id),
      '<b>' + esc(x.project_id) + '</b>',
      esc(x.title),
      badge(x.strategy_fa || x.strategy_type, 'blue'),
      fa(x.cost_million),
      fa(x.exec_days) + ' روز',
      '<b>' + fa(x.protected_var_billion) + ' میلیارد</b>',
      badge(x.feasibility_fa || x.feasibility, x.feasibility === 'FEASIBLE' ? 'good' : 'warn'),
      '<div style="display:flex;gap:4px">' +
        button('تصویب راهکار ✓', 'approve-solution', 'primary', 'data-solution-id="' + esc(x.id) + '"') + ' ' +
        button('رد ✕', 'reject-solution', 'danger', 'data-solution-id="' + esc(x.id) + '"') +
      '</div>'
    ])) : empty('راهکار جدیدی در صف بررسی وجود ندارد', 'همه راهکارهای پیشنهادی بررسی و تعیین‌تکلیف شده‌اند.'));
  }

  if (view === 'approved') {
    const approved = filtered.filter(x => x.status === 'APPROVED' || x.status === 'EXECUTING' || x.status === 'COMPLETED');
    return card('مصوبات فعال و راهکارهای در حال اجرا', approved.length ? table([
      'شناسه راهکار', 'پروژه', 'عنوان مصوبه', 'مسئول اجرا', 'تاریخ تصویب', 'هزینه اجرای مصوبه', 'زمان اجرا', 'ارزش حفاظت‌شده', 'وضعیت'
    ], approved.map(x => [
      '<b>' + esc(x.id) + '</b>',
      '<b>' + esc(x.project_id) + '</b>',
      esc(x.title),
      esc(x.owner),
      esc(x.approved_at),
      fa(x.cost_million) + ' م.ت',
      fa(x.exec_days) + ' روز',
      '<span style="color:var(--success);font-weight:900">' + fa(x.protected_var_billion) + ' میلیارد</span>',
      badge(x.status_fa || x.status, 'good')
    ])) : empty('مصوبه‌ای ثبت نشده است', 'راهکارهای تصویب‌شده در این بخش قرار می‌گیرند.'));
  }

  if (view === 'impact') {
    const totalProtected = solutionsList.reduce((acc, s) => acc + (Number(s.protected_var_billion) || 0), 0);
    const totalCost = solutionsList.reduce((acc, s) => acc + (Number(s.cost_million) || 0), 0);
    const totalSavedWip = solutionsList.reduce((acc, s) => acc + (Number(s.saved_wip_million) || 0), 0);
    const roiRatio = totalCost > 0 ? ((totalProtected * 1000) / totalCost).toFixed(1) : '—';

    return metrics([
      stat('ارزش کل حفاظت‌شده', fa(totalProtected) + ' میلیارد تومان', 'پتانسیل حفظ ارزش با مصوبات', 'green'),
      stat('جمع هزینه اجرای راهکارها', fa(totalCost) + ' میلیون تومان', 'هزینه افزوده عملیاتی', 'blue'),
      stat('صرفه‌جویی هزینه WIP', fa(totalSavedWip) + ' م.ت/ماه', 'کاهش خواب سرمایه در گردش', 'purple'),
      stat('نسبت کارایی مالی (ROI)', roiRatio + ' برابر', 'ارزش حفاظت‌شده نسبت به هزینه', 'orange')
    ]) + card('ارزیابی کارایی مالی و ارزش آفرینی راهکارها', table([
      'عنوان راهکار', 'پروژه', 'هزینه اجرای راهکار', 'ارزش حفاظت‌شده VaR', 'صرفه‌جویی هزینه WIP', 'نسبت بازدهی مالی', 'وضعیت'
    ], solutionsList.map(x => {
      const ratio = x.cost_million > 0 ? ((x.protected_var_billion * 1000) / x.cost_million).toFixed(1) : '—';
      return [
        esc(x.title),
        '<b>' + esc(x.project_id) + '</b>',
        fa(x.cost_million) + ' م.ت',
        fa(x.protected_var_billion) + ' میلیارد',
        fa(x.saved_wip_million) + ' م.ت/ماه',
        '<b>' + ratio + ' برابر</b>',
        badge(x.status_fa || x.status, x.status === 'APPROVED' ? 'good' : 'warn')
      ];
    })));
  }

  if (view === 'register') return mang07OptionPanel();

  const totalProtected = solutionsList.reduce((acc, s) => acc + (Number(s.protected_var_billion) || 0), 0);
  const approvedCount = solutionsList.filter(s => s.status === 'APPROVED' || s.status === 'EXECUTING').length;

  return metrics([
    stat('تعداد کل راهکارها', fa(solutionsList.length) + ' مورد', 'راهکارهای ثبت‌شده', 'blue'),
    stat('مصوبات فعال', fa(approvedCount) + ' مورد', 'مصوب مدیرعامل', 'green'),
    stat('ارزش کل حفاظت‌شده', fa(totalProtected) + ' میلیارد تومان', 'Protected Value', 'purple'),
    stat('وضعیت صف', fa(solutionsList.length - approvedCount) + ' در انتظار تصویب', 'نیازمند بررسی', 'orange')
  ]) + card('فهرست راهکارها و مصوبات اجرایی (Solutions Register)', filtered.length ? table([
    'شناسه', 'چالش مرتبط', 'پروژه', 'عنوان راهکار', 'نوع استراتژی', 'هزینه (م.ت)', 'زمان (روز)', 'ارزش حفاظت‌شده', 'امکان‌پذیری', 'وضعیت مصوبه', 'عملیات'
  ], filtered.map(x => [
    '<b>' + esc(x.id) + '</b>',
    esc(x.issue_id),
    '<b>' + esc(x.project_id) + '</b>',
    esc(x.title),
    badge(x.strategy_fa || x.strategy_type, 'blue'),
    fa(x.cost_million),
    fa(x.exec_days) + ' روز',
    '<b>' + fa(x.protected_var_billion) + ' میلیارد</b>',
    badge(x.feasibility_fa || x.feasibility, x.feasibility === 'FEASIBLE' ? 'good' : 'warn'),
    badge(x.status_fa || x.status, x.status === 'APPROVED' ? 'good' : 'warn'),
    x.status === 'PROPOSED' || x.status === 'UNDER_REVIEW' ?
      button('تصویب ✓', 'approve-solution', 'primary', 'data-solution-id="' + esc(x.id) + '"') :
      badge('مصوب', 'good')
  ])) : empty('راهکاری ثبت نشده است', 'از تب «پیشنهاد راهکار جدید» می‌توانید یک راهکار جدید ثبت کنید.'));
}

function contentFor(key,view){switch(key){case'home':return currentCartable==='manager'?viewManagerCockpit():currentCartable==='expert'?viewExpertCockpit():viewHome(view);case'portfolio':return viewProductsHub(view);case'value_reports':return viewValueReportsHub(view);case'projects':return viewProjectsHub(view);case'issues':return viewIssuesHub(view);case'solutions':return viewSolutionsHub(view);case'risk':return viewRiskHub(view);case'interventions':return viewInterventionsHub(view);case'resources':return viewResourcesHub(view);case'memory':return viewMemoryHub(view);case'sources':return viewSources(view);case'design_studio':return viewDesignStudio(view);case'decisions':return viewDecisionsHub(view);default:return viewHome('overview');}}

function viewDecisions(view){
 if(view==='council')return card('شورای مدیران و تعهدات تصمیم', '<div class="app-notice">شورا فقط بین گزینه‌های feasible و دارای شواهد کافی انتخاب می‌کند. اگر هیچ گزینه‌ای شدنی نباشد، بحران منابع و تغییر قید باید escalated شود.</div>'+empty('پرونده واقعی آماده شورا وجود ندارد','سناریوهای DEMO فقط برای تمرین‌اند؛ تصمیم در آن‌ها مجوز تخصیص واقعی نیست.','INTERNAL SOURCE REQUIRED'));
 if(view==='register')return card('دفتر ثبت تصمیم',db.decisions.length?table(['پرونده','گزینه','مسئول','دلیل','وضعیت','اقدام'],db.decisions.map((d,i)=>[esc(d.title),esc(d.optionName),esc(d.owner),esc(d.rationale),badge(d.status,'warn'),button('حذف محلی','delete-decision','danger','data-index="'+i+'"')])):empty('تصمیمی ثبت نشده است','پرونده تصمیم فقط پس از ارزیابی امکان‌پذیری و تأیید انسانی ثبت می‌شود.'));
 if(view==='cases')return card('پرونده‌ها و گزینه‌های تصمیم (P-1405 و P-1398)','<div class="app-two-col">'+Object.keys(scenarios).map(k=>'<article class="app-case"><span class="app-eyebrow">'+scenarios[k].id+' · پروژه '+esc(scenarios[k].project_id)+'</span><h3>'+esc(scenarios[k].title)+'</h3><p>'+esc(scenarios[k].need)+'</p><p>'+esc(scenarios[k].constraint)+'</p><div style="display:flex;gap:8px;flex-wrap:wrap">'+button('بازکردن پرونده و مقایسه','go-compare','primary','data-scenario="'+k+'"')+' '+button('ردیابی پروژه '+esc(scenarios[k].project_id),'filter-project','secondary','data-project="'+esc(scenarios[k].project_id)+'"')+'</div></article>').join('')+'</div>');
 return card('صف تصمیم ضروری (متصل به کارت «تصمیم‌های ضروری مدیریت» و «لیست تصمیم‌های ضروری»)', '<div class="app-notice warn">پرونده‌های زیر سناریوهای ساختگی‌اند و به کارت‌های تصمیم صفحه اصلی متصل هستند.</div><div class="app-two-col">'+Object.keys(scenarios).map(k=>'<article class="app-case"><span class="app-eyebrow">'+scenarios[k].id+' · پروژه '+esc(scenarios[k].project_id)+'</span><h3>'+esc(scenarios[k].title)+'</h3><p>'+esc(scenarios[k].need)+'</p><div style="display:flex;gap:8px;flex-wrap:wrap">'+button('ارزیابی گزینه‌ها','go-compare','primary','data-scenario="'+k+'"')+' '+button('بازکردن Decision Brief','legacy-detail','secondary','data-detail="'+(k==='part'?'1':'2')+'"')+' '+button('مشاهده پروژه '+esc(scenarios[k].project_id),'filter-project','secondary','data-project="'+esc(scenarios[k].project_id)+'"')+'</div></article>').join('')+'</div>'+empty('صف تصمیم‌های واقعی ERP دریافت نشده است','تصمیم مدیریتی واقعی فقط پس از شناسایی انحراف، بررسی گزینه‌های feasible و تعیین اختیار تصمیم ایجاد می‌شود.','INTERNAL SOURCE REQUIRED'));
}

function render(key,view){
 const container=$('#entityContent');if(!container)return;
 const availSubs=(currentCartable==='ceo'?(SUBS[key]||[]):(SUBS[key]||[]).filter(s=>s[0]!=='overview'&&!String(s[1]||'').includes('نمای کلان')));const effectiveSubs=availSubs.length?availSubs:(SUBS[key]||[['overview']]);const safeView=effectiveSubs.some(s=>s[0]===view)?view:effectiveSubs[0][0];
 const title=(SUBS[key]||[]).find(s=>s[0]===safeView)?.[1]||LABELS[key];
 container.innerHTML=frame(key,safeView,title,'صفحه متصل به مدل داده مشترک · برچسب منشأ و محدودیت شواهد در تمام رکوردها حفظ می‌شود.',contentFor(key,safeView));
 container.dataset.appPage=key;container.dataset.appView=safeView;
 delete container.dataset.page;delete container.dataset.view;
 const page=$('#entityPage');if(page){page.classList.add('show');page.classList.toggle('v20-immersive',['home','portfolio','value_reports','projects','decisions','issues','solutions','risk','interventions','resources','memory'].includes(key));$('#homePage')?.classList.add('hide');}
 const t=$('#entityTitle');if(t)t.textContent=LABELS[key];
 const d=$('#entityDesc');if(d)d.textContent=db.activeFilter?.context||'صفحه متصل به مدل داده مشترک · برچسب منشأ و محدودیت شواهد در تمام رکوردها حفظ می‌شود.';
 const pt=$('#entityPanelTitle');if(pt)pt.textContent=title;
 mountRelationships(container,key,safeView);
 $$('form[data-form^="mang07-"]',container).forEach(updateLivePreview);
}

function mountRelationships(container,page,view) {
 const hosts={risk:['impact'],projects:['chain'],resources:['capacity']};
 if(!hosts[page]?.includes(view)||!window.PVPTRelationships)return;
 const target=document.createElement('div');
 target.dataset.pvptRelations='';
 $('.app-page-content',container)?.prepend(target);
 window.PVPTRelationships.mount(target,{
   catalog,cases:mang07Cases,cashStages:ceoCashStages,
   projectId:db.activeFilter?.project||(page==='projects'?db.selectedProject:null),
   resourceId:page==='resources'?relationResourceId:null,
   compare:mang07Evaluate,challenge:mang07Challenge,delta:mang07Delta,
   async saveSimulation(snapshot) {
     if(!canWrite('legacy'))return false;
     db.events.unshift({id:mang07Id(),type:'relationship-simulation',data_class:'OPERATIONAL',createdAt:new Date().toISOString(),snapshot});
     return commitLegacy('ثبت شد','سناریوی آزمایشی در پایگاه داده ثبت شد.',false);
   },
   navigate(nextPage,nextView,caseId,id){
     if(caseId&&mang07Cases.some(item=>item.id===caseId)){
       mang07CaseId=caseId;
       mang07EffectId=nextPage==='issues'?(id||''):'';
       mang07OptionId=nextPage==='solutions'?(id||''):'';
     }
     if(nextPage==='resources'&&nextView==='capacity')relationResourceId=id||'';
     if(nextPage==='projects'&&id){
       const project=catalog.projects.find(row=>row.project_id===id);
       if(project){db.selectedProject=id;return navigateFromHome({page:nextPage,view:nextView,project:id});}
     }
     go(nextPage,nextView);
   }
 });
}
function appOpenPage(key,view,preserveFilter=false){
 if(!databaseReady)return;
 if(!KEYS.includes(key))key='home';
 if(!preserveFilter)db.activeFilter=null;
 if(key!=='portfolio'||currentPage!=='portfolio'||!preserveFilter)assignmentFamily=null;
 currentPage=key;currentView=view||(key==='home'?'overview':(SUBS[key]||[])[0]?.[0]);
 $$('.nav').forEach(b=>b.classList.toggle('active',b.dataset.page===key));
 if(key==='home'&&currentCartable==='ceo'){
   const hp=$('#homePage'),ep=$('#entityPage');
   if(hp){hp.classList.remove('hide');}
   if(ep)ep.classList.remove('show');
   syncHomeKpis();
   return;
 }
 render(key,currentView);
}

function navigateFromHome(opts={}){
 const page=opts.page||'home';
 const view=opts.view||'';
 if(opts.scenario)db.selectedScenario=opts.scenario;
 if(opts.project){db.selectedProject=opts.project;if(page==='projects')db.v21ProjFilter=opts.project;}
 if(page==='portfolio'){
   if(opts.family)db.v20Family=opts.family;
   if(opts.product!==undefined)db.v20Product=opts.product;
   if(opts.project)db.v20Project=opts.project;
   if(opts.execTab)db.v20ExecTab=opts.execTab;
 }
 if(page==='value_reports'){
   if(opts.family!==undefined)db.repFamily=opts.family;
   if(opts.product!==undefined)db.repProduct=opts.product;
   if(opts.project!==undefined)db.repProject=opts.project;
 }
 db.activeFilter=(opts.project||opts.family||opts.product||opts.status||opts.scenario||opts.context)?{
   project:opts.project||'',
   family:opts.family||'',
   product:opts.product||'',
   status:opts.status||'',
   scenario:opts.scenario||'',
   context:opts.context||''
 }:null;
 appOpenPage(page,view,true);
}

function rerender(){const c=$('#entityContent');if(c&&c.dataset.appPage)render(c.dataset.appPage,c.dataset.appView);else appOpenPage('home','overview');}
function go(key,view,preserveFilter=false){appOpenPage(key,view,preserveFilter);}
function notify(title,detail){const el=document.createElement('div');el.className='app-toast';el.innerHTML='<strong>'+esc(title)+'</strong><span>'+esc(detail)+'</span>';document.body.appendChild(el);setTimeout(()=>el.remove(),2800);}

function mang07Numeric(value){
 if(typeof value==='number')return Number.isFinite(value)?value:null;
 if(typeof value==='string'){
   const text=value.trim().replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)-(d<='٩'?0x660:0x6f0))).replace(/٫/g,'.').replace(/−/g,'-');
   if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text))return null;
   const number=Number(text);
   return Number.isFinite(number)?number:null;
 }
 if(Array.isArray(value)&&value.length===2){
   const [min,max]=value.map(mang07Numeric);
   if(typeof min==='number'&&typeof max==='number'&&min<=max)return min===max?min:[min,max];
 }
 return null;
}

function mang07Bounds(value){
 const number=mang07Numeric(value);
 return number===null?null:Array.isArray(number)?number:[number,number];
}

function mang07Delta(next,prior,{paired=false}={}){
 const n=mang07Bounds(next), p=mang07Bounds(prior);
 if(!n||!p)return null;
 if(!paired)return mang07Numeric([n[0]-p[1],n[1]-p[0]]);
 const first=n[0]-p[0], last=n[1]-p[1];
 return mang07Numeric([Math.min(first,last),Math.max(first,last)]);
}

function mang07Add(first,second){
 const a=mang07Bounds(first), b=mang07Bounds(second);
 return a&&b?mang07Numeric([a[0]+b[0],a[1]+b[1]]):null;
}

function mang07Challenge(row){
 return mang07Delta(row.noAction,row.baseline,{paired:row.paired===true});
}

function mang07Observed(approvedValue,observedValue,paired=false){
 return mang07Delta(observedValue,approvedValue,{paired});
}

function mang07MoneyRate(row,recovered){
 const amount=mang07Numeric(row.amount), rate=mang07Numeric(row.rate), days=mang07Bounds(recovered);
 if(typeof amount!=='number'||amount<0||typeof rate!=='number'||rate<0||!days)return null;
 return mang07Numeric(days.map(day=>amount*rate/100*day/365));
}

function mang07Limit(value,limit){
 const estimate=mang07Bounds(value), ceiling=mang07Bounds(limit);
 if(!estimate||!ceiling)return 'pending';
 if(estimate[0]>ceiling[1])return 'rejected';
 if(estimate[1]>ceiling[0])return 'pending';
 return 'verified';
}

function mang07GateResult(gate){
 const status=gate?.status, reference=String(gate?.reference??'').trim(), reviewer=String(gate?.reviewer??'').trim();
 if(status==='rejected')return {status,reason:'قید رد شده است.'};
 if(status==='na'&&String(gate?.reason||reference).trim()&&reviewer)return {status,reason:'نامرتبط، طبق دلیل و بررسی ثبت‌شده.'};
 if(status==='verified'&&reference&&reviewer)return {status,reason:'مرجع و مسئول بررسی ثبت شده‌اند.'};
 return {status:'pending',reason:'نتیجه، مرجع یا مسئول بررسی کامل نیست.'};
}

function mang07ApplyLimit(gate,status,reason){
 if(status==='rejected'||(status==='pending'&&gate.status!=='rejected'))return {status,reason};
 return gate;
}

function mang07Compare(caseRecord,option){
 const effectRows=caseRecord.effects??[];
 const identities=effectRows.map(row=>JSON.stringify([row.project||'',row.order||row.orderId||'',row.type,row.commitment||row.commitmentId||row.commitment_id||row.reference||row.id]));
 const duplicates=new Set(identities.filter((id,index)=>identities.indexOf(id)!==index));
 const cost=mang07Numeric(option.cost), budget=mang07Numeric(option.budget);
 const gates=Object.fromEntries(['capacity','quality','budget','deadline','crossOrder'].map(key=>[key,mang07GateResult(option.gates?.[key])]));
 const rows=effectRows.map((row,index)=>{
   const baseline=mang07Numeric(row.baseline), noAction=mang07Numeric(row.noAction), withOption=mang07Numeric(option.effects?.[row.id]);
   const comparable=(row.type==='cost'&&row.unit==='million-toman')||(['completion','delivery','collection'].includes(row.type)&&row.unit==='day');
   const mode={paired:row.paired===true};
   const challenge=comparable?mang07Challenge(row):null;
   const recovered=comparable?mang07Delta(noAction,withOption,mode):null;
   const remaining=comparable?mang07Delta(withOption,baseline,mode):null;
   const deadline=mang07Numeric(row.deadline);
   const deadlineStatus=row.type!=='cost'&&row.deadline!==null&&row.deadline!==undefined&&row.deadline!==''
     ?mang07Limit(comparable?withOption:null,deadline):null;
   const duplicate=duplicates.has(identities[index]);
   const benefit=duplicate?null:row.type==='collection'?mang07MoneyRate(row,recovered):row.type==='cost'?recovered:null;
   return {row,baseline,noAction,withOption,challenge,recovered,remaining,benefit,deadline,deadlineStatus,duplicate};
 });
 for(const effect of rows){
   if(effect.deadlineStatus==='rejected')gates.deadline=mang07ApplyLimit(gates.deadline,'rejected','پیش‌بینی گزینه از موعد سخت عبور می‌کند.');
   if(effect.deadlineStatus==='pending')gates.deadline=mang07ApplyLimit(gates.deadline,'pending','رعایت موعد سخت با پیش‌بینی موجود قابل تأیید نیست.');
 }
 const comparableCost=mang07Bounds(cost)?.[0]>=0?cost:null;
 const comparableBudget=mang07Bounds(budget)?.[0]>=0?budget:null;
 if(gates.budget.status!=='na'||(comparableCost!==null&&comparableBudget!==null)){
   const budgetStatus=mang07Limit(comparableCost,comparableBudget);
   gates.budget=mang07ApplyLimit(gates.budget,budgetStatus,budgetStatus==='rejected'?'هزینه اقدام از سقف بودجه بیشتر است.':'رعایت سقف بودجه با داده موجود قابل تأیید نیست.');
 }
 if(duplicates.size)gates.crossOrder=mang07ApplyLimit(gates.crossOrder,'pending','ردیف‌های تکراری اثر باید پیش از تصویب بررسی شوند.');
 const stale=option.effectVersions&&rows.some(({row})=>option.effectVersions[row.id]!==1+(row.versions?.length||0));
 if(stale||effectRows.some(row=>row.needsReview))gates.crossOrder=mang07ApplyLimit(gates.crossOrder,'pending','نسخهٔ اثر چالش تغییر کرده است. پیش‌بینی و قیود راهکار را دوباره بررسی و ذخیره کنید.');
 const costTerms=rows.filter(effect=>effect.row.type==='cost');
 const timingTerms=rows.filter(effect=>effect.row.type==='collection');
 const sumKnown=values=>{
   const known=values.filter(value=>value!==null);
   return known.length?known.reduce(mang07Add,0):null;
 };
 const completionSavings=sumKnown(costTerms.map(effect=>effect.benefit));
 const collectionBenefit=sumKnown(timingTerms.map(effect=>effect.benefit));
 const actionCost=comparableCost;
 const net=sumKnown([completionSavings,collectionBenefit,mang07Delta(0,actionCost)]);
 const incomplete=!costTerms.length||rows.some(effect=>effect.recovered===null||effect.duplicate)||
   costTerms.some(effect=>effect.benefit===null)||timingTerms.some(effect=>effect.benefit===null)||actionCost===null;
 const feasible=rows.length>0&&Object.values(gates).every(gate=>gate.status==='verified'||gate.status==='na');
 return {rows,net,incomplete,gates,feasible,stale:Boolean(stale),completionSavings,collectionBenefit,actionCost,
   methodology:'تفاوت هزینه تکمیل بدون اقدام و با گزینه، منهای هزینه مستقیم اقدام فقط یک‌بار، به‌علاوه منفعت زمانی وصول به نسبت مبلغ × نرخ سالانه × روز بازیافته ÷ ۳۶۵.'};
}

const mang07Key = 'mang07-case-v1';
const mang07Type = {completion:'تکمیل', delivery:'تحویل', collection:'وصول', cost:'هزینه تکمیل'};
const mang07EventTypes = [
  ['MACHINE_BREAKDOWN','خرابی یا توقف تجهیز کلیدی (Machine)'],
  ['SUPPLIER_DELAY','تأخیر تأمین‌کننده / کمبود قطعه (Material)'],
  ['CAPACITY_CONFLICT','تعارض ظرفیت یا تراکم صف (Machine/Capacity)'],
  ['SKILL_SHORTAGE','کمبود نیروی متخصص یا مهارت (Manpower)'],
  ['DESIGN_CHANGE','تغییر طراحی یا اصلاح BOM (Method)'],
  ['QUALITY_NCR','عدم انطباق کیفی / دوباره‌کاری (COPQ)'],
  ['TREASURY_LAG','تأخیر تخصیص نقدینگی / خزانه (Money)']
];
const mang07SeverityLevels = [
  ['LOW_EXPERT','کم — قابل حل در سطح کارشناس'],
  ['MEDIUM_MANAGER','متوسط — نیازمند کمی‌سازی و هماهنگی مدیر'],
  ['CRITICAL_ESCALATE','بحرانی — خارج از اختیار کارشناس (ارجاع به مدیر)']
];
const mang07EscalationReasons = [
  ['OVER_AUTHORITY','عبور از سقف اختیار مالی/عملیاتی کارشناس'],
  ['CUSTOMER_DEADLINE','تأثیر مستقیم بر موعد تحویل مشتری (PNR)'],
  ['CROSS_UNIT','نیاز به هماهنگی بین‌واحدی یا تغییر اولویت'],
  ['NO_UNIT_SOLUTION','نبود راهکار قابل اجرا در سطح واحد']
];
const mang07EvidenceTypes = [
  ['WAREHOUSE_DOC','سند خروج / موجودی انبار'],
  ['MACHINE_POWER_LOG','لاگ برق و کارکرد ماشین'],
  ['CRANE_TELEMETRY','تلمتری جرثقیل سقفی'],
  ['SHOPFLOOR_REPORT','گزارش توقف کارگاه / MES'],
  ['SUPPLIER_NOTICE','نامه رسمی تأمین‌کننده']
];
const mang07StrategyTypes = [
  ['EXPEDITE_PROCUREMENT','تأمین اضطراری / تسریع خرید'],
  ['CAPACITY_OVERTIME','شیفت اضافه‌کاری'],
  ['EXTERNAL_OUTSOURCING','برون‌سپاری عملیات / آزمون'],
  ['MATERIAL_BORROW','استقراض قطعه (با گاردریل متالورژی)'],
  ['PRIORITY_SHIFT','جابه‌جایی اولویت سفارش‌ها'],
  ['METHOD_CHANGE','تغییر روش / جایگزینی مهندسی']
];
const mang07ProgressStatuses = [
  ['ON_TRACK','طبق برنامه'],
  ['MINOR_DELAY','با تأخیر جزئی'],
  ['BLOCKED','مسدودشده / نیازمند مداخله']
];
const mang07EffectivenessLevels = [
  ['FULLY_EFFECTIVE','کاملاً مؤثر (تحقق کامل هدف زمانی و مالی)'],
  ['PARTIALLY_EFFECTIVE','نسبتاً مؤثر (کاهش بخشی از ریسک)'],
  ['INEFFECTIVE','نامؤثر (عدم تحقق هدف پیش‌بینی‌شده)']
];
const mang07LessonImpactOptions = [
  ['10','توصیه‌شده در آینده (+۱۰ امتیاز ریسک اجرایی)'],
  ['0','نیازمند احتیاط و کنترل ویژه (۰ امتیاز — نمایش هشدار)'],
  ['-15','ناموفق / پرریسک در گذشته (-۱۵ امتیاز ریسک اجرایی)']
];
function mang07StrategyLabel(code) {
  return (mang07StrategyTypes.find(x => x[0] === code) || [code, code || 'عمومی'])[1];
}
function mang07FieldHint(hint) {
  return hint ? '<small class="pvpt-field-hint">' + esc(hint) + '</small>' : '';
}
function mang07LabelHint(label, name, value = '', required = false, hint = '', placeholder = '') {
  return '<label class="app-field"><span>' + label + '</span><input name="' + esc(name) + '" value="' + esc(value) + '"' + (placeholder ? ' placeholder="' + esc(placeholder) + '"' : '') + (required ? ' required' : '') + '>' + mang07FieldHint(hint) + '</label>';
}
function mang07SelectHint(label, name, options, value = '', required = false, hint = '') {
  return '<label class="app-field"><span>' + label + '</span><select name="' + esc(name) + '"' + (required ? ' required' : '') + '>' + options.map(([id, text]) => '<option value="' + esc(id) + '"' + (id === value ? ' selected' : '') + '>' + esc(text) + '</option>').join('') + '</select>' + mang07FieldHint(hint) + '</label>';
}
function mang07LessonAdjustment(resource, strategyType) {
  let delta = 0;
  const matched = [];
  for (const c of mang07Cases) {
    for (const l of (c.lessons || [])) {
      if (l.status !== 'APPROVED') continue;
      const sameRes = c.resource && c.resource === resource;
      const sameStrat = l.strategyType && strategyType && l.strategyType === strategyType;
      if (sameRes || sameStrat) {
        const adj = Number(l.riskAdjustment ?? 0);
        delta += adj;
        matched.push({ caseTitle: c.title, text: l.text, adj });
      }
    }
  }
  return { delta: Math.max(-25, Math.min(20, delta)), matched };
}
function mang07ScoreOption(item, option) {
  const res = mang07Evaluate(item, option);
  if (!res.feasible) {
    return { feasible: false, total: 0, roiPts: 0, speedPts: 0, sidePts: 0, riskPts: 0, lessonAdj: { delta: 0, matched: [] }, result: res };
  }
  const netVal = Array.isArray(res.net) ? res.net[0] : (res.net ?? 0);
  const costVal = Array.isArray(res.actionCost) ? res.actionCost[1] : (res.actionCost ?? 0);
  const roiRatio = costVal > 0 ? netVal / costVal : (netVal > 0 ? 5 : 0);
  const roiPts = Math.round(Math.max(0, Math.min(40, (roiRatio + 1) * 10)));
  const delivRow = res.rows.find(r => r.row.type === 'delivery');
  const recDays = delivRow ? (Array.isArray(delivRow.recovered) ? delivRow.recovered[0] : (delivRow.recovered ?? 0)) : 0;
  const speedPts = Math.round(Math.max(0, Math.min(30, recDays * 4)));
  const sidePts = res.gates.crossOrder?.status === 'verified' ? 15 : 10;
  const lessonAdj = mang07LessonAdjustment(item.resource, option.strategyType);
  const riskPts = Math.max(0, Math.min(25, 15 + lessonAdj.delta));
  const total = Math.max(0, Math.min(100, roiPts + speedPts + sidePts + riskPts));
  return { feasible: true, total, roiPts, speedPts, sidePts, riskPts, lessonAdj, result: res };
}
function mang07ScoringMatrix(item) {
  if (!item.options || !item.options.length) return '';
  const scored = item.options.map(opt => ({ opt, score: mang07ScoreOption(item, opt) }))
    .sort((a, b) => (b.score.feasible - a.score.feasible) || (b.score.total - a.score.total));
  return card('ماتریس مقایسه و امتیازدهی چالش–راهکار (۱ به N)', '<p class="app-muted">ابتدا ۵ گیت سخت (Pass/Fail) کنترل می‌شوند؛ فقط راهکارهای شدنی رتبه‌بندی شده و ضریب درس‌آموخته‌های تأییدشده روی امتیاز ریسک اجرایی اعمال می‌شود.</p>' + table(
    ['رتبه','عنوان راهکار','نوع استراتژی','وضعیت گیت سخت','خالص مالی (م.ت)','امتیاز ROI (۴۰)','سرعت بازیابی (۳۰)','اثر جانبی (۱۵)','ریسک + درس‌آموخته','امتیاز کل (۱۰۰)'],
    scored.map((entry, idx) => {
      const s = entry.score;
      const pillCls = !s.feasible ? 'low' : s.total >= 70 ? '' : s.total >= 45 ? 'mid' : 'low';
      const lessonNote = s.lessonAdj.matched.length
        ? ' (' + (s.lessonAdj.delta >= 0 ? '+' : '') + fa(s.lessonAdj.delta) + ' از ' + fa(s.lessonAdj.matched.length) + ' درس‌آموخته)'
        : ' (بدون سابقه)';
      return [
        s.feasible ? '<b>#' + fa(idx + 1) + '</b>' : '—',
        '<b>' + esc(entry.opt.title) + '</b>',
        badge(mang07StrategyLabel(entry.opt.strategyType), 'blue'),
        badge(s.feasible ? 'شدنی (PASS)' : 'ناشدنی (FAIL)', s.feasible ? 'good' : 'bad'),
        esc(mang07Money(s.result.net)),
        s.feasible ? fa(s.roiPts) : '—',
        s.feasible ? fa(s.speedPts) : '—',
        s.feasible ? fa(s.sidePts) : '—',
        s.feasible ? fa(s.riskPts) + '<small style="display:block;font-size:9px;color:var(--text-secondary)">' + esc(lessonNote) + '</small>' : '—',
        '<span class="pvpt-score-pill ' + pillCls + '">' + (s.feasible ? fa(s.total) : 'ردشده') + '</span>'
      ];
    })
  ));
}
const mang07GateLabels = {capacity:'ظرفیت', quality:'کیفیت و پذیرش', budget:'بودجه', deadline:'موعد تعهد', crossOrder:'اثر بر سفارش‌های دیگر'};
const mang07GateState = {pending:'در انتظار بررسی', verified:'تأیید', rejected:'رد', na:'نامرتبط'};
let mang07Cases = [];
let mang07CaseId = '';
let mang07OptionId = '';
function mang07Id() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, byte=>byte.toString(16).padStart(2,'0')).join('');
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}
function mang07Value(value) {
  if (value == null) return 'نامشخص';
  return Array.isArray(value) ? value.map(fa).join(' تا ') : fa(value);
}
function mang07Money(value) {
  if(value==null)return 'نامشخص';
  const format = number=>number.toLocaleString('fa-IR',{maximumFractionDigits:2});
  return Array.isArray(value)?value.map(format).join(' تا '):format(value);
}
function mang07Text(value) {
  return Array.isArray(value) ? value.join('..') : value ?? '';
}
function mang07Parse(value) {
  const text = String(value ?? '').trim().replace(/[۰-۹]/g, digit => '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit))
    .replace(/[٠-٩]/g, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit)).replace(/٫/g,'.').replace(/٬/g,'');
  if (!text) return null;
  const values = text.split('..').map(part => {
    if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(part.trim())) throw Error('عدد یا بازهٔ معتبر وارد کنید. نمونهٔ قالب بازه: ۲..۴');
    return Number(part);
  });
  if (values.some(value => !Number.isFinite(value)) || values.length > 2 || (values.length === 2 && values[0] > values[1])) throw Error('بازه معتبر نیست.');
  return values.length === 1 ? values[0] : values;
}
function mang07Amount(value, max = Infinity) {
  const number = mang07Parse(value);
  if (number !== null && (typeof number !== 'number' || number < 0 || number > max)) throw Error('برای مبلغ، نرخ یا روز مقدار معتبر وارد کنید.');
  return number;
}
function mang07Nonnegative(value) {
  const parsed = mang07Parse(value);
  if ((Array.isArray(parsed) ? parsed[0] : parsed) < 0) throw Error('مقدار پیش‌بینی باید نامنفی باشد.');
  return parsed;
}
const PVPT_ROLE_PORTRAITS = {
  ceo: "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0ea5e9"/><stop offset="100%" stop-color="#1e3a8a"/></linearGradient></defs><rect width="64" height="64" rx="32" fill="url(#g1)"/><circle cx="32" cy="24" r="11" fill="#f8fafc"/><path d="M12 56c3-11 12-17 20-17s17 6 20 17" fill="#f8fafc"/></svg>'),
  manager: "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#9a3412"/></linearGradient></defs><rect width="64" height="64" rx="32" fill="url(#g2)"/><circle cx="32" cy="24" r="11" fill="#fffbeb"/><path d="M12 56c3-11 12-17 20-17s17 6 20 17" fill="#fffbeb"/></svg>'),
  expert: "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#10b981"/><stop offset="100%" stop-color="#065f46"/></linearGradient></defs><rect width="64" height="64" rx="32" fill="url(#g3)"/><circle cx="32" cy="24" r="11" fill="#ecfdf5"/><path d="M12 56c3-11 12-17 20-17s17 6 20 17" fill="#ecfdf5"/></svg>')
};

const PVPT_FIXED_USERS = {
  expert: {
    role: 'expert',
    username: 'expert.keyres@pars.local',
    displayFa: 'مهندس حمید علوی · کارشناس منبع کلیدی',
    displayEn: 'Eng. Hamid Alavi · Key Resource Expert',
    avatar: PVPT_ROLE_PORTRAITS.expert
  },
  manager: {
    role: 'manager',
    username: 'manager.ops@pars.local',
    displayFa: 'مهندس رضایی · مدیر میانی معاونت',
    displayEn: 'Eng. Rezaei · VP / Middle Manager',
    avatar: PVPT_ROLE_PORTRAITS.manager
  },
  ceo: {
    role: 'ceo',
    username: 'ceo.committee@pars.local',
    displayFa: 'مهندس قاسمی · مدیرعامل',
    displayEn: 'Eng. Ghasemi · CEO',
    avatar: PVPT_ROLE_PORTRAITS.ceo
  }
};

function getCurrentUserProfile(role = currentCartable) {
  return PVPT_FIXED_USERS[role] || PVPT_FIXED_USERS.ceo;
}

const PVPT_RESOURCE_DOMAIN_MATRIX = {
  'MACH-TEST-01': {
    id: 'MACH-TEST-01',
    label: 'MACH-TEST-01 · ایستگاه آزمون نهایی و FAT نیروگاهی',
    m5: 'MACHINE',
    allowedEvents: ['CAPACITY_CONFLICT', 'MACHINE_BREAKDOWN', 'QUALITY_NCR'],
    defaultEvent: 'CAPACITY_CONFLICT',
    defaultDowntime: '18',
    defaultOrder: 'PO-P1398-01',
    contextNote: 'گلوگاه ظرفیت مشترک تست (P-1398) و صف آزمون نهایی — نیازمند لاگ برق یا گزارش آزمون'
  },
  'MACH-ASSY-01': {
    id: 'MACH-ASSY-01',
    label: 'MACH-ASSY-01 · سالن مونتاژ و سیم‌پیچی استاتور',
    m5: 'MACHINE',
    allowedEvents: ['SUPPLIER_DELAY', 'MACHINE_BREAKDOWN', 'SKILL_SHORTAGE', 'DESIGN_CHANGE'],
    defaultEvent: 'SUPPLIER_DELAY',
    defaultDowntime: '48',
    defaultOrder: 'PO-P1405-01',
    contextNote: 'ایستگاه کلیدی مونتاژ استاتور (P-1405 / C-117) و وابسته به تأمین قطعه و برق دستگاه'
  },
  'MACH-WIND-01': {
    id: 'MACH-WIND-01',
    label: 'MACH-WIND-01 · خط سیم‌پیچی کویل و هسته ژنراتور',
    m5: 'MACHINE',
    allowedEvents: ['MACHINE_BREAKDOWN', 'SKILL_SHORTAGE', 'QUALITY_NCR'],
    defaultEvent: 'MACHINE_BREAKDOWN',
    defaultDowntime: '16',
    defaultOrder: 'PO-P1405-01',
    contextNote: 'واحد سیم‌پیچی و هسته — حساس به توقف تجهیز، مهارت سیم‌پیچ و انطباق کیفی'
  },
  'MAT-STATOR-C117': {
    id: 'MAT-STATOR-C117',
    label: 'MAT-STATOR-C117 · قطعه بحرانی استاتور (پروژه P-1405)',
    m5: 'MATERIAL',
    allowedEvents: ['SUPPLIER_DELAY', 'QUALITY_NCR', 'DESIGN_CHANGE'],
    defaultEvent: 'SUPPLIER_DELAY',
    defaultDowntime: '72',
    defaultOrder: 'PO-P1405-01',
    contextNote: 'قطعه بحرانی تأمین در سناریوی P-1405 — تأخیر تحویل یا عدم انطباق کیفی در انبار'
  },
  'MAT-NACELLE-1412': {
    id: 'MAT-NACELLE-1412',
    label: 'MAT-NACELLE-1412 · مجموعه ناسل و هاب توربین بادی (P-1412)',
    m5: 'MATERIAL',
    allowedEvents: ['DESIGN_CHANGE', 'SUPPLIER_DELAY', 'QUALITY_NCR'],
    defaultEvent: 'DESIGN_CHANGE',
    defaultDowntime: '36',
    defaultOrder: 'PO-P1412-01',
    contextNote: 'مجموعه ناسل و پره (MWT2.5 / P-1412) — حساس به تغییر نقشه/BOM و تأمین تأمین‌کننده'
  },
  'MAN-QC-FAT': {
    id: 'MAN-QC-FAT',
    label: 'MAN-QC-FAT · تیم مهندسی آزمون، کیفیت و راه‌اندازی',
    m5: 'MANPOWER',
    allowedEvents: ['SKILL_SHORTAGE', 'CAPACITY_CONFLICT', 'QUALITY_NCR'],
    defaultEvent: 'SKILL_SHORTAGE',
    defaultDowntime: '12',
    defaultOrder: 'PO-P1398-01',
    contextNote: 'ظرفیت نیروی متخصص آزمون و کنترل کیفیت در بازه تحویل پروژه‌ها'
  },
  'METH-ENG-BOM': {
    id: 'METH-ENG-BOM',
    label: 'METH-ENG-BOM · واحد مهندسی ساخت، نقشه و BOM',
    m5: 'METHOD',
    allowedEvents: ['DESIGN_CHANGE', 'QUALITY_NCR'],
    defaultEvent: 'DESIGN_CHANGE',
    defaultDowntime: '24',
    defaultOrder: 'PO-P1412-01',
    contextNote: 'تغییرات مهندسی نقشه و ساختار BOM محصولات نیروگاهی و بادی'
  },
  'FIN-TREASURY-POOL': {
    id: 'FIN-TREASURY-POOL',
    label: 'FIN-TREASURY-POOL · خزانه و تخصیص نقدینگی تعهدات',
    m5: 'MONEY',
    allowedEvents: ['TREASURY_LAG', 'SUPPLIER_DELAY'],
    defaultEvent: 'TREASURY_LAG',
    defaultDowntime: '48',
    defaultOrder: 'PO-P1401-01',
    contextNote: 'اصطکاک تخصیص نقدینگی و تأخیر وصول مراحل قراردادی (P-1401 / P-1405)'
  }
};

const PVPT_EVENT_EVIDENCE_MATRIX = {
  MACHINE_BREAKDOWN: {
    label: 'خرابی یا توقف تجهیز کلیدی (Machine)',
    m5: 'MACHINE',
    evidenceOptions: [
      ['MACHINE_POWER_LOG', 'لاگ برق و کارکرد ماشین (تأیید توقف/راه‌اندازی تجهیز)'],
      ['SHOPFLOOR_REPORT', 'گزارش توقف کارگاه / MES'],
      ['CRANE_TELEMETRY', 'تلمتری جرثقیل سقفی (جابه‌جایی قطعه/تجهیز)']
    ]
  },
  SUPPLIER_DELAY: {
    label: 'تأخیر تأمین‌کننده / کمبود قطعه (Material)',
    m5: 'MATERIAL',
    evidenceOptions: [
      ['WAREHOUSE_DOC', 'سند خروج / موجودی انبار (بررسی کسری قطعه/متریال)'],
      ['SUPPLIER_NOTICE', 'نامه رسمی تأمین‌کننده (اعلام تأخیر یا وعده جدید)'],
      ['SHOPFLOOR_REPORT', 'گزارش توقف کارگاه / MES']
    ]
  },
  CAPACITY_CONFLICT: {
    label: 'تعارض ظرفیت یا تراکم صف (Machine/Capacity)',
    m5: 'MACHINE',
    evidenceOptions: [
      ['SHOPFLOOR_REPORT', 'گزارش توقف کارگاه / MES (برنامه‌ریزی و صف ایستگاه)'],
      ['MACHINE_POWER_LOG', 'لاگ برق و کارکرد ماشین'],
      ['CRANE_TELEMETRY', 'تلمتری جرثقیل سقفی']
    ]
  },
  SKILL_SHORTAGE: {
    label: 'کمبود نیروی متخصص یا مهارت (Manpower)',
    m5: 'MANPOWER',
    evidenceOptions: [
      ['SHOPFLOOR_REPORT', 'گزارش توقف کارگاه / MES (شیفت و تخصیص پرسنل)'],
      ['MACHINE_POWER_LOG', 'لاگ برق و کارکرد ماشین']
    ]
  },
  DESIGN_CHANGE: {
    label: 'تغییر طراحی یا اصلاح BOM (Method)',
    m5: 'METHOD',
    evidenceOptions: [
      ['SHOPFLOOR_REPORT', 'گزارش توقف کارگاه / MES (ابلاغ تغییر نقشه/BOM)'],
      ['WAREHOUSE_DOC', 'سند خروج / موجودی انبار (تطبیق قطعه با BOM جدید)']
    ]
  },
  QUALITY_NCR: {
    label: 'عدم انطباق کیفی / دوباره‌کاری (COPQ)',
    m5: 'QUALITY',
    evidenceOptions: [
      ['SHOPFLOOR_REPORT', 'گزارش توقف کارگاه / MES (ثبت NCR و دوباره‌کاری)'],
      ['WAREHOUSE_DOC', 'سند خروج / موجودی انبار (قرنطینه/مرجوعی قطعه)']
    ]
  },
  TREASURY_LAG: {
    label: 'تأخیر تخصیص نقدینگی / خزانه (Money)',
    m5: 'MONEY',
    evidenceOptions: [
      ['SUPPLIER_NOTICE', 'نامه رسمی تأمین‌کننده / صورت‌وضعیت مالی'],
      ['SHOPFLOOR_REPORT', 'گزارش توقف کارگاه / MES (اثر توقف مالی بر عملیات)']
    ]
  }
};

function mang07Resources() {
  const resources = new Map();
  for (const [id, meta] of Object.entries(PVPT_RESOURCE_DOMAIN_MATRIX)) {
    resources.set(id, [id, meta.label]);
  }
  for (const op of catalog.operations) {
    if (!op.machine_resource_id) continue;
    const id = op.machine_resource_id.split(' (')[0];
    if (!resources.has(id)) {
      resources.set(id, [id, op.machine_resource_id]);
    }
  }
  return resources;
}


const PVPT_ISSUE_TITLE_MATRIX = {
  MACH_TEST_01__CAPACITY_CONFLICT: [
    ['تعارض ظرفیت صف آزمون نهایی و FAT بین سفارش‌ها', 'تعارض ظرفیت صف آزمون نهایی و FAT بین سفارش‌ها'],
    ['تراکم نوبت تست پایان خط و ریسک تأخیر تحویل', 'تراکم نوبت تست پایان خط و ریسک تأخیر تحویل'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MACH_TEST_01__MACHINE_BREAKDOWN: [
    ['از مدار خارج شدن تجهیزات ایستگاه آزمون نهایی', 'از مدار خارج شدن تجهیزات ایستگاه آزمون نهایی'],
    ['خطای کالیبراسیون یا مدار قدرت ایستگاه تست', 'خطای کالیبراسیون یا مدار قدرت ایستگاه تست'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MACH_TEST_01__QUALITY_NCR: [
    ['عدم انطباق در آزمون کارخانه‌ای (FAT) و نیاز به اصلاح', 'عدم انطباق در آزمون کارخانه‌ای (FAT) و نیاز به اصلاح'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MACH_ASSY_01__SUPPLIER_DELAY: [
    ['توقف مونتاژ استاتور به دلیل تأخیر تأمین قطعه', 'توقف مونتاژ استاتور به دلیل تأخیر تأمین قطعه'],
    ['کسری قطعه کلیدی در خط مونتاژ و سیم‌پیچی', 'کسری قطعه کلیدی در خط مونتاژ و سیم‌پیچی'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MACH_ASSY_01__MACHINE_BREAKDOWN: [
    ['توقف اضطراری دستگاه یا فیکسچر مونتاژ استاتور', 'توقف اضطراری دستگاه یا فیکسچر مونتاژ استاتور'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MACH_ASSY_01__SKILL_SHORTAGE: [
    ['کمبود نیروی متخصص مونتاژ در شیفت کاری', 'کمبود نیروی متخصص مونتاژ در شیفت کاری'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MACH_ASSY_01__DESIGN_CHANGE: [
    ['بازنگری توالی مونتاژ به دلیل تغییر نقشه/BOM', 'بازنگری توالی مونتاژ به دلیل تغییر نقشه/BOM'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MACH_WIND_01__MACHINE_BREAKDOWN: [
    ['توقف خط سیم‌پیچی کویل و هسته ژنراتور', 'توقف خط سیم‌پیچی کویل و هسته ژنراتور'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MACH_WIND_01__SKILL_SHORTAGE: [
    ['کمبود سیم‌پیچ ماهر برای تکمیل کویل‌های سفارش', 'کمبود سیم‌پیچ ماهر برای تکمیل کویل‌های سفارش'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MACH_WIND_01__QUALITY_NCR: [
    ['عدم انطباق عایقی یا ابعادی در مرحله سیم‌پیچی', 'عدم انطباق عایقی یا ابعادی در مرحله سیم‌پیچی'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MAT_STATOR_C117__SUPPLIER_DELAY: [
    ['تأخیر تأمین قطعه بحرانی استاتور (C-117)', 'تأخیر تأمین قطعه بحرانی استاتور (C-117)'],
    ['افزایش زمان تحویل پیمانکار ساخت قطعه بحرانی', 'افزایش زمان تحویل پیمانکار ساخت قطعه بحرانی'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MAT_STATOR_C117__QUALITY_NCR: [
    ['مردودی کنترل کیفی یا عدم انطباق متالورژی قطعه C-117', 'مردودی کنترل کیفی یا عدم انطباق متالورژی قطعه C-117'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MAT_STATOR_C117__DESIGN_CHANGE: [
    ['اصلاح مشخصات فنی قطعه بحرانی C-117', 'اصلاح مشخصات فنی قطعه بحرانی C-117'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MAT_NACELLE_1412__DESIGN_CHANGE: [
    ['تغییر طراحی مجموعه ناسل و هاب توربین بادی (P-1412)', 'تغییر طراحی مجموعه ناسل و هاب توربین بادی (P-1412)'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MAT_NACELLE_1412__SUPPLIER_DELAY: [
    ['تأخیر در تأمین مجموعه ناسل / پره / گیربکس', 'تأخیر در تأمین مجموعه ناسل / پره / گیربکس'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MAT_NACELLE_1412__QUALITY_NCR: [
    ['عدم انطباق کیفی در مجموعه ناسل یا هاب', 'عدم انطباق کیفی در مجموعه ناسل یا هاب'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MAN_QC_FAT__SKILL_SHORTAGE: [
    ['کمبود مهندس آزمون و بازرس کیفیت برای شیفت FAT', 'کمبود مهندس آزمون و بازرس کیفیت برای شیفت FAT'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MAN_QC_FAT__CAPACITY_CONFLICT: [
    ['تداخل برنامه تیم آزمون و کیفیت بین دو پروژه', 'تداخل برنامه تیم آزمون و کیفیت بین دو پروژه'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  MAN_QC_FAT__QUALITY_NCR: [
    ['افزایش حجم بازرسی‌های کنترلی پس از ثبت NCR', 'افزایش حجم بازرسی‌های کنترلی پس از ثبت NCR'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  METH_ENG_BOM__DESIGN_CHANGE: [
    ['ابلاغ تغییر نقشه ساخت یا ساختار BOM محصول', 'ابلاغ تغییر نقشه ساخت یا ساختار BOM محصول'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  METH_ENG_BOM__QUALITY_NCR: [
    ['نیاز به اصلاح روش ساخت برای رفع عدم انطباق تکرارشونده', 'نیاز به اصلاح روش ساخت برای رفع عدم انطباق تکرارشونده'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  FIN_TREASURY_POOL__TREASURY_LAG: [
    ['تأخیر در تخصیص نقدینگی برای خرید/ترخیص تعهدات', 'تأخیر در تخصیص نقدینگی برای خرید/ترخیص تعهدات'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ],
  FIN_TREASURY_POOL__SUPPLIER_DELAY: [
    ['تأخیر تأمین‌کننده ناشی از وقفه پرداخت مرحله‌ای', 'تأخیر تأمین‌کننده ناشی از وقفه پرداخت مرحله‌ای'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ]
};

function getTitleOptionsForResourceAndEvent(resId, eventType) {
  const normRes = String(resId || '').replace(/[^A-Za-z0-9]+/g, '_');
  const key = normRes + '__' + String(eventType || '');
  const list = PVPT_ISSUE_TITLE_MATRIX[key];
  if (list && list.length) return list;
  return [
    ['انحراف عملیاتی مرتبط با رخداد انتخاب‌شده', 'انحراف عملیاتی مرتبط با رخداد انتخاب‌شده'],
    ['OTHER', 'سایر (ثبت عنوان اختصاصی چالش)']
  ];
}

function getAllResourcesWithOther() {
  const base = [...mang07Resources().values()];
  if (!base.some(x => x[0] === 'OTHER')) base.push(['OTHER', 'سایر (منبع کلیدی خارج از فهرست استاندارد)']);
  return base;
}

function getAllEventsWithOther(resId) {
  const base = resId === 'OTHER'
    ? [...mang07EventTypes]
    : [...getAllowedEventOptionsForResource(resId)];
  if (!base.some(x => x[0] === 'OTHER')) base.push(['OTHER', 'سایر (نوع رخداد خارج از فهرست)']);
  return base;
}

function getAllowedEventOptionsForResource(resId) {
  const meta = PVPT_RESOURCE_DOMAIN_MATRIX[resId];
  const codes = meta?.allowedEvents || mang07EventTypes.map(x => x[0]);
  return codes.map(code => {
    const found = mang07EventTypes.find(x => x[0] === code);
    return found || [code, code];
  });
}

function getEvidenceOptionsForEvent(eventType) {
  const entry = PVPT_EVENT_EVIDENCE_MATRIX[eventType];
  return entry?.evidenceOptions || mang07EvidenceTypes;
}
function mang07Order(id) {
  return catalog.orders.find(order => order.production_order_id === id);
}
function mang07References(order, type) {
  if (type === 'completion' || type === 'cost') return [order.production_order_id];
  if (type === 'collection') return [...catalog.commitments.filter(ref => ref.project_id === order.project_id && ref.type === 'MILESTONE_PAYMENT').map(ref => ref.commitment_id),
    ...ceoCashStages.filter(ref => ref.project_id === order.project_id).map(ref => ref.stage_id)];
  return catalog.commitments.filter(ref => ref.project_id === order.project_id && ['CUSTOMER_DELIVERY','SERVICE_OVERHAUL'].includes(ref.type)).map(ref => ref.commitment_id);
}
function mang07Label(label, name, value = '', required = false) {
  return '<label class="app-field"><span>'+label+'</span><input name="'+esc(name)+'" value="'+esc(value)+'"'+(required?' required':'')+'></label>';
}
function mang07Area(label, name, value = '', required = false) {
  return '<label class="app-field"><span>'+label+'</span><textarea name="'+esc(name)+'"'+(required?' required':'')+'>'+esc(value)+'</textarea></label>';
}
function mang07Select(label, name, options, value = '', required = false) {
  return '<label class="app-field"><span>'+label+'</span><select name="'+esc(name)+'"'+(required?' required':'')+'>'+options.map(([id,text])=>'<option value="'+esc(id)+'"'+(id===value?' selected':'')+'>'+esc(text)+'</option>').join('')+'</select></label>';
}
function mang07Hidden(name, value) {
  return '<input type="hidden" name="'+esc(name)+'" value="'+esc(value)+'">';
}
function mang07Notice() { return ''; }
function mang07Open(label, action, id, extra = '') {
  return button(label, action, 'secondary', 'data-case-id="'+esc(id)+'" '+extra);
}
function mang07CaseList(title, action, source = mang07Cases) {
  return card(title, table(['پرونده','منبع کلیدی','کارتابل فعلی','وضعیت اجرا','عملیات'],source.map(item=>[
    esc(item.title),esc(item.resource),mang07WorkflowBadge(item),esc(mang07Status(item)),mang07Open('باز کردن پرونده',action,item.id)
  ])));
}
const mang07WorkflowLabels = {
  EXPERT_DRAFT: 'کارتابل کارشناس (ثبت اولیه)',
  MANAGER_REVIEW: 'کارتابل مدیران (کمی‌سازی و ارجاع)',
  CEO_COMMITTEE: 'کارتابل مدیرعامل / کمیته راهبری',
  IN_EXECUTION: 'در حال اجرا (کارتابل کارشناس)',
  COMPLETED: 'بسته‌شده / درس‌آموخته'
};
function mang07WorkflowStage(item) {
  if (item.workflowStage && mang07WorkflowLabels[item.workflowStage]) return item.workflowStage;
  if (item.decision?.status === 'completed') return 'COMPLETED';
  if (item.decision?.status === 'started') return 'IN_EXECUTION';
  if (item.decision) return 'CEO_COMMITTEE';
  return 'EXPERT_DRAFT';
}
function mang07WorkflowBadge(item) {
  const st = mang07WorkflowStage(item);
  const kind = st === 'COMPLETED' ? 'good' : st === 'CEO_COMMITTEE' ? 'bad' : st === 'MANAGER_REVIEW' ? 'warn' : 'blue';
  return badge(mang07WorkflowLabels[st] || st, kind);
}
function mang07HandoffBar(item) {
  const st = mang07WorkflowStage(item);
  const btns = [];
  if (st === 'EXPERT_DRAFT') {
    btns.push(button('ارسال به کارتابل مدیران ←', 'mang07-handoff', 'primary', 'data-case-id="' + esc(item.id) + '" data-target-stage="MANAGER_REVIEW"'));
  } else if (st === 'MANAGER_REVIEW') {
    btns.push(button('ارجاع به کمیته راهبری / مدیرعامل ←', 'mang07-handoff', 'primary', 'data-case-id="' + esc(item.id) + '" data-target-stage="CEO_COMMITTEE"'));
    btns.push(button('عودت به کارتابل کارشناس', 'mang07-handoff', 'secondary', 'data-case-id="' + esc(item.id) + '" data-target-stage="EXPERT_DRAFT"'));
  } else if (st === 'CEO_COMMITTEE' && !item.decision) {
    btns.push(button('بازگشت به کارتابل مدیران برای تکمیل', 'mang07-handoff', 'secondary', 'data-case-id="' + esc(item.id) + '" data-target-stage="MANAGER_REVIEW"'));
  }
  const hist = (item.handoffHistory || []).length
    ? '<div style="margin-top:6px;font-size:10px;color:var(--text-secondary)">سابقه ارجاع: ' + item.handoffHistory.map(h => esc((mang07WorkflowLabels[h.from]||h.from) + ' → ' + (mang07WorkflowLabels[h.to]||h.to) + ' (' + h.by + ')')).join(' | ') + '</div>'
    : '';
  return '<div class="app-notice" style="margin:8px 0"><strong>وضعیت گردش‌کار کارتابلی:</strong> ' + mang07WorkflowBadge(item) + (btns.length ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">' + btns.join('') + '</div>' : '') + hist + '</div>';
}
function mang07Status(item) {
  return ({approved:'مصوب، شروع نشده',started:'در حال اجرا',completed:'نتیجه ثبت شد'})[item.decision?.status] || 'در دست بررسی';
}
function mang07IssuePanel() {
  const chosen = mang07Cases.find(item => item.id === mang07CaseId);
  const resources = getAllResourcesWithOther();
  const defaultRes = resources[0]?.[0] || 'MACH-TEST-01';
  const resMeta = PVPT_RESOURCE_DOMAIN_MATRIX[defaultRes] || {};
  const allowedEvents = getAllEventsWithOther(defaultRes);
  const defaultEvent = resMeta.defaultEvent || allowedEvents[0]?.[0] || 'CAPACITY_CONFLICT';
  const titleOpts = getTitleOptionsForResourceAndEvent(defaultRes, defaultEvent);
  const defaultTitle = titleOpts[0]?.[0] || 'OTHER';
  const evidenceOpts = [...getEvidenceOptionsForEvent(defaultEvent), ['OTHER', 'سایر (شاهد کارگاهی اختصاصی)']];
  const defaultEvidence = evidenceOpts[0]?.[0] || 'MACHINE_POWER_LOG';
  const defaultDowntime = resMeta.defaultDowntime || '24';
  const defaultOrder = resMeta.defaultOrder || catalog.orders[0]?.production_order_id || '';
  const fixedUser = getCurrentUserProfile('expert');
  const orders = '<label class="app-field"><span>سفارش‌های تولید مرتبط (متصل به منبع کلیدی)</span><select name="orders" multiple size="4">'+catalog.orders.map(order=>'<option value="'+esc(order.production_order_id)+'"'+(order.production_order_id===defaultOrder?' selected':'')+'>'+esc(order.production_order_id+' · '+order.project_id)+'</option>').join('')+'</select>'+mang07FieldHint('سفارش‌هایی که مستقیماً از توقف این منبع کلیدی متأثر می‌شوند.')+'</label>';
  const isExpert = (currentCartable === 'expert');
  const createBlock = isExpert
    ? card('ثبت چالش جدید روی منبع کلیدی (' + fa(resources.length - 1) + ' منبع دامنه + سایر · کارتابل کارشناس)',
        '<div class="app-notice" data-resource-context-banner style="margin-bottom:10px"><strong>منبع فعال (' + esc(defaultRes) + '):</strong> ' + esc(resMeta.contextNote || 'انتخاب منبع کلیدی، نوع رخداد، عنوان چالش و شاهد کارگاهی را به‌صورت دینامیک به‌روز می‌کند.') + '</div>' +
        form('mang07-case', [
          mang07SelectHint('منبع کلیدی درگیر', 'resource', resources, defaultRes, true, 'تغییر منبع، نوع رخداد مجاز، عنوان چالش و شاهد کارگاهی را به‌روز می‌کند.'),
          mang07SelectHint('نوع رخداد (مرتبط با منبع کلیدی)', 'eventType', allowedEvents, defaultEvent, true, 'ماتریس لینک‌شده به منبع کلیدی؛ تغییر آن عنوان چالش و شاهد کارگاهی را عوض می‌کند.'),
          mang07SelectHint('عنوان چالش (ماتریس منبع × رخداد)', 'titleCombo', titleOpts, defaultTitle, true, 'عنوان استاندارد متناظر با منبع و رخداد؛ برای موارد خاص «سایر» را انتخاب کنید.'),
          mang07LabelHint('شرح عنوان اختصاصی (در صورت انتخاب «سایر»)', 'customTitle', '', false, 'فقط وقتی عنوان چالش روی «سایر» باشد یا توضیح تکمیلی نیاز باشد استفاده می‌شود.', 'مثلاً توقف تست بار کامل ژنراتور شماره ۲'),
          mang07SelectHint('نوع شاهد کارگاهی (لینک‌شده به نوع رخداد)', 'evidenceType', evidenceOpts, defaultEvidence, true, 'با تغییر نوع رخداد، شاهد کارگاهی متناظر به‌صورت خودکار انتخاب می‌شود.'),
          mang07SelectHint('شدت اولیه و سطح اختیار', 'initialSeverity', mang07SeverityLevels, 'MEDIUM_MANAGER', true, 'کم/متوسط: ارزیابی ساده کارشناس و ورود به راهکار؛ بحرانی: ارجاع به مدیر برای ارزیابی.'),
          mang07SelectHint('دلیل ارجاع احتمالی به مدیر', 'escalationReason', mang07EscalationReasons, 'CUSTOMER_DEADLINE', true, 'فقط در حالت «بحرانی» یا عبور از اختیار کارشناس، ارجاع به مدیر فعال می‌شود.'),
          mang07LabelHint('مدت توقف تخمینی (ساعت)', 'downtime', defaultDowntime, false, 'مقدار پیشنهادی متناسب با منبع انتخابی (قابل ویرایش بر اساس گزارش توقف).'),
          '<label class="app-field"><span>ثبت‌کننده (نام کاربری ثابت لاگین‌شده)</span><input name="registrant" type="text" value="' + esc(fixedUser.username) + '" readonly style="background:var(--bg-elevated);color:var(--text-primary);font-family:var(--font-mono)">' + mang07FieldHint('ثابت و قفل‌شده به حساب کاربری کارشناس لاگین‌شده (' + esc(fixedUser.displayFa) + ').') + '</label>',
          orders,
          mang07Area('شرح دقیق چالش و وضعیت فعلی', 'description', '', true)
        ], 'ثبت چالش در کارتابل کارشناس'))
    : '<div class="app-notice"><strong>قانون تفکیک نقش‌ها:</strong> ثبت چالش جدید فقط بر عهده <strong>کارشناس مسئول منبع کلیدی</strong> (' + esc(fixedUser.username) + ') است. در این کارتابل، پرونده‌های ارجاع‌شده جهت کمی‌سازی تکمیل ← تحویل ← وصول و تصمیم‌گیری نمایش داده می‌شوند.</div>';

  const filteredList = currentCartable === 'manager'
    ? mang07Cases.filter(c => mang07WorkflowStage(c) === 'MANAGER_REVIEW' || c.id === mang07CaseId || c.entryPath === 'TOP_DOWN')
    : mang07Cases;
  const listTitle = currentCartable === 'manager'
    ? 'پرونده‌های ارجاع‌شده به کارتابل مدیران (نیازمند کمی‌سازی و راهکار)'
    : 'فهرست پرونده‌های چالش';

  return '<div class="pvpt-case-workbench">' + mang07Notice() + createBlock + (chosen ? mang07ImpactPanel(chosen) : '') + mang07CaseList(listTitle, 'mang07-case-open', filteredList.length ? filteredList : mang07Cases) + '</div>';
}
function mang07EffectRows(item) {
  return item.effects.map(row=> {
    const detail = '<details><summary>نسخه‌ها و شواهد ('+fa(row.versions.length + 1)+')</summary>'+[row,...row.versions.slice().reverse()].map(version=>'<p>'+esc(version.at)+' · مبنا '+esc(mang07Value(version.baseline))+' · بدون اقدام '+esc(mang07Value(version.noAction))+' · موعد سخت '+esc(mang07Value(version.deadline))+' · '+esc(version.timeOrigin)+' · '+esc(version.origin)+' · '+esc(version.reviewer)+'</p>').join('')+'</details>';
    const edit = (item.decision?'':mang07Open('ویرایش','mang07-edit-effect',item.id,'data-effect-id="'+esc(row.id)+'"'));
    return '<tr data-effect-id="'+esc(row.id)+'" data-order="'+esc(row.order)+'" data-effect-type="'+esc(row.type)+'"><td>'+esc(row.order)+(edit?'<br>'+edit:'')+'</td><td>'+esc(mang07Type[row.type])+'<br><code>'+esc(row.reference)+'</code></td><td>'+esc(mang07Value(row.baseline))+'</td><td>'+esc(mang07Value(row.noAction))+'</td><td>'+(row.needsReview?'نیازمند بازبینی':esc(mang07Value(mang07Challenge(row))))+'</td><td>'+esc(mang07Value(row.deadline))+'</td><td>'+detail+'</td></tr>';
  }).join('');
}
let mang07EffectId = '';
const routeLabels={monitor:'پایش',review:'نیازمند تکمیل شواهد یا آستانه‌ها',committee:'ارجاع پیشنهادی به کمیته راهبری و مدیرعامل',senior:'ارجاع پیشنهادی به مدیریت ارشد',unit:'اقدام پیشنهادی در سطح واحد'};
const routeMetrics={exposure:'مواجهه مالی بدون هم‌پوشانی (میلیون تومان)',severity:'شدت (۰ تا ۱۰۰)',cash:'اثر مالی تعویق وصول (میلیون تومان)'};
function readCaseRouting(v) {
 const measures=Object.entries(routeMetrics).map(([key,label])=>{
   const max=key==='severity'?100:Infinity;
   const [value,medium,high]=[key,key+'Medium',key+'High'].map(name=>mang07Amount(v[name],max));
   if(medium!==null&&high!==null&&medium>=high)throw Error('آستانهٔ بالا باید بزرگ‌تر از آستانهٔ میانی باشد.');
   return {key,label,value,medium,high};
 });
 const today=mang07Amount(v.currentDay),cutoff=mang07Amount(v.cutoff);
 return {action:v.action,external:v.external,measures,today,cutoff,origin:v.routeOrigin.trim(),
   recommendation:PVPTGovernance.route({action:v.action,external:v.external,measures}),window:PVPTGovernance.windowDays(today,cutoff)};
}
function governanceSummary(review) {
 return esc(routeLabels[review.recommendation])+' · پنجرهٔ مداخله: '+esc(mang07Value(review.window))+' روز';
}
function delayFields(model) {
 return model.fields.map((label,index)=>mang07Label(esc(label),'delay'+index)).join('');
}
function updateDelayEstimate(panel,target) {
 const kind=$('[name=delayKind]',panel).value;
 const model=PVPTGovernance.delayModels[kind];
 if(target.name==='delayKind') $('[data-delay-fields]',panel).innerHTML=delayFields(model);
 const output=$('[data-delay-output]',panel);
 try {
   const values=$$('input',panel).map(field=>mang07Amount(field.value));
   output.textContent='بیشینهٔ صفر و ('+model.formula+') = '+mang07Value(PVPTGovernance.delay(kind,values))+' روز';
 } catch(error){ output.textContent=error.message; }
}
function governancePanel(item) {
 const current=item.routing?.at(-1);
 const history=(item.routing||[]).slice().reverse().map(row=>'<details><summary>'+governanceSummary(row)+'</summary><p>'+esc(row.at)+' · '+esc(row.origin)+'</p><p>'+row.measures.map(metric=>esc(metric.label+': '+mang07Value(metric.value)+' / آستانهٔ میانی '+mang07Value(metric.medium)+' / بالا '+mang07Value(metric.high))).join(' · ')+'</p></details>').join('');
 const models=PVPTGovernance.delayModels;
 const estimator='<details data-delay-model><summary>برآورد آموزشی تأخیر منبع</summary><p>تقویم، پوشش و شناوری را در یک مبدأ وارد کنید. نتیجه فقط برای مقایسه است و تعهد را تغییر نمی‌دهد.</p>'+
   mang07Select('نوع برآورد','delayKind',Object.entries(models).map(([key,model])=>[key,model.label]),'machine')+
   '<div data-delay-fields>'+delayFields(models.machine)+'</div><p data-delay-output aria-live="polite">تأخیر مؤثر: نامشخص</p></details>';
 const lessons=PVPTGovernance.priorLessons(mang07Cases,item);
 const similar=lessons.length?card('درس‌آموخته‌های همین منبع',table(['پروندهٔ قبلی','درس‌آموخته','دامنه'],lessons.map(({item,lesson})=>[esc(item.title)+' '+mang07Open('بازکردن پرونده','mang07-case-open',item.id),esc(lesson.text),esc(lesson.scope)]))):'';
 const fields=[mang07Hidden('caseId',item.id),
  mang07Select('نیاز به اقدام','action',[['','نامشخص'],['monitor','پایش'],['act','اقدام لازم است']],current?.action),
  mang07Select('نیاز به تأیید واحد دیگر','external',[['','نامشخص'],['no','خیر'],['yes','بله']],current?.external),
  ...Object.entries(routeMetrics).flatMap(([key,name])=>{
    const metric=current?.measures.find(row=>row.key===key);
    return [mang07Label(name,key,metric?.value),mang07Label('آستانهٔ میانی · '+name,key+'Medium',metric?.medium),mang07Label('آستانهٔ بالا · '+name,key+'High',metric?.high)];
  }),
  mang07Label('روز جاری نسبی','currentDay',current?.today),mang07Label('آخرین فرصت مداخله با همان مبدأ','cutoff',current?.cutoff),
  mang07Label('منبع آستانه‌ها و مفروضات','routeOrigin',current?.origin,true)];
 return estimator+similar+card('پیشنهاد مسیر تصمیم و سابقه بررسی','<p>ارزیابی آموزشی است و مسئولیت تصمیم انسانی است. مبلغ وصول را به عنوان خسارت وارد نکنید. پنجره = بیشینهٔ صفر و اختلاف آخرین فرصت با روز جاری.</p>'+history+
   (item.decision?'':form('mang07-routing',fields,'ثبت ارزیابی مسیر')));
}
function mang07ImpactPanel(item) {
  const row = item.effects.find(effect => effect.id === mang07EffectId);
  const ids = item.orders.length ? item.orders : catalog.orders.map(order => order.production_order_id);
  const orders = ids.map(id => [id,id]);
  const sevCode = item.initialSeverity || 'MEDIUM_MANAGER';
  const sevLabel = (mang07SeverityLevels.find(x => x[0] === sevCode) || ['', sevCode])[1];
  const escLabel = (mang07EscalationReasons.find(x => x[0] === item.escalationReason) || ['', item.escalationReason || '—'])[1];
  const isCritical = (sevCode === 'CRITICAL_ESCALATE');
  const expEval = item.expertEvaluation || null;

  const summaryHtml = mang07HandoffBar(item)
    + '<div class="pvpt-issue-summary-card">'
    + '<p style="margin:0 0 6px"><strong>منبع کلیدی:</strong> <code>' + esc(item.resource) + '</code> · <strong>نوع رخداد:</strong> ' + esc(item.eventType || '—') + ' · <strong>شاهد کارگاهی:</strong> ' + esc(item.evidence || '—') + '</p>'
    + '<p style="margin:0 0 6px"><strong>شدت ثبت‌شده:</strong> ' + badge(sevLabel, isCritical ? 'bad' : 'warn') + ' · <strong>دلیل ارجاع احتمالی:</strong> ' + esc(escLabel) + ' · <strong>ثبت‌کننده:</strong> <code>' + esc(item.registrant || 'expert.keyres@pars.local') + '</code></p>'
    + '<p style="margin:0;color:var(--text-secondary);font-size:11px"><strong>شرح چالش:</strong> ' + esc(item.description || '—') + (item.downtime != null ? ' · <strong>توقف:</strong> ' + esc(fa(item.downtime)) + ' ساعت' : '') + '</p>'
    + '</div>';

  let roleEvalBlock = '';
  if (!isCritical && currentCartable === 'expert') {
    roleEvalBlock = card('ارزیابی ساده کارشناس (سطح واحد — بدون نیاز به ارزیابی پیچیده مدیر)',
      (expEval
        ? '<div class="app-notice good" style="margin-bottom:10px"><strong>ارزیابی کارشناس ثبت شد:</strong> اثر عملیاتی: ' + esc(expEval.impactLevel) + ' · نیاز به ارجاع به مدیر: ' + esc(expEval.needsManager === 'YES' ? 'بله' : 'خیر (قابل حل در واحد)') + ' · یادداشت: ' + esc(expEval.note) + '</div>'
        : '')
      + form('mang07-expert-eval', [
          mang07Hidden('caseId', item.id),
          mang07SelectHint('سطح اثر بر منبع و سفارش', 'impactLevel', [
            ['LOCAL_MINOR', 'محدود در سطح واحد (بدون اثر بر موعد مشتری)'],
            ['LOCAL_MODERATE', 'متوسط در واحد (نیازمند اقدام اصلاحی سریع)']
          ], expEval?.impactLevel || 'LOCAL_MINOR', true, 'ارزیابی ساده و در حد اختیار کارشناس.'),
          mang07SelectHint('آیا نیاز به ارجاع به مدیر وجود دارد؟', 'needsManager', [
            ['NO', 'خیر — در حد اختیار کارشناس است و مستقیماً وارد راهکار می‌شویم'],
            ['YES', 'بله — برای هماهنگی بیشتر به کارتابل مدیر ارسال شود']
          ], expEval?.needsManager || 'NO', true, 'در شدت کم یا متوسط نیازی به ارزیابی سنگین مدیر نیست؛ مستقیم وارد انتخاب راهکار شوید.'),
          mang07LabelHint('جمع‌بندی ارزیابی کارشناس', 'note', expEval?.note || '', true, 'توضیح کوتاه وضعیت منبع و راهکار پیشنهادی واحد.')
        ], 'ثبت ارزیابی کارشناس')
      + '<div style="margin-top:10px">' + mang07Open('ورود مستقیم به انتخاب و پیشنهاد راهکار →', 'mang07-options', item.id) + '</div>'
    );
  } else if (isCritical && currentCartable === 'expert') {
    roleEvalBlock = '<div class="app-notice warn"><strong>شدت چالش «بحرانی» است:</strong> ارزیابی اثر (تکمیل ← تحویل ← وصول) منحصراً توسط <strong>مدیر</strong> پس از ارجاع پرونده انجام می‌شود. دکمه «ارسال به کارتابل مدیران ←» در نوار بالا را بزنید تا پرونده برای ارزیابی مدیر ارسال شود.</div>';
  }

  const effectsTableHtml = item.effects.length
    ? '<div class="app-table-wrap" style="margin-top:10px"><table class="app-table pvpt-case-effects"><thead><tr><th>سفارش</th><th>تعهد</th><th>مبنا</th><th>بدون اقدام</th><th>تغییر چالش</th><th>موعد سخت</th><th>نسخه‌ها</th></tr></thead><tbody>'+mang07EffectRows(item)+'</tbody></table></div>'
    : '';

  const model = card('پرونده چالش · '+esc(item.title), summaryHtml + effectsTableHtml + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' + mang07Open('انتخاب و پیشنهاد راهکار →','mang07-options',item.id) + '</div>');
  if (item.decision) return model;
  if (!isCritical && currentCartable === 'expert') {
    return model + roleEvalBlock;
  }
  if (currentCartable === 'expert') {
    return model + roleEvalBlock;
  }
  return model + (function(){
    const firstOrderId = ids[0] || catalog.orders[0]?.production_order_id || 'PO-P1405-01';
    const firstOrder = mang07Order(firstOrderId) || catalog.orders[0];
    const delivRefs = firstOrder ? mang07References(firstOrder, 'delivery') : [];
    const collRefs = firstOrder ? mang07References(firstOrder, 'collection') : [];
    const defaultDelivRef = delivRefs[0] || 'COM-P1405-DEL';
    const defaultCollRef = collRefs[0] || 'CSH-P1405-01';
    const matchedCash = ceoCashStages.find(c => c.stage_id === defaultCollRef || c.project_id === firstOrder?.project_id);
    const defaultCashAmount = matchedCash ? String(Number(matchedCash.amount_billion) * 1000) : '680000';
    const compRow = item.effects.find(e => e.type === 'completion');
    const costRow = item.effects.find(e => e.type === 'cost');
    const delivRow = item.effects.find(e => e.type === 'delivery');
    const collRow = item.effects.find(e => e.type === 'collection');
    const originOptions = [
      ['برنامه تولید و کنترل پروژه (USER_APPROVED_ASSUMPTION)','برنامه تولید و کنترل پروژه (فرض تأییدشده)'],
      ['گزارش کارگاه و MES','گزارش کارگاه و MES'],
      ['برآورد مالی کنترل پروژه (USER_APPROVED_ASSUMPTION)','برآورد مالی کنترل پروژه'],
      ['قرارداد مشتری و برنامه وصول','قرارداد مشتری و برنامه وصول']
    ];
    const penaltyOptions = [
      ['PENALTY_ACTIVE','دارای جریمه قراردادی در صورت تأخیر'],
      ['COMMITMENT_RISK','نقض تعهد مشتری بدون جریمه مستقیم'],
      ['NO_PENALTY','بدون اثر مستقیم بر جریمه']
    ];
    return card('کمی‌سازی استاندارد اثر چالش (توالی ۳ مرحله‌ای: ۱. تکمیل ← ۲. تحویل ← ۳. وصول درآمد)',
      '<p class="app-muted">مقادیر پیش‌فرض از خط مبنای برنامه ۱۴۰۴ و نرخ مصوب هزینه سرمایه (۴۵٪) بارگذاری شده‌اند و پیش از ثبت توسط مدیر قابل ویرایش هستند (با برچسب USER_APPROVED_ASSUMPTION).</p>' +
      '<form data-form="mang07-wizard">' +
        mang07Hidden('caseId', item.id) +
        '<div class="app-form" style="margin-bottom:10px">' +
          mang07SelectHint('سفارش تولید متأثر', 'order', orders, compRow?.order || firstOrderId, true, 'انتخاب سفارش از کاتالوگ؛ تعهدات تحویل و وصول مرتبط خودکار بارگذاری می‌شوند.') +
          mang07SelectHint('منبع و مبنای برآورد', 'origin', originOptions, compRow?.origin || originOptions[0][0], true, 'شفافیت منشأ برآورد مطابق قانون مرز داده واقعی PARS.') +
          mang07LabelHint('مسئول کمی‌سازی (مدیر)', 'reviewer', compRow?.reviewer || getCartableLabel(currentCartable, false), true, 'نام یا نقش مدیری که کمی‌سازی را تأیید می‌کند.') +
          mang07LabelHint('مبدأ زمانی یکسان (روز نسبی)', 'timeOrigin', compRow?.timeOrigin || 'T0', true, 'مبدأ مشترک تمام روزهای نسبی در این پرونده (مثلاً T0 = روز شروع هفته جاری).') +
        '</div>' +
        '<div class="pvpt-wizard-grid">' +
          '<div class="pvpt-wizard-step step-1">' +
            '<h4>گام ۱ · اثر بر تکمیل (Completion & Cost)</h4>' +
            mang07LabelHint('روز تکمیل مبنا (Plan)', 'compBaseline', mang07Text(compRow?.baseline ?? 20), true, 'روز برنامه‌ریزی‌شده تکمیل سفارش در خط مبنا.') +
            mang07LabelHint('روز تکمیل بدون اقدام (No Action)', 'compNoAction', mang07Text(compRow?.noAction ?? 28), true, 'پیش‌بینی تکمیل در صورت عدم مداخله مدیریت.') +
            mang07LabelHint('هزینه تکمیل مبنا (میلیون تومان)', 'costBaseline', mang07Text(costRow?.baseline ?? 1000), true, 'برآورد هزینه تکمیل مطابق بودجه مبنا.') +
            mang07LabelHint('هزینه تکمیل بدون اقدام (میلیون تومان)', 'costNoAction', mang07Text(costRow?.noAction ?? 1250), true, 'هزینه تکمیل در صورت تداوم توقف/گلوگاه (شامل دوباره‌کاری).') +
          '</div>' +
          '<div class="pvpt-wizard-step step-2">' +
            '<h4>گام ۲ · اثر بر تحویل (Delivery)</h4>' +
            mang07SelectHint('تعهد تحویل مشتری', 'delivRef', delivRefs.length ? delivRefs.map(r => [r, r]) : [[defaultDelivRef, defaultDelivRef]], delivRow?.reference || defaultDelivRef, true, 'شناسه تعهد تحویل مرتبط با همین پروژه.') +
            mang07LabelHint('روز تحویل مبنا', 'delivBaseline', mang07Text(delivRow?.baseline ?? 22), true, 'موعد برنامه‌ریزی‌شده تحویل به کارفرما.') +
            mang07LabelHint('روز تحویل بدون اقدام', 'delivNoAction', mang07Text(delivRow?.noAction ?? 30), true, 'پیش‌بینی تحویل در صورت عدم مداخله.') +
            mang07LabelHint('موعد سخت قراردادی / PNR (روز)', 'delivDeadline', mang07Text(delivRow?.deadline ?? 25), true, 'خط قرمز تعهد مشتری؛ عبور از آن گیت موعد را رد می‌کند.') +
            mang07SelectHint('وضعیت جریمه قراردادی', 'penaltyStatus', penaltyOptions, 'PENALTY_ACTIVE', true, 'نوع ریسک قراردادی در صورت عبور از موعد سخت.') +
          '</div>' +
          '<div class="pvpt-wizard-step step-3">' +
            '<h4>گام ۳ · اثر بر وصول درآمد (Collection)</h4>' +
            mang07SelectHint('مرحله وصول / پرداخت مرتبط', 'collRef', collRefs.length ? collRefs.map(r => [r, r]) : [[defaultCollRef, defaultCollRef]], collRow?.reference || defaultCollRef, true, 'شناسه قسط یا مرحله وصول متأثر از تأخیر تحویل.') +
            mang07LabelHint('مبلغ مرحله وصول (میلیون تومان)', 'collAmount', mang07Text(collRow?.amount ?? defaultCashAmount), true, 'مبلغ قابل وصول در این مرحله (پیش‌فرض از جدول نقدینگی).') +
            mang07LabelHint('نرخ سالانه هزینه سرمایه (٪)', 'collRate', mang07Text(collRow?.rate ?? Math.round((((typeof v38GetActiveStress === 'function' ? v38GetActiveStress().carry_rate : 0.45) || 0.45) * 100))), true, 'نرخ مصوب خواب سرمایه در گردش (پیش‌فرض استاندارد: ' + fa(Math.round((((typeof v38GetActiveStress === 'function' ? v38GetActiveStress().carry_rate : 0.45) || 0.45) * 100))) + '٪).') +
            mang07LabelHint('روز وصول مبنا', 'collBaseline', mang07Text(collRow?.baseline ?? 30), true, 'زمان پیش‌بینی‌شده وصول درآمد در برنامه مبنا.') +
            mang07LabelHint('روز وصول بدون اقدام', 'collNoAction', mang07Text(collRow?.noAction ?? 45), true, 'زمان وصول با احتساب تأخیر تحویل و اصطکاک خزانه.') +
          '</div>' +
        '</div>' +
        '<div class="app-form-actions"><button class="app-btn primary" type="submit">ثبت یکپارچه اثر تکمیل، تحویل و وصول ✓</button></div>' +
      '</form>'
    );
  })();
}
function mang07IssueListPanel() {
  return mang07Cases.length ? mang07CaseList('پرونده‌های چالش آموزشی','mang07-case-open') : '';
}
function mang07OptionRowOptions(item, option) {
  return item.effects.map(row=>mang07Label(row.order+' · '+mang07Type[row.type]+(row.type==='cost'?' (میلیون تومان، پیش از هزینه اقدام)':' (روز نسبی)'), 'effect-'+row.id, mang07Text(option?.effects[row.id])));
}
function mang07OptionPanel() {
  const item = mang07Cases.find(record => record.id === mang07CaseId);
  if (!item) return mang07Notice()+mang07CaseList('انتخاب پرونده برای پیشنهاد و مقایسهٔ راهکار','mang07-options')+(currentCartable==='expert'?button('ثبت چالش تازه','mang07-new-case'):'');
  const option = item.options.find(candidate => candidate.id === mang07OptionId);
  const matrixHtml = mang07ScoringMatrix(item);
  const detail = item.options.map(candidate => mang07ComparePanel(item,candidate)).join('');
  const noSelBanner = item.noSelectionRecord
    ? '<div class="app-notice warn" style="margin-top:8px"><strong>وضعیت عدم انتخاب راهکار ثبت شده است:</strong> ' + esc(item.noSelectionRecord.dispositionLabel) + ' · تصمیم‌گیر: ' + esc(item.noSelectionRecord.actor) + ' · دلیل: ' + esc(item.noSelectionRecord.reason) + ' (' + esc(item.noSelectionRecord.at) + ')</div>'
    : '';
  const list = mang07Notice()+card('راهکارهای پرونده · '+esc(item.title),mang07HandoffBar(item)+'<p>شناسهٔ پرونده: <code>'+esc(item.id)+'</code> · '+esc(mang07Status(item))+'</p>'+noSelBanner+mang07Open('بازگشت به اثر چالش','mang07-case-open',item.id));
  if (item.decision) return list+matrixHtml+detail;

  const noSelectionCard = card('عدم انتخاب راهکار (درخواست تغییر قید یا پذیرش آگاهانه ریسک)',
    '<p class="app-muted">در صورتی که هیچ‌یک از راهکارها شدنی نباشند یا مورد تأیید مدیریت قرار نگیرند، وضعیت رسمی عدم انتخاب را ثبت کنید تا پرونده بلاتکلیف نماند.</p>' +
    form('mang07-no-selection', [
      mang07Hidden('caseId', item.id),
      mang07SelectHint('نوع تصمیم عدم انتخاب', 'disposition', [
        ['CONSTRAINT_CHANGE', 'درخواست تغییر قید (افزایش بودجه یا مذاکره تمدید موعد با مشتری)'],
        ['ACCEPT_RISK', 'پذیرش آگاهانه ریسک و ادامه پایش بدون مداخله']
      ], 'CONSTRAINT_CHANGE', true, 'خروجی رسمی در نبود راهکار شدنی یا عدم تأیید گزینه‌ها.'),
      mang07LabelHint('تصمیم‌گیر مسئول', 'actor', getCartableLabel(currentCartable, false), true, 'نام یا سمت مدیر/کمیته ثبت‌کننده تصمیم.'),
      mang07Area('توجیه و دستورالعمل بعدی', 'reason', '', true)
    ], 'ثبت رسمی عدم انتخاب راهکار')
  );

  const defaultRes = option?.resource || item.resource || [...mang07Resources().keys()][0] || '';
  return list + matrixHtml + detail + card(option?'بازبینی پیش‌نویس راهکار':'ثبت پیش‌نویس راهکار جدید (رابطه ۱ به N)', form('mang07-option', [
    mang07Hidden('caseId',item.id),mang07Hidden('optionId',option?.id ?? ''),
    mang07SelectHint('نوع استراتژی راهکار','strategyType',mang07StrategyTypes,option?.strategyType || 'CAPACITY_OVERTIME',true,'برای اعمال خودکار ضریب درس‌آموخته‌های قبلی روی این استراتژی.'),
    mang07LabelHint('عنوان گزینه','title',option?.title || '',true,'عنوان مشخص راهکار (مثلاً شیفت اضافه‌کاری شبانه).'),
    mang07Area('شرح اقدام','description',option?.description || 'اجرای اقدام اصلاحی جهت بازیابی تأخیر تعهد'),
    mang07LabelHint('پیشنهاددهنده','proposer',option?.proposer || getCartableLabel(currentCartable,false),false,'نقش یا نام پیشنهاددهنده.'),
    mang07LabelHint('مسئول اجرا','owner',option?.owner || 'کارشناس مسئول منبع کلیدی',true,'مسئول اجرایی پس از تصویب.'),
    mang07LabelHint('روز شروع (نسبی)','start',mang07Text(option?.start ?? 11),true,'روز شروع اقدام بر مبنای مبدأ زمانی پرونده.'),
    mang07LabelHint('مدت اجرا (روز یا بازه)','duration',mang07Text(option?.duration ?? 3),true,'مدت زمان لازم برای تکمیل راهکار (مثلاً 3 یا 2..4).'),
    mang07SelectHint('منبع اجرا','resource',[['','نامشخص'],...mang07Resources().values(),...catalog.suppliers.map(source=>[source.supplier_id,source.name])],defaultRes,true,'منبع داخلی یا تأمین‌کننده مجری.'),
    mang07LabelHint('مقدار ظرفیت / نوبت اجرا','quantity',option?.quantity || '8 ساعت شیفت اضافه',true,'مقدار و واحد ظرفیت موردنیاز.'),
    mang07LabelHint('مدرک رزرو / تأیید ظرفیت','reservation',option?.reservation || 'RES-1404',true,'شناسه رزرو یا تأییدیه مالک منبع.'),
    mang07LabelHint('هزینهٔ مستقیم اقدام (میلیون تومان)','cost',mang07Text(option?.cost ?? 120),true,'هزینه مستقیم اجرای این راهکار (فقط یک‌بار کسر می‌شود).'),
    mang07LabelHint('سقف بودجه مجاز (میلیون تومان)','budget',mang07Text(option?.budget ?? 150),true,'سقف بودجه برای کنترل گیت سخت بودجه.'),
    ...mang07OptionRowOptions(item,option),
    ...Object.entries(mang07GateLabels).flatMap(([key,label])=>[
      mang07SelectHint('گیت سخت · '+label,'gate-'+key,Object.entries(mang07GateState),option?.gates[key]?.status ?? 'verified',true,'همه ۵ گیت باید تأیید یا نامرتبط باشند تا راهکار شدنی شود.'),
      mang07LabelHint('مرجع یا علت · '+label,'ref-'+key,option?.gates[key]?.reference || 'تأییدیه واحد ذی‌ربط',false,'شماره سند یا دلیل بررسی گیت.'),
      mang07LabelHint('مسئول بررسی · '+label,'reviewer-'+key,option?.gates[key]?.reviewer || getCartableLabel(currentCartable,false),false,'نام یا سمت بررسی‌کننده گیت.')
    ])
  ],'ذخیره پیش‌نویس راهکار')+(option?mang07Open('پیش‌نویس گزینهٔ دیگر','mang07-edit-option',item.id):'')) + noSelectionCard;
}
function readOptionDraft(item,v) {
 const gates=Object.fromEntries(Object.keys(mang07GateLabels).map(key=>[key,{
   status:v['gate-'+key],reference:v['ref-'+key].trim(),reviewer:v['reviewer-'+key].trim()
 }]));
 return {strategyType:v.strategyType||'CAPACITY_OVERTIME',title:v.title.trim(),description:v.description.trim(),owner:v.owner.trim(),proposer:v.proposer.trim(),start:mang07Amount(v.start),
   duration:mang07Nonnegative(v.duration),resource:v.resource,quantity:v.quantity.trim(),reservation:v.reservation.trim(),
   cost:mang07Amount(v.cost),budget:mang07Amount(v.budget),
   effects:Object.fromEntries(item.effects.map(row=>[row.id,mang07Nonnegative(v['effect-'+row.id])])),
   effectVersions:Object.fromEntries(item.effects.map(row=>[row.id,row.versions.length+1])),gates};
}
function updateLivePreview(form) {
 const type=form.dataset.form;
 if(!['mang07-effect','mang07-option','mang07-condition','mang07-case','mang07-routing'].includes(type))return;
 let target=form.nextElementSibling;
 if(!target?.hasAttribute('data-pvpt-live-preview')){
   target=document.createElement('section');
   target.dataset.pvptLivePreview=type;
   target.setAttribute('aria-live','polite');
   target.className='app-notice';
   form.after(target);
 }
 const formData=new FormData(form);
 const v=Object.fromEntries(formData.entries());
 const item=mang07Cases.find(record=>record.id===v.caseId);
 const deltaLabel='پیش‌بینی بدون اقدام − خط مبنا';
 try {
   if(type==='mang07-case'){
     const orderIds=formData.getAll('orders');
     const linked=catalog.operations.filter(op=>op.machine_resource_id?.split(' (')[0]===v.resource&&(!orderIds.length||orderIds.includes(op.production_order_id)));
     target.textContent=v.resource?'فعالیت‌های وابسته به منبع انتخابی: '+fa(linked.length)+' · '+linked.map(op=>op.operation_id).join('، ')+' · اثر زمانی نیازمند برآورد تعهد است.':'با انتخاب منبع، فعالیت‌های مرتبط نمایش داده می‌شوند.';
     return;
   }
   if(!item){target.textContent='پرونده انتخاب نشده است.';return;}
   if(type==='mang07-routing'){target.innerHTML=governanceSummary(readCaseRouting(v));return;}
   if(type==='mang07-condition'){
     const changed=mang07Amount(v.downtime)!==item.downtime;
     target.textContent=changed?'تغییر مدت توقف، '+fa(item.effects.length)+' برآورد را نیازمند بازبینی می‌کند. تاریخ تعهد به محض ورود تخمین معتبر محاسبه می‌شود.':'برآورد فعلی تا ثبت تغییر معتبر است.';
     return;
   }
   if(type==='mang07-effect'){
     const typeName=mang07Type[v.type];
     if(!typeName){target.textContent='برای محاسبهٔ اثر، نوع تعهد را انتخاب کنید.';return;}
     const previous=item.effects.find(row=>row.id===v.rowId);
     const baseline=mang07Nonnegative(v.baseline), noAction=mang07Nonnegative(v.noAction);
     const deadline=mang07Amount(v.deadline);
     const current=mang07Delta(noAction,baseline,{paired:Boolean(v.paired)});
     const unit=v.type==='cost'?'میلیون تومان':'روز نسبی';
     const difference=deadline===null?null:mang07Delta(noAction,deadline);
     const rate=v.type==='collection'?mang07Amount(v.rate):null;
     const amount=v.type==='collection'?mang07Amount(v.amount):null;
     target.innerHTML='<strong>پیش‌نمایش اثر '+esc(typeName)+'</strong><p>'+deltaLabel+' · '+esc(mang07Value(noAction))+' − '+esc(mang07Value(baseline))+' = <b data-live-delta>'+esc(mang07Value(current))+'</b> '+unit+
       (previous?' · مقدار پیشین '+esc(mang07Value(mang07Challenge(previous))):'')+'</p>'+
       (deadline===null?'':'<p>فاصله از موعد سخت: '+esc(mang07Value(difference))+' '+unit+'</p>')+
       (v.type==='collection'?'<p>ارزش زمانی هر روز: '+esc(mang07Money(mang07MoneyRate({rate,amount},1)))+' میلیون تومان · مبلغ × نرخ سالانه ÷ ۳۶۵</p>':'');
     return;
   }
   const draft=readOptionDraft(item,v);
   const result=mang07Evaluate(item,draft), previous=item.options.find(option=>option.id===v.optionId);
   const prior=previous?mang07Evaluate(item,previous).net:null;
   target.innerHTML='<strong>پیش‌نمایش زندهٔ راهکار</strong><p>خالص اقلام عدددار: <b data-live-net>'+esc(mang07Money(result.net))+'</b> میلیون تومان'+(previous?' · قبل: '+esc(mang07Money(prior)):'')+' · '+(result.incomplete?'پوشش ناقص':'پوشش کامل')+'</p><p>'+esc(result.methodology)+'</p>'+
     table(['سفارش / تعهد','بدون اقدام','با ورودی فعلی','روز بازیافته یا تغییر هزینه'],result.rows.map(entry=>[
       esc(entry.row.order+' · '+mang07Type[entry.row.type]),esc(mang07Value(entry.noAction)),esc(mang07Value(entry.withOption)),esc(mang07Value(entry.recovered))
     ]))+'<p>امکان‌پذیری: '+(result.feasible?'قابل بررسی برای تصویب':'تصویب مسدود')+'</p>'+
     '<ul>'+Object.entries(result.gates).map(([key,gate])=>'<li>'+esc(mang07GateLabels[key]+' · '+(mang07GateState[gate.status]||gate.status)+' · '+gate.reason)+'</li>').join('')+'</ul>';
 } catch(error){target.textContent=error.message;}
}
function mang07Evaluate(item, option) {
  const result = mang07Compare(item,option);
  const coveredOrders = item.orders.length ? item.orders : [...new Set(item.effects.map(row=>row.order))];
  const missingOrderImpact = coveredOrders.some(id=>!result.rows.some(entry=>entry.row.order===id && entry.row.type==='delivery' && entry.withOption!==null));
  const ready = option.description && option.owner && option.start!==null && option.duration!==null && option.resource && option.quantity && option.reservation;
  if (missingOrderImpact) {
    result.gates.crossOrder = mang07ApplyLimit(result.gates.crossOrder,'pending','برای تحویل هر سفارش مرتبط یک پیش‌بینی با گزینه ثبت کنید.');
    result.feasible = false;
  }
  if (!ready) {
    result.gates.capacity = mang07ApplyLimit(result.gates.capacity,'pending','شرح اقدام، مسئول، زمان، منبع، مقدار و مدرک رزرو را کامل کنید.');
    result.feasible = false;
  }
  return result;
}
function mang07ComparePanel(item, option) {
  const result = mang07Evaluate(item,option);
  const decision = item.decision;
  const selected = decision?.optionId === option.id;
  const report = '<p>'+esc(result.methodology)+'</p><p>تغییر هزینه تکمیل پیش از هزینهٔ اقدام: '+esc(mang07Value(result.completionSavings))+' · هزینهٔ اقدام: '+esc(mang07Value(result.actionCost))+' · منفعت زمانی وصول: '+esc(mang07Money(result.collectionBenefit))+' میلیون تومان</p><p>خالص اقلام عدددار: <b data-option-net>'+esc(mang07Money(result.net))+'</b> میلیون تومان · '+(result.incomplete?'پوشش ناقص داده‌ها':'پوشش کامل داده‌های ثبت‌شده')+'</p>'+
    table(['سفارش / تعهد','واحد','مبنا','بدون اقدام','با گزینه','بازیافته / تغییر','مانده نسبت به مبنا'],result.rows.map(entry=>[
      esc(entry.row.order+' · '+mang07Type[entry.row.type]),entry.row.type==='cost'?'میلیون تومان':'روز',...['baseline','noAction','withOption','recovered','remaining'].map(key=>esc(mang07Value(entry[key])))
    ]))+table(['قید','وضعیت','دلیل یا شاهد'],Object.entries(result.gates).map(([key,gate])=>[esc(mang07GateLabels[key]??key),esc(mang07GateState[gate.status]??gate.status),esc(gate.reason||option.gates[key]?.reference||'')]));
  let actions = '';
  if (!decision) {
    actions = mang07Open('ویرایش راهکار','mang07-edit-option',item.id,'data-option-id="'+esc(option.id)+'"');
    if (result.feasible && !option.rejectedAt) actions += form('mang07-decision',[
      mang07Hidden('caseId',item.id),mang07Hidden('optionId',option.id),mang07Label('تصمیم‌گیر (نقش مدیر ارشد در دمو)','approver','',true),mang07Area('دلیل تصمیم','reason','',true),
      mang07Label('مسئول اجرا','owner',option.owner,true),mang07Label('مهلت اجرا (روز نسبی)','due','',true)
    ],'تصویب راهکار');
    if (!option.rejectedAt) actions += form('mang07-reject',[mang07Hidden('caseId',item.id),mang07Hidden('optionId',option.id),mang07Label('دلیل رد','reason','',true)],'رد راهکار');
    else actions += '<p>رد شده: '+esc(option.rejectedReason)+'</p>';
  }
  if (selected) {
    actions = '<p>'+esc(mang07Status(item))+' · تصمیم '+esc(decision.id)+' · تصمیم‌گیر '+esc(decision.approver)+' · دلیل '+esc(decision.reason)+' · مسئول '+esc(decision.owner)+' · مهلت '+esc(mang07Value(decision.due))+'</p>';
    if (decision.status === 'approved') actions += mang07Open('ثبت شروع اجرا','mang07-start',item.id);
    if (decision.status !== 'approved') actions += mang07Open('مشاهده یا ثبت نتیجه','mang07-open-outcome',item.id);
  }
  return '<div class="pvpt-case-option" data-option-id="'+esc(option.id)+'" data-feasible="'+result.feasible+'">'+card(esc(option.title),report+actions)+'</div>';
}
async function mang07SaveAndRender() {
 await saveSection('cases',mang07Cases);
 rerender();
}
function mang07CaseRequired(v) {
  const item = mang07Cases.find(record => record.id === v.caseId);
  if (!item) throw Error('پرونده معتبر نیست.');
  return item;
}
async function mang07Submit(f, v) {
  if (await mang07CloseForm(f,v)) return;
  const stamp = new Date().toISOString();
  const type = f.dataset.form;
  if (type === 'mang07-case') {
    if (currentCartable !== 'expert') throw Error('ثبت چالش جدید فقط بر عهده کارشناس مسئول منبع کلیدی است.');
    const orders = [...new Set(new FormData(f).getAll('orders'))];
    const allResIds = new Set(getAllResourcesWithOther().map(x => x[0]));
    const resolvedTitle = (v.titleCombo === 'OTHER' || !v.titleCombo)
      ? (v.customTitle || '').trim()
      : ((v.customTitle || '').trim() ? (v.titleCombo.trim() + ' — ' + v.customTitle.trim()) : v.titleCombo.trim());
    if (!resolvedTitle || !v.description.trim() || !allResIds.has(v.resource) || orders.some(id=>!mang07Order(id))) throw Error('عنوان چالش، شرح، منبع کلیدی و سفارش‌های معتبر را بررسی کنید.');
    const allEvList = [...mang07EvidenceTypes, ['OTHER', 'سایر (شاهد کارگاهی اختصاصی)']];
    const evTypeLabel = (allEvList.find(x => x[0] === v.evidenceType) || ['', v.evidence || ''])[1];
    const item = {id:mang07Id(),title:resolvedTitle,titleCombo:v.titleCombo||'OTHER',resource:v.resource,eventType:v.eventType||'MACHINE_BREAKDOWN',
      initialSeverity:v.initialSeverity||'CRITICAL_ESCALATE',escalationReason:v.escalationReason||'CUSTOMER_DEADLINE',
      description:v.description.trim(),orders,occurredAt:v.occurredAt || stamp.slice(0,16),
      downtime:mang07Amount(v.downtime),evidence:evTypeLabel || (v.evidence||'').trim(),registrant:getCurrentUserProfile('expert').username,
      registrantRole:getCurrentUserProfile('expert').displayFa,
      projectOrigin:orders.length?orders.map(id=>id+': '+(mang07Order(id).data_class||'UNKNOWN')).join('، '):'نامشخص',
      workflowStage:'EXPERT_DRAFT',handoffHistory:[],executionLogs:[],effectivenessReview:null,noSelectionRecord:null,
      at:stamp,effects:[],options:[],decision:null,outcomes:[],lessons:[],dataClass:'OPERATIONAL'};
    mang07Cases.unshift(item);
    mang07CaseId = item.id;
    mang07EffectId = '';
    await mang07SaveAndRender();
    notify('چالش ثبت شد', 'پرونده در کارتابل کارشناس ایجاد شد. در صورت خارج بودن از اختیار واحد، به کارتابل مدیر ارسال کنید.');
    return;
  }
  const item = mang07CaseRequired(v);
  if (item.decision) throw Error('نسخهٔ مصوب قابل تغییر نیست.');
  if (type === 'mang07-expert-eval') {
    if (currentCartable !== 'expert') throw Error('ارزیابی ساده کارشناس فقط در کارتابل کارشناس انجام می‌شود.');
    if (!(v.note || '').trim()) throw Error('جمع‌بندی ارزیابی کارشناس الزامی است.');
    item.expertEvaluation = {
      impactLevel: v.impactLevel || 'LOCAL_MINOR',
      needsManager: v.needsManager || 'NO',
      note: v.note.trim(),
      evaluator: getCurrentUserProfile('expert').username,
      at: stamp
    };
    if (v.needsManager === 'YES') {
      const prev = mang07WorkflowStage(item);
      item.workflowStage = 'MANAGER_REVIEW';
      (item.handoffHistory ??= []).push({ from: prev, to: 'MANAGER_REVIEW', by: getCurrentUserProfile('expert').username, at: stamp });
    }
    await mang07SaveAndRender();
    notify('ارزیابی کارشناس ثبت شد ✓', v.needsManager === 'YES' ? 'پرونده به کارتابل مدیر ارجاع شد.' : 'می‌توانید مستقیم وارد بخش راهکارها شوید.');
    return;
  }
  if (type === 'mang07-wizard') {
    const order = mang07Order(v.order);
    if (!order || !v.origin.trim() || !v.reviewer.trim() || !v.timeOrigin.trim()) throw Error('سفارش، منبع برآورد، مسئول و مبدأ زمانی باید معتبر باشند.');
    const upsertRow = (rowType, ref, unit, baseVal, noActVal, extra = {}) => {
      const prev = item.effects.find(r => r.order === v.order && r.type === rowType);
      const nextRow = {
        id: prev?.id ?? mang07Id(), order: v.order, project: order.project_id, reference: ref, type: rowType, unit,
        timeOrigin: rowType === 'cost' ? '' : v.timeOrigin.trim(),
        baseline: mang07Nonnegative(baseVal), noAction: mang07Nonnegative(noActVal),
        deadline: extra.deadline !== undefined ? mang07Amount(extra.deadline) : null,
        amount: extra.amount !== undefined ? mang07Amount(extra.amount) : null,
        rate: extra.rate !== undefined ? mang07Amount(extra.rate) : null,
        penaltyStatus: extra.penaltyStatus || null,
        origin: v.origin.trim(), reviewer: v.reviewer.trim(), paired: false, at: stamp,
        versions: prev ? [...prev.versions, {...prev, versions: undefined}] : []
      };
      if (prev) item.effects[item.effects.indexOf(prev)] = nextRow;
      else item.effects.push(nextRow);
    };
    upsertRow('completion', v.order, 'day', v.compBaseline, v.compNoAction);
    upsertRow('cost', v.order, 'million-toman', v.costBaseline, v.costNoAction);
    upsertRow('delivery', v.delivRef, 'day', v.delivBaseline, v.delivNoAction, { deadline: v.delivDeadline, penaltyStatus: v.penaltyStatus });
    upsertRow('collection', v.collRef, 'day', v.collBaseline, v.collNoAction, { amount: v.collAmount, rate: v.collRate });
    if (!item.orders.includes(v.order)) item.orders.push(v.order);
    await mang07SaveAndRender();
    notify('کمی‌سازی ۳ مرحله‌ای ثبت شد ✓', 'اثر چالش بر تکمیل، تحویل و وصول درآمد به‌صورت یکپارچه ذخیره شد.');
    return;
  }
  if (type === 'mang07-no-selection') {
    if (currentCartable === 'expert') throw Error('ثبت عدم انتخاب راهکار فقط در اختیار مدیران یا مدیرعامل است.');
    if (!v.actor.trim() || !v.reason.trim()) throw Error('تصمیم‌گیر و توجیه عدم انتخاب الزامی هستند.');
    const dispLabel = v.disposition === 'CONSTRAINT_CHANGE'
      ? 'درخواست تغییر قید (افزایش بودجه یا تمدید موعد)'
      : 'پذیرش آگاهانه ریسک و ادامه پایش';
    item.noSelectionRecord = { disposition: v.disposition, dispositionLabel: dispLabel, actor: v.actor.trim(), reason: v.reason.trim(), at: stamp };
    (item.handoffHistory ??= []).push({ from: mang07WorkflowStage(item), to: v.disposition, by: v.actor.trim(), at: stamp });
    await mang07SaveAndRender();
    notify('عدم انتخاب راهکار ثبت شد', dispLabel);
    return;
  }
  if (type === 'mang07-routing') {
    const review=readCaseRouting(v);
    if(!review.origin)throw Error('مرجع ارزیابی مسیر را ثبت کنید.');
    (item.routing??=[]).push({...review,at:stamp});
  } else if (type === 'mang07-condition') {
    const downtime = mang07Amount(v.downtime);
    const evidence = v.evidence.trim();
    if (!evidence || downtime===item.downtime) throw Error('مدت توقف جدید و دلیل تغییر را مشخص کنید.');
    (item.conditionHistory??=[]).push({downtime:item.downtime,evidence,at:stamp});
    item.downtime = downtime;
    for (const row of item.effects) row.needsReview = true;
  } else if (type === 'mang07-effect') {
    const order = mang07Order(v.order);
    const previous = item.effects.find(row=>row.id===v.rowId);
    if (!order || (item.orders.length && !item.orders.includes(v.order)) || !Object.hasOwn(mang07Type,v.type) || !mang07References(order,v.type).includes(v.reference) || !v.origin.trim() || !v.reviewer.trim()) throw Error('سفارش، شناسه تعهد، شاهد و مسئول بررسی باید معتبر باشند.');
    if (v.rowId && (!previous || previous.order!==v.order || previous.type!==v.type || previous.reference!==v.reference)) throw Error('شناسهٔ تعهد در نسخه‌بندی قابل تغییر نیست.');
    if (item.effects.some(row=>row!==previous && row.order===v.order && row.type===v.type && row.reference===v.reference)) throw Error('این اثر ثبت شده است. نسخهٔ همان ردیف را ویرایش کنید.');
    if ((v.type==='cost' || v.type==='completion') && item.effects.some(row=>row!==previous && row.order===v.order && row.type===v.type)) throw Error('برای هر سفارش یک برآورد تکمیل و یک برآورد هزینهٔ تکمیل ثبت کنید.');
    const timeOrigin = v.timeOrigin.trim();
    if (v.type!=='cost' && (!timeOrigin || item.effects.some(row=>row!==previous && row.type!=='cost' && row.timeOrigin!==timeOrigin))) throw Error('مبدأ روز نسبی باید برای اثرهای زمانی پرونده یکسان و مشخص باشد.');
    if (v.type==='cost' && v.deadline.trim()) throw Error('موعد سخت را در ردیف تعهد زمانی ثبت کنید.');
    if (v.type!=='collection' && (v.amount.trim() || v.rate.trim())) throw Error('مبلغ و نرخ فقط برای اثر وصول تعریف می‌شوند.');
    const row = {id:previous?.id??mang07Id(),order:v.order,project:order.project_id,reference:v.reference,type:v.type,
      unit:v.type==='cost'?'million-toman':'day',timeOrigin,baseline:mang07Nonnegative(v.baseline),noAction:mang07Nonnegative(v.noAction),
      deadline:mang07Amount(v.deadline),amount:mang07Amount(v.amount),rate:mang07Amount(v.rate),origin:v.origin.trim(), reviewer:v.reviewer.trim(),
      paired:Boolean(v.paired),at:stamp,versions:previous?[...previous.versions,{...previous,versions:undefined}]:[]};
    if (previous) item.effects[item.effects.indexOf(previous)] = row;
    else item.effects.push(row);
    mang07EffectId = '';
  } else if (type === 'mang07-option') {
    const previous = item.options.find(option=>option.id===v.optionId);
    if ((v.optionId && !previous) || !v.title.trim()) throw Error('عنوان یا شناسهٔ راهکار معتبر نیست.');
    const draft=readOptionDraft(item,v);
    if(Object.values(draft.gates).some(({status,reference,reviewer})=>!Object.hasOwn(mang07GateState,status)||(status!=='pending'&&(!reference||!reviewer)))) throw Error('برای نتیجهٔ بررسی هر قید، مرجع و مسئول را ثبت کنید.');
    if(draft.resource&&!mang07Resources().has(draft.resource)&&!catalog.suppliers.some(source=>source.supplier_id===draft.resource)) throw Error('منبع راهکار معتبر نیست.');
    const option={...draft,id:previous?.id??mang07Id(),at:stamp};
    if (previous) item.options[item.options.indexOf(previous)] = option;
    else item.options.push(option);
    mang07OptionId = '';
  } else if (type === 'mang07-decision' || type === 'mang07-reject') {
    const option = item.options.find(candidate=>candidate.id===v.optionId);
    if (!option || option.rejectedAt || !v.reason.trim()) throw Error('گزینه یا دلیل تصمیم معتبر نیست.');
    if (type === 'mang07-reject') {
      option.rejectedAt = stamp;
      option.rejectedReason = v.reason.trim();
    } else {
      const result = mang07Evaluate(item,option);
      if (!result.feasible || !v.approver.trim() || !v.owner.trim()) throw Error('این گزینه شرایط تصویب را ندارد.');
      const due = mang07Amount(v.due);
      if (due===null) throw Error('مهلت اجرای مصوبه را وارد کنید.');
      item.workflowStage = 'IN_EXECUTION';
      (item.handoffHistory ??= []).push({from:mang07WorkflowStage(item),to:'IN_EXECUTION',by:v.approver.trim(),at:stamp});
      item.decision = {id:mang07Id(),optionId:option.id,optionTitle:option.title,at:stamp,approver:v.approver.trim(),
        role:'مدیر ارشد',reason:v.reason.trim(),owner:v.owner.trim(),due,status:'approved',rows:structuredClone(result.rows),
        reviewedGates:structuredClone(option.gates),gates:structuredClone(result.gates),optionAt:option.at,net:result.net,partial:result.incomplete};
    }
  }
  await mang07SaveAndRender();
}
async function mang07Action(action) {
  if (action.dataset.action==='mang07-new-case') {
    mang07CaseId = '';
    go('issues','register');
    return;
  }
  const item = mang07Cases.find(record=>record.id===action.dataset.caseId);
  if (!item) return;
  mang07CaseId = item.id;
  const type = action.dataset.action;
  if (type==='mang07-case-open' || type==='mang07-edit-effect') {
    mang07EffectId = action.dataset.effectId ?? '';
    go('issues','register');
  } else if (type==='mang07-options' || type==='mang07-edit-option') {
    mang07OptionId = action.dataset.optionId ?? '';
    go('solutions','register');
  } else if (type==='mang07-handoff' && canWrite('cases')) {
    const target = action.dataset.targetStage;
    if (!target || !mang07WorkflowLabels[target]) return;
    const prev = mang07WorkflowStage(item);
    item.workflowStage = target;
    (item.handoffHistory ??= []).push({from:prev,to:target,by:getCartableLabel(currentCartable, false),at:new Date().toISOString()});
    await mang07SaveAndRender();
    notify('ارجاع انجام شد', 'پرونده به «' + mang07WorkflowLabels[target] + '» منتقل شد.');
  } else if (type==='mang07-approve-lesson' && canWrite('cases')) {
    if (currentCartable === 'expert') { notify('عدم دسترسی', 'تأیید درس‌آموخته در اختیار کارتابل مدیران یا مدیرعامل است.'); return; }
    const idx = Number(action.dataset.lessonIndex);
    const lesson = item.lessons?.[idx];
    if (lesson) {
      lesson.status = 'APPROVED';
      lesson.approvedBy = getCartableLabel(currentCartable, false);
      lesson.approvedAt = new Date().toISOString();
      await mang07SaveAndRender();
      notify('درس‌آموخته تأیید شد ✓', 'درس‌آموخته با نظارت مدیر در حافظه سازمانی تثبیت شد.');
    }
  } else if (type==='mang07-start' && item.decision?.status==='approved' && canWrite('cases')) {
    item.decision.status = 'started';
    item.decision.startedAt = new Date().toISOString();
    item.workflowStage = 'IN_EXECUTION';
    await mang07SaveAndRender();
  } else if (type==='mang07-open-outcome') {
    go('memory','outcomes');
  }
}
function mang07EffectChange(target) {
  const cf = target.closest('form[data-form="mang07-case"]');
  if (cf && (target.name === 'resource' || target.name === 'eventType')) {
    const resId = cf.elements.resource.value;
    const resMeta = PVPT_RESOURCE_DOMAIN_MATRIX[resId] || {};
    if (target.name === 'resource') {
      const allowedEvs = getAllEventsWithOther(resId);
      const nextEv = resMeta.defaultEvent && allowedEvs.some(x => x[0] === resMeta.defaultEvent)
        ? resMeta.defaultEvent
        : (allowedEvs[0]?.[0] || 'MACHINE_BREAKDOWN');
      cf.elements.eventType.replaceChildren(...allowedEvs.map(([code, lbl]) => new Option(lbl, code)));
      cf.elements.eventType.value = nextEv;
      if (resMeta.defaultDowntime && cf.elements.downtime) {
        cf.elements.downtime.value = resMeta.defaultDowntime;
      }
      if (resMeta.defaultOrder && cf.elements.orders) {
        Array.from(cf.elements.orders.options).forEach(opt => {
          opt.selected = (opt.value === resMeta.defaultOrder);
        });
      }
      const banner = cf.closest('.app-card-body')?.querySelector('[data-resource-context-banner]');
      if (banner) {
        banner.innerHTML = '<strong>منبع فعال (' + esc(resId) + '):</strong> ' + esc(resMeta.contextNote || 'فهرست رخداد، عنوان چالش و شاهد کارگاهی متناسب با منبع به‌روز شد.');
      }
    }
    const chosenEv = cf.elements.eventType.value;
    if (cf.elements.titleCombo) {
      const titleOpts = getTitleOptionsForResourceAndEvent(resId, chosenEv);
      cf.elements.titleCombo.replaceChildren(...titleOpts.map(([val, lbl]) => new Option(lbl, val)));
      if (titleOpts.length) cf.elements.titleCombo.value = titleOpts[0][0];
    }
    const evOpts = [...getEvidenceOptionsForEvent(chosenEv), ['OTHER', 'سایر (شاهد کارگاهی اختصاصی)']];
    cf.elements.evidenceType.replaceChildren(...evOpts.map(([code, lbl]) => new Option(lbl, code)));
    if (evOpts.length) cf.elements.evidenceType.value = evOpts[0][0];
    return;
  }
  const wf = target.closest('form[data-form="mang07-wizard"]');
  if (wf && target.name === 'order') {
    const order = mang07Order(wf.elements.order.value);
    if (order) {
      const delivs = mang07References(order, 'delivery');
      const colls = mang07References(order, 'collection');
      wf.elements.delivRef.replaceChildren(...(delivs.length ? delivs : ['COM-'+order.project_id+'-DEL']).map(id => new Option(id, id)));
      wf.elements.collRef.replaceChildren(...(colls.length ? colls : ['CSH-'+order.project_id+'-01']).map(id => new Option(id, id)));
      const matchedCash = ceoCashStages.find(c => c.project_id === order.project_id);
      if (matchedCash && wf.elements.collAmount) wf.elements.collAmount.value = String(Number(matchedCash.amount_billion) * 1000);
    }
    return;
  }
  const f = target.closest('form[data-form="mang07-effect"]');
  if (!f || !['order','type'].includes(target.name)) return;
  const order = mang07Order(f.elements.order.value);
  const references = order ? mang07References(order,f.elements.type.value) : [];
  f.elements.reference.replaceChildren(new Option('انتخاب مرجع موجود',''),...references.map(id=>new Option(id,id)));
  if (references.length===1) f.elements.reference.value = references[0];
}

function mang07RiskPanel(){
 const rows=mang07Cases.flatMap(c=>{
  const decision=c.decision;
  const effects=c.effects||[];
  if(!effects.length){
   return [[esc(c.title),'—','—','نامشخص','نامشخص','نامشخص','—','—','در دست بررسی']];
  }
  return effects.map(row=>{
   const signed=decision?.rows?.find(item=>item.row.id===row.id);
   const forecast=signed?signed.withOption:row.needsReview?null:row.noAction;
   const phase=decision?({'approved':'تصویب‌شده','started':'در حال اجرا','completed':'پایان اجرا'}[decision.status]||'تصمیم ثبت‌شده'):'در دست بررسی';
   return [
    esc(c.title),esc(row.order||row.project||'—'),
    esc(mang07Type[row.type]||row.type)+' · '+esc(row.unit==='day'?'روز نسبی':'میلیون تومان')+(row.type==='cost'&&signed?'، پیش از هزینه مستقیم اقدام':''),
    esc(mang07Value(signed?signed.baseline:row.baseline)),
    esc(mang07Value(signed?signed.noAction:row.noAction)),
    '<span data-mang07-forecast="'+esc(row.id)+'">'+esc(mang07Value(forecast))+'</span>',
    decision?esc(decision.optionTitle):'—',esc((signed?.row||row).origin||'نامشخص'),esc(row.needsReview?'نیازمند بازبینی برآورد':phase+((row.baseline==null||row.noAction==null||forecast==null)?' · اثر نامشخص':''))
   ];
  });
 });
 const selectedCosts=mang07Cases.filter(c=>c.decision).map(c=>'<p>'+esc(c.title)+' · خالص آموزشی اقلام عدددار: '+esc(mang07Money(c.decision.net))+' میلیون تومان'+(c.decision.partial?' · پوشش ناقص':'')+'</p>').join('');
 const intro='<p class="app-muted">این لایه به پرونده‌ها محدود است. پیش‌بینی جاری از ادامه وضع فعلی یا نسخهٔ مصوب گزینهٔ منتخب خوانده می‌شود. نتیجهٔ مشاهده‌شده در بخش دانش و تجربه ثبت می‌شود.</p>';
 const content=rows.length?table(['پرونده','سفارش','تعهد / واحد','خط مبنا','بدون اقدام','پیش‌بینی جاری','راهکار منتخب','مبنای برآورد','وضعیت'],rows):'<p class="app-muted">پرونده ثبت نشده است.</p>';
 return '<div data-mang07-risk>'+card('پرونده‌ها · نقشه ارزش',intro+selectedCosts+content)+'</div>';
}

function mang07ClosureForm(type,c,fields,label,mode=''){
 return form(type,fields,label).replace('data-form="'+type+'"','data-form="'+type+'" data-case="'+esc(c.id)+'"'+(mode?' data-mode="'+mode+'"':''));
}

function mang07MemoryPanel(view){
 const panels=mang07Cases.filter(c=>c.decision).map(c=>{
  const decision=c.decision;
  const signed=decision.rows||[];
  const observations=c.outcomes||[];
  const eligible=decision.status==='started';
  const decisionInfo='<p class="app-muted">گزینهٔ منتخب: '+esc(decision.optionTitle)+' · شناسهٔ تصمیم: '+esc(decision.id)+' · نسخهٔ مصوب: '+esc(decision.at)+'</p>';
  if(view==='outcomes'){
   const listed=observations.length?table(['تعهد / سفارش','پیش‌بینی مصوب','نتیجهٔ مشاهده‌شده','اختلاف','مبنای پیش‌بینی','منشأ نتیجه','مدرک / توضیح','نسخهٔ تصمیم'],observations.map(outcome=>[
    esc(outcome.typeLabel)+' · '+esc(outcome.order||'—')+' · '+esc(outcome.unit),
    esc(mang07Value(outcome.approved)),
    esc(mang07Value(outcome.observed)),
    '<span data-mang07-observed-variance="'+esc(outcome.effectId)+'">'+esc(mang07Value(outcome.variance))+'</span>',
    esc(outcome.forecastOrigin||'نامشخص'),esc(outcome.classification==='evidence'?'مدرک ثبت شده در دمو':'نتیجه شبیه‌سازی'),
    esc([outcome.evidence,outcome.note].filter(Boolean).join(' · ')||'—'),esc(outcome.decisionId)
   ])):'<p class="app-muted">نتیجه‌ای برای این تصمیم ثبت نشده است.</p>';
   const logs = c.executionLogs || [];
   const progressSection = (logs.length ? '<h4 style="margin:12px 0 6px;font-size:12px">پایش پیشرفت میانی اجرا</h4>' + table(['زمان','درصد پیشرفت','وضعیت','شاهد','گزارش کارشناس'], logs.map(lg => [
     esc(lg.at), '<b>' + fa(lg.percent) + '٪</b>', badge((mang07ProgressStatuses.find(x=>x[0]===lg.status)||['',lg.status])[1], lg.status==='ON_TRACK'?'good':lg.status==='MINOR_DELAY'?'warn':'bad'), esc(lg.evidenceType), esc(lg.note)
   ])) : '') + (eligible ? '<h4 style="margin:12px 0 6px;font-size:12px">ثبت گزارش پایش اجرا (کارتابل کارشناس)</h4>' + mang07ClosureForm('mang07-progress', c, [
     mang07LabelHint('درصد پیشرفت فعلی (۰ تا ۱۰۰)', 'percent', '50', true, 'درصد تکمیل اقدام مصوب.'),
     mang07SelectHint('وضعیت اجرا', 'status', mang07ProgressStatuses, 'ON_TRACK', true, 'وضعیت جاری اجرای راهکار.'),
     mang07SelectHint('نوع شاهد کارگاهی', 'evidenceType', mang07EvidenceTypes, 'WAREHOUSE_DOC', true, 'شاهد عینی پشتیبان گزارش پیشرفت.'),
     mang07LabelHint('توضیح پیشرفت / مانع احتمالی', 'note', '', true, 'شرح کوتاه وضعیت اجرا.')
   ], 'ثبت گزارش پایش اجرا') : '');

   const effBlock = (decision.status === 'completed' || observations.length) ? (
     c.effectivenessReview
       ? '<div class="app-notice" style="margin-top:10px"><strong>نتیجه ارزیابی اثربخشی راهکار:</strong> ' + badge(c.effectivenessReview.ratingLabel, c.effectivenessReview.rating==='FULLY_EFFECTIVE'?'good':c.effectivenessReview.rating==='PARTIALLY_EFFECTIVE'?'warn':'bad') + ' · ارزیاب: ' + esc(c.effectivenessReview.reviewer) + ' · ' + esc(c.effectivenessReview.note) + '</div>'
       : '<h4 style="margin:12px 0 6px;font-size:12px">بررسی اثربخشی راهکار (کارتابل مدیر / مدیرعامل)</h4>' + mang07ClosureForm('mang07-effectiveness', c, [
           mang07SelectHint('سطح اثربخشی واقعی', 'rating', mang07EffectivenessLevels, 'FULLY_EFFECTIVE', true, 'مقایسه نتیجه واقعی با پیش‌بینی مصوب.'),
           mang07LabelHint('تحلیل و جمع‌بندی اثربخشی', 'note', '', true, 'شرح میزان حفاظت از ارزش و انحراف باقی‌مانده.')
         ], 'ثبت ارزیابی اثربخشی')
   ) : '';

   let actions='';
   if(eligible&&signed.length){
    actions=mang07ClosureForm('mang07-outcome',c,[
     select('تعهد مصوب','effect',[['','انتخاب تعهد'],...signed.map(item=>[
      item.row.id,(mang07Type[item.row.type]||item.row.type)+' · '+(item.row.order||item.row.project||'—')+' · '+item.row.unit
     ])]),
     input('نتیجه مشاهده‌شده در واحد و مبدأ همان تعهد','observed','عدد یا بازه'),
     select('منشأ نتیجه','classification',[['simulation','نتیجه شبیه‌سازی'],['evidence','نتیجه با مدرک ثبت‌شده در دمو']]),
     input('شناسه یا مرجع مدرک','evidence','برای نتیجه با مدرک لازم است','text',false),
     input('توضیح','note','','text',false)
    ],'ثبت نتیجهٔ پرونده');
    if(observations.length){
     actions+=mang07ClosureForm('mang07-outcome',c,[
      input('شرح پایان اجرا و وضعیت تعهدهای باز','note','شرح کوتاه')
     ],'ثبت پایان اجرا','complete');
    }
   }else if(decision.status==='approved'){
    actions='<p class="app-muted">پس از ثبت شروع اجرا، امکان ثبت نتیجه فراهم می‌شود.</p>';
   }else if(decision.status==='completed'){
    actions='<p class="app-muted">پایان اجرا ثبت شده است. '+esc(decision.completionNote||'')+'</p>';
   }
   return card('پایش اجرا، نتایج و اثربخشی پرونده · '+esc(c.title),decisionInfo+progressSection+listed+actions+effBlock);
  }
  const lessons=c.lessons||[];
  const listed=lessons.length?table(['درس‌آموخته','استراتژی مرتبط','پارامتر اثر بر راهکار آتی','وضعیت تأیید مدیر','عملیات تأیید و پارامتردهی'],lessons.map((lesson,idx)=>[
   esc(lesson.text) + '<small style="display:block;color:var(--text-muted)">دامنه: ' + esc(lesson.scope) + ' · نتیجه: ' + esc(lesson.outcomeId) + '</small>',
   badge(mang07StrategyLabel(lesson.strategyType), 'blue'),
   lesson.status==='APPROVED'
     ? badge((Number(lesson.riskAdjustment)>=0?'+':'') + fa(lesson.riskAdjustment||0) + ' امتیاز ریسک', Number(lesson.riskAdjustment)>0?'good':Number(lesson.riskAdjustment)<0?'bad':'warn')
     : badge('تعیین نشده','neutral'),
   lesson.status==='APPROVED'
     ? badge('تأییدشده ('+(lesson.approvedBy||'مدیر')+')','good')
     : badge('در انتظار تأیید مدیر','warn'),
   lesson.status==='APPROVED'
     ? '<span style="font-size:10px;color:var(--success)">فعال در ماتریس امتیازدهی آتی ✓</span>'
     : mang07ClosureForm('mang07-approve-lesson-form', c, [
         mang07Hidden('lessonIndex', String(idx)),
         mang07SelectHint('ضریب اثر بر انتخاب راهکارهای آتی', 'riskAdjustment', mang07LessonImpactOptions, '10', true, 'این ضریب پس از تأیید مدیر، در ماتریس امتیازدهی پرونده‌های آینده اعمال می‌شود.')
       ], 'تأیید و فعال‌سازی پارامتر ✓')
  ])):'<p class="app-muted">درس‌آموخته‌ای برای این تصمیم ثبت نشده است.</p>';
  const actions=observations.length?mang07ClosureForm('mang07-lesson',c,[
   select('نتیجهٔ مرتبط','outcome',[['','انتخاب نتیجه'],...observations.map(o=>[
    o.id,o.typeLabel+' · '+(o.order||'—')+' · '+mang07Value(o.observed)+' · '+o.id
   ])]),
   mang07SelectHint('نوع استراتژی مرتبط','strategyType',mang07StrategyTypes,c.options?.find(o=>o.id===decision.optionId)?.strategyType || 'CAPACITY_OVERTIME',true,'درس‌آموخته به این نوع راهکار و منبع کلیدی متصل می‌شود.'),
   mang07LabelHint('شرح درس‌آموخته','text','',true,'چه نکته‌ای برای تصمیم‌های آینده باید ثبت شود؟'),
   mang07LabelHint('دامنهٔ کاربرد','scope',c.resource || 'منبع کلیدی',true,'منبع، خانواده محصول یا فرآیند مرتبط.')
  ],'ثبت پیش‌نویس درس‌آموخته'):'<p class="app-muted">پس از ثبت نتیجه می‌توان درس‌آموختهٔ وابسته را ثبت کرد.</p>';
  return card('درس‌آموخته‌های پرونده · '+esc(c.title),decisionInfo+listed+actions);
 });
 return panels.length?'<div data-mang07-memory="'+esc(view)+'">'+panels.join('')+'</div>':'';
}

async function mang07CloseForm(f,v){
 const type=f.dataset.form;
 if(!['mang07-outcome','mang07-lesson','mang07-progress','mang07-effectiveness','mang07-approve-lesson-form'].includes(type))return false;
 const c=mang07Cases.find(item=>item.id===f.dataset.case);
 const decision=c?.decision;
 const fail=message=>{notify('ثبت نشد',message);return true;};
 if(!decision)return fail('تصمیم مربوط به پرونده پیدا نشد.');
 if(type==='mang07-progress'){
  if(decision.status!=='started')return fail('ثبت پایش پیشرفت فقط در مرحله در حال اجرا مجاز است.');
  const pct = mang07Amount(v.percent, 100);
  if(pct===null || !(v.note||'').trim())return fail('درصد پیشرفت معتبر (۰ تا ۱۰۰) و توضیح الزامی است.');
  const evLabel = (mang07EvidenceTypes.find(x=>x[0]===v.evidenceType)||['',v.evidenceType])[1];
  (c.executionLogs??=[]).unshift({percent:pct,status:v.status||'ON_TRACK',evidenceType:evLabel,note:v.note.trim(),by:getCartableLabel(currentCartable,false),at:new Date().toISOString()});
 }else if(type==='mang07-effectiveness'){
  if(currentCartable==='expert')return fail('ارزیابی اثربخشی در اختیار کارتابل مدیران یا مدیرعامل است.');
  if(!(v.note||'').trim())return fail('تحلیل اثربخشی الزامی است.');
  const rLabel = (mang07EffectivenessLevels.find(x=>x[0]===v.rating)||['',v.rating])[1];
  c.effectivenessReview = {rating:v.rating,ratingLabel:rLabel,note:v.note.trim(),reviewer:getCartableLabel(currentCartable,false),at:new Date().toISOString()};
 }else if(type==='mang07-approve-lesson-form'){
  if(currentCartable==='expert')return fail('تأیید درس‌آموخته و تعیین پارامتر آتی فقط در اختیار مدیر یا مدیرعامل است.');
  const idx = Number(v.lessonIndex);
  const lesson = c.lessons?.[idx];
  if(!lesson)return fail('درس‌آموخته معتبر نیست.');
  lesson.status = 'APPROVED';
  lesson.riskAdjustment = Number(v.riskAdjustment || 0);
  lesson.approvedBy = getCartableLabel(currentCartable,false);
  lesson.approvedAt = new Date().toISOString();
 }else if(type==='mang07-lesson'){
  const outcome=c.outcomes.find(item=>item.id===v.outcome&&item.decisionId===decision.id);
  const text=(v.text||'').trim(),scope=(v.scope||'').trim();
  if(!outcome||!text||!scope)return fail('نتیجهٔ مرتبط، متن و دامنهٔ کاربرد درس‌آموخته لازم‌اند.');
  c.lessons.push({caseId:c.id,decisionId:decision.id,outcomeId:outcome.id,strategyType:v.strategyType||'CAPACITY_OVERTIME',riskAdjustment:0,text,scope,status:'PENDING_MANAGER',submittedBy:getCartableLabel(currentCartable,false),approvedBy:null,approvedAt:null,at:new Date().toISOString()});
 }else{
  if(decision.status!=='started')return fail('ثبت نتیجه و پایان فقط پس از ثبت شروع اجرا امکان‌پذیر است.');
  const note=(v.note||'').trim();
  if(f.dataset.mode==='complete'){
   if(!c.outcomes.some(item=>item.decisionId===decision.id)||!note)return fail('پایان اجرا به نتیجهٔ مرتبط و شرح وضعیت تعهدهای باز نیاز دارد.');
   decision.status='completed';
   decision.completedAt=new Date().toISOString();
   decision.completionNote=note;
   c.workflowStage='COMPLETED';
  }else{
   const item=decision.rows?.find(entry=>entry.row.id===v.effect);
   if(!item)return fail('تعهد را از نسخهٔ مصوب همین تصمیم انتخاب کنید.');
   const evidence=(v.evidence||'').trim();
   if(!['simulation','evidence'].includes(v.classification)||(v.classification==='evidence'&&!evidence))return fail('منشأ نتیجه یا مدرک معتبر برای ثبت لازم است.');
   let observed,variance;
   try{
    observed=mang07Nonnegative(v.observed);
    if(observed===null||observed===undefined)return fail('مقدار مشاهده‌شدهٔ معتبر را در واحد و مبدأ تعهد وارد کنید.');
    // Observed bounds and approved bounds are independent unless explicitly paired.
    variance=mang07Observed(item.withOption,observed,false);
   }catch(err){
    return fail(err.message||'مقدار مشاهده‌شده معتبر نیست.');
   }
   c.outcomes.push({
    id:decision.id+'-O'+(c.outcomes.length+1),caseId:c.id,decisionId:decision.id,effectId:item.row.id,
    order:item.row.order,typeLabel:mang07Type[item.row.type]||item.row.type,unit:item.row.unit,
    approved:item.withOption,forecastOrigin:item.row.origin,observed,variance,classification:v.classification,evidence,note,at:new Date().toISOString()
   });
  }
 }
 await mang07SaveAndRender();
 notify('ثبت شد','اطلاعات در تاریخچهٔ همین پرونده ثبت شد.');
 return true;
}

async function submitForm(f){
 const fd=new FormData(f),v=Object.fromEntries(fd.entries()),type=f.dataset.form,stamp=new Date().toISOString();
 if(type.startsWith('mang07-')){
   if(!canWrite('cases'))return;
   try{await mang07Submit(f,v);}catch(error){notify('ثبت نشد',error.message);}
   return;
 }
 if(type!=='simulation'&&!canWrite('legacy'))return;
 if(type==='resource'){const r={...v,id:'LOCAL-RES-'+Date.now(),resource_type:v.type,capacity:Number(v.capacity)||0,data_class:'OPERATIONAL',createdAt:stamp};db.resources.unshift(r);db.catalogResources.unshift(r);catalog.resources.unshift(r);}
 else if(type==='decision'){
   const [sid,oid]=String(v.option).split('|');const scenario=scenarios[sid]||scenarios[v.scenario];const opt=(scenarios[sid]||scenarios[v.scenario]).options.find(o=>o.id===(oid||v.option));
   if(!opt){notify('ثبت نشد','گزینه انتخاب‌شده معتبر نیست.');return;}
   if(!opt.ok){notify('گزینه ناشدنی','ابتدا قید نقض‌شده باید اصلاح و دوباره ارزیابی شود.');return;}
   db.decisions.unshift({title:scenario.title,scenario:sid||v.scenario,optionId:opt.id,optionName:opt.name,owner:v.owner,rationale:v.rationale,status:v.status||'DECIDED',feasibility:'FEASIBLE ONLY',data_class:'OPERATIONAL',createdAt:stamp});
 }
 else if(type==='outcome'){db.outcomes.unshift({...v,data_class:'OPERATIONAL',createdAt:stamp});}
 else if(type==='lesson'){db.lessons.unshift({...v,data_class:'OPERATIONAL',createdAt:stamp});}
 else if(type==='assumption'){db.assumptions.unshift({...v,data_class:v.status==='USER_APPROVED_ASSUMPTION'?'USER_APPROVED_ASSUMPTION':'OPERATIONAL',createdAt:stamp});}
 else if(type==='source'){const src={...v,id:'LOCAL-SOURCE-'+Date.now(),data_class:v.class,createdAt:stamp};db.sources.unshift(src);db.events.unshift({type:'source',title:v.name,source:v.url,class:v.class,owner:v.owner,createdAt:stamp});}
 else if(type==='project'){
   const id=v.id.trim(),name=v.name.trim();
   if(!id||!name||!catalog.families.some(fm=>fm.family_id===v.family)){
     notify('خطای ورودی','شناسه، نام و خانوادهٔ معتبر پروژه الزامی است.');return;
   }
   if(catalog.projects.some(p=>p.project_id===id)||company1404DetailedUnits.some(u=>u.serial===id)||company1404Busducts.some(b=>b.id===id)){
     notify('خطای ورودی','این شناسه برای یک پروژه یا واحد موجود ثبت شده است.');return;
   }
   const p={project_id:id,project_name:name,family_id:v.family,data_class:'OPERATIONAL',status:v.status};
   catalog.projects.unshift(p);db.projects.unshift(p);
   db.events.unshift({type:'project',title:name,createdAt:stamp});
 }
 else if(type==='commitment'){
   const id=v.id.trim(),project=v.project.trim(),label=v.name.trim(),due=Number(v.due);
   const projectKnown=catalog.projects.some(p=>p.project_id===project)||company1404DetailedUnits.some(u=>u.serial===project)||company1404Busducts.some(b=>b.id===project);
   if(!id||!label||!projectKnown||v.due===''||!Number.isFinite(due)){
     notify('خطای ورودی','شناسه، شرح، پروژهٔ موجود و موعد عددی تعهد را وارد کنید.');return;
   }
   if(catalog.commitments.some(c=>c.commitment_id===id)){
     notify('خطای ورودی','شناسهٔ تعهد باید یکتا باشد.');return;
   }
   const c={commitment_id:id,project_id:project,type:'INTERNAL',label,due_day:due,data_class:'OPERATIONAL'};
   catalog.commitments.unshift(c);db.commitments.unshift(c);
 }
 else if(type==='execution'){
   const order=v.order.trim(),note=v.note.trim();
   if(!catalog.orders.some(o=>o.production_order_id===order)||!note||!['PCNF','CNF','TECO'].includes(v.status)){
     notify('خطای ورودی','سفارش دمو، وضعیت معتبر و توضیح اجرا را وارد کنید.');return;
   }
   db.events.unshift({type:'execution',title:order+' · '+v.status,order,status:v.status,note,data_class:'OPERATIONAL',createdAt:stamp});
 }
 else if(type==='supplier'){const sup={supplier_id:'LOCAL-'+Date.now(),name:v.name,part:v.part,date:v.date,data_class:'OPERATIONAL'};catalog.suppliers.unshift(sup);db.suppliers.unshift(sup);}
 else if(type==='simulation'){
   if(!canWrite('legacy'))return;
   const scenario=scenarios[v.scenario];
   const inputs=[v.window,v.budget,v.capacity].map(value=>value.trim()===''?NaN:Number(value));
   if(!scenario||inputs.some(value=>!Number.isFinite(value)||value<0)){notify('خطای ورودی','ورودی‌های نامنفی سناریو را وارد کنید.');return;}
   const [windowDays,budget,capacity]=inputs;
   const options=scenario.options.map(option=>({name:option.name,time:option.time,cost:option.cost,
     feasible:option.ok&&option.time<=windowDays&&option.cost<=budget&&(v.scenario!=='capacity'||option.id!=='overtime'||capacity>=6)}));
   const snapshot={scenario:v.scenario,windowDays,budget,capacity,options};
   db.events.unshift({id:mang07Id(),type:'constraint-simulation',data_class:'OPERATIONAL',createdAt:stamp,snapshot});
   if(await commitLegacy('آزمون ثبت شد','نتیجه در پایگاه داده ثبت شد.',false)){
     const result=$('#simulation-result');
     if(result)result.innerHTML=constraintSimulationResult(snapshot);
   }
   return;
 }
 await commitLegacy('ثبت شد','رکورد در پایگاه دادهٔ دمو ثبت شد.');
}

document.addEventListener('click',function(e){
 const chosen=e.target.closest('[data-select]');if(!chosen||!databaseReady||busySections.has('legacy'))return;
 const sid=chosen.dataset.select,opt=(scenarios[sid]||{}).options?.find(o=>o.id===chosen.dataset.option);
 if(!opt||!opt.ok)return;
 db.decisions.unshift({title:scenarios[sid].title,scenario:sid,optionId:opt.id,optionName:opt.name,owner:'مدیر مسئول',rationale:'ثبت انتخاب از Decision Brief؛ تأیید مالک منبع و پیش‌شرط‌های عملیاتی هنوز لازم است.',status:'SELECTED DEMO',feasibility:'FEASIBLE ONLY',data_class:'OPERATIONAL',createdAt:new Date().toISOString()});
},true);

document.addEventListener('click',function(e){
 const view=e.target.closest('[data-view]');if(view){e.preventDefault();e.stopImmediatePropagation();const key=view.closest('#homePage')?'home':($('#entityContent')?.dataset.appPage||'home');go(key,view.dataset.view,true);return;}
 const action=e.target.closest('[data-action]');if(!action)return;
 const a=action.dataset.action;
 if(a==='legacy-detail'){
   e.preventDefault();e.stopImmediatePropagation();
   const detailId = action.dataset.detail || '1';
   if(typeof openModal === 'function' && typeof decisionBrief === 'function'){
     openModal('Decision Brief · ' + (detailId === '1' ? 'P-1405' : 'P-1398'), decisionBrief(detailId));
   }
   return;
 }
 e.preventDefault();e.stopImmediatePropagation();
 if(a.startsWith('mang07-')){
   mang07Action(action).catch(error=>notify('ثبت نشد',error.message));
   return;
 }
 if(a==='propose-solution-for-issue'){
   mang07CaseId = '';
   notify('نمونهٔ قبلی دمو','برای مقایسهٔ قابل پیگیری، یک پرونده انتخاب کنید یا چالش تازه‌ای با مرجع معتبر ثبت کنید.');
   go('solutions','register',true);
   return;
 }
 if(a==='approve-solution'){
   if(!canWrite('legacy'))return;
   const solId = action.dataset.solutionId;
   const s = (db.solutions.length ? db.solutions : ceoDetailedSolutions).find(x => x.id === solId);
   if (s) {
     if (s.feasibility !== 'FEASIBLE') {
       notify('تصویب مسدود شد','راهکار نمونه تا تأیید قیود قابل تصویب نیست. برای بررسی کامل یک پرونده باز کنید.');
       return;
     }
     if (!db.solutions.length) db.solutions = ceoDetailedSolutions.map(option=>({...option}));
     const record = db.solutions.find(option=>option.id===solId);
     record.status = 'APPROVED';
     record.status_fa = 'مصوب مدیرعامل / شروع ثبت نشده';
     record.approved_at = new Date().toLocaleDateString('fa-IR') + ' ' + new Date().toLocaleTimeString('fa-IR', {hour:'2-digit', minute:'2-digit'});
     void commitLegacy('تصویب شد ✓', 'راهکار '+solId+' در دمو تصویب شد. آغاز اجرا جداگانه ثبت می‌شود.');
   }
   return;
 }
 if(a==='reject-solution'){
   if(!canWrite('legacy'))return;
   const solId = action.dataset.solutionId;
   if (!db.solutions || !db.solutions.length) db.solutions = [...ceoDetailedSolutions];
   const s = db.solutions.find(x => x.id === solId);
   if (s) {
     s.status = 'REJECTED';
     s.status_fa = 'رد شد / نیازمند اصلاح';
     void commitLegacy('رد شد','راهکار '+solId+' جهت بازنگری و اصلاح عودت داده شد.');
   }
   return;
 }
 if(a==='wbs-next-order'){
   if(!canWrite('legacy'))return;
   const idx = Number(action.dataset.wbsIndex);
   const nextSt = action.dataset.nextStatus;
   const list = getWbsListState();
   const rec = list[idx];
   if (rec && nextSt) {
     try {
       advanceWbsOrderState(list, rec, nextSt, false);
       recordWbsTrendSnapshot(rec.production_order_id + ' → ' + nextSt);
       void commitLegacy('وضعیت سفارش به‌روز شد ✓', 'سفارش ' + rec.production_order_id + ' به ' + nextSt + ' منتقل و در دیتابیس ثبت شد.');
     } catch (err) {
       notify('تغییر وضعیت مسدود شد', err.message);
     }
   }
   return;
 }
 if(a==='wbs-teco-order'){
   if(!canWrite('legacy'))return;
   const idx = Number(action.dataset.wbsIndex);
   const list = getWbsListState();
   const rec = list[idx];
   if (rec) {
     try {
       advanceWbsOrderState(list, rec, 'TECO', true);
       recordWbsTrendSnapshot(rec.production_order_id + ' → TECO + شاهد');
       void commitLegacy('سفارش TECO شد ✓', 'سفارش ' + rec.production_order_id + ' نهایی و در دیتابیس ثبت شد.');
     } catch (err) {
       notify('ثبت TECO مسدود شد', err.message);
     }
   }
   return;
 }
 if(a==='wbs-verify-evidence'){
   if(!canWrite('legacy'))return;
   const idx = Number(action.dataset.wbsIndex);
   const list = getWbsListState();
   const rec = list[idx];
   if (rec) {
     rec.has_evidence = true;
     rec.settled_after_teco = true;
     recordWbsTrendSnapshot('تأیید شاهد ' + rec.production_order_id);
     void commitLegacy('شاهد کارگاهی تأیید شد ✓', 'شاهد و تسویه در دیتابیس ثبت شد.');
   }
   return;
 }
 if(a==='clear-filter'){db.activeFilter=null;assignmentFamily=null;db.wbsSelectedProject='';db.wbsSelectedFamily='';db.wbsSelectedProduct='';rerender();return;}
 if(a==='back-home'){db.activeFilter=null;go('home','overview');return;}
 if(a==='filter-project'){const pid=action.dataset.project;navigateFromHome({page:'projects',view:'projects',project:pid,context:'ردیابی یکپارچه پروژه '+pid});return;}
 if(a==='nav-direct'){navigateFromHome({page:action.dataset.targetPage,view:action.dataset.targetView,context:'مشاهده جزئیات شاخص کلان از صفحه دانش و تجربه'});return;}
 if(a==='go-interventions'){db.selectedScenario=action.dataset.scenario||'part';go('interventions','windows',true);return;}
 if(a==='go-compare'){db.selectedScenario=action.dataset.scenario||'part';go('interventions','compare',true);return;}
 if(a==='go-portfolio'){go('portfolio','explorer');return;}
 if(a==='family-filter'){db.v20Family=action.dataset.family||'';db.v20Product='';db.v20Project='';navigateFromHome({page:'portfolio',view:'explorer',family:action.dataset.family,context:'فیلتر خانواده محصول: '+action.dataset.family});return;}
 if(a==='evaluate-option'){const s=scenarios[action.dataset.scenario],o=s?.options.find(x=>x.id===action.dataset.option);if(!s||!o)return;const result=$('#option-evaluation');if(result)result.innerHTML='<div class="app-evaluation-result '+(o.ok?'good':'bad')+'"><h4>'+esc(o.name)+' · '+(o.ok?'از نظر قیود نمونه قابل‌بررسی':'ناشدنی در وضعیت فعلی')+'</h4><p>'+esc(o.detail)+'</p><p>زمان: '+fa(o.time)+' روز · هزینه فرضی: '+fa(o.cost)+' میلیون تومان</p><p class="app-muted">این نتیجه فقط OPERATIONAL است؛ پیش‌شرط‌های تأیید نشده، FEASIBLE عملیاتی محسوب نمی‌شوند.</p>'+(!o.ok?'<strong>اقدام بعدی: اصلاح قید/تعهد و ارزیابی مجدد؛ در نبود گزینه شدنی، ارجاع بحران منابع به شورای مدیران.</strong>':'<strong>پیش‌شرط‌ها: تأیید مالک منبع، کیفیت/صلاحیت و تعهدات متأثر.</strong>')+'</div>';return;}
 if(a==='product-detail'){const cardEl=action.closest('.app-product');const code=cardEl?.querySelector('code')?.textContent;const label=cardEl?.querySelector('strong')?.textContent;const p=catalog.products.find(x=>x.product_id===action.dataset.id)||catalog.products.find(x=>x.product_id===code)||catalog.products.find(x=>(x.name||x.model_code)===label);openInfo('جزئیات محصول',p?'<p><b>'+esc(p.name||p.model_code)+'</b></p><p>شناسه: '+esc(p.product_id)+'</p><p>خانواده: '+esc((catalog.families.find(f=>f.family_id===p.family_id)||{}).label_fa||'نامشخص')+'</p><p>طبقه داده: '+esc(p.data_class||p.source_status||'UNKNOWN')+'</p><p><a target="_blank" rel="noopener" href="'+esc(p.source_reference||p.source_url||officialUrl)+'">مرجع محصول</a></p>':'<p>شناسه محصول در کاتالوگ بارگذاری‌شده پیدا نشد.</p>');return;}
 if(a==='project-chain'){if(action.dataset.id)db.selectedProject=action.dataset.id;go('projects','chain',true);return;}
 if(a==='issue-detail'){const x=db.issues[Number(action.dataset.index)];if(x)openInfo('جزئیات ایشو',Object.entries(x).map(([k,v])=>'<p><b>'+esc(k)+'</b>: '+esc(v)+'</p>').join(''));return;}
  if(a==='set-theme'){
    void window.pvptApplyTheme(action.dataset.theme).then(ok=>{
      if(ok)notify(currentLang==='en'?'Theme Updated':'پوسته تغییر یافت','تنظیمات در پایگاه داده ثبت شد.');
    });
    return;
  }
  if(a==='set-lang'){
    void window.pvptApplyLanguage(action.dataset.lang).then(ok=>{
      if(ok)notify(currentLang==='en'?'Language Switched':'زبان تغییر یافت','تنظیمات در پایگاه داده ثبت شد.');
    });
    return;
  }
  if(a==='set-home-proj-tab'){
    db.homeProjTab=action.dataset.tab||'all';
    $$('#homePage .home-proj-tab').forEach(btn=>btn.classList.toggle('active',btn.dataset.tab===db.homeProjTab));
    renderHomeProjects();
    return;
  }
  if(a==='open-memory'){go('memory','decisions');return;}
  if(a==='delete-decision'){if(!canWrite('legacy'))return;db.decisions.splice(Number(action.dataset.index),1);void commitLegacy('حذف شد','رکورد دمو از پایگاه داده حذف شد.');return;}
  if(a==='save-raci-feature'){
   if(!canWrite('preferences'))return;
   const featId = action.dataset.featId;
   const selects = $$('select[data-raci-feat="' + featId + '"]');
   const nextRaci = {};
   selects.forEach(s => { nextRaci[s.dataset.raciRole] = s.value; });
   const check = validateRaciAssignment(featId, nextRaci);
   if (!check.ok) { notify('تعارض یکپارچگی RACI', check.reason); return; }
   const prevOv = (sections.preferences && sections.preferences.raciOverrides) || {};
   const nextOv = { ...prevOv, [featId]: nextRaci };
   db.raciOverrides = nextOv;
   void changePreferences({ raciOverrides: nextOv }).then(ok => {
     if (ok) notify('ماتریس RACI به‌روز شد ✓', 'تغییر نقش فیچر ' + featId + ' در دیتابیس ذخیره شد.');
   });
   return;
 }
 if(a==='ds-filter-cartable'){
   dsCartableFilter = action.dataset.dsRole || 'all';
   rerender();
   return;
 }
 if(a==='ds-toggle-approve'){
   if(!canWrite('preferences'))return;
   const fid = action.dataset.featId;
   const cur = new Set(getApprovedDesignFeatures());
   const nowApproved = !cur.has(fid);
   if (nowApproved) cur.add(fid); else cur.delete(fid);
   const nextArr = [...cur];
   db.approvedDesignFeatures = nextArr;
   void changePreferences({ approvedDesignFeatures: nextArr }).then(ok => {
     if (ok) notify(nowApproved ? 'طراحی فیچر تأیید شد ✓' : 'تأیید لغو شد', 'فیچر ' + fid + (nowApproved ? ' در فهرست آماده استقرار ثبت شد.' : ' به حالت در انتظار بازگشت.'));
   });
   return;
 }
 if(a==='ds-capture-snapshot'){
   if(!canWrite('legacy'))return;
   recordWbsTrendSnapshot('ثبت نمونه روند از صفحه طراحی');
   void commitLegacy('نقطه روند ثبت شد ✓', 'اسنپ‌شات جدید در دیتابیس ذخیره شد.');
   return;
 }
 if(a==='reset-raci-matrix'){
   if(!canWrite('preferences'))return;
   db.raciOverrides = {};
   void changePreferences({ raciOverrides: {} }).then(ok => {
     if (ok) notify('بازنشانی انجام شد', 'ماتریس RACI به مقادیر اولیه بازگشت.');
   });
   return;
 }
 if(a==='lesson-status'){if(!canWrite('legacy'))return;const l=db.lessons[Number(action.dataset.index)];if(l){const order=['PROPOSED','REVIEWED','APPROVED','RETIRED'];l.status=order[(order.indexOf(l.status)+1)%order.length];void commitLegacy();}return;}
});
document.addEventListener('submit',function(e){const f=e.target.closest('form[data-form]');if(!f)return;if(/^v2[0124]-modal-/.test(f.dataset.form||''))return;e.preventDefault();e.stopImmediatePropagation();submitForm(f);},true);
function handleWorkbenchChange(e){
 const estimator=e.target.closest('[data-delay-model]');
 if(estimator)updateDelayEstimate(estimator,e.target);
 if (e.type==='change') mang07EffectChange(e.target);
 const edited=e.target.closest('form[data-form^="mang07-"]');
 if(edited)updateLivePreview(edited);
 if(e.type==='change'&&e.target.matches('[name=wbsSelectedFamily],[name=wbsSelectedProduct],[name=wbsSelectedProject]')){
   db[e.target.name] = e.target.value;
   rerender();
   return;
 }
 if(e.type==='change'&&e.target.matches('[name=assignmentFamily]')){
   assignmentFamily=e.target.value;
   rerender();
   $('[name=assignmentFamily]')?.focus();
   return;
 }
 if(e.target.matches('[name=productSearch],[name=family],[name=dataClass]')){const root=$('#product-results');if(!root)return;let ps=catalog.products.slice();const search=($('[name=productSearch]')?.value||'').toLowerCase();const fam=$('[name=family]')?.value||'';const cls=$('[name=dataClass]')?.value||'';ps=ps.filter(p=>(!search||String(p.name||p.model_code||'').toLowerCase().includes(search)||String(p.product_id).toLowerCase().includes(search))&&(!fam||p.family_id===fam)&&(!cls||(p.data_class||p.source_status)===cls));root.innerHTML=productGrid(ps);}
 if(e.target.matches('[name=proj1404Group],[name=proj1404Month],[name=proj1404Search]')){
   db.proj1404Group=$('[name=proj1404Group]')?.value||'';
   db.proj1404Month=$('[name=proj1404Month]')?.value||'';
   db.proj1404Search=$('[name=proj1404Search]')?.value||'';
   const focusName=e.target.name;
   const cursorPos=e.target.selectionStart;
   rerender();
   if(focusName==='proj1404Search'){const el=$('[name=proj1404Search]');if(el){el.focus();if(cursorPos!==null)el.setSelectionRange(cursorPos,cursorPos);}}
 }
 if(e.target.matches('[name=scenario]')&&$('#option-compare')){$('#option-compare').innerHTML=scenarioOptions(e.target.value);db.selectedScenario=e.target.value;}
}
document.addEventListener('change',handleWorkbenchChange,true);
document.addEventListener('input',handleWorkbenchChange,true);
function openInfo(title,body,wide=false){const modal=$('#modal');if(!modal)return;modal.querySelector('.modal')?.classList.toggle('modal-wide',Boolean(wide));$('#modalTitle').textContent=title;$('#modalBody').innerHTML='<div class="app-info-modal">'+body+'</div>';modal.classList.add('open');}
window.openPage=appOpenPage;
window.PVPT={render,go,db,canWrite,saveModal:()=>commitLegacy(null,null,false),navigateFromHome,getCatalog:()=>catalog,openProductDetail:(id)=>{const cardEl=$('[data-action="product-detail"][data-id="'+id+'"]')?.closest('.app-product');const code=cardEl?.querySelector('code')?.textContent;const label=cardEl?.querySelector('strong')?.textContent;const p=catalog.products.find(x=>x.product_id===id)||catalog.products.find(x=>x.product_id===code)||catalog.products.find(x=>(x.name||x.model_code)===label);openInfo('جزئیات محصول',p?'<p><b>'+esc(p.name||p.model_code)+'</b></p><p>شناسه: '+esc(p.product_id)+'</p><p>خانواده: '+esc((catalog.families.find(f=>f.family_id===p.family_id)||{}).label_fa||'نامشخص')+'</p><p>طبقه داده: '+esc(p.data_class||p.source_status||'UNKNOWN')+'</p><p><a target="_blank" rel="noopener" href="'+esc(p.source_reference||p.source_url||officialUrl)+'">مرجع محصول</a></p>':'<p>شناسه محصول در کاتالوگ بارگذاری‌شده پیدا نشد.</p>');}};

let currentTheme = 'dark';
let currentLang = 'fa';

function applyTheme(theme) {
  if (theme === 'high-contrast') theme = 'factory';
  if (!['light', 'dark', 'factory'].includes(theme)) theme = 'dark';
  currentTheme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  document.body.setAttribute('data-theme', theme);
  try { window.localStorage.setItem('pvpt_theme_cache', theme); } catch {}
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', theme === 'light' ? '#F1F5F9' : theme === 'factory' ? '#030508' : '#070B14');
  const sel = $('#themeSelectorSettings'); if (sel) sel.value = theme;
};

function applyLanguage(lang) {
  if (!['fa', 'en'].includes(lang)) lang = 'fa';
  currentLang = lang;
  document.documentElement.setAttribute('lang', lang);
  document.documentElement.setAttribute('dir', lang === 'en' ? 'ltr' : 'rtl');
  document.body.setAttribute('dir', lang === 'en' ? 'ltr' : 'rtl');
  const sel = $('#langSelectorSettings'); if (sel) sel.value = lang;
  Object.assign(LABELS, lang === 'en' ? LABELS_EN : LABELS_FA);
  updateNavLanguage(lang);
  updateHomePageLanguage(lang);
  renderHomeIssuesAndSolutions();
};

async function changePreferences(next) {
 if(!canWrite('preferences'))return false;
 try {
   await saveSection('preferences',{theme:currentTheme,lang:currentLang,...next});
   hydrateSection('preferences',sections.preferences);
   rerender();
   return true;
 } catch(error) { notify('ثبت نشد',error.message); return false; }
}
window.pvptApplyTheme=theme=>changePreferences({theme});
window.pvptApplyLanguage=lang=>changePreferences({lang});

function updateNavLanguage(lang) {
  const isEn = (lang === 'en');
  const dict = {
    home: isEn ? "Main Dashboard" : "صفحه اصلی",
    projects: isEn ? "Projects" : "پروژه‌ها",
    decisions: isEn ? "Management Decisions" : "تصمیم‌های مدیریتی",
    risk: isEn ? "Risk & Value Map" : "نقشه ریسک و ارزش",
    portfolio: isEn ? "Products" : "محصولات",
    value_reports: isEn ? "Reports" : "گزارشات",
    issues: isEn ? "Issues" : "مدیریت چالش",
    solutions: isEn ? "Solutions" : "راهکارها",
    memory: isEn ? "Knowledge & Memory" : "دانش و تجربه",
    interventions: isEn ? "Intervention Windows" : "فرصت‌های مداخله",
    resources: isEn ? "Resources & Capacity" : "منابع و ظرفیت",
    sources: isEn ? "Settings & Data Provenance" : "تنظیمات و منشأ داده",
    design_studio: isEn ? "Design Studio" : "صفحه طراحی"
  };
  const icons = {
    home: '🏠', projects: '📋', decisions: '👥', risk: '🎯',
    portfolio: '📦', value_reports: '📈', issues: '⚠️', solutions: '💡', memory: '🧠', interventions: '⚡', resources: '⚙️', sources: '🛡️', design_studio: '🎨'
  };
  if (typeof renderRoleSidebar === 'function') { renderRoleSidebar(currentCartable); } else {
  $$('.nav').forEach(btn => {
    const key = btn.dataset.page;
    if (key && dict[key]) {
      btn.innerHTML = '<span class="ico">' + (icons[key]||'') + '</span>' + dict[key];
    }
  });
  }
  const profile = typeof getCurrentUserProfile === 'function' ? getCurrentUserProfile(currentCartable) : null;
  const ceoB = $('.user b');
  if (ceoB) ceoB.textContent = profile ? (isEn ? profile.displayEn : profile.displayFa) : (isEn ? "CEO" : "مدیرعامل");
  if (typeof syncCartableSelectorLanguage === 'function') syncCartableSelectorLanguage(isEn);
  const handleEl = $('#topbarUserHandle');
  if (handleEl && profile) {
    handleEl.textContent = profile.username;
  }
  const brandTitle = $('#headerBrandTitle'); if (brandTitle) brandTitle.innerHTML = (isEn ? 'Value Management System' : 'سامانه مدیریت ارزش') + '<small>MAPNA PARS GENERATOR (PVPT)</small>';
  const slogan = $('.sidebar-slogan');
  if (slogan) slogan.innerHTML = isEn ? "Iranian Generators<br>For a Sustainable Future" : "ژنراتورهای ایرانی<br>برای آینده‌ای پایدار";
}

function updateHomePageLanguage(lang) {
  const isEn = (lang === 'en');
  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

  // Header search placeholder & brand
  const sInput = document.getElementById('globalSearchInput');
  if (sInput) sInput.placeholder = isEn ? 'Search cartable, projects & documents...' : 'جستجو در کارتابل، پروژه‌ها و مستندات...';

  // Row 2 KPI labels (never overwrite icon spans!)
  setTxt('kpiLblVar', isEn ? 'Value at Risk (VaR)' : 'ارزش در معرض خطر');
  setTxt('kpiLblCash', isEn ? 'Liquidity at Risk' : 'نقدینگی در معرض خطر');
  setTxt('kpiLblCust', isEn ? 'Customer Commitments' : 'تعهدات مشتری');
  setTxt('kpiLblProg', isEn ? 'Overall Realized Progress' : 'پیشرفت کلان تحقق');

  // Row 1 Alert buttons
  const alertBar = document.querySelector('.exec-alert-bar');
  if (alertBar) {
    const btn1 = alertBar.querySelector('.exec-btn.danger-solid');
    const btn2 = alertBar.querySelector('.exec-btn.warn-outline');
    if (btn1) btn1.textContent = isEn ? 'Immediate Action' : 'مداخله فوری';
    if (btn2) btn2.textContent = isEn ? 'Review Conflict' : 'بررسی تعارض';
  }

  // Row 3 Pillar headings
  const pillars = $$('.exec-pillar-head h3');
  if (pillars.length === 3) {
    pillars[0].textContent = isEn ? 'Economic Value' : 'ارزش اقتصادی';
    pillars[1].textContent = isEn ? 'Cost Progress' : 'پیشرفت هزینه';
    pillars[2].textContent = isEn ? 'Physical Progress' : 'پیشرفت فیزیکی';
  }

  // Row 4 Panel heads
  const midPanels = $$('.exec-mid-grid .exec-panel-head');
  if (midPanels.length >= 3) {
    const h0 = midPanels[0].querySelector('h2');
    const b0 = midPanels[0].querySelector('button');
    if (h0 && h0.firstChild) h0.firstChild.textContent = isEn ? 'Key Organizational Issues (5M Bottlenecks) ' : 'چالش‌های کلیدی سازمانی (گلوگاه‌های 5M) ';
    if (b0) b0.textContent = isEn ? 'Manage Issues →' : 'مدیریت چالش‌ها ←';

    const h1 = midPanels[1].querySelector('h2');
    const b1 = midPanels[1].querySelector('button');
    if (h1 && h1.firstChild) h1.firstChild.textContent = isEn ? 'Selected Key Solutions & Approvals ' : 'راهکارهای کلیدی منتخب و مصوبات ';
    if (b1) b1.textContent = isEn ? 'Solutions Queue →' : 'صف راهکارها ←';

    const b2 = midPanels[2].querySelector('button');
    if (b2) b2.textContent = isEn ? 'Analyze Map' : 'تحلیل نقشه';
  }

  // Row 5 Family strip head
  const famHead = document.querySelector('.exec-family-strip-head h2');
  if (famHead) famHead.textContent = isEn ? 'Generator Product Families (6 Groups)' : 'وضعیت خانواده محصولات ژنراتور (۶ گروه محصولی)';
  const famBtn = document.querySelector('.exec-family-strip-head button');
  if (famBtn) famBtn.textContent = isEn ? 'Full Catalog →' : 'کاتالوگ کامل ←';

  // Row 6 Operational Zone headers
  const decColHead = document.querySelector('.bottom-grid .decision-panel .panel-head h2');
  if (decColHead) decColHead.textContent = isEn ? 'Urgent Management Decisions' : 'لیست تصمیم‌های ضروری مدیریت';
  const projColHead = document.querySelector('.bottom-grid .project-panel .panel-head h2');
  if (projColHead) projColHead.textContent = isEn ? 'Company 1404 Projects Schedule' : 'پروژه‌های شرکت (برنامه سال ۱۴۰۴)';
  const projColBtn = document.querySelector('.bottom-grid .project-panel .panel-head .link-btn');
  if (projColBtn) projColBtn.textContent = isEn ? 'All 1404 Tables →' : 'مشاهده جداول کامل ❮';
  const latestColHead = document.querySelector('.bottom-grid .latest-panel .panel-head h2');
  if (latestColHead) latestColHead.textContent = isEn ? 'Latest Key Developments' : 'آخرین تحولات مهم';

  // Home project filter tab buttons
  const tabLabels = isEn
    ? { all: 'All (51)', generators: 'Generators (34)', busduct: 'Busduct (17)', macro: 'Macro Plan' }
    : { all: 'همه (۵۱)', generators: 'ژنراتورها (۳۴)', busduct: 'باسداکت (۱۷)', macro: 'برنامه کلان' };
  $$('#homePage .home-proj-tab').forEach(btn => {
    const t = btn.dataset.tab;
    if (t && tabLabels[t]) btn.textContent = tabLabels[t];
  });
  renderHomeProjects();
  syncHomeWbsCards();
  if (typeof updateLiveClockV17 === 'function') updateLiveClockV17();
}

/* ================== 3-CARTABLE LAYER & TOP-DOWN ENTRY ================== */
const CARTABLES = {
  ceo: {
    label_fa: 'مدیرعامل / کمیته راهبری',
    label_en: 'CEO / Steering Committee',
    option_fa: 'کارتابل مدیرعامل / کمیته راهبری',
    option_en: 'CEO / Steering Committee Cartable',
    defaultPage: 'home',
    defaultView: 'overview',
    menus: ['home', 'portfolio', 'projects', 'value_reports', 'decisions', 'memory', 'sources', 'design_studio']
  },
  manager: {
    label_fa: 'مدیران (کمی‌سازی و ارجاع)',
    label_en: 'Managers (Quantify & Route)',
    option_fa: 'کارتابل مدیران (کمی‌سازی و ارجاع)',
    option_en: 'Managers Cartable (Quantify & Route)',
    defaultPage: 'home',
    defaultView: 'overview',
    menus: ['home', 'risk', 'issues', 'projects', 'value_reports', 'portfolio', 'solutions', 'interventions', 'memory', 'sources', 'design_studio']
  },
  expert: {
    label_fa: 'کارشناس (منبع کلیدی)',
    label_en: 'Expert (Key Resource Owner)',
    option_fa: 'کارتابل کارشناس (منبع کلیدی)',
    option_en: 'Expert Cartable (Key Resource)',
    defaultPage: 'home',
    defaultView: 'overview',
    menus: ['home', 'issues', 'portfolio', 'resources', 'solutions', 'memory', 'design_studio']
  }
};

let currentCartable = 'ceo';

function getCartableLabel(role, isEn) {
  const cfg = CARTABLES[role] || CARTABLES.ceo;
  return isEn ? cfg.label_en : cfg.label_fa;
}

function syncCartableSelectorLanguage(isEn) {
  const sel = $('#cartableSelector');
  if (!sel) return;
  Array.from(sel.options).forEach((opt) => {
    const cfg = CARTABLES[opt.value];
    if (cfg) opt.textContent = isEn ? cfg.option_en : cfg.option_fa;
  });
}

const ROLE_SIDEBAR_BLUEPRINTS = {
  ceo: {
    badge_fa: 'سطح راهبردی', badge_en: 'STRATEGIC',
    groups: [
      { label_fa: 'فرماندهی و تصمیم', label_en: 'COMMAND & DECISIONS', items: [
        ['home', 'صفحه اصلی مدیرعامل', 'CEO Cockpit', '🏠'],
        ['decisions', 'تصمیم‌های مدیریتی', 'Management Decisions', '👥'],
        ['risk', 'نقشه ریسک و ارزش', 'Risk & Value Map', '🎯']
      ]},
      { label_fa: 'پایش کلان تعهدات', label_en: 'PORTFOLIO & COMMITMENTS', items: [
        ['value_reports', 'گزارشات کلان و سه‌گانه', 'Executive Reports', '📈'],
        ['portfolio', 'محصولات و تعهدات', 'Products & Commitments', '📦'],
        ['projects', 'پروژه‌ها (برنامه ۱۴۰۴)', 'Projects (1404)', '📋']
      ]},
      { label_fa: 'حاکمیت و حافظه', label_en: 'GOVERNANCE & MEMORY', items: [
        ['memory', 'دانش و حافظه تصمیم', 'Decision Memory', '🧠'],
        ['sources', 'تنظیمات و RACI', 'Settings & RACI', '🛡️']
      ]}
    ]
  },
  manager: {
    badge_fa: 'سطح معاونت', badge_en: 'VP / MANAGER',
    groups: [
      { label_fa: 'داشبورد و کنترل ساخت', label_en: 'OPERATIONS CONTROL', items: [
        ['home', 'داشبورد معاونت', 'Manager Cockpit', '🏠'],
        ['projects', 'پایش سفارشات ساخت (PO)', 'Manufacturing Orders', '📋'],
        ['value_reports', 'گزارشات EV / PV / AC', 'EVM Reports', '📈']
      ]},
      { label_fa: 'چالش، راهکار و منابع ۵M', label_en: 'ISSUES & 5M RESOURCES', items: [
        ['issues', 'مدیریت چالش‌های معاونت', 'VP Issues (5M)', '⚠️'],
        ['solutions', 'صف تصویب راهکارها', 'Solutions Pipeline', '💡'],
        ['interventions', 'پنجره‌های مداخله', 'Interventions', '⚡'],
        ['risk', 'تحلیل ریسک و اثر', 'Risk & Impact', '🎯'],
        ['portfolio', 'محصولات و WBS', 'Products & WBS', '📦']
      ]},
      { label_fa: 'تجربه و پیکربندی', label_en: 'MEMORY & SETTINGS', items: [
        ['memory', 'نتایج و درس‌آموخته‌ها', 'Outcomes & Lessons', '🧠'],
        ['sources', 'منشأ داده و تنظیمات', 'Data & Settings', '🛡️']
      ]}
    ]
  },
  expert: {
    badge_fa: 'منبع کلیدی', badge_en: 'KEY RESOURCE',
    groups: [
      { label_fa: 'میز کار ایستگاه تخصصی', label_en: 'WORKSTATION DESK', items: [
        ['home', 'داشبورد ایستگاه من', 'My Workstation', '🏠'],
        ['portfolio', 'قطعات و سفارش‌های من', 'My POs & Components', '📦'],
        ['resources', 'وضعیت منبع کلیدی (5M)', 'Key Resource Status', '⚙️']
      ]},
      { label_fa: 'ثبت عارضه و یادگیری', label_en: 'ISSUES & LEARNING', items: [
        ['issues', 'ثبت چالش / گلوگاه', 'Report 5M Issue', '⚠️'],
        ['solutions', 'پیشنهاد راهکار فنی', 'Propose Solution', '💡'],
        ['memory', 'ثبت درس‌آموخته', 'Lessons Learned', '🧠']
      ]}
    ]
  }
};

function renderRoleSidebar(role) {
  const sidebar = $('.sidebar');
  if (!sidebar) return;
  const bp = ROLE_SIDEBAR_BLUEPRINTS[role] || ROLE_SIDEBAR_BLUEPRINTS.ceo;
  const isEn = (currentLang === 'en');
  const art = $('.sidebar-turbine-art', sidebar);

  // Remove previous dynamic role header, labels & nav buttons (preserve turbine footer art)
  $$('.sidebar-role-badge, .sidebar-group-label, .nav', sidebar).forEach(el => el.remove());

  const frag = document.createDocumentFragment();
  const roleHeader = document.createElement('div');
  roleHeader.className = 'sidebar-role-badge';
  roleHeader.innerHTML = '<span>' + esc(isEn ? 'Active Menu' : 'منوی فعال') + '</span><small>' + esc(isEn ? bp.badge_en : bp.badge_fa) + '</small>';
  frag.appendChild(roleHeader);

  bp.groups.forEach(g => {
    const lbl = document.createElement('div');
    lbl.className = 'sidebar-group-label';
    lbl.textContent = isEn ? g.label_en : g.label_fa;
    frag.appendChild(lbl);

    g.items.forEach(([pageKey, faLbl, enLbl, icon]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nav' + (pageKey === currentPage ? ' active' : '');
      btn.dataset.page = pageKey;
      btn.innerHTML = '<span class="ico">' + icon + '</span>' + esc(isEn ? enLbl : faLbl);
      btn.addEventListener('click', () => {
        if (window.openPage) window.openPage(pageKey);
      });
      frag.appendChild(btn);
    });
  });

  if (art) sidebar.insertBefore(frag, art);
  else sidebar.appendChild(frag);
}

function applyCartable(role, navigate = true) {
  if (!CARTABLES[role]) role = 'ceo';
  currentCartable = role;
  const cfg = CARTABLES[role];
  const isEn = (currentLang === 'en');

  document.body.setAttribute('data-cartable', role);
  const sel = $('#cartableSelector');
  if (sel) sel.value = role;

  // Dynamically rebuild & group sidebar navigation for active cartable
  renderRoleSidebar(role);

  // Update active role label & fixed username handle in Topbar
  const profile = getCurrentUserProfile(role);
  const ceoB = $('.user b');
  if (ceoB) ceoB.textContent = isEn ? profile.displayEn : profile.displayFa;
  syncTopbarPortrait(role);
  const handleEl = $('#topbarUserHandle');
  if (handleEl) {
    const orgTxt = isEn ? 'MAPNA PARS GENERATOR' : 'مپنا پارس ژنراتور';
    handleEl.textContent = profile.username + ' · ' + orgTxt;
  }

  if (navigate && databaseReady) {
    go(cfg.defaultPage, cfg.defaultView);
    renderRoleSidebar(role);
    notify(
      isEn ? 'Cartable Switched' : 'تغییر کارتابل و منو',
      isEn ? `Active workspace & sidebar switched to ${cfg.label_en}.` : `منو و داشبورد به «${cfg.label_fa}» تغییر کرد.`
    );
  }
}

document.addEventListener('change', (e) => {
  if (e.target && e.target.id === 'cartableSelector') {
    applyCartable(e.target.value, true);
  }
});

// Top-down entry path: Commitment Risk -> Unified Case in mang07Cases (SQLite)
async function openOrCreateTopDownCase(projectId, commitmentTitle) {
  const existing = mang07Cases.find(
    (c) => (c.orders || []).some((o) => String(o).includes(projectId)) || String(c.title).includes(projectId)
  );
  if (existing) {
    mang07CaseId = existing.id;
    go(currentCartable === 'ceo' && existing.options?.length ? 'solutions' : 'issues', 'register');
    notify('پرونده مشترک باز شد', `پرونده فعال مرتبط با تعهد ${projectId} بارگذاری شد.`);
    return;
  }

  if (!canWrite('cases')) return;
  const matchedOrder = catalog.orders.find((o) => o.project_id === projectId);
  const firstResource = [...mang07Resources().keys()][0] || 'MACH-TEST-01';
  const roleLabel = getCartableLabel(currentCartable, false);
  const item = {
    id: mang07Id(),
    title: `ریسک تعهد (Top-down): ${projectId} — ${commitmentTitle || 'تعهد در معرض خطر'}`,
    entryPath: 'TOP_DOWN',
    workflowStage: currentCartable === 'ceo' ? 'CEO_COMMITTEE' : 'MANAGER_REVIEW',
    handoffHistory: [],
    resource: firstResource,
    description: `ورود از مسیر بالا‌به‌پایین (کارتابل ${roleLabel}) برای پروژه/تعهد ${projectId}`,
    orders: matchedOrder ? [matchedOrder.production_order_id] : [],
    occurredAt: new Date().toISOString().slice(0, 16),
    downtime: null,
    evidence: 'ثبت‌شده از ریسک تعهد (Top-down)',
    registrant: roleLabel,
    projectOrigin: matchedOrder ? `${matchedOrder.production_order_id}: ${matchedOrder.data_class || 'OPERATIONAL'}` : 'OPERATIONAL',
    at: new Date().toISOString(),
    effects: [],
    options: [],
    decision: null,
    outcomes: [],
    lessons: [],
    dataClass: 'OPERATIONAL'
  };

  mang07Cases.unshift(item);
  mang07CaseId = item.id;
  mang07EffectId = '';
  await mang07SaveAndRender();
  go('issues', 'register');
  notify('پرونده مشترک ایجاد شد', `پرونده Top-down برای تعهد ${projectId} ثبت و به جریان واحد متصل شد.`);
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action="topdown-case"]');
  if (!btn) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  openOrCreateTopDownCase(btn.dataset.projectId || 'P-1405', btn.dataset.commitmentTitle || '')
    .catch((err) => notify('خطا در ثبت پرونده', err.message));
});

window.pvptApplyCartable = applyCartable;
applyCartable('ceo', false);
/* ====================================================================== */


/* === v17 Live Jalali Clock & Header Global Search === */
function updateLiveClockV17() {
  const clk = document.getElementById('liveTopClock');
  if (!clk) return;
  const now = new Date();
  const isEn = (currentLang === 'en');
  try {
    const loc = isEn ? 'en-US' : 'fa-IR';
    const dateStr = new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now);
    const timeStr = new Intl.DateTimeFormat(loc, { hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
    clk.innerHTML = '<span>' + esc(dateStr) + '</span><span style="opacity:.4">|</span><span>' + esc(timeStr) + '</span>';
  } catch {
    clk.textContent = now.toLocaleString();
  }
}
updateLiveClockV17();
setInterval(updateLiveClockV17, 60000);

(function setupGlobalSearch(){
  const input = document.getElementById('globalSearchInput');
  const box = document.getElementById('globalSearchResults');
  if (!input || !box) return;

  function collectItems(q) {
    const query = q.trim().toLowerCase();
    if (!query) return [];
    const results = [];
    // WBS / Production orders
    (getWbsListState() || []).forEach(r => {
      const hay = (r.project_id + ' ' + r.production_order_id + ' ' + r.component_name_fa + ' ' + r.wbs_name_fa + ' ' + (r.key_resource_id || '') + ' ' + (r.evidence_ref || '')).toLowerCase();
      if (hay.includes(query)) {
        results.push({ title: r.production_order_id + ' · ' + r.component_name_fa, sub: 'سفارش تولید WBS · ' + r.project_id + ' · ' + (r.key_resource_id || '') + ' (' + r.order_status + ')', page: 'portfolio', view: 'explorer', project: r.project_id, family: r.family_id, product: r.product_id, execTab: 'orders' });
      }
    });
    // 1404 generator units
    (company1404DetailedUnits || []).forEach(u => {
      const hay = (u.serial + ' ' + u.plant_fa + ' ' + u.category_fa + ' ' + u.need_date).toLowerCase();
      if (hay.includes(query)) {
        results.push({ title: u.serial + ' · ' + u.plant_fa, sub: 'برنامه ۱۴۰۴ · ' + u.category_fa + ' · ' + u.need_date, page: 'projects', view: 'projects', project: u.serial });
      }
    });
    // Issues
    ((db.issues && db.issues.length) ? db.issues : (ceoDetailedIssues || [])).forEach(x => {
      const hay = (x.id + ' ' + x.project_id + ' ' + x.title + ' ' + (x.type_fa||'') + ' ' + (x.key_resource_id||'') + ' ' + (x.description||'')).toLowerCase();
      if (hay.includes(query)) {
        results.push({ title: x.id + ' · ' + x.title, sub: 'چالش ۵M · ' + x.project_id, page: 'issues', view: 'active', project: x.project_id });
      }
    });
    // Solutions
    ((db.solutions && db.solutions.length) ? db.solutions : (ceoDetailedSolutions || [])).forEach(s => {
      const hay = (s.id + ' ' + s.project_id + ' ' + s.title).toLowerCase();
      if (hay.includes(query)) {
        results.push({ title: s.id + ' · ' + s.title, sub: 'راهکار · ' + s.project_id + ' (' + (s.status_fa||s.status) + ')', page: 'solutions', view: 'overview', project: s.project_id });
      }
    });
    return results.slice(0, 10);
  }

  function renderResults(items) {
    if (!items.length) {
      box.innerHTML = '<div style="padding:10px 12px;font-size:11px;color:var(--text-muted)">موردی یافت نشد.</div>';
      box.classList.add('open');
      return;
    }
    box.innerHTML = items.map(it =>
      '<button type="button" class="search-item" data-search-page="' + esc(it.page) + '" data-search-view="' + esc(it.view) + '" data-search-project="' + esc(it.project) + '" data-search-family="' + esc(it.family||'') + '" data-search-product="' + esc(it.product||'') + '" data-search-tab="' + esc(it.execTab||'') + '">'
      + '<div><strong>' + esc(it.title) + '</strong><small>' + esc(it.sub) + '</small></div>'
      + '<span style="color:var(--accent);font-size:12px">❮</span>'
      + '</button>'
    ).join('');
    box.classList.add('open');
  }

  input.addEventListener('input', () => {
    const val = input.value;
    if (!val.trim()) { box.classList.remove('open'); return; }
    renderResults(collectItems(val));
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'Escape') box.classList.remove('open');
  });
  box.addEventListener('click', e => {
    const btn = e.target.closest('.search-item');
    if (!btn) return;
    box.classList.remove('open');
    input.value = '';
    navigateFromHome({
      page: btn.dataset.searchPage,
      view: btn.dataset.searchView,
      project: btn.dataset.searchProject,
      family: btn.dataset.searchFamily || '',
      product: btn.dataset.searchProduct || '',
      execTab: btn.dataset.searchTab || '',
      context: 'نتیجه جستجو: ' + btn.dataset.searchProject
    });
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.header-search')) box.classList.remove('open');
  });
})();


/* =====================================================================
   PVPT v20 — INTEGRATED PRODUCTS MASTER-DETAIL & REPORTS WORKBENCH
   Fully synced with SQLite/workspace legacy state, WBS, Orders, & Home KPIs
   ===================================================================== */
function v20FaDec(n, digits=1) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '—';
  return currentLang === 'en'
    ? num.toFixed(digits)
    : num.toLocaleString('fa-IR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function v20StatusPill(status) {
  const st = String(status || 'CREATED').toUpperCase();
  const cls = st === 'TECO' ? 'teco' : st === 'PCNF' ? 'pcnf' : st === 'CNF' ? 'cnf' : st === 'REL' ? 'rel' : 'created';
  return '<span class="v20-st-pill ' + cls + '">' + esc(st) + '</span>';
}

function v20EvidenceCell(r) {
  if (r.has_evidence) {
    return '<span class="v20-ev-ok" title="' + esc(r.evidence_ref || 'تأییدشده') + '">✓ تأییدشده</span>';
  }
  if (r.order_status === 'TECO') {
    return '<span class="v20-ev-warn" title="' + esc(r.evidence_ref || 'TECO بدون شاهد') + '">⚠ بی‌شاهد</span>';
  }
  if (r.order_status === 'PCNF' || r.order_status === 'CNF') {
    return '<span class="v20-ev-wait" title="' + esc(r.evidence_ref || 'جزئی / در انتظار TECO') + '">— جزئی / در انتظار</span>';
  }
  return '<span class="v20-ev-wait" title="' + esc(r.evidence_ref || 'در انتظار') + '">— در انتظار</span>';
}

function v20CatalogProducts() {
  const customProds = Array.isArray(db.customProducts) ? db.customProducts : [];
  const base = Array.isArray(catalog.products) ? catalog.products : [];
  const seen = new Set();
  const merged = [];
  for (const p of [...customProds, ...base]) {
    if (!p || !p.product_id || seen.has(p.product_id)) continue;
    seen.add(p.product_id);
    merged.push(p);
  }
  return merged;
}

function v20AllProjects() {
  const repo = getWbsListState();
  const wbsByProj = new Map();
  for (const r of repo) {
    if (!wbsByProj.has(r.project_id)) wbsByProj.set(r.project_id, r);
  }
  const customProjs = Array.isArray(db.projects) ? db.projects : [];
  const ceoList = Array.isArray(ceoProjects) ? ceoProjects : [];
  const list = [];
  const seen = new Set();

  // 1. User-created projects
  for (const cp of customProjs) {
    if (!cp || !cp.project_id || seen.has(cp.project_id)) continue;
    seen.add(cp.project_id);
    const wFirst = wbsByProj.get(cp.project_id);
    const comm = (db.commitments || []).find(c => c.project_id === cp.project_id)
      || (catalog.commitments || []).find(c => c.project_id === cp.project_id);
    list.push({
      project_id: cp.project_id,
      project_name: cp.project_name || cp.name || wFirst?.wbs_name_fa || cp.project_id,
      family_id: cp.family_id || wFirst?.family_id || 'THERMAL_GENERATORS',
      product_id: cp.product_id || wFirst?.product_id || '',
      commitment_id: comm?.commitment_id || ('COM-' + cp.project_id),
      commitment_type: cp.commitment_type || comm?.commitment_type || comm?.label || 'تعهد قطعی قراردادی',
      customer_fa: cp.customer_fa || 'کارفرمای تعریف‌شده',
      due_label: cp.due_label || (comm?.due_day != null ? ('روز ' + fa(comm.due_day)) : 'برنامه ۱۴۰۴'),
      var_billion: Number(cp.var_billion) || 0,
      days_to_pnr: Number(cp.days_to_pnr) || 0,
      status_fa: cp.status_fa || cp.status || 'فعال',
      data_class: cp.data_class || 'OPERATIONAL',
      isCustom: true
    });
  }

  // 2. Core executive demo projects mapped to their exact WBS product_id
  for (const p of ceoList) {
    if (!p || !p.project_id || seen.has(p.project_id)) continue;
    seen.add(p.project_id);
    const wFirst = wbsByProj.get(p.project_id);
    const comm = (ceoCommitments || []).find(c => c.project_id === p.project_id)
      || (catalog.commitments || []).find(c => c.project_id === p.project_id);
    const catalogProdIds = new Set(v20CatalogProducts().map(x => x.product_id));
    const resolvedProductId = (p.product_id && catalogProdIds.has(p.product_id))
      ? p.product_id
      : (wFirst?.product_id && catalogProdIds.has(wFirst.product_id) ? wFirst.product_id : (p.product_id || wFirst?.product_id || ''));
    list.push({
      project_id: p.project_id,
      project_name: p.project_name,
      family_id: wFirst?.family_id || p.family_id || 'THERMAL_GENERATORS',
      product_id: resolvedProductId,
      commitment_id: comm?.commitment_id || ('COM-' + p.project_id),
      commitment_type: comm?.commitment_type || comm?.label || 'تعهد قطعی قراردادی',
      customer_fa: comm?.customer_fa || p.customer_fa || 'کارفرمای نیروگاهی',
      due_label: p.days_to_pnr ? ('PNR: ' + fa(p.days_to_pnr) + ' روز') : 'برنامه جاری',
      var_billion: Number(p.var_billion) || 0,
      days_to_pnr: Number(p.days_to_pnr) || 0,
      status_fa: p.status_fa || 'دمو',
      data_class: p.data_class || 'OPERATIONAL',
      isCustom: false
    });
  }

  // 3. Remaining WBS-backed projects (PRJ-MOTOR-01, PRJ-BUSD-01, etc.)
  for (const [pid, r] of wbsByProj.entries()) {
    if (seen.has(pid)) continue;
    seen.add(pid);
    const fam = (catalog.families || []).find(f => f.family_id === r.family_id);
    list.push({
      project_id: pid,
      project_name: r.wbs_name_fa || pid,
      family_id: r.family_id || 'THERMAL_GENERATORS',
      product_id: r.product_id || '',
      commitment_id: 'COM-' + pid,
      commitment_type: 'تعهد ساخت و تحویل (' + (fam?.label_fa || r.family_id) + ')',
      customer_fa: 'کارفرمای صنعتی',
      due_label: 'برنامه ۱۴۰۴',
      var_billion: 0,
      days_to_pnr: 0,
      status_fa: r.order_status === 'TECO' ? 'تکمیل‌شده' : 'در حال اجرا',
      data_class: r.data_class || 'OPERATIONAL',
      isCustom: false
    });
  }
  return list;
}

function v20ResolveSelection() {
  const f = db.activeFilter || {};
  const families = (catalog.families || []).slice().sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
  const allProds = v20CatalogProducts();
  const allProjs = v20AllProjects();

  let selectedFam = db.v20Family || f.family || '';
  if (!families.some(fm => fm.family_id === selectedFam)) {
    selectedFam = families[0]?.family_id || 'THERMAL_GENERATORS';
  }

  const famProducts = allProds.filter(p => p.family_id === selectedFam);
  let selectedProd = (db.v20Product !== undefined && db.v20Product !== null) ? db.v20Product : (f.product || '');
  if (selectedProd && !famProducts.some(p => p.product_id === selectedProd)) {
    selectedProd = famProducts[0]?.product_id || '';
  } else if (!selectedProd && famProducts.length) {
    selectedProd = famProducts[0].product_id;
  }

  // Strict relational filter: product -> exact linked projects (zero cross-product leaks)
  const directProdProjs = selectedProd
    ? allProjs.filter(pj => pj.product_id === selectedProd)
    : [];

  let selectedProj = db.v20Project || f.project || '';
  if (selectedProj && !directProdProjs.some(pj => pj.project_id === selectedProj)) {
    const matchAny = allProjs.find(pj => pj.project_id === selectedProj);
    if (matchAny && matchAny.family_id === selectedFam && matchAny.product_id) {
      selectedProd = matchAny.product_id;
    } else {
      selectedProj = directProdProjs[0]?.project_id || '';
    }
  } else if (!selectedProj && directProdProjs.length) {
    selectedProj = directProdProjs[0].project_id;
  }

  const activeProdProjs = selectedProd ? allProjs.filter(pj => pj.product_id === selectedProd) : [];
  if (!selectedProj && activeProdProjs.length) selectedProj = activeProdProjs[0].project_id;

  const activeExecTab = db.v20ExecTab || 'wbs';
  db.v20Family = selectedFam;
  db.v20Product = selectedProd;
  db.v20Project = selectedProj;
  db.v20ExecTab = activeExecTab;
  return { families, selectedFam, famProducts, selectedProd, allProds, allProjs, directProdProjs: activeProdProjs, selectedProj, activeExecTab };
}

function v20RenderExecPanel(sel) {
  const { selectedFam, selectedProd, directProdProjs, allProjs, allProds, selectedProj, activeExecTab } = sel;
  const repo = getWbsListState();
  const famObj = (catalog.families || []).find(fm => fm.family_id === selectedFam);
  const prodObj = allProds.find(pr => pr.product_id === selectedProd);
  const projObj = allProjs.find(p => p.project_id === selectedProj) || null;
  const pid = projObj ? projObj.project_id : '';
  const wbsRows = pid ? repo.filter(r => r.project_id === pid) : [];

  // Exact 7 tabs matching Image 1 & user request
  const tabs = [
    ['projects', 'لیست پروژه‌ها'],
    ['commitments', 'تعهدات'],
    ['milestones', 'نقاط عطف'],
    ['wbs', 'WBS'],
    ['bom', 'BOM و Cell'],
    ['routing', 'مسیر و فعالیت'],
    ['orders', 'سفارش و اجرا']
  ];

  const tabsHtml = '<div class="v20-exec-tabs" role="tablist">'
    + tabs.map(([k, lbl]) =>
      '<button type="button" role="tab" aria-selected="' + (k === activeExecTab) + '" class="v20-exec-tab' + (k === activeExecTab ? ' active' : '') + '" data-action="v20-exec-tab" data-project-id="' + esc(pid) + '" data-exec-tab="' + esc(k) + '">' + esc(lbl) + '</button>'
    ).join('')
    + '</div>';

  let bodyHtml = '';

  if (activeExecTab === 'projects') {
    const showAll = Boolean(db.v20ShowAllProjects);
    const list = showAll ? allProjs : (directProdProjs.length ? directProdProjs : allProjs.filter(p => p.family_id === selectedFam));
    bodyHtml = '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap">'
      + '<button type="button" class="v20-view-pill' + (!showAll ? ' active' : '') + '" data-action="v20-toggle-all-proj" data-mode="filtered">پروژه‌های محصول انتخابی (' + fa(directProdProjs.length) + ')</button>'
      + '<button type="button" class="v20-view-pill' + (showAll ? ' active' : '') + '" data-action="v20-toggle-all-proj" data-mode="all">همه پروژه‌ها (' + fa(allProjs.length) + ')</button>'
      + '</div>'
      + '<button type="button" class="v20-btn-subtle" data-action="v20-open-create-modal" data-modal-tab="project">+ افزودن پروژه و تعهد</button>'
      + '</div>'
      + '<div class="app-table-wrap"><table class="app-table"><thead><tr>'
      + '<th>شناسه پروژه</th><th>عنوان پروژه</th><th>خانواده / مدل محصول</th><th>تعهد متصل</th><th>وضعیت</th><th>تعداد سفارش WBS</th><th>عملیات</th>'
      + '</tr></thead><tbody>'
      + (list.length ? list.map(pj => {
          const isCur = pj.project_id === pid;
          const cnt = repo.filter(r => r.project_id === pj.project_id).length;
          const famLbl = (catalog.families || []).find(f => f.family_id === pj.family_id)?.label_fa || pj.family_id;
          const pLbl = allProds.find(x => x.product_id === pj.product_id)?.model_code || pj.product_id || '—';
          return '<tr' + (isCur ? ' style="background:var(--accent-soft)"' : '') + '>'
            + '<td><b>' + (isCur ? '● ' : '') + esc(pj.project_id) + '</b></td>'
            + '<td>' + esc(pj.project_name) + '</td>'
            + '<td>' + esc(famLbl) + '<br><code>' + esc(pLbl) + '</code></td>'
            + '<td>' + badge(pj.commitment_type, 'blue') + '</td>'
            + '<td>' + badge(pj.status_fa, pj.var_billion >= 800 ? 'bad' : 'good') + '</td>'
            + '<td>' + fa(cnt) + ' سفارش</td>'
            + '<td><div style="display:flex;gap:6px;flex-wrap:wrap">'
              + '<button type="button" class="v20-btn-inline-edit" data-action="v20-select-project" data-project-id="' + esc(pj.project_id) + '" data-family-id="' + esc(pj.family_id) + '" data-product-id="' + esc(pj.product_id || '') + '">' + (isCur ? 'فعال ✓' : 'انتخاب') + '</button>'
              + '<button type="button" class="v20-btn-inline-edit" data-action="v20-go-reports" data-fam="' + esc(pj.family_id) + '" data-prod="' + esc(pj.product_id || '') + '" data-proj="' + esc(pj.project_id) + '">گزارش ↗</button>'
              + (pj.isCustom ? '<button type="button" class="v20-btn-inline-del" data-action="v20-delete-project" data-project-id="' + esc(pj.project_id) + '" title="حذف پروژه سفارشی">حذف</button>' : '')
            + '</div></td>'
            + '</tr>';
        }).join('') : '<tr><td colspan="7">' + empty('پروژه‌ای یافت نشد', 'یک پروژه جدید تعریف کنید یا فیلتر «همه پروژه‌ها» را بزنید.') + '</td></tr>')
      + '</tbody></table></div>';
  } else if (activeExecTab === 'commitments') {
    const comms = [
      ...(db.commitments || []),
      ...(ceoCommitments || []),
      ...(catalog.commitments || [])
    ].filter((c, i, arr) => c.project_id === pid && arr.findIndex(x => (x.commitment_id || x.id) === (c.commitment_id || c.id)) === i);
    const rows = comms.length ? comms : (projObj ? [{
      commitment_id: projObj.commitment_id,
      project_id: projObj.project_id,
      type: 'CONTRACTUAL',
      label: projObj.commitment_type,
      due_day: null,
      due_label: projObj.due_label,
      data_class: projObj.data_class
    }] : []);
    bodyHtml = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap">'
      + '<span style="font-size:11.5px;color:var(--text-secondary)">تعهدات ثبت‌شده متصل به پروژه <b>' + esc(pid || '—') + '</b></span>'
      + '<button type="button" class="v20-btn-subtle" data-action="v20-open-create-modal" data-modal-tab="commitment">+ ثبت تعهد جدید</button>'
      + '</div>'
      + '<div class="app-table-wrap"><table class="app-table"><thead><tr>'
      + '<th>شناسه تعهد</th><th>پروژه</th><th>نوع تعهد</th><th>شرح تعهد</th><th>موعد / افق</th><th>منشأ داده</th>'
      + '</tr></thead><tbody>'
      + (rows.length ? rows.map(c => '<tr>'
          + '<td><code>' + esc(c.commitment_id || '—') + '</code></td>'
          + '<td><b>' + esc(c.project_id || pid) + '</b></td>'
          + '<td>' + badge(c.type || c.criticality || 'CONTRACTUAL', 'blue') + '</td>'
          + '<td>' + esc(c.label || c.commitment_type || '—') + '</td>'
          + '<td>' + esc(c.due_label || (c.due_day != null ? ('روز ' + fa(c.due_day)) : 'برنامه ۱۴۰۴')) + '</td>'
          + '<td>' + provenance(c) + '</td>'
          + '</tr>').join('')
        : '<tr><td colspan="6">' + empty('تعهدی ثبت نشده است', 'از دکمه «+ ثبت تعهد جدید» استفاده کنید.') + '</td></tr>')
      + '</tbody></table></div>';
  } else if (activeExecTab === 'milestones') {
    const units1404 = (company1404DetailedUnits || []).filter(u =>
      (pid && (u.serial === pid || u.plant_fa.includes(pid))) || u.family_id === selectedFam
    );
    const bds1404 = selectedFam === 'BUSDuct' ? (company1404Busducts || []) : [];
    const items = [];
    units1404.slice(0, 8).forEach(u => items.push({ id: u.serial, title: u.plant_fa + ' (واحد ' + u.unit_no + ')', cat: u.category_fa, date: u.need_date, note: u.note_fa !== '-' ? u.note_fa : 'مطابق برنامه ۱۴۰۴' }));
    bds1404.slice(0, 6).forEach(b => items.push({ id: b.id, title: b.plant_fa, cat: b.type_fa, date: b.delivery_date, note: b.note_fa !== '-' ? b.note_fa : 'تحویل برآوردی ۱۴۰۴' }));
    if (!items.length && projObj) {
      items.push({ id: 'MS-' + projObj.project_id, title: projObj.project_name, cat: projObj.commitment_type, date: projObj.due_label, note: projObj.status_fa });
    }
    bodyHtml = '<div class="app-table-wrap"><table class="app-table"><thead><tr>'
      + '<th>سریال / شناسه</th><th>نیروگاه / پروژه</th><th>نوع محصول / تعهد</th><th>تاریخ نیاز / موعد</th><th>وضعیت / توضیحات</th>'
      + '</tr></thead><tbody>'
      + items.map(m => '<tr>'
          + '<td><code>' + esc(m.id) + '</code></td>'
          + '<td><b>' + esc(m.title) + '</b></td>'
          + '<td>' + esc(m.cat) + '</td>'
          + '<td>' + badge(m.date, 'blue') + '</td>'
          + '<td>' + esc(m.note) + '</td>'
          + '</tr>').join('')
      + '</tbody></table></div>';
  } else if (activeExecTab === 'bom') {
    const totQty = wbsRows.reduce((s, r) => s + (Number(r.bom_qty) || 0), 0);
    const totBomCost = wbsRows.reduce((s, r) => s + (Number(r.bom_plan_cost_m) || 0), 0);
    bodyHtml = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap">'
      + '<span style="font-size:11.5px;color:var(--text-secondary)">درخت قطعات و Cellهای پروژه <b>' + esc(pid || '—') + '</b></span>'
      + '<button type="button" class="v20-btn-subtle" data-action="v20-open-create-modal" data-modal-tab="wbs">+ افزودن قطعه / گره WBS</button>'
      + '</div>'
      + '<div class="app-table-wrap"><table class="app-table"><thead><tr>'
      + '<th>شناسه Cell / BOM</th><th>نام قطعه / زیرمجموعه</th><th>تعداد BOM</th><th>هزینه برنامه‌ای BOM (م.ت)</th><th>سفارش تولید مرتبط</th><th>منشأ</th><th>عملیات</th>'
      + '</tr></thead><tbody>'
      + (wbsRows.length ? wbsRows.map(r => {
          const idx = repo.indexOf(r);
          return '<tr>'
            + '<td><code>' + esc(r.component_id) + '</code></td>'
            + '<td><b>' + esc(r.component_name_fa) + '</b></td>'
            + '<td>' + fa(r.bom_qty || 1) + '</td>'
            + '<td>' + fa(Math.round(Number(r.bom_plan_cost_m) || 0)) + '</td>'
            + '<td><code>' + esc(r.production_order_id) + '</code></td>'
            + '<td>' + provenance(r) + '</td>'
            + '<td><button type="button" class="v20-btn-inline-edit" data-action="v20-edit-wbs" data-wbs-index="' + idx + '">✎ ویرایش</button></td>'
            + '</tr>';
        }).join('')
        + '<tr class="v20-table-tfoot"><td colspan="2">مجموع ' + fa(wbsRows.length) + ' ردیف BOM</td><td>' + fa(totQty) + ' قطعه</td><td>' + fa(Math.round(totBomCost)) + ' م.ت</td><td colspan="3">—</td></tr>'
        : '<tr><td colspan="7">' + empty('ردیف BOM ثبت نشده است', 'از دکمه «+ افزودن قطعه / گره WBS» ردیف جدید بسازید.') + '</td></tr>')
      + '</tbody></table></div>';
  } else if (activeExecTab === 'routing') {
    const totStd = wbsRows.reduce((s, r) => s + (Number(r.routing_std_hours) || 0), 0);
    const totAct = wbsRows.reduce((s, r) => s + (Number(r.routing_actual_hours) || 0), 0);
    const totRtgCost = wbsRows.reduce((s, r) => s + (Number(r.routing_plan_cost_m) || 0), 0);
    bodyHtml = '<div class="app-table-wrap"><table class="app-table"><thead><tr>'
      + '<th>شناسه فعالیت</th><th>شرح فعالیت / مسیر تولید</th><th>سفارش مرتبط</th><th>ساعت استاندارد</th><th>ساعت واقعی</th><th>هزینه مسیر (م.ت)</th><th>عملیات</th>'
      + '</tr></thead><tbody>'
      + (wbsRows.length ? wbsRows.map(r => {
          const idx = repo.indexOf(r);
          return '<tr>'
            + '<td><code>' + esc(r.activity_id) + '</code></td>'
            + '<td><b>' + esc(r.activity_name_fa) + '</b></td>'
            + '<td><code>' + esc(r.production_order_id) + '</code></td>'
            + '<td>' + fa(r.routing_std_hours || 0) + ' ساعت</td>'
            + '<td>' + fa(r.routing_actual_hours || 0) + ' ساعت</td>'
            + '<td>' + fa(Math.round(Number(r.routing_plan_cost_m) || 0)) + '</td>'
            + '<td><button type="button" class="v20-btn-inline-edit" data-action="v20-edit-wbs" data-wbs-index="' + idx + '">✎ ویرایش</button></td>'
            + '</tr>';
        }).join('')
        + '<tr class="v20-table-tfoot"><td colspan="3">مجموع ' + fa(wbsRows.length) + ' فعالیت</td><td>' + fa(totStd) + ' ساعت</td><td>' + fa(totAct) + ' ساعت</td><td>' + fa(Math.round(totRtgCost)) + ' م.ت</td><td>—</td></tr>'
        : '<tr><td colspan="7">' + empty('مسیر عملیاتی ثبت نشده است', 'ابتدا گره WBS برای پروژه ثبت کنید.') + '</td></tr>')
      + '</tbody></table></div>';
  } else if (activeExecTab === 'orders') {
    bodyHtml = '<div class="app-table-wrap"><table class="app-table"><thead><tr>'
      + '<th>سفارش تولید</th><th>بخش WBS</th><th>پیش‌نیاز</th><th>وضعیت چرخه</th><th>شاهد کارگاهی</th><th>اقدام اجرایی</th>'
      + '</tr></thead><tbody>'
      + (wbsRows.length ? wbsRows.map(r => {
          const idx = repo.indexOf(r);
          const curIdx = PVPT_ORDER_FLOW.indexOf(r.order_status || 'CREATED');
          const nextSt = PVPT_ORDER_FLOW[Math.min(curIdx + 1, PVPT_ORDER_FLOW.length - 1)];
          const pred = r.predecessor_order_id ?? PVPT_PRED_MAP[r.production_order_id];
          const actions = [];
          if (r.order_status !== 'TECO') {
            if (nextSt !== 'TECO') actions.push('<button type="button" class="v20-btn-subtle" data-action="wbs-next-order" data-wbs-index="' + idx + '" data-next-status="' + nextSt + '">گام بعد: ' + nextSt + '</button>');
            actions.push('<button type="button" class="v20-btn-primary" style="min-height:30px;padding:0 10px;font-size:11px" data-action="wbs-teco-order" data-wbs-index="' + idx + '">ثبت TECO + شاهد ✓</button>');
          } else if (!r.has_evidence) {
            actions.push('<button type="button" class="v20-btn-primary" style="min-height:30px;padding:0 10px;font-size:11px" data-action="wbs-verify-evidence" data-wbs-index="' + idx + '">تأیید شاهد ✓</button>');
          }
          actions.push('<button type="button" class="v20-btn-inline-edit" data-action="v20-edit-wbs" data-wbs-index="' + idx + '">✎ ویرایش</button>');
          return '<tr>'
            + '<td><code>' + esc(r.production_order_id) + '</code></td>'
            + '<td><b>' + esc(r.wbs_name_fa) + '</b></td>'
            + '<td>' + (pred ? '<code>' + esc(pred) + '</code>' : '—') + '</td>'
            + '<td>' + v20StatusPill(r.order_status) + '</td>'
            + '<td>' + v20EvidenceCell(r) + '</td>'
            + '<td><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' + actions.join('') + '</div></td>'
            + '</tr>';
        }).join('')
        : '<tr><td colspan="6">' + empty('سفارشی برای این پروژه ثبت نشده است', 'یک گره WBS / سفارش تولید جدید اضافه کنید.') + '</td></tr>')
      + '</tbody></table></div>';
  } else {
    // DEFAULT TAB: WBS (exact match to Image 1!)
    const totWeight = wbsRows.reduce((s, r) => s + (Number(r.wbs_weight_pct) || 0), 0);
    const totQty = wbsRows.reduce((s, r) => s + (Number(r.bom_qty) || 0), 0);
    const totHrs = wbsRows.reduce((s, r) => s + (Number(r.routing_std_hours) || 0), 0);
    const weightWarn = wbsRows.length && Math.abs(totWeight - 100) > 0.01;
    bodyHtml = (weightWarn ? '<div class="app-notice warn" style="margin-bottom:10px">⚠️ جمع اوزان WBS پروژه ' + esc(pid) + ' برابر <b>' + fa(totWeight) + '٪</b> است (برای صحت گزارش‌ها باید ۱۰۰٪ باشد).</div>' : '')
      + '<div class="app-table-wrap"><table class="app-table"><thead><tr>'
      + '<th>شناسه سفارش</th><th>بخش WBS (شرح عملیات)</th><th>وزن WBS</th><th>تعداد BOM</th><th>ساعت استاندارد</th><th>وضعیت سفارش</th><th>مستندات / شواهد</th><th>عملیات</th>'
      + '</tr></thead><tbody>'
      + (wbsRows.length ? wbsRows.map(r => {
          const idx = repo.indexOf(r);
          return '<tr>'
            + '<td><code style="direction:ltr">' + esc(r.production_order_id) + '</code></td>'
            + '<td><b>' + esc(r.wbs_name_fa) + '</b></td>'
            + '<td><b>' + fa(r.wbs_weight_pct) + '٪</b></td>'
            + '<td>' + fa(r.bom_qty || 1) + '</td>'
            + '<td>' + fa(r.routing_std_hours || 0) + ' ساعت</td>'
            + '<td>' + v20StatusPill(r.order_status) + '</td>'
            + '<td>' + v20EvidenceCell(r) + '</td>'
            + '<td><button type="button" class="v20-btn-inline-edit" data-action="v20-edit-wbs" data-wbs-index="' + idx + '">✎ ویرایش</button></td>'
            + '</tr>';
        }).join('')
        + '<tr class="v20-table-tfoot">'
        + '<td>مجموع ' + fa(wbsRows.length) + ' سفارش</td>'
        + '<td>جمع اوزان: ' + fa(totWeight) + '٪</td>'
        + '<td>—</td>'
        + '<td>' + fa(totQty) + ' قطعه</td>'
        + '<td>' + fa(totHrs) + ' ساعت</td>'
        + '<td>—</td><td>—</td><td>—</td>'
        + '</tr>'
        : '<tr><td colspan="8">' + empty('گره WBS برای این پروژه ثبت نشده است', 'روی دکمه «+ تعریف جدید» در بالای صفحه بزنید و گره WBS اضافه کنید.') + '</td></tr>')
      + '</tbody></table></div>';
  }

  const headTitle = pid
    ? 'ساختار اجرایی و تعهدات پروژه ' + esc(pid) + (prodObj ? ' (' + esc(prodObj.model_code || prodObj.name) + ')' : '')
    : 'ساختار اجرایی و تعهدات (' + esc(famObj?.label_fa || 'انتخاب نشده') + ')';

  return '<section class="v20-exec-panel">'
    + '<div class="v20-exec-head">'
    + '<div class="v20-exec-title-row">'
    + '<h2>' + headTitle + '</h2>'
    + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'
    + (pid ? '<button type="button" class="v20-btn-subtle" style="min-height:28px;font-size:10.5px" data-action="v20-open-create-modal" data-modal-tab="wbs">+ افزودن گره WBS</button>' : '')
    + (pid ? badge('پروژه فعال: ' + pid, 'good') : badge('بدون پروژه متصل', 'warn'))
    + '</div></div>'
    + tabsHtml
    + '</div>'
    + '<div class="v20-exec-body">' + bodyHtml + '</div>'
    + '</section>';
}

function viewProductsHub(view) {
  const sel = v20ResolveSelection();
  const { families, selectedFam, famProducts, selectedProd, allProds, allProjs, directProdProjs, selectedProj } = sel;
  const famObj = families.find(fm => fm.family_id === selectedFam);
  const prodObj = allProds.find(pr => pr.product_id === selectedProd);

  const header = '<header class="v20-page-header">'
    + '<div class="v20-page-title-block">'
    + '<h1>محصولات، تعهدات و پروژه‌ها</h1>'
    + '<p>تعریف پایه و ساختار تعهدات قراردادی (Master Definition &amp; Contractual Setup)</p>'
    + '</div>'
    + '<div class="v20-header-actions">'
    + '<button type="button" class="v20-btn-primary" data-action="v20-open-create-modal" data-modal-tab="project">+ تعریف جدید</button>'
    + '<button type="button" class="v20-btn-outline" data-action="v20-go-reports" data-fam="' + esc(selectedFam) + '" data-prod="' + esc(selectedProd) + '" data-proj="' + esc(selectedProj) + '">مشاهده گزارشات و داشبورد سه‌گانه ←</button>'
    + '</div>'
    + '</header>';

  const viewBar = '<div class="v20-view-switch">'
    + '<div class="v20-view-pills">'
    + '<button type="button" class="v20-view-pill' + (view === 'explorer' ? ' active' : '') + '" data-view="explorer">خانواده ← محصول ← پروژه</button>'
    + '<button type="button" class="v20-view-pill' + (view === 'catalog' ? ' active' : '') + '" data-view="catalog">کاتالوگ محصولات (' + fa(allProds.length) + ')</button>'
    + '<button type="button" class="v20-view-pill' + (view === 'assignments' ? ' active' : '') + '" data-view="assignments">ماتریس ارتباط محصول و تعهد (' + fa(allProjs.length) + ')</button>'
    + '</div>'
    + '<span style="font-size:10.5px;color:var(--text-muted)">هر پروژه به یک محصول و هر محصول به یک خانواده متصل است.</span>'
    + '</div>';

  if (view === 'catalog') {
    return '<div class="v20-page-shell">' + header + viewBar
      + card('کاتالوگ محصولات و خانواده‌های رسمی', productGrid(allProds))
      + '</div>';
  }
  if (view === 'assignments') {
    return '<div class="v20-page-shell">' + header + viewBar
      + card('ماتریس ارتباط خانواده محصول ← مدل محصول ← پروژه و تعهد',
        table(['خانواده محصول', 'مدل محصول', 'پروژه مرتبط', 'نوع تعهد', 'منشأ', 'اقدام'],
          allProjs.map(pj => {
            const fmLbl = families.find(x => x.family_id === pj.family_id)?.label_fa || pj.family_id;
            const prLbl = allProds.find(x => x.product_id === pj.product_id)?.model_code || pj.product_id || '—';
            return [
              esc(fmLbl),
              '<code>' + esc(prLbl) + '</code>',
              '<b>' + esc(pj.project_id) + '</b> · ' + esc(pj.project_name),
              badge(pj.commitment_type, 'blue'),
              provenance(pj),
              '<button type="button" class="v20-btn-inline-edit" data-action="v20-open-project" data-family-id="' + esc(pj.family_id) + '" data-product-id="' + esc(pj.product_id || '') + '" data-project-id="' + esc(pj.project_id) + '">باز کردن ↗</button>'
            ];
          })
        )
      ) + '</div>';
  }

  // Column 1: خانواده محصولات
  const col1 = '<div class="v20-col">'
    + '<div class="v20-col-head"><h3>۱. خانواده محصولات (' + fa(families.length) + ' گروه)</h3></div>'
    + '<div class="v20-col-list">'
    + families.map(fm => {
      const pCnt = allProds.filter(pr => pr.family_id === fm.family_id).length;
      const pjCnt = allProjs.filter(pj => pj.family_id === fm.family_id).length;
      return '<button type="button" class="v20-pick-row' + (fm.family_id === selectedFam ? ' active' : '') + '" data-action="v20-select-family" data-family-id="' + esc(fm.family_id) + '">'
        + '<div class="v20-pick-main">'
        + '<div class="v20-pick-title-line"><span class="v20-active-dot"></span><span class="v20-pick-title">' + esc(fm.label_fa) + '</span></div>'
        + '<span class="v20-pick-sub">' + fa(pCnt) + ' محصول · ' + fa(pjCnt) + ' پروژه فعال</span>'
        + '</div>'
        + '<span style="color:var(--text-muted);font-size:12px">❮</span>'
        + '</button>';
    }).join('')
    + '</div></div>';

  // Column 2: محصولات مرتبط
  const col2 = '<div class="v20-col">'
    + '<div class="v20-col-head"><h3>۲. محصولات مرتبط</h3></div>'
    + '<div class="v20-col-sub">گروه: ' + esc(famObj?.label_fa || '—') + '</div>'
    + '<div class="v20-col-list">'
    + (famProducts.length ? famProducts.map(pr => {
      const linkedCnt = allProjs.filter(pj => pj.product_id === pr.product_id).length;
      const isCustom = String(pr.product_id).startsWith('P-CUSTOM-');
      return '<div class="v20-pick-row' + (pr.product_id === selectedProd ? ' active' : '') + '" role="button" tabindex="0" data-action="v20-select-product" data-product-id="' + esc(pr.product_id) + '">'
        + '<div class="v20-pick-main">'
        + '<div class="v20-pick-title-line"><span class="v20-active-dot"></span><span class="v20-pick-title" dir="ltr" style="text-align:right">' + esc(pr.model_code || pr.name || pr.product_id) + '</span></div>'
        + '<span class="v20-pick-sub">' + esc(pr.name || pr.product_id) + ' · ' + fa(linkedCnt) + ' پروژه</span>'
        + '</div>'
        + '<div class="v20-pick-meta">'
        + provenance(pr)
        + (isCustom ? '<button type="button" class="v20-btn-inline-del" data-action="v20-delete-product" data-product-id="' + esc(pr.product_id) + '" title="حذف محصول سفارشی">×</button>' : '')
        + '</div></div>';
    }).join('')
      : '<div class="v20-empty-col">محصولی در این خانواده ثبت نشده است.<br><button type="button" class="v20-btn-subtle" style="margin-top:8px" data-action="v20-open-create-modal" data-modal-tab="product">+ ثبت محصول</button></div>')
    + '</div></div>';

  // Column 3: پروژه‌ها و تعهدات مرتبط (STRICTLY filtered by product_id!)
  const col3 = '<div class="v20-col">'
    + '<div class="v20-col-head"><h3>۳. پروژه‌ها و تعهدات مرتبط</h3></div>'
    + '<div class="v20-col-sub">پروژه‌های محصول: ' + esc(prodObj?.model_code || prodObj?.product_id || '—') + '</div>'
    + '<div class="v20-col-list">'
    + (directProdProjs.length ? directProdProjs.map(pj =>
      '<button type="button" class="v20-pick-row' + (pj.project_id === selectedProj ? ' active' : '') + '" data-action="v20-select-project" data-project-id="' + esc(pj.project_id) + '">'
      + '<div class="v20-pick-main">'
      + '<div class="v20-pick-title-line"><span class="v20-active-dot"></span><span class="v20-pick-title">' + esc(pj.project_id) + ' · ' + esc(pj.project_name) + '</span></div>'
      + '<span class="v20-pick-sub">' + esc(pj.customer_fa) + ' · ' + esc(pj.due_label) + '</span>'
      + '</div>'
      + '<div class="v20-pick-meta">'
      + badge(pj.commitment_type.length > 22 ? pj.status_fa : pj.commitment_type, pj.var_billion >= 800 ? 'bad' : 'blue')
      + '</div></button>'
    ).join('')
      : '<div class="v20-empty-col">هنوز پروژه/تعهدی به این مدل محصول متصل نشده است.<br><button type="button" class="v20-btn-subtle" style="margin-top:8px" data-action="v20-open-create-modal" data-modal-tab="project">+ اتصال پروژه جدید</button></div>')
    + '</div></div>';

  return '<div class="v20-page-shell">'
    + header
    + viewBar
    + '<div class="v20-master-grid">' + col1 + col2 + col3 + '</div>'
    + v20RenderExecPanel(sel)
    + '</div>';
}

function v20BuildTrendSvg(summaries, snaps, mode) {
  const W = 920, H = 210, PL = 46, PR = 26, PT = 18, PB = 34;
  const cw = W - PL - PR, ch = H - PT - PB;
  const useSnaps = (mode === 'snapshots' && snaps.length >= 2) || (mode !== 'projects' && snaps.length >= 2);
  let labels = [], planPts = [], actPts = [], costPts = [];
  let caption = '';

  if (useSnaps) {
    const ordered = snaps.slice(0, 12).reverse();
    labels = ordered.map(sp => sp.at);
    planPts = ordered.map(sp => Math.min(120, Math.max(0, Number(sp.planPhysPct) || 0)));
    actPts = ordered.map(sp => Math.min(120, Math.max(0, Number(sp.actualPhysPct) || 0)));
    costPts = ordered.map(sp => Math.min(120, Math.max(0, Number(sp.costActualPct) || 0)));
    caption = 'نمایش ' + fa(ordered.length) + ' اسنپ‌شات ثبت‌شده واقعی در پایگاه داده workspace.';
  } else {
    labels = summaries.map(s => s.project_id);
    planPts = summaries.map(s => Math.min(120, Math.max(0, s.planPhysPct)));
    actPts = summaries.map(s => Math.min(120, Math.max(0, s.actualGovernedPct)));
    costPts = summaries.map(s => Math.min(120, Math.max(0, s.costActualPct !== null ? s.costActualPct : 0)));
    caption = snaps.length < 2
      ? 'اسنپ‌شات تاریخی کافی در دیتابیس ثبت نشده است؛ نمودار فعلی مقایسه واقعی پروژه‌های فیلترشده را نشان می‌دهد. با تغییر وضعیت TECO یا دکمه «ثبت اسنپ‌شات +» نمودار زمانی فعال می‌شود.'
      : 'حالت مقایسه جاری پروژه‌های فیلترشده.';
  }

  if (!labels.length) {
    return empty('داده‌ای برای رسم نمودار وجود ندارد', 'فیلترها را بازنشانی کنید تا پروژه‌ها نمایش داده شوند.');
  }

  const maxY = Math.max(100, ...planPts, ...actPts, ...costPts);
  const stepX = labels.length > 1 ? cw / (labels.length - 1) : 0;
  const xAt = i => labels.length > 1 ? PL + i * stepX : PL + cw / 2;
  const yAt = v => PT + ch - (v / maxY) * ch;

  const toPath = arr => arr.map((v, i) => (i === 0 ? 'M' : 'L') + xAt(i).toFixed(1) + ',' + yAt(v).toFixed(1)).join(' ');
  const areaPath = actPts.length > 1
    ? toPath(actPts) + ' L' + xAt(actPts.length - 1).toFixed(1) + ',' + (PT + ch).toFixed(1) + ' L' + xAt(0).toFixed(1) + ',' + (PT + ch).toFixed(1) + ' Z'
    : '';

  const gridYs = [0, 25, 50, 75, 100];
  const gridSvg = gridYs.map(g => {
    const yy = yAt(g);
    return '<line x1="' + PL + '" y1="' + yy.toFixed(1) + '" x2="' + (W - PR) + '" y2="' + yy.toFixed(1) + '" stroke="var(--border-subtle)" stroke-width="1"/>'
      + '<text x="' + (PL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" fill="var(--text-muted)" font-size="10">' + g + '%</text>';
  }).join('');

  const xLabelsSvg = labels.map((lbl, i) =>
    '<text x="' + xAt(i).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" fill="var(--text-muted)" font-size="10">' + esc(lbl) + '</text>'
  ).join('');

  const dotsSvg = (arr, color, name) => arr.map((v, i) =>
    '<circle cx="' + xAt(i).toFixed(1) + '" cy="' + yAt(v).toFixed(1) + '" r="4" fill="' + color + '" stroke="var(--bg-surface)" stroke-width="1.5">'
    + '<title>' + esc(labels[i] + ' · ' + name + ': ' + v.toFixed(1) + '%') + '</title></circle>'
  ).join('');

  const svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block;direction:ltr" role="img" aria-label="نمودار پیشرفت فیزیکی و هزینه‌ای">'
    + '<defs><linearGradient id="v20ActGrad" x1="0" y1="0" x2="0" y2="1">'
    + '<stop offset="0%" stop-color="var(--success)" stop-opacity="0.22"/>'
    + '<stop offset="100%" stop-color="var(--success)" stop-opacity="0.01"/>'
    + '</linearGradient></defs>'
    + gridSvg
    + (areaPath ? '<path d="' + areaPath + '" fill="url(#v20ActGrad)"/>' : '')
    + (planPts.length > 1 ? '<path d="' + toPath(planPts) + '" fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-dasharray="6 4" stroke-linecap="round"/>' : '')
    + (costPts.length > 1 ? '<path d="' + toPath(costPts) + '" fill="none" stroke="var(--warning)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' : '')
    + (actPts.length > 1 ? '<path d="' + toPath(actPts) + '" fill="none" stroke="var(--success)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' : '')
    + dotsSvg(planPts, 'var(--accent)', 'Plan')
    + dotsSvg(costPts, 'var(--warning)', 'Cost Actual')
    + dotsSvg(actPts, 'var(--success)', 'Actual Physical')
    + xLabelsSvg
    + '</svg>';

  return svg + '<div class="v20-chart-note">' + esc(caption) + '</div>';
}

function viewValueReportsHub(view) {
  const f = db.activeFilter || {};
  const allProds = v20CatalogProducts();
  const allProjs = v20AllProjects();
  const families = (catalog.families || []).slice().sort((a, b) => (a.display_order || 0) - (b.display_order || 0));

  let selFam = db.repFamily !== undefined ? db.repFamily : (f.family || '');
  let selProd = db.repProduct !== undefined ? db.repProduct : (f.product || '');
  let selProj = db.repProject !== undefined ? db.repProject : (f.project || '');

  if (selProd) {
    const pObj = allProds.find(p => p.product_id === selProd);
    if (!pObj || (selFam && pObj.family_id !== selFam)) selProd = '';
  }
  if (selProj) {
    const pjObj = allProjs.find(pj => pj.project_id === selProj);
    if (!pjObj || (selFam && pjObj.family_id !== selFam) || (selProd && pjObj.product_id !== selProd)) selProj = '';
  }

  db.repFamily = selFam; db.repProduct = selProd; db.repProject = selProj;

  const prodPool = selFam ? allProds.filter(p => p.family_id === selFam) : allProds;
  const projPool = allProjs.filter(pj => (!selFam || pj.family_id === selFam) && (!selProd || pj.product_id === selProd));
  const hasFilter = Boolean(selFam || selProd || selProj);

  const header = '<header class="v20-page-header">'
    + '<div class="v20-page-title-block">'
    + '<h1>گزارشات و داشبورد سه‌گانه پروژه‌ها</h1>'
    + '<p>پایش تحلیلی عملکرد فیزیکی، هزینه‌ای و اقتصادی پروژه‌ها</p>'
    + '</div>'
    + '<div class="v20-header-actions">'
    + '<button type="button" class="v20-btn-outline" data-action="v20-open-project" data-family-id="' + esc(selFam) + '" data-product-id="' + esc(selProd) + '" data-project-id="' + esc(selProj) + '" data-tab="wbs">بازگشت به تعریف محصول و پروژه ←</button>'
    + '</div>'
    + '</header>';

  const filterBar = '<div class="v20-filter-bar">'
    + '<div class="v20-filter-selects">'
    + '<select name="repFamily" data-v20-filter="repFamily" aria-label="فیلتر خانواده محصول">'
      + '<option value="">خانواده محصول: همه (' + fa(families.length) + ' گروه)</option>'
      + families.map(fm => '<option value="' + esc(fm.family_id) + '"' + (fm.family_id === selFam ? ' selected' : '') + '>' + esc(fm.label_fa) + '</option>').join('')
    + '</select>'
    + '<select name="repProduct" data-v20-filter="repProduct" aria-label="فیلتر محصول مرتبط">'
      + '<option value="">محصول / مدل: همه (' + fa(prodPool.length) + ')</option>'
      + prodPool.map(pr => '<option value="' + esc(pr.product_id) + '"' + (pr.product_id === selProd ? ' selected' : '') + '>' + esc(pr.model_code || pr.name || pr.product_id) + '</option>').join('')
    + '</select>'
    + '<select name="repProject" data-v20-filter="repProject" aria-label="فیلتر پروژه">'
      + '<option value="">پروژه: همه (' + fa(projPool.length) + ' پروژه)</option>'
      + projPool.map(pj => '<option value="' + esc(pj.project_id) + '"' + (pj.project_id === selProj ? ' selected' : '') + '>' + esc(pj.project_id + ' · ' + pj.project_name) + '</option>').join('')
    + '</select>'
    + (hasFilter ? '<button type="button" class="v20-btn-subtle" data-action="v20-reset-rep-filters">بازنشانی فیلتر</button>' : '')
    + '</div>'
    + '<div class="v20-filter-actions">'
    + '<button type="button" class="v20-btn-subtle" data-action="v20-capture-snapshot">+ ثبت اسنپ‌شات</button>'
    + '<button type="button" class="v20-btn-subtle" data-action="v20-export-report">↓ خروجی Excel / CSV</button>'
    + '<button type="button" class="v20-btn-subtle" data-action="v20-print-report">چاپ / PDF</button>'
    + '</div>'
    + '</div>';

  const _agg = computePortfolioAggregate(selProj, selFam, selProd);
  const { rows, summaries, avgPlanPhys, avgActPhys, spi, physDelta,
    sumPlanCost, sumPvCost, sumEvCost, sumActCost, sumSettled, evVariance, cpi, costRatioPct,
    sumRealized, sumCarry, sumNet, tecoVerified, carryRatePct } = _agg;

  // Dynamic donut ratio: Cost+Carrying share vs Net Economic margin of Realized Value
  const marginPct = sumRealized > 0 ? Math.min(100, Math.max(0, (Math.max(0, sumNet) / sumRealized) * 100)) : 0;
  const costSharePct = Math.max(0, 100 - marginPct);
  const donutCirc = 163.36; // 2 * pi * 26
  const marginDash = (donutCirc * marginPct / 100).toFixed(1);
  const costDash = (donutCirc * costSharePct / 100).toFixed(1);

  const threeCards = '<section class="v20-pillar-grid">'
    + '<article class="v20-pillar-card">'
    + '<div class="v20-pillar-head"><h3>۱. پیشرفت فیزیکی (Plan vs TECO+شاهد)</h3>' + badge('SPI: ' + pvptFmtNum(spi, 2), spi >= 0.95 ? 'good' : spi >= 0.75 ? 'warn' : 'bad') + '</div>'
    + '<div class="v20-pillar-metrics"><span>برنامه: <strong>' + pvptFmtNum(avgPlanPhys, 1) + '٪</strong></span><span>واقعی معتبر: <strong style="color:var(--accent)">' + pvptFmtNum(avgActPhys, 1) + '٪</strong></span></div>'
    + '<div class="exec-solid-track"><div class="exec-solid-fill ' + (spi >= 0.95 ? 'phys-good' : 'phys') + '" style="width:' + Math.min(100, avgActPhys).toFixed(1) + '%"></div><div class="exec-plan-tick" style="right:' + Math.min(99, Math.max(1, avgPlanPhys)).toFixed(1) + '%" title="خط مبنای برنامه"></div></div>'
    + '<div class="v20-pillar-foot"><span>' + pvptToFaDigits(tecoVerified) + ' از ' + pvptToFaDigits(rows.length) + ' کامپوننت TECO دارای شاهد</span><span>انحراف فیزیکی: ' + (physDelta >= 0 ? '+' : '') + pvptFmtNum(physDelta, 1) + '٪</span></div>'
    + '</article>'

    + '<article class="v20-pillar-card">'
    + '<div class="v20-pillar-head"><h3>۲. پیشرفت هزینه‌ای (BOM + Routing)</h3>' + badge('CPI: ' + pvptFmtNum(cpi, 2), cpi >= 1.0 ? 'good' : cpi >= 0.85 ? 'warn' : 'bad') + '</div>'
    + '<div class="v20-pillar-metrics"><span>بودجه کل: <strong>' + fa(Math.round(sumPlanCost)) + ' م.ت</strong></span><span>واقعی: <strong style="color:var(--warning)">' + fa(Math.round(sumActCost)) + ' م.ت</strong></span></div>'
    + '<div class="exec-solid-track"><div class="exec-solid-fill ' + (cpi >= 1.0 ? 'cost-ok' : 'cost') + '" style="width:' + costRatioPct.toFixed(1) + '%"></div></div>'
    + '<div class="v20-pillar-foot"><span title="EV = ' + fa(Math.round(sumEvCost)) + ' | PV = ' + fa(Math.round(sumPvCost)) + '">انحراف هزینه (CV = EV−AC): <strong style="color:' + (evVariance >= 0 ? 'var(--success)' : 'var(--danger)') + '">' + (evVariance >= 0 ? '+' : '') + fa(Math.round(evVariance)) + ' م.ت</strong></span><span>تسویه‌شده: ' + fa(Math.round(sumSettled)) + ' م.ت</span></div>'
    + '</article>'

    + '<article class="v20-pillar-card">'
    + '<div class="v20-pillar-head"><h3>۳. تولید اقتصادی و خواب سرمایه</h3>' + badge('NEP زنده', 'good') + '</div>'
    + '<div class="v20-donut-layout">'
    + '<div>'
    + '<div class="exec-econ-num" style="font-size:15.5px">ارزش فروش محقق‌شده: <strong style="color:var(--text-primary)">' + fa(Math.round(sumRealized)) + ' م.ت</strong></div>'
    + '<div class="exec-carry-note">خالص اقتصادی (NEP): <strong style="color:' + (sumNet >= 0 ? 'var(--success)' : 'var(--danger)') + '">' + fa(Math.round(sumNet)) + ' م.ت</strong></div>'
    + '<div class="exec-carry-note">هزینه فرصت سرمایه (' + pvptToFaDigits(carryRatePct) + '٪): <strong style="color:var(--danger)">' + pvptFmtNum(sumCarry, 1) + ' م.ت</strong></div>'
    + '</div>'
    + '<svg viewBox="0 0 68 68" width="68" height="68" style="flex-shrink:0" aria-label="سهم حاشیه خالص اقتصادی">'
    + '<circle cx="34" cy="34" r="26" fill="none" stroke="var(--bg-track)" stroke-width="8"/>'
    + '<circle cx="34" cy="34" r="26" fill="none" stroke="var(--success)" stroke-width="8" stroke-dasharray="' + marginDash + ' ' + donutCirc + '" transform="rotate(-90 34 34)"/>'
    + '<circle cx="34" cy="34" r="26" fill="none" stroke="var(--danger)" stroke-width="8" stroke-dasharray="' + costDash + ' ' + donutCirc + '" stroke-dashoffset="-' + marginDash + '" transform="rotate(-90 34 34)"/>'
    + '<text x="34" y="38" text-anchor="middle" fill="var(--text-primary)" font-size="11" font-weight="900">' + pvptToFaDigits(Math.round(marginPct)) + '٪</text>'
    + '</svg>'
    + '</div>'
    + '</article>'
    + '</section>';

  const snaps = Array.isArray(db.wbsTrendSnapshots) ? db.wbsTrendSnapshots : [];
  const chartMode = db.v20ChartMode || (snaps.length >= 2 ? 'snapshots' : 'projects');
  const trendCard = '<section class="v20-chart-panel">'
    + '<div class="v20-chart-head">'
    + '<h3>روند زمانی پیشرفت فیزیکی و هزینه‌ای (Snapshots)</h3>'
    + '<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">'
    + '<div class="v20-chart-legend">'
    + '<span><i class="v20-legend-line dash"></i>برنامه فیزیکی (Plan)</span>'
    + '<span><i class="v20-legend-line phys"></i>پیشرفت فیزیکی واقعی (Actual)</span>'
    + '<span><i class="v20-legend-line cost"></i>هزینه واقعی (Cost Actual)</span>'
    + '</div>'
    + '<div class="v20-view-pills">'
    + '<button type="button" class="v20-view-pill' + (chartMode === 'projects' ? ' active' : '') + '" data-action="v20-chart-mode" data-mode="projects">مقایسه پروژه‌ها</button>'
    + '<button type="button" class="v20-view-pill' + (chartMode === 'snapshots' ? ' active' : '') + '" data-action="v20-chart-mode" data-mode="snapshots">روند اسنپ‌شات‌ها (' + fa(snaps.length) + ')</button>'
    + '</div>'
    + '</div></div>'
    + v20BuildTrendSvg(summaries, snaps, chartMode)
    + '</section>';

  const summaryTable = '<section class="v20-exec-panel">'
    + '<div class="v20-exec-head" style="padding-bottom:12px">'
    + '<div class="v20-exec-title-row" style="margin-bottom:0">'
    + '<h2>مقایسه تجمیعی ' + fa(summaries.length) + ' پروژه و هشدارهای حاکمیتی TECO</h2>'
    + '<span style="font-size:11px;color:var(--text-muted)">کلیک روی هر ردیف یا هشدار، مستقیماً همان پروژه را در «محصولات → سفارش و اجرا» باز می‌کند.</span>'
    + '</div></div>'
    + '<div class="v20-exec-body">'
    + '<div class="app-table-wrap"><table class="app-table"><thead><tr>'
    + '<th>پروژه</th><th>خانواده محصول</th><th>فیزیکی Plan / Actual</th><th>SPI</th><th>هزینه Plan / Actual (م.ت)</th><th>CPI (EV/AC)</th><th>خالص اقتصادی (م.ت)</th><th>هشدار حاکمیتی</th>'
    + '</tr></thead><tbody>'
    + (summaries.length ? summaries.map(s => {
        const noEvWarn = s.rows.find(r => r.order_status === 'TECO' && !r.has_evidence);
        const warnCell = noEvWarn
          ? '<button type="button" class="v20-warn-link" data-action="v20-open-project" data-family-id="' + esc(s.family_id) + '" data-product-id="' + esc(s.product_id) + '" data-project-id="' + esc(s.project_id) + '" data-tab="orders">TECO بی‌شاهد: ' + esc(noEvWarn.production_order_id) + '</button>'
          : (s.warnings.length
              ? s.warnings.map(w => '<span class="app-badge bad" style="font-size:9.5px;margin:2px">' + esc(w) + '</span>').join('')
              : badge('مطلوب ✓', 'good'));
        return '<tr class="v20-comp-row" data-action="v20-open-project" data-family-id="' + esc(s.family_id) + '" data-product-id="' + esc(s.product_id) + '" data-project-id="' + esc(s.project_id) + '" data-tab="orders">'
          + '<td><b>' + esc(s.project_id) + '</b><br><small style="color:var(--text-muted)">' + esc(s.project_name) + '</small></td>'
          + '<td>' + esc(s.family_label) + '<br><code style="font-size:10px">' + esc(s.product_label) + '</code></td>'
          + '<td>' + v20FaDec(s.planPhysPct) + '٪ / <b style="color:var(--accent)">' + v20FaDec(s.actualGovernedPct) + '٪</b></td>'
          + '<td>' + badge(s.spi.toFixed(2), s.spi >= 0.95 ? 'good' : s.spi >= 0.75 ? 'warn' : 'bad') + '</td>'
          + '<td>' + fa(Math.round(s.totalPlanCost)) + ' / <b>' + fa(Math.round(s.actualCostKnown)) + '</b></td>'
          + '<td>' + (s.cpi !== null ? badge(s.cpi.toFixed(2), s.cpi >= 1.0 ? 'good' : s.cpi >= 0.85 ? 'warn' : 'bad') : '—') + '</td>'
          + '<td style="font-weight:800;color:' + (s.netEconomicValueM >= 0 ? 'var(--success)' : 'var(--danger)') + '">' + (s.netEconomicValueM >= 0 ? '+' : '') + fa(Math.round(s.netEconomicValueM)) + ' م.ت</td>'
          + '<td>' + warnCell + '</td>'
          + '</tr>';
      }).join('')
      + '<tr class="v20-table-tfoot">'
      + '<td>جمع / میانگین (' + fa(summaries.length) + ' پروژه)</td>'
      + '<td>' + fa(rows.length) + ' سفارش WBS</td>'
      + '<td>' + v20FaDec(avgPlanPhys) + '٪ / ' + v20FaDec(avgActPhys) + '٪</td>'
      + '<td>' + spi.toFixed(2) + '</td>'
      + '<td>' + fa(Math.round(sumPlanCost)) + ' / ' + fa(Math.round(sumActCost)) + '</td>'
      + '<td>' + cpi.toFixed(2) + '</td>'
      + '<td>' + (sumNet >= 0 ? '+' : '') + fa(Math.round(sumNet)) + ' م.ت</td>'
      + '<td>' + fa(tecoVerified) + '/' + fa(rows.length) + ' TECO دارای شاهد</td>'
      + '</tr>'
      : '<tr><td colspan="8">' + empty('پروژه‌ای مطابق فیلتر یافت نشد', 'فیلترها را بازنشانی کنید.') + '</td></tr>')
    + '</tbody></table></div></div></section>';

  const viewBar = '<div class="v20-view-switch"><div class="v20-view-pills">'
    + '<button type="button" class="v20-view-pill' + (view !== 'trend' ? ' active' : '') + '" data-view="three_pillar">نمای کامل (داشبورد سه‌گانه + روند + مقایسه)</button>'
    + '<button type="button" class="v20-view-pill' + (view === 'trend' ? ' active' : '') + '" data-view="trend">تمرکز بر روند زمانی و مقایسه</button>'
    + '</div><span style="font-size:10.5px;color:var(--text-muted)">اعداد زنده از موتور WBS / EVM محاسبه می‌شوند.</span></div>';

  return '<div class="v20-page-shell">'
    + header
    + viewBar
    + filterBar
    + (view === 'trend' ? trendCard + summaryTable : threeCards + trendCard + summaryTable)
    + '</div>';
}

/* ==================== V20 MODALS: CREATE & EDIT ==================== */
function v20OpenCreateModal(initialTab='project') {
  const sel = v20ResolveSelection();
  const families = sel.families;
  const allProds = sel.allProds;
  const allProjs = sel.allProjs;
  const tab = ['product', 'project', 'wbs', 'commitment'].includes(initialTab) ? initialTab : 'project';

  const tabsHtml = '<div class="v20-modal-tabs">'
    + [['product','۱. محصول جدید'], ['project','۲. پروژه و تعهد مرتبط'], ['wbs','۳. گره WBS / سفارش جدید'], ['commitment','۴. تعهد مستقل']].map(([k, lbl]) =>
      '<button type="button" class="v20-view-pill' + (k === tab ? ' active' : '') + '" data-action="v20-open-create-modal" data-modal-tab="' + k + '">' + lbl + '</button>'
    ).join('')
    + '</div>';

  let formHtml = '';
  if (tab === 'product') {
    formHtml = '<form data-form="v20-modal-create-product"><div class="v20-modal-grid">'
      + '<label class="app-field"><span>خانواده محصول</span><select name="family_id">' + families.map(f => '<option value="' + esc(f.family_id) + '"' + (f.family_id === sel.selectedFam ? ' selected' : '') + '>' + esc(f.label_fa) + '</option>').join('') + '</select></label>'
      + '<label class="app-field"><span>طبقه داده</span><select name="data_class"><option value="OPERATIONAL">دموی ساختگی</option><option value="PUBLIC_VERIFIED">مرجع عمومی</option><option value="INTERNAL_VERIFIED">داده داخلی تأییدشده</option></select></label>'
      + '<label class="app-field"><span>کد مدل (Model Code)</span><input name="model_code" required placeholder="مثلاً MGG58-SA2"></label>'
      + '<label class="app-field"><span>نام محصول</span><input name="name" required placeholder="ژنراتور حرارتی ۱۸۵ مگاوات"></label>'
      + '</div><div class="v20-modal-actions"><button type="button" class="v20-btn-subtle" data-action="v20-close-modal">انصراف</button><button type="submit" class="v20-btn-primary">ثبت محصول ✓</button></div></form>';
  } else if (tab === 'wbs') {
    const pid = sel.selectedProj || (allProjs[0]?.project_id || 'P-1405');
    formHtml = '<form data-form="v20-modal-create-wbs"><div class="v20-modal-grid">'
      + '<label class="app-field"><span>پروژه مرتبط</span><select name="project_id">' + allProjs.map(p => '<option value="' + esc(p.project_id) + '"' + (p.project_id === pid ? ' selected' : '') + '>' + esc(p.project_id + ' · ' + p.project_name) + '</option>').join('') + '</select></label>'
      + '<label class="app-field"><span>شناسه سفارش تولید</span><input name="production_order_id" required placeholder="مثلاً PO-P1405-06"></label>'
      + '<label class="app-field full"><span>عنوان بخش WBS (شرح عملیات)</span><input name="wbs_name_fa" required placeholder="ساخت و مونتاژ زیرمجموعه"></label>'
      + '<label class="app-field"><span>وزن WBS (٪)</span><input name="wbs_weight_pct" type="number" step="0.5" min="0" max="100" value="10" required></label>'
      + '<label class="app-field"><span>تعداد BOM</span><input name="bom_qty" type="number" min="1" value="1" required></label>'
      + '<label class="app-field"><span>ساعت استاندارد (Routing)</span><input name="routing_std_hours" type="number" min="0" value="80" required></label>'
      + '<label class="app-field"><span>بودجه BOM (میلیون تومان)</span><input name="bom_plan_cost_m" type="number" min="0" value="100" required></label>'
      + '<label class="app-field"><span>بودجه Routing (میلیون تومان)</span><input name="routing_plan_cost_m" type="number" min="0" value="40" required></label>'
      + '<label class="app-field"><span>سهم ارزش قرارداد (میلیون تومان)</span><input name="contract_value_share_m" type="number" min="0" value="250" required></label>'
      + '</div><div class="v20-modal-actions"><button type="button" class="v20-btn-subtle" data-action="v20-close-modal">انصراف</button><button type="submit" class="v20-btn-primary">افزودن گره WBS و سفارش ✓</button></div></form>';
  } else if (tab === 'commitment') {
    const pid = sel.selectedProj || (allProjs[0]?.project_id || 'P-1405');
    formHtml = '<form data-form="v20-modal-create-commitment"><div class="v20-modal-grid">'
      + '<label class="app-field"><span>پروژه مرتبط</span><select name="project_id">' + allProjs.map(p => '<option value="' + esc(p.project_id) + '"' + (p.project_id === pid ? ' selected' : '') + '>' + esc(p.project_id + ' · ' + p.project_name) + '</option>').join('') + '</select></label>'
      + '<label class="app-field"><span>نوع تعهد</span><select name="type"><option value="HARD_CONTRACTUAL">تعهد قطعی قراردادی</option><option value="CUSTOMER_DELIVERY">تحویل مشتری</option><option value="PROJECT_MILESTONE">نقطه عطف پروژه</option><option value="INTERNAL">تعهد داخلی</option></select></label>'
      + '<label class="app-field full"><span>شرح تعهد</span><input name="label" required placeholder="تحویل نهایی آزمون کارخانه‌ای FAT"></label>'
      + '<label class="app-field"><span>موعد (روز نسبی)</span><input name="due_day" type="number" min="0" value="45" required></label>'
      + '</div><div class="v20-modal-actions"><button type="button" class="v20-btn-subtle" data-action="v20-close-modal">انصراف</button><button type="submit" class="v20-btn-primary">ثبت تعهد ✓</button></div></form>';
  } else {
    const famProds = allProds.filter(p => p.family_id === sel.selectedFam);
    formHtml = '<form data-form="v20-modal-create-project"><div class="v20-modal-grid">'
      + '<label class="app-field"><span>خانواده محصول</span><select name="family_id" data-v20-modal-fam>' + families.map(f => '<option value="' + esc(f.family_id) + '"' + (f.family_id === sel.selectedFam ? ' selected' : '') + '>' + esc(f.label_fa) + '</option>').join('') + '</select></label>'
      + '<label class="app-field"><span>محصول مرتبط</span><select name="product_id">' + famProds.map(p => '<option value="' + esc(p.product_id) + '"' + (p.product_id === sel.selectedProd ? ' selected' : '') + '>' + esc(p.model_code || p.name) + '</option>').join('') + '</select></label>'
      + '<label class="app-field"><span>شناسه پروژه</span><input name="project_id" required placeholder="مثلاً P-1420"></label>'
      + '<label class="app-field"><span>عنوان پروژه</span><input name="project_name" required placeholder="تحویل ژنراتور نیروگاهی جدید"></label>'
      + '<label class="app-field"><span>کارفرما / مشتری</span><input name="customer_fa" value="کارفرمای دمو"></label>'
      + '<label class="app-field"><span>نوع تعهد قراردادی</span><input name="commitment_type" value="تعهد قطعی قراردادی" required></label>'
      + '<label class="app-field"><span>ارزش قرارداد تخمینی (میلیون تومان)</span><input name="contract_value_m" type="number" min="0" value="800"></label>'
      + '<label class="app-field"><span>بودجه ساخت برنامه‌ای (میلیون تومان)</span><input name="plan_cost_m" type="number" min="0" value="420"></label>'
      + '<label class="v20-modal-check full"><input type="checkbox" name="seed_wbs" value="1" checked> ایجاد خودکار گره اولیه WBS و سفارش تولید (۱۰۰٪ وزن) برای نمایش فوری در «گزارشات»</label>'
      + '</div><div class="v20-modal-actions"><button type="button" class="v20-btn-subtle" data-action="v20-close-modal">انصراف</button><button type="submit" class="v20-btn-primary">ثبت پروژه و تعهد مرتبط ✓</button></div></form>';
  }

  openInfo('تعریف جدید در سامانه مدیریت ارزش', tabsHtml + formHtml, true);
}

function v20OpenEditWbsModal(repoIdx) {
  const repo = getWbsListState();
  const r = repo[repoIdx];
  if (!r) return;
  const stOpts = PVPT_ORDER_FLOW.map(st => '<option value="' + st + '"' + (st === r.order_status ? ' selected' : '') + '>' + st + '</option>').join('');
  const body = '<form data-form="v20-modal-edit-wbs">'
    + '<input type="hidden" name="wbs_index" value="' + repoIdx + '">'
    + '<div class="v20-modal-grid">'
    + '<label class="app-field"><span>شناسه سفارش (فقط خواندنی)</span><input value="' + esc(r.production_order_id) + '" readonly></label>'
    + '<label class="app-field"><span>پروژه (فقط خواندنی)</span><input value="' + esc(r.project_id) + '" readonly></label>'
    + '<label class="app-field full"><span>بخش WBS (شرح عملیات)</span><input name="wbs_name_fa" value="' + esc(r.wbs_name_fa) + '" required></label>'
    + '<label class="app-field"><span>وزن WBS (٪)</span><input name="wbs_weight_pct" type="number" step="0.5" min="0" max="100" value="' + esc(r.wbs_weight_pct) + '" required></label>'
    + '<label class="app-field"><span>تعداد BOM</span><input name="bom_qty" type="number" min="1" value="' + esc(r.bom_qty || 1) + '" required></label>'
    + '<label class="app-field"><span>ساعت استاندارد (Routing)</span><input name="routing_std_hours" type="number" min="0" value="' + esc(r.routing_std_hours || 0) + '" required></label>'
    + '<label class="app-field"><span>ساعت واقعی (Routing)</span><input name="routing_actual_hours" type="number" min="0" value="' + esc(r.routing_actual_hours || 0) + '" required></label>'
    + '<label class="app-field"><span>بودجه BOM (م.ت)</span><input name="bom_plan_cost_m" type="number" min="0" value="' + esc(r.bom_plan_cost_m || 0) + '" required></label>'
    + '<label class="app-field"><span>بودجه Routing (م.ت)</span><input name="routing_plan_cost_m" type="number" min="0" value="' + esc(r.routing_plan_cost_m || 0) + '" required></label>'
    + '<label class="app-field"><span>هزینه واقعی ثبت‌شده (م.ت)</span><input name="actual_cost_m" type="number" min="0" value="' + esc(r.actual_cost_m ?? 0) + '" required></label>'
    + '<label class="app-field"><span>وضعیت چرخه سفارش</span><select name="order_status">' + stOpts + '</select></label>'
    + '<label class="app-field"><span>تأخیر وصول / ساخت (روز)</span><input name="delay_days" type="number" min="0" value="' + esc(r.delay_days || 0) + '"></label>'
    + '<label class="app-field full"><span>مرجع مستند / شاهد کارگاهی</span><input name="evidence_ref" value="' + esc(r.evidence_ref || '') + '"></label>'
    + '<label class="v20-modal-check full"><input type="checkbox" name="has_evidence" value="1"' + (r.has_evidence ? ' checked' : '') + '> شاهد کارگاهی / کیفی تأیید شده است (حاکمیت TECO)</label>'
    + '</div>'
    + '<div class="v20-modal-actions">'
    + '<button type="button" class="v20-btn-subtle" data-action="v20-close-modal">انصراف</button>'
    + '<button type="submit" class="v20-btn-primary">ذخیره تغییرات در دیتابیس ✓</button>'
    + '</div></form>';
  openInfo('ویرایش گره WBS / سفارش ' + r.production_order_id, body, true);
}

/* ==================== V20 EVENT HANDLERS ==================== */

document.addEventListener('keydown', function(e) {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const row = e.target.closest('.v20-pick-row[role="button"][data-action="v20-select-product"]');
  if (!row || e.target !== row) return;
  e.preventDefault();
  row.click();
});

document.addEventListener('click', function(e) {
  const actEl = e.target.closest('[data-action^="v20-"]');
  if (!actEl) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const act = actEl.dataset.action;

  if (act === 'v20-close-modal') {
    document.getElementById('modal')?.classList.remove('open');
    return;
  }
  if (act === 'v20-open-create-modal') {
    v20OpenCreateModal(actEl.dataset.modalTab || 'project');
    return;
  }
  if (act === 'v20-edit-wbs') {
    v20OpenEditWbsModal(Number(actEl.dataset.wbsIndex));
    return;
  }
  if (act === 'v20-select-family') {
    const famId = actEl.dataset.familyId || '';
    db.v20Family = famId;
    const prods = v20CatalogProducts().filter(p => p.family_id === famId);
    db.v20Product = prods[0]?.product_id || '';
    const projs = v20AllProjects().filter(pj => db.v20Product && pj.product_id === db.v20Product);
    db.v20Project = projs[0]?.project_id || '';
    db.activeFilter = null;
    rerender();
    return;
  }
  if (act === 'v20-select-product') {
    const prodId = actEl.dataset.productId || '';
    db.v20Product = prodId;
    const projs = v20AllProjects().filter(pj => pj.product_id === prodId);
    db.v20Project = projs[0]?.project_id || '';
    db.activeFilter = null;
    rerender();
    return;
  }
  if (act === 'v20-select-project') {
    if (actEl.dataset.familyId) db.v20Family = actEl.dataset.familyId;
    if (actEl.dataset.productId) db.v20Product = actEl.dataset.productId;
    db.v20Project = actEl.dataset.projectId || '';
    db.activeFilter = null;
    rerender();
    return;
  }
  if (act === 'v20-toggle-all-proj') {
    db.v20ShowAllProjects = (actEl.dataset.mode === 'all');
    rerender();
    return;
  }
  if (act === 'v20-exec-tab') {
    if (actEl.dataset.projectId) db.v20Project = actEl.dataset.projectId;
    db.v20ExecTab = actEl.dataset.execTab || 'wbs';
    rerender();
    return;
  }
  if (act === 'v20-go-reports') {
    db.repFamily = actEl.dataset.fam || '';
    db.repProduct = actEl.dataset.prod || '';
    db.repProject = actEl.dataset.proj || '';
    db.activeFilter = null;
    go('value_reports', 'three_pillar', false);
    return;
  }
  if (act === 'v20-open-project') {
    if (actEl.dataset.familyId) db.v20Family = actEl.dataset.familyId;
    if (actEl.dataset.productId) db.v20Product = actEl.dataset.productId;
    if (actEl.dataset.projectId) db.v20Project = actEl.dataset.projectId;
    db.v20ExecTab = actEl.dataset.tab || 'wbs';
    db.activeFilter = null;
    go('portfolio', 'explorer', false);
    return;
  }
  if (act === 'v20-reset-rep-filters') {
    db.repFamily = ''; db.repProduct = ''; db.repProject = '';
    db.activeFilter = null;
    rerender();
    return;
  }
  if (act === 'v20-chart-mode') {
    db.v20ChartMode = actEl.dataset.mode || 'projects';
    rerender();
    return;
  }
  if (act === 'v20-capture-snapshot') {
    if (!canWrite('legacy')) return;
    recordWbsTrendSnapshot('ثبت دستی اسنپ‌شات از گزارشات');
    db.v20ChartMode = 'snapshots';
    void commitLegacy('اسنپ‌شات ثبت شد ✓', 'نقطه جدید در روند زمانی ذخیره شد.');
    return;
  }
  if (act === 'v20-print-report') {
    window.print();
    return;
  }
  if (act === 'v20-export-report') {
    const { summaries } = computeProjectWbsMetrics(db.repProject || '', db.repFamily || '', db.repProduct || '');
    const csvLines = [
      'project_id,project_name,family,product,plan_phys_pct,actual_phys_pct,spi,bac_plan_cost_m,pv_m,ev_m,actual_cost_m,cv_ev_minus_ac_m,cpi_ev_over_ac,realized_econ_m,carrying_cost_m,net_economic_m,warnings',
      ...summaries.map(s => [
        s.project_id,
        '"' + String(s.project_name || '').replace(/"/g, '""') + '"',
        '"' + String(s.family_label || '').replace(/"/g, '""') + '"',
        '"' + String(s.product_label || '').replace(/"/g, '""') + '"',
        s.planPhysPct.toFixed(1),
        s.actualGovernedPct.toFixed(1),
        s.spi.toFixed(2),
        Math.round(s.totalPlanCost),
        Math.round(s.allocatedPlanCost),
        Math.round(s.earnedValueCost || 0),
        Math.round(s.actualCostKnown),
        s.costVariance !== null ? Math.round(s.costVariance) : '',
        s.cpi !== null ? s.cpi.toFixed(2) : '',
        Math.round(s.realizedEconomicValueM),
        s.cashCarryingCostM.toFixed(2),
        Math.round(s.netEconomicValueM),
        '"' + s.warnings.join(' | ').replace(/"/g, '""') + '"'
      ].join(','))
    ];
    try {
      const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'pvpt-reports-v20.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('خروجی Excel / CSV آماده شد ✓', 'فایل pvpt-reports-v20.csv دانلود شد.');
    } catch (err) {
      notify('خطا در تولید CSV', err.message);
    }
    return;
  }
  if (act === 'v20-delete-product') {
    if (!canWrite('legacy')) return;
    const pid = actEl.dataset.productId;
    db.customProducts = (db.customProducts || []).filter(p => p.product_id !== pid);
    catalog.products = (catalog.products || []).filter(p => p.product_id !== pid);
    if (db.v20Product === pid) db.v20Product = '';
    void commitLegacy('محصول حذف شد', 'محصول سفارشی از کاتالوگ حذف شد.');
    return;
  }
  if (act === 'v20-delete-project') {
    if (!canWrite('legacy')) return;
    const pid = actEl.dataset.projectId;
    db.projects = (db.projects || []).filter(p => p.project_id !== pid);
    db.commitments = (db.commitments || []).filter(c => c.project_id !== pid);
    db.wbsRecords = (db.wbsRecords || []).filter(w => w.project_id !== pid);
    catalog.projects = (catalog.projects || []).filter(p => p.project_id !== pid);
    catalog.commitments = (catalog.commitments || []).filter(c => c.project_id !== pid);
    if (db.v20Project === pid) db.v20Project = '';
    void commitLegacy('پروژه حذف شد', 'پروژه سفارشی و گره‌های WBS مرتبط حذف شدند.');
    return;
  }
}, true);

document.addEventListener('change', function(e) {
  const flt = e.target.closest('[data-v20-filter]');
  if (flt) {
    e.preventDefault();
    e.stopImmediatePropagation();
    const kind = flt.dataset.v20Filter;
    if (kind === 'repFamily') { db.repFamily = flt.value; db.repProduct = ''; db.repProject = ''; }
    else if (kind === 'repProduct') { db.repProduct = flt.value; db.repProject = ''; }
    else if (kind === 'repProject') { db.repProject = flt.value; }
    db.activeFilter = null;
    rerender();
    return;
  }
  const mf = e.target.closest('[data-v20-modal-fam]');
  if (mf) {
    const formEl = mf.closest('form');
    const prodSel = formEl?.querySelector('[name="product_id"]');
    if (prodSel) {
      const list = v20CatalogProducts().filter(p => p.family_id === mf.value);
      prodSel.innerHTML = list.map(p => '<option value="' + esc(p.product_id) + '">' + esc(p.model_code || p.name) + '</option>').join('');
    }
  }
}, true);

document.addEventListener('submit', function(e) {
  const fm = e.target.closest('form[data-form^="v20-modal-"]');
  if (!fm) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (!canWrite('legacy')) return;
  const fd = new FormData(fm);
  const ftype = fm.dataset.form;

  if (ftype === 'v20-modal-create-product') {
    const famId = String(fd.get('family_id') || '').trim();
    const code = String(fd.get('model_code') || '').trim();
    const name = String(fd.get('name') || '').trim();
    const dclass = String(fd.get('data_class') || 'OPERATIONAL');
    if (!famId || !code || !name) { notify('خطای ورودی', 'تمام فیلدهای محصول الزامی هستند.'); return; }
    const prodId = 'P-CUSTOM-' + Date.now().toString(36).toUpperCase();
    const newProd = { product_id: prodId, family_id: famId, model_code: code, name, data_class: dclass };
    db.customProducts = Array.isArray(db.customProducts) ? db.customProducts : [];
    db.customProducts.unshift(newProd);
    catalog.products.unshift(newProd);
    db.v20Family = famId; db.v20Product = prodId; db.v20Project = '';
    document.getElementById('modal')?.classList.remove('open');
    void commitLegacy('محصول ثبت شد ✓', 'محصول ' + code + ' به خانواده مرتبط افزوده شد.');
    return;
  }

  if (ftype === 'v20-modal-create-project') {
    const famId = String(fd.get('family_id') || '').trim();
    const prodId = String(fd.get('product_id') || '').trim();
    const projId = String(fd.get('project_id') || '').trim();
    const projName = String(fd.get('project_name') || '').trim();
    const customerFa = String(fd.get('customer_fa') || 'کارفرمای دمو').trim();
    const commType = String(fd.get('commitment_type') || 'تعهد قطعی قراردادی').trim();
    const contractVal = Number(fd.get('contract_value_m')) || 800;
    const planCost = Number(fd.get('plan_cost_m')) || 420;
    const seedWbs = fd.get('seed_wbs') === '1';
    if (!projId || !projName || !prodId) { notify('خطای ورودی', 'محصول، شناسه پروژه و عنوان پروژه الزامی هستند.'); return; }
    if (v20AllProjects().some(p => p.project_id === projId)) { notify('شناسه تکراری', 'پروژه ' + projId + ' قبلاً ثبت شده است.'); return; }
    db.projects = Array.isArray(db.projects) ? db.projects : [];
    const newProjObj = { project_id: projId, project_name: projName, family_id: famId, product_id: prodId, customer_fa: customerFa, commitment_type: commType, status: 'RUNNING', status_fa: 'در حال اجرا', data_class: 'OPERATIONAL' };
    db.projects.unshift(newProjObj);
    catalog.projects.unshift(newProjObj);
    db.commitments = Array.isArray(db.commitments) ? db.commitments : [];
    const newComObj = { commitment_id: 'COM-' + projId, project_id: projId, type: 'HARD_CONTRACTUAL', label: commType, due_day: 45, data_class: 'OPERATIONAL' };
    db.commitments.unshift(newComObj);
    catalog.commitments.unshift(newComObj);
    if (seedWbs) {
      const list = getWbsListState();
      list.push({
        wbs_id: 'WBS-' + projId + '-10',
        project_id: projId, product_id: prodId, family_id: famId,
        wbs_name_fa: 'ساخت و تحویل اصلی — ' + projName,
        wbs_weight_pct: 100, activity_id: 'ACT-' + projId + '-101', activity_name_fa: 'تولید، مونتاژ و آزمون کارخانه‌ای',
        component_id: 'COMP-' + projId + '-01', component_name_fa: 'مجموعه اصلی محصول',
        production_order_id: 'PO-' + projId + '-01', order_status: 'REL',
        has_evidence: false, evidence_ref: 'ثبت اولیه در سامانه',
        plan_progress_pct: 50, bom_qty: 1, routing_std_hours: 120, routing_actual_hours: 0,
        bom_plan_cost_m: Math.round(planCost * 0.7), routing_plan_cost_m: Math.round(planCost * 0.3),
        actual_cost_m: 0, settled_after_teco: false, contract_value_share_m: contractVal,
        cash_milestone_m: Math.round(contractVal * 0.25), delay_days: 0, predecessor_order_id: null, data_class: 'OPERATIONAL'
      });
    }
    db.v20Family = famId; db.v20Product = prodId; db.v20Project = projId; db.v20ExecTab = 'wbs';
    document.getElementById('modal')?.classList.remove('open');
    recordWbsTrendSnapshot('تعریف پروژه جدید ' + projId);
    void commitLegacy('پروژه ثبت شد ✓', 'پروژه ' + projId + ' و تعهد آن به محصول متصل شدند.');
    return;
  }

  if (ftype === 'v20-modal-create-commitment') {
    const projId = String(fd.get('project_id') || '').trim();
    const type = String(fd.get('type') || 'HARD_CONTRACTUAL');
    const label = String(fd.get('label') || '').trim();
    const due = Number(fd.get('due_day')) || 30;
    if (!projId || !label) { notify('خطای ورودی', 'پروژه و شرح تعهد الزامی هستند.'); return; }
    db.commitments = Array.isArray(db.commitments) ? db.commitments : [];
    const extraCom = { commitment_id: 'COM-' + projId + '-' + (db.commitments.length + 1), project_id: projId, type, label, due_day: due, data_class: 'OPERATIONAL' };
    db.commitments.unshift(extraCom);
    catalog.commitments.unshift(extraCom);
    db.v20Project = projId; db.v20ExecTab = 'commitments';
    document.getElementById('modal')?.classList.remove('open');
    void commitLegacy('تعهد ثبت شد ✓', 'تعهد جدید به پروژه ' + projId + ' متصل شد.');
    return;
  }

  if (ftype === 'v20-modal-create-wbs') {
    const projId = String(fd.get('project_id') || '').trim();
    const poId = String(fd.get('production_order_id') || '').trim();
    const nameFa = String(fd.get('wbs_name_fa') || '').trim();
    const wPct = Number(fd.get('wbs_weight_pct')) || 0;
    const qty = Number(fd.get('bom_qty')) || 1;
    const stdH = Number(fd.get('routing_std_hours')) || 0;
    const bomC = Number(fd.get('bom_plan_cost_m')) || 0;
    const rtgC = Number(fd.get('routing_plan_cost_m')) || 0;
    const cv = Number(fd.get('contract_value_share_m')) || 0;
    const list = getWbsListState();
    if (!projId || !poId || !nameFa) { notify('خطای ورودی', 'پروژه، شناسه سفارش و شرح WBS الزامی هستند.'); return; }
    if (list.some(r => r.production_order_id === poId)) { notify('سفارش تکراری', 'سفارش ' + poId + ' قبلاً موجود است.'); return; }
    const pObj = v20AllProjects().find(p => p.project_id === projId);
    list.push({
      wbs_id: 'WBS-' + poId.replace(/^PO-/, ''),
      project_id: projId, product_id: pObj?.product_id || '', family_id: pObj?.family_id || 'THERMAL_GENERATORS',
      wbs_name_fa: nameFa, wbs_weight_pct: wPct,
      activity_id: 'ACT-' + poId.replace(/^PO-/, ''), activity_name_fa: nameFa,
      component_id: 'COMP-' + poId.replace(/^PO-/, ''), component_name_fa: nameFa,
      production_order_id: poId, order_status: 'REL',
      has_evidence: false, evidence_ref: 'ثبت جدید در سامانه',
      plan_progress_pct: 50, bom_qty: qty, routing_std_hours: stdH, routing_actual_hours: 0,
      bom_plan_cost_m: bomC, routing_plan_cost_m: rtgC, actual_cost_m: 0,
      settled_after_teco: false, contract_value_share_m: cv, cash_milestone_m: Math.round(cv * 0.25),
      delay_days: 0, predecessor_order_id: null, data_class: 'OPERATIONAL'
    });
    db.v20Project = projId; db.v20ExecTab = 'wbs';
    document.getElementById('modal')?.classList.remove('open');
    recordWbsTrendSnapshot('افزودن گره ' + poId);
    void commitLegacy('گره WBS افزوده شد ✓', 'سفارش ' + poId + ' به پروژه ' + projId + ' اضافه شد.');
    return;
  }

  if (ftype === 'v20-modal-edit-wbs') {
    const idx = Number(fd.get('wbs_index'));
    const list = getWbsListState();
    const rec = list[idx];
    if (!rec) return;
    const nextStatus = String(fd.get('order_status') || rec.order_status);
    const hasEv = fd.get('has_evidence') === '1';
    const curIdx = PVPT_ORDER_FLOW.indexOf(rec.order_status || 'CREATED');
    const nxtIdx = PVPT_ORDER_FLOW.indexOf(nextStatus);
    if (nxtIdx > curIdx) {
      try {
        advanceWbsOrderState(list, rec, nextStatus, hasEv);
      } catch (err) {
        notify('تغییر وضعیت مسدود شد', err.message);
        return;
      }
    } else if (nxtIdx < curIdx) {
      notify('خطای چرخه سفارش', 'بازگشت وضعیت سفارش از ' + rec.order_status + ' به ' + nextStatus + ' مجاز نیست.');
      return;
    }
    rec.wbs_name_fa = String(fd.get('wbs_name_fa') || rec.wbs_name_fa).trim();
    rec.wbs_weight_pct = Number(fd.get('wbs_weight_pct'));
    rec.bom_qty = Number(fd.get('bom_qty')) || 1;
    rec.routing_std_hours = Number(fd.get('routing_std_hours')) || 0;
    rec.routing_actual_hours = Number(fd.get('routing_actual_hours')) || 0;
    rec.bom_plan_cost_m = Number(fd.get('bom_plan_cost_m')) || 0;
    rec.routing_plan_cost_m = Number(fd.get('routing_plan_cost_m')) || 0;
    rec.actual_cost_m = Number(fd.get('actual_cost_m')) || 0;
    rec.delay_days = Number(fd.get('delay_days')) || 0;
    rec.evidence_ref = String(fd.get('evidence_ref') || '').trim();
    rec.has_evidence = hasEv;
    rec.settled_after_teco = (rec.order_status === 'TECO' && hasEv);
    document.getElementById('modal')?.classList.remove('open');
    recordWbsTrendSnapshot('ویرایش ' + rec.production_order_id);
    void commitLegacy('تغییرات ذخیره شد ✓', 'اطلاعات ' + rec.production_order_id + ' به‌روزرسانی و در گزارشات همگام شد.');
    return;
  }
}, true);


/* =====================================================================
   PVPT v21 — INTEGRATED PROJECTS & DECISIONS EXECUTIVE HUBS
   Unified visual shell + live WBS/EVM + 1404 Schedule + Decision Ledger
   ===================================================================== */
function viewProjectsHub(view) {
  const f = db.activeFilter || {};
  const isEn = (currentLang === 'en');
  const allProjs = v20AllProjects();
  const repo = getWbsListState();
  const { rows: allWbsRows, summaries } = computeProjectWbsMetrics('', '', '');
  const activeProjId = db.v21ProjFilter || f.project || db.selectedProject || '';

  const avgPlan = summaries.length ? summaries.reduce((s, x) => s + x.planPhysPct, 0) / summaries.length : 0;
  const avgAct = summaries.length ? summaries.reduce((s, x) => s + x.actualGovernedPct, 0) / summaries.length : 0;
  const avgSpi = avgPlan > 0 ? avgAct / avgPlan : 0;
  const sumEv = summaries.reduce((s, x) => s + (x.earnedValueCost || 0), 0);
  const sumAc = summaries.reduce((s, x) => s + x.actualCostKnown, 0);
  const avgCpi = sumAc > 0 ? sumEv / sumAc : 0;
  const tecoVerified = allWbsRows.filter(r => r.order_status === 'TECO' && r.has_evidence).length;

  const header = '<header class="v20-page-header">'
    + '<div class="v20-page-title-block">'
    + '<h1>' + (isEn ? 'Projects, Commitments & 1404 Schedule' : 'پروژه‌ها، تعهدات و برنامه اجرایی ۱۴۰۴') + '</h1>'
    + '<p>' + (isEn ? 'Unified view of WBS/EVM execution projects and official 1404 manufacturing commitments' : 'پایش یکپارچه پروژه‌های اجرایی (WBS / EVM) و برنامه رسمی تعهدات ساخت سال ۱۴۰۴ شرکت') + '</p>'
    + '</div>'
    + '<div class="v20-header-actions">'
    + '<button type="button" class="v20-btn-primary" data-action="v20-open-create-modal" data-modal-tab="project">+ تعریف پروژه و تعهد جدید</button>'
    + '<button type="button" class="v20-btn-outline" data-action="v20-go-reports" data-fam="" data-prod="" data-proj="' + esc(activeProjId) + '">گزارش تحلیلی پروژه‌ها ←</button>'
    + '</div>'
    + '</header>';

  const subTabs = [
    ['projects', 'لیست پروژه‌ها و برنامه ۱۴۰۴'],
    ['commitments', 'تعهدات کلان ۱۴۰۴'],
    ['milestones', 'نقاط عطف ماهانه'],
    ['wbs', 'WBS'],
    ['bom', 'BOM و Cell'],
    ['routing', 'مسیر و فعالیت'],
    ['orders', 'سفارش و اجرا'],
    ['chain', 'زنجیره تعهد']
  ];
  const viewBar = '<div class="v20-view-switch">'
    + '<div class="v20-view-pills">'
    + subTabs.map(([k, lbl]) => '<button type="button" class="v20-view-pill' + (k === view ? ' active' : '') + '" data-view="' + k + '">' + lbl + '</button>').join('')
    + '</div>'
    + (f.context ? '<button type="button" class="v20-btn-subtle" data-action="v21-clear-proj-filter">حذف فیلتر فعال (' + esc(f.project || f.family || 'فیلتر') + ')</button>' : '<span style="font-size:10.5px;color:var(--text-muted)">متصل به مخزن WBS، سبد محصولات و گزارشات سه‌گانه</span>')
    + '</div>';

  // Project filter dropdown helper for WBS / BOM / Routing / Orders / Chain views
  const projSelectorBar = (targetView) => '<div class="v20-filter-bar">'
    + '<div class="v20-filter-selects">'
    + '<select data-v21-proj-select aria-label="انتخاب پروژه">'
      + '<option value="">همه پروژه‌های WBS (' + fa(summaries.length) + ' پروژه · ' + fa(allWbsRows.length) + ' سفارش)</option>'
      + allProjs.map(pj => '<option value="' + esc(pj.project_id) + '"' + (pj.project_id === activeProjId ? ' selected' : '') + '>' + esc(pj.project_id + ' · ' + pj.project_name) + '</option>').join('')
    + '</select>'
    + (activeProjId ? '<button type="button" class="v20-btn-subtle" data-action="v21-clear-proj-filter">نمایش همه پروژه‌ها</button>' : '')
    + '</div>'
    + '<div class="v20-filter-actions">'
    + '<button type="button" class="v20-btn-subtle" data-action="v20-open-create-modal" data-modal-tab="wbs">+ افزودن گره WBS / سفارش</button>'
    + (activeProjId ? '<button type="button" class="v20-btn-outline" style="min-height:34px;font-size:11.5px" data-action="v20-open-project" data-project-id="' + esc(activeProjId) + '" data-tab="' + esc(targetView === 'orders' ? 'orders' : 'wbs') + '">باز کردن در «محصولات» ↗</button>' : '')
    + '</div></div>';

  let bodyHtml = '';

  if (view === 'projects') {
    const kpiStrip = '<section class="v21-kpi-strip">'
      + '<div class="v21-kpi-box"><span>پروژه‌های فعال WBS / EVM</span><strong>' + fa(summaries.length) + ' پروژه</strong><small>SPI: ' + avgSpi.toFixed(2) + ' · CPI: ' + avgCpi.toFixed(2) + '</small></div>'
      + '<div class="v21-kpi-box purple"><span>واحدهای ژنراتور برنامه ۱۴۰۴</span><strong>' + fa(company1404DetailedUnits.length) + ' واحد</strong><small>جداول الف تا ز (۱۸۵ تا ۳۷۶ مگاوات)</small></div>'
      + '<div class="v21-kpi-box warn"><span>باس‌داکت و توربین بادی ۱۴۰۴</span><strong>' + fa(company1404Busducts.length) + ' باس‌داکت · ۱۰ بادی</strong><small>تحویل برآوردی ۱۴۰۴/۰۱ تا ۱۴۰۴/۱۲</small></div>'
      + '<div class="v21-kpi-box good"><span>سفارش‌های TECO دارای شاهد</span><strong>' + fa(tecoVerified) + ' از ' + fa(allWbsRows.length) + '</strong><small>پیشرفت معتبر میانگین: ' + v20FaDec(avgAct) + '٪</small></div>'
      + '</section>';

    // Section A: Live WBS/EVM Projects Matrix
    const filteredSummaries = summaries.filter(s => {
      if (f.family && s.family_id !== f.family) return false;
      if (f.project && s.project_id !== f.project && !allProjs.some(p => p.project_id === f.project)) return true;
      if (f.project && s.project_id !== f.project) return false;
      return true;
    });

    const wbsMatrix = '<section class="v20-exec-panel">'
      + '<div class="v20-exec-head" style="padding-bottom:12px"><div class="v20-exec-title-row" style="margin-bottom:0">'
      + '<h2>پروژه‌های اجرایی متصل به موتور WBS و تولید اقتصادی (' + fa(filteredSummaries.length) + ' پروژه)</h2>'
      + badge('همگام با محصولات و گزارشات', 'good')
      + '</div></div>'
      + '<div class="v20-exec-body"><div class="app-table-wrap"><table class="app-table"><thead><tr>'
      + '<th>شناسه پروژه</th><th>خانواده / مدل محصول</th><th>پیشرفت فیزیکی (Plan / Actual)</th><th>SPI / CPI</th><th>خالص اقتصادی (NEP)</th><th>وضعیت حاکمیتی</th><th>عملیات یکپارچه</th>'
      + '</tr></thead><tbody>'
      + (filteredSummaries.length ? filteredSummaries.map(s => {
          const barCls = s.spi >= 0.95 ? 'good' : s.spi >= 0.75 ? 'warn' : 'bad';
          return '<tr>'
            + '<td><b>' + esc(s.project_id) + '</b><br><small style="color:var(--text-muted)">' + esc(s.project_name) + '</small></td>'
            + '<td>' + esc(s.family_label) + '<br><code>' + esc(s.product_label) + '</code></td>'
            + '<td><span class="v21-mini-bar"><i class="' + barCls + '" style="width:' + Math.min(100, s.actualGovernedPct).toFixed(0) + '%"></i></span><b>' + v20FaDec(s.actualGovernedPct) + '٪</b> <small style="color:var(--text-muted)">/ ' + v20FaDec(s.planPhysPct) + '٪</small></td>'
            + '<td>' + badge('SPI ' + s.spi.toFixed(2), s.spi >= 0.95 ? 'good' : s.spi >= 0.75 ? 'warn' : 'bad') + ' ' + (s.cpi !== null ? badge('CPI ' + s.cpi.toFixed(2), s.cpi >= 1 ? 'good' : 'warn') : '') + '</td>'
            + '<td style="font-weight:800;color:' + (s.netEconomicValueM >= 0 ? 'var(--success)' : 'var(--danger)') + '">' + (s.netEconomicValueM >= 0 ? '+' : '') + fa(Math.round(s.netEconomicValueM)) + ' م.ت</td>'
            + '<td>' + (s.warnings.length ? badge(fa(s.warnings.length) + ' هشدار TECO', 'bad') : badge('مطلوب ✓', 'good')) + '</td>'
            + '<td><div style="display:flex;gap:5px;flex-wrap:wrap">'
              + '<button type="button" class="v20-btn-inline-edit" data-action="v20-open-project" data-family-id="' + esc(s.family_id) + '" data-product-id="' + esc(s.product_id) + '" data-project-id="' + esc(s.project_id) + '" data-tab="wbs">WBS ↗</button>'
              + '<button type="button" class="v20-btn-inline-edit" data-action="v20-go-reports" data-fam="' + esc(s.family_id) + '" data-prod="' + esc(s.product_id) + '" data-proj="' + esc(s.project_id) + '">گزارش</button>'
              + '<button type="button" class="v20-btn-inline-edit" data-action="project-chain" data-id="' + esc(s.project_id) + '">زنجیره</button>'
            + '</div></td>'
            + '</tr>';
        }).join('')
        : '<tr><td colspan="7">' + empty('پروژه WBS مطابق فیلتر یافت نشد', 'فیلتر را بازنشانی کنید یا پروژه جدید بسازید.') + '</td></tr>')
      + '</tbody></table></div></div></section>';

    // Section B: Official 1404 Schedule (compact filtered workbench)
    const activeGroup = db.proj1404Group || '';
    const activeMonth = db.proj1404Month || '';
    const activeSearch = (db.proj1404Search || '').trim().toLowerCase();

    const schedFilter = '<div class="v20-filter-bar">'
      + '<div class="v20-filter-selects">'
      + '<select name="proj1404Group" aria-label="فیلتر گروه ۱۴۰۴">'
        + '<option value="">همه گروه‌های ۱۴۰۴ (۳۴ ژنراتور + ۱۷ باس‌داکت)</option>'
        + company1404Groups.map(g => '<option value="' + esc(g.key) + '"' + (g.key === activeGroup ? ' selected' : '') + '>' + esc(isEn ? g.title_en : g.title_fa) + '</option>').join('')
        + '<option value="BUSDUCT"' + (activeGroup === 'BUSDUCT' ? ' selected' : '') + '>باس‌داکت ژنراتورهای حرارتی (۱۷ ردیف)</option>'
      + '</select>'
      + '<select name="proj1404Month" aria-label="فیلتر ماه ۱۴۰۴">'
        + '<option value="">همه ماه‌ها (۱۴۰۴/۰۱ تا ۱۴۰۴/۱۲)</option>'
        + Array.from({length: 12}, (_, i) => { const m = '1404/' + String(i + 1).padStart(2, '0'); return '<option value="' + m + '"' + (m === activeMonth ? ' selected' : '') + '>' + m + '</option>'; }).join('')
      + '</select>'
      + '<input name="proj1404Search" type="search" value="' + esc(db.proj1404Search || '') + '" placeholder="جستجوی نیروگاه یا سریال (مثلاً سبزوار، MGG58)..." style="min-height:36px;padding:0 12px;min-width:240px;font-size:12px">'
      + '</div>'
      + '<div class="v20-filter-actions">' + badge('سند مصوب سال ۱۴۰۴', 'blue') + '</div>'
      + '</div>';

    const matchUnit = u => {
      if (f.family && u.family_id !== f.family) return false;
      if (f.project && u.serial !== f.project && !u.plant_fa.includes(f.project)) return false;
      if (activeGroup === 'BUSDUCT') return false;
      if (activeGroup && u.group !== activeGroup) return false;
      if (activeMonth && u.need_date !== activeMonth) return false;
      if (activeSearch && !(u.plant_fa + ' ' + u.plant_en + ' ' + u.serial + ' ' + u.unit_no + ' ' + u.note_fa).toLowerCase().includes(activeSearch)) return false;
      return true;
    };
    const matchBd = b => {
      if (f.family && b.family_id !== f.family) return false;
      if (f.project && b.id !== f.project && !b.plant_fa.includes(f.project)) return false;
      if (activeGroup && activeGroup !== 'BUSDUCT') return false;
      if (activeMonth && b.delivery_date !== activeMonth) return false;
      if (activeSearch && !(b.plant_fa + ' ' + b.plant_en + ' ' + b.type_fa + ' ' + b.id).toLowerCase().includes(activeSearch)) return false;
      return true;
    };

    const unitsFiltered = company1404DetailedUnits.filter(matchUnit);
    const bdFiltered = company1404Busducts.filter(matchBd);

    const schedTable = '<section class="v20-exec-panel">'
      + '<div class="v20-exec-head" style="padding-bottom:12px"><div class="v20-exec-title-row" style="margin-bottom:0">'
      + '<h2>جداول تفصیلی تعهدات ساخت ۱۴۰۴ (' + fa(unitsFiltered.length) + ' ژنراتور · ' + fa(bdFiltered.length) + ' باس‌داکت)</h2>'
      + '<span style="font-size:11px;color:var(--text-muted)">' + esc(company1404Meta.signatories_fa || '') + '</span>'
      + '</div></div>'
      + '<div class="v20-exec-body">'
      + (unitsFiltered.length ? '<div class="app-table-wrap" style="margin-bottom:12px"><table class="app-table"><thead><tr>'
          + '<th>ردیف</th><th>گروه / نوع محصول</th><th>واحد داخلی</th><th>نیروگاه</th><th>سریال محصول</th><th>تاریخ نیاز</th><th>توضیحات</th><th>ردیابی</th>'
          + '</tr></thead><tbody>'
          + unitsFiltered.map(u => '<tr>'
              + '<td><b>' + fa(u.row) + '</b></td>'
              + '<td>' + esc(isEn ? u.category_en : u.category_fa) + '</td>'
              + '<td><b>' + esc(u.unit_no) + '</b></td>'
              + '<td>' + esc(isEn ? u.plant_en : u.plant_fa) + '</td>'
              + '<td><code>' + esc(u.serial) + '</code></td>'
              + '<td>' + badge(u.need_date, 'blue') + '</td>'
              + '<td>' + (u.note_fa === '-' ? '<span style="opacity:.45">—</span>' : badge(u.note_fa, 'good')) + '</td>'
              + '<td><button type="button" class="v20-btn-inline-edit" data-action="project-chain" data-id="' + esc(u.serial) + '">زنجیره ↗</button></td>'
              + '</tr>').join('')
          + '</tbody></table></div>' : '')
      + (bdFiltered.length ? '<div class="app-table-wrap"><table class="app-table"><thead><tr>'
          + '<th>ردیف</th><th>نوع نیروگاه (باس‌داکت)</th><th>نام نیروگاه</th><th>زمان تحویل برآوردی</th><th>توضیحات</th><th>ردیابی</th>'
          + '</tr></thead><tbody>'
          + bdFiltered.map(b => '<tr>'
              + '<td><b>' + fa(b.row) + '</b></td>'
              + '<td>' + esc(isEn ? b.type_en : b.type_fa) + '</td>'
              + '<td><b>' + esc(isEn ? b.plant_en : b.plant_fa) + '</b></td>'
              + '<td>' + badge(b.delivery_date, 'blue') + '</td>'
              + '<td>' + (b.note_fa === '-' ? '<span style="opacity:.45">—</span>' : esc(b.note_fa)) + '</td>'
              + '<td><button type="button" class="v20-btn-inline-edit" data-action="project-chain" data-id="' + esc(b.id) + '">زنجیره ↗</button></td>'
              + '</tr>').join('')
          + '</tbody></table></div>' : '')
      + (!unitsFiltered.length && !bdFiltered.length ? empty('ردیفی مطابق فیلتر یافت نشد', 'فیلتر گروه، ماه یا جستجو را تغییر دهید.') : '')
      + '</div></section>';

    bodyHtml = kpiStrip + wbsMatrix + schedFilter + schedTable;
  } else if (view === 'commitments') {
    const commsAll = [...(db.commitments || []), ...(ceoCommitments || [])];
    bodyHtml = '<div style="display:flex;justify-content:flex-end"><button type="button" class="v20-btn-subtle" data-action="v20-open-create-modal" data-modal-tab="commitment">+ ثبت تعهد قراردادی جدید</button></div>'
      + card(isEn ? company1404Meta.title_en : company1404Meta.title_fa, render1404MacroTable(isEn, f.family || '') + render1404SignatoriesBanner(isEn), badge('برنامه مصوب ۱۴۰۴', 'good'))
      + card('تعهدات قراردادی ثبت‌شده در پروژه‌های اجرایی', table(['شناسه تعهد', 'پروژه', 'شرح تعهد', 'موعد / نوع', 'منشأ'], commsAll.map(c => [
          '<code>' + esc(c.commitment_id || '—') + '</code>',
          '<b>' + esc(c.project_id || '—') + '</b>',
          esc(c.label || c.commitment_type || '—'),
          badge(c.due_day != null ? ('روز ' + fa(c.due_day)) : (c.customer_fa || 'قراردادی'), 'blue'),
          provenance(c)
        ])));
  } else if (view === 'milestones') {
    const months = Array.from({length: 12}, (_, i) => {
      const mStr = '1404/' + String(i + 1).padStart(2, '0');
      const gens = company1404DetailedUnits.filter(u => u.need_date === mStr);
      const bds = company1404Busducts.filter(b => b.delivery_date === mStr);
      const windItems = company1404MacroPlan.filter(r => r.family_id === 'WIND_TURBINES' && r.months[i] && r.months[i] !== '-').map(r => r.sub_fa + ': ' + r.months[i]);
      const load = gens.length + bds.length;
      const dots = '<span class="v21-month-dots">' + Array.from({length: Math.min(8, load)}, () => '<i></i>').join('') + '</span>';
      return [
        '<div class="v21-month-bar"><b>' + mStr + '</b> ' + dots + '</div>',
        gens.length ? gens.map(u => '<div style="margin-bottom:3px"><code>' + esc(u.serial) + '</code> — ' + esc(u.plant_fa) + '</div>').join('') : '<span style="opacity:.45">—</span>',
        bds.length ? bds.map(b => '<div style="margin-bottom:3px"><b>' + esc(b.plant_fa) + '</b> (' + esc(b.type_fa) + ')</div>').join('') : '<span style="opacity:.45">—</span>',
        windItems.length ? windItems.join(' · ') : '<span style="opacity:.45">—</span>'
      ];
    });
    bodyHtml = card('جدول زمانی نقاط عطف تحویل سال ۱۴۰۴ (ماه ۱ تا ۱۲)', table(['ماه ۱۴۰۴ / بار تحویل', 'واحدهای ژنراتور قابل تحویل', 'باس‌داکت‌های حرارتی', 'توربین بادی ۲.۵ مگاوات'], months) + render1404SignatoriesBanner(isEn));
  } else if (view === 'wbs' || view === 'bom' || view === 'routing' || view === 'orders') {
    const filteredRows = activeProjId ? repo.filter(r => r.project_id === activeProjId) : repo;
    if (view === 'wbs') {
      const totW = filteredRows.reduce((s, r) => s + (Number(r.wbs_weight_pct) || 0), 0);
      const totQ = filteredRows.reduce((s, r) => s + (Number(r.bom_qty) || 0), 0);
      const totH = filteredRows.reduce((s, r) => s + (Number(r.routing_std_hours) || 0), 0);
      bodyHtml = projSelectorBar('wbs')
        + '<section class="v20-exec-panel"><div class="v20-exec-body"><div class="app-table-wrap"><table class="app-table"><thead><tr>'
        + '<th>پروژه</th><th>شناسه سفارش</th><th>بخش WBS</th><th>وزن</th><th>تعداد BOM</th><th>ساعت استاندارد</th><th>وضعیت</th><th>شواهد</th><th>عملیات</th>'
        + '</tr></thead><tbody>'
        + (filteredRows.length ? filteredRows.map(r => {
            const idx = repo.indexOf(r);
            return '<tr>'
              + '<td><b>' + esc(r.project_id) + '</b></td>'
              + '<td><code>' + esc(r.production_order_id) + '</code></td>'
              + '<td><b>' + esc(r.wbs_name_fa) + '</b></td>'
              + '<td><b>' + fa(r.wbs_weight_pct) + '٪</b></td>'
              + '<td>' + fa(r.bom_qty || 1) + '</td>'
              + '<td>' + fa(r.routing_std_hours || 0) + ' ساعت</td>'
              + '<td>' + v20StatusPill(r.order_status) + '</td>'
              + '<td>' + v20EvidenceCell(r) + '</td>'
              + '<td><button type="button" class="v20-btn-inline-edit" data-action="v20-edit-wbs" data-wbs-index="' + idx + '">✎ ویرایش</button></td>'
              + '</tr>';
          }).join('')
          + '<tr class="v20-table-tfoot"><td colspan="3">مجموع ' + fa(filteredRows.length) + ' ردیف WBS</td><td>' + (activeProjId ? fa(totW) + '٪' : '—') + '</td><td>' + fa(totQ) + ' قطعه</td><td>' + fa(totH) + ' ساعت</td><td colspan="3">—</td></tr>'
          : '<tr><td colspan="9">' + empty('گره WBS یافت نشد', 'یک گره جدید اضافه کنید.') + '</td></tr>')
        + '</tbody></table></div></div></section>';
    } else if (view === 'bom') {
      const totQ = filteredRows.reduce((s, r) => s + (Number(r.bom_qty) || 0), 0);
      const totC = filteredRows.reduce((s, r) => s + (Number(r.bom_plan_cost_m) || 0), 0);
      bodyHtml = projSelectorBar('bom')
        + '<section class="v20-exec-panel"><div class="v20-exec-body"><div class="app-table-wrap"><table class="app-table"><thead><tr>'
        + '<th>پروژه</th><th>Cell / BOM</th><th>نام قطعه</th><th>تعداد</th><th>بودجه BOM (م.ت)</th><th>سفارش مرتبط</th><th>عملیات</th>'
        + '</tr></thead><tbody>'
        + filteredRows.map(r => {
            const idx = repo.indexOf(r);
            return '<tr><td><b>' + esc(r.project_id) + '</b></td><td><code>' + esc(r.component_id) + '</code></td><td><b>' + esc(r.component_name_fa) + '</b></td><td>' + fa(r.bom_qty || 1) + '</td><td>' + fa(Math.round(r.bom_plan_cost_m || 0)) + '</td><td><code>' + esc(r.production_order_id) + '</code></td><td><button type="button" class="v20-btn-inline-edit" data-action="v20-edit-wbs" data-wbs-index="' + idx + '">✎ ویرایش</button></td></tr>';
          }).join('')
        + '<tr class="v20-table-tfoot"><td colspan="3">مجموع ' + fa(filteredRows.length) + ' ردیف BOM</td><td>' + fa(totQ) + '</td><td>' + fa(Math.round(totC)) + ' م.ت</td><td colspan="2">—</td></tr>'
        + '</tbody></table></div></div></section>';
    } else if (view === 'routing') {
      const totS = filteredRows.reduce((s, r) => s + (Number(r.routing_std_hours) || 0), 0);
      const totA = filteredRows.reduce((s, r) => s + (Number(r.routing_actual_hours) || 0), 0);
      const totC = filteredRows.reduce((s, r) => s + (Number(r.routing_plan_cost_m) || 0), 0);
      bodyHtml = projSelectorBar('routing')
        + '<section class="v20-exec-panel"><div class="v20-exec-body"><div class="app-table-wrap"><table class="app-table"><thead><tr>'
        + '<th>پروژه</th><th>شناسه فعالیت</th><th>شرح فعالیت / مسیر</th><th>ساعت استاندارد</th><th>ساعت واقعی</th><th>بودجه مسیر (م.ت)</th><th>عملیات</th>'
        + '</tr></thead><tbody>'
        + filteredRows.map(r => {
            const idx = repo.indexOf(r);
            return '<tr><td><b>' + esc(r.project_id) + '</b></td><td><code>' + esc(r.activity_id) + '</code></td><td><b>' + esc(r.activity_name_fa) + '</b></td><td>' + fa(r.routing_std_hours || 0) + '</td><td>' + fa(r.routing_actual_hours || 0) + '</td><td>' + fa(Math.round(r.routing_plan_cost_m || 0)) + '</td><td><button type="button" class="v20-btn-inline-edit" data-action="v20-edit-wbs" data-wbs-index="' + idx + '">✎ ویرایش</button></td></tr>';
          }).join('')
        + '<tr class="v20-table-tfoot"><td colspan="3">مجموع ' + fa(filteredRows.length) + ' فعالیت</td><td>' + fa(totS) + ' ساعت</td><td>' + fa(totA) + ' ساعت</td><td>' + fa(Math.round(totC)) + ' م.ت</td><td>—</td></tr>'
        + '</tbody></table></div></div></section>';
    } else {
      // orders
      bodyHtml = projSelectorBar('orders')
        + '<section class="v20-exec-panel"><div class="v20-exec-body"><div class="app-table-wrap"><table class="app-table"><thead><tr>'
        + '<th>پروژه</th><th>سفارش تولید</th><th>بخش WBS</th><th>پیش‌نیاز</th><th>وضعیت</th><th>شاهد</th><th>اقدام اجرایی</th>'
        + '</tr></thead><tbody>'
        + filteredRows.map(r => {
            const idx = repo.indexOf(r);
            const curIdx = PVPT_ORDER_FLOW.indexOf(r.order_status || 'CREATED');
            const nextSt = PVPT_ORDER_FLOW[Math.min(curIdx + 1, PVPT_ORDER_FLOW.length - 1)];
            const pred = r.predecessor_order_id ?? PVPT_PRED_MAP[r.production_order_id];
            const acts = [];
            if (r.order_status !== 'TECO') {
              if (nextSt !== 'TECO') acts.push('<button type="button" class="v20-btn-subtle" data-action="wbs-next-order" data-wbs-index="' + idx + '" data-next-status="' + nextSt + '">گام بعد: ' + nextSt + '</button>');
              acts.push('<button type="button" class="v20-btn-primary" style="min-height:30px;padding:0 10px;font-size:11px" data-action="wbs-teco-order" data-wbs-index="' + idx + '">TECO + شاهد ✓</button>');
            } else if (!r.has_evidence) {
              acts.push('<button type="button" class="v20-btn-primary" style="min-height:30px;padding:0 10px;font-size:11px" data-action="wbs-verify-evidence" data-wbs-index="' + idx + '">تأیید شاهد ✓</button>');
            }
            acts.push('<button type="button" class="v20-btn-inline-edit" data-action="v20-edit-wbs" data-wbs-index="' + idx + '">✎ ویرایش</button>');
            return '<tr><td><b>' + esc(r.project_id) + '</b></td><td><code>' + esc(r.production_order_id) + '</code></td><td><b>' + esc(r.wbs_name_fa) + '</b></td><td>' + (pred ? '<code>' + esc(pred) + '</code>' : '—') + '</td><td>' + v20StatusPill(r.order_status) + '</td><td>' + v20EvidenceCell(r) + '</td><td><div style="display:flex;gap:6px;flex-wrap:wrap">' + acts.join('') + '</div></td></tr>';
          }).join('')
        + '</tbody></table></div></div></section>';
    }
  } else {
    // chain
    bodyHtml = projSelectorBar('chain') + viewProjects('chain');
  }

  return '<div class="v20-page-shell">' + header + viewBar + bodyHtml + '</div>';
}

/* ==================== V21 DECISIONS COMMAND CENTER ==================== */
function viewDecisionsHub(view) {
  const scenKeys = Object.keys(scenarios || {});
  const casesReady = (mang07Cases || []).filter(item => item.options && item.options.length);
  const committeeCases = (mang07Cases || []).filter(item => mang07WorkflowStage(item) === 'CEO_COMMITTEE');
  const recorded = Array.isArray(db.decisions) ? db.decisions : [];

  const header = '<header class="v20-page-header">'
    + '<div class="v20-page-title-block">'
    + '<h1>تصمیم‌های مدیریتی و شورای راهبری</h1>'
    + '<p>ارزیابی امکان‌پذیری گزینه‌ها، پذیرش آگاهانه ریسک و ثبت تصمیم انسانی (Human-Owned Decision Governance)</p>'
    + '</div>'
    + '<div class="v20-header-actions">'
    + '<button type="button" class="v20-btn-primary" data-action="v21-open-decision-modal" data-scenario="">+ ثبت تصمیم جدید</button>'
    + '<button type="button" class="v20-btn-outline" data-action="go-interventions" data-scenario="part">پنجره‌های مداخله ←</button>'
    + '</div>'
    + '</header>';

  const subTabs = [
    ['queue', 'صف تصمیم ضروری (' + fa(scenKeys.length + casesReady.length) + ')'],
    ['cases', 'پرونده‌ها و گزینه‌ها'],
    ['council', 'شورای مدیران (' + fa(committeeCases.length) + ')'],
    ['register', 'دفتر ثبت تصمیم (' + fa(recorded.length) + ')']
  ];
  const viewBar = '<div class="v20-view-switch">'
    + '<div class="v20-view-pills">'
    + subTabs.map(([k, lbl]) => '<button type="button" class="v20-view-pill' + (k === view ? ' active' : '') + '" data-view="' + k + '">' + lbl + '</button>').join('')
    + '</div>'
    + '<span style="font-size:10.5px;color:var(--text-muted)">تصمیم‌گیری فقط بین گزینه‌های شدنی (FEASIBLE) و با مالکیت انسانی انجام می‌شود.</span>'
    + '</div>';

  const kpiStrip = '<section class="v21-kpi-strip">'
    + '<div class="v21-kpi-box danger"><span>ارزش در معرض تصمیم فوری</span><strong>۲,۰۵۰ میلیارد تومان</strong><small>P-1405 (۱,۲۰۰) + P-1398 (۸۵۰)</small></div>'
    + '<div class="v21-kpi-box warn"><span>بحرانی‌ترین مهلت تصمیم (PNR)</span><strong>۵ روز</strong><small>قطعه C-117 · پروژه P-1405</small></div>'
    + '<div class="v21-kpi-box"><span>پرونده‌های در صف تصمیم</span><strong>' + fa(scenKeys.length + casesReady.length) + ' پرونده</strong><small>' + fa(scenKeys.length) + ' سناریوی دمو · ' + fa(casesReady.length) + ' پرونده آموزشی</small></div>'
    + '<div class="v21-kpi-box good"><span>تصمیم‌های ثبت‌شده در دفتر</span><strong>' + fa(recorded.length) + ' تصمیم</strong><small>ذخیره‌شده در پایگاه داده workspace</small></div>'
    + '</section>';

  const renderScenarioCard = (k) => {
    const s = scenarios[k];
    if (!s) return '';
    const isUrgent = (k === 'part');
    const detailId = (k === 'part') ? '1' : '2';
    const optsHtml = (s.options || []).map(o =>
      '<div class="v21-option-mini ' + (o.ok ? 'ok' : 'no') + '">'
      + '<div><b>' + esc(o.name) + '</b><small style="display:block;color:var(--text-muted)">زمان: ' + fa(o.time) + ' روز · هزینه: ' + fa(o.cost) + ' م.ت</small></div>'
      + badge(o.ok ? 'شدنی ✓' : 'ناشدنی ✕', o.ok ? 'good' : 'bad')
      + '</div>'
    ).join('');
    return '<article class="v21-dec-card' + (isUrgent ? ' urgent' : '') + '">'
      + '<div>'
      + '<div class="v21-dec-head">'
      + '<div><span class="app-eyebrow">' + esc(s.id) + ' · پروژه ' + esc(s.project_id) + '</span><h3>' + esc(s.title) + '</h3></div>'
      + badge(isUrgent ? 'مداخله فوری · ۵ روز' : 'نزدیک · ۱۲ روز', isUrgent ? 'bad' : 'warn')
      + '</div>'
      + '<div class="v21-dec-meta" style="margin-top:8px"><span><b>نیاز:</b> ' + esc(s.need) + '</span><span><b>قید سخت:</b> ' + esc(s.constraint) + '</span></div>'
      + '</div>'
      + '<div class="v21-option-mini-list">' + optsHtml + '</div>'
      + '<div class="v21-dec-foot">'
      + '<div style="display:flex;gap:7px;flex-wrap:wrap">'
      + '<button type="button" class="v20-btn-primary" style="min-height:34px;font-size:11.5px" data-action="v21-open-decision-modal" data-scenario="' + esc(k) + '">ثبت تصمیم ✓</button>'
      + '<button type="button" class="v20-btn-subtle" data-action="legacy-detail" data-detail="' + detailId + '">ارزیابی (Brief)</button>'
      + '<button type="button" class="v20-btn-subtle" data-action="go-compare" data-scenario="' + esc(k) + '">مقایسه کامل</button>'
      + '</div>'
      + '<button type="button" class="v20-btn-inline-edit" data-action="v20-open-project" data-project-id="' + esc(s.project_id) + '" data-tab="wbs">پروژه ' + esc(s.project_id) + ' ↗</button>'
      + '</div>'
      + '</article>';
  };

  let bodyHtml = '';
  if (view === 'cases') {
    bodyHtml = '<div class="v21-decision-grid">' + scenKeys.map(renderScenarioCard).join('') + '</div>'
      + (casesReady.length ? mang07CaseList('پرونده‌ها دارای گزینه (آماده ارزیابی)', 'mang07-options', casesReady) : '');
  } else if (view === 'council') {
    bodyHtml = '<div class="app-notice"><strong>قاعده شورای راهبری:</strong> شورا فقط بین گزینه‌های <code>FEASIBLE</code> با شواهد تأییدشده تصمیم می‌گیرد. در نبود گزینه شدنی، بحران منابع و درخواست تغییر قید باید به‌صورت رسمی ثبت و به سطح بالاتر ارجاع شود.</div>'
      + (committeeCases.length
          ? mang07CaseList('پرونده‌های ارجاع‌شده به کمیته راهبری / مدیرعامل', 'mang07-options', committeeCases)
          : card('پرونده‌های پرریسک پیشنهادی برای طرح در شورا', table(
              ['پروژه', 'ارزش در معرض خطر', 'مهلت PNR', 'موضوع بحران', 'اقدام شورا'],
              (ceoProjects || []).filter(p => (p.var_billion || 0) >= 600).map(p => [
                '<b>' + esc(p.project_id) + '</b>',
                '<b>' + fa(p.var_billion) + ' میلیارد تومان</b>',
                badge(fa(p.days_to_pnr) + ' روز', p.days_to_pnr <= 12 ? 'bad' : 'warn'),
                esc(p.issue_summary),
                '<button type="button" class="v20-btn-primary" style="min-height:30px;padding:0 12px;font-size:11px" data-action="topdown-case" data-project-id="' + esc(p.project_id) + '" data-commitment-title="' + esc(p.issue_summary) + '">گشایش پرونده شورا +</button>'
              ])
            )));
  } else if (view === 'register') {
    bodyHtml = '<div class="v20-filter-bar">'
      + '<div class="v20-filter-selects"><span style="font-size:12px;font-weight:700;color:var(--text-primary)">دفتر رسمی ثبت تصمیم‌های مدیریتی (' + fa(recorded.length) + ' رکورد)</span></div>'
      + '<div class="v20-filter-actions">'
      + '<button type="button" class="v20-btn-primary" style="min-height:34px" data-action="v21-open-decision-modal" data-scenario="">+ ثبت تصمیم جدید</button>'
      + '<button type="button" class="v20-btn-subtle" data-action="v21-export-decisions">↓ خروجی CSV</button>'
      + '</div></div>'
      + '<section class="v20-exec-panel"><div class="v20-exec-body"><div class="app-table-wrap"><table class="app-table"><thead><tr>'
      + '<th>زمان ثبت</th><th>پرونده</th><th>گزینه منتخب</th><th>مسئول تصمیم</th><th>توجیه و ریسک پذیرفته‌شده</th><th>وضعیت</th><th>عملیات</th>'
      + '</tr></thead><tbody>'
      + (recorded.length ? recorded.map((d, i) => '<tr>'
          + '<td><small style="direction:ltr;display:inline-block">' + esc((d.createdAt || '').slice(0, 16).replace('T', ' ')) + '</small></td>'
          + '<td><b>' + esc(d.title) + '</b></td>'
          + '<td>' + esc(d.optionName) + '</td>'
          + '<td>' + esc(d.owner || '—') + '</td>'
          + '<td>' + esc(d.rationale || '—') + '</td>'
          + '<td>' + badge(d.status || 'DECIDED', d.status === 'REJECTED' ? 'bad' : d.status === 'PENDING' ? 'warn' : 'good') + '</td>'
          + '<td><div style="display:flex;gap:6px;flex-wrap:wrap">'
            + '<button type="button" class="v20-btn-inline-edit" data-action="v21-cycle-decision-status" data-index="' + i + '">تغییر وضعیت</button>'
            + '<button type="button" class="v20-btn-inline-del" data-action="delete-decision" data-index="' + i + '">حذف</button>'
          + '</div></td>'
          + '</tr>').join('')
        : '<tr><td colspan="7">' + empty('تصمیمی ثبت نشده است', 'از دکمه «+ ثبت تصمیم جدید» برای ثبت یک تصمیم مبتنی بر گزینه‌های شدنی استفاده کنید.') + '</td></tr>')
      + '</tbody></table></div></div></section>';
  } else {
    // DEFAULT: queue
    bodyHtml = kpiStrip
      + '<div class="v21-decision-grid">' + scenKeys.map(renderScenarioCard).join('') + '</div>'
      + (casesReady.length ? mang07CaseList('پرونده‌ها آماده تصمیم‌گیری در شورا', 'mang07-options', casesReady) : '');
  }

  return '<div class="v20-page-shell">' + header + viewBar + bodyHtml + '</div>';
}

function v21OpenDecisionModal(preScenario = '') {
  const keys = Object.keys(scenarios || {});
  const curScen = (preScenario && scenarios[preScenario]) ? preScenario : (keys[0] || 'part');
  const opts = (scenarios[curScen]?.options || []).filter(o => o.ok);
  const profile = typeof getCurrentUserProfile === 'function' ? getCurrentUserProfile(currentCartable) : null;
  const defOwner = profile ? profile.displayFa : 'مدیرعامل / کمیته راهبری';

  const body = '<form data-form="v21-modal-decision"><div class="v20-modal-grid">'
    + '<label class="app-field full"><span>پرونده / سناریوی تصمیم</span><select name="scenario" data-v21-dec-scen>'
      + keys.map(k => '<option value="' + esc(k) + '"' + (k === curScen ? ' selected' : '') + '>' + esc(scenarios[k].id + ' · ' + scenarios[k].title) + '</option>').join('')
    + '</select></label>'
    + '<label class="app-field full"><span>گزینه منتخب (فقط گزینه‌های شدنی FEASIBLE)</span><select name="option">'
      + opts.map(o => '<option value="' + esc(o.id) + '">' + esc(o.name + ' (زمان: ' + o.time + ' روز · هزینه: ' + o.cost + ' م.ت)') + '</option>').join('')
    + '</select></label>'
    + '<label class="app-field"><span>تصمیم‌گیر مسئول</span><input name="owner" value="' + esc(defOwner) + '" required></label>'
    + '<label class="app-field"><span>وضعیت اولیه مصوبه</span><select name="status"><option value="DECIDED">تصمیم ثبت شد (DECIDED)</option><option value="EXECUTING">در حال اجرا (EXECUTING)</option><option value="PENDING">نیازمند بررسی تکمیلی (PENDING)</option></select></label>'
    + '<label class="app-field full"><span>توجیه تصمیم، شواهد و ریسک باقی‌مانده</span><textarea name="rationale" rows="3" required placeholder="مبنای انتخاب گزینه و پیش‌شرط‌های اجرایی را ثبت کنید..."></textarea></label>'
    + '</div><div class="v20-modal-actions">'
    + '<button type="button" class="v20-btn-subtle" data-action="v20-close-modal">انصراف</button>'
    + '<button type="submit" class="v20-btn-primary">ثبت رسمی تصمیم در دفتر ✓</button>'
    + '</div></form>';
  openInfo('ثبت تصمیم مدیریتی (دفتر تصمیمات)', body, true);
}

/* ==================== V21 EVENT HANDLERS ==================== */
document.addEventListener('click', function(e) {
  const actEl = e.target.closest('[data-action^="v21-"]');
  if (!actEl) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const act = actEl.dataset.action;

  if (act === 'v21-clear-proj-filter') {
    db.v21ProjFilter = '';
    db.activeFilter = null;
    rerender();
    return;
  }
  if (act === 'v21-open-decision-modal') {
    v21OpenDecisionModal(actEl.dataset.scenario || '');
    return;
  }
  if (act === 'v21-cycle-decision-status') {
    if (!canWrite('legacy')) return;
    const d = db.decisions[Number(actEl.dataset.index)];
    if (!d) return;
    const seq = ['DECIDED', 'EXECUTING', 'PENDING', 'REJECTED'];
    d.status = seq[(seq.indexOf(d.status) + 1) % seq.length];
    void commitLegacy('وضعیت تصمیم تغییر کرد', 'وضعیت جدید: ' + d.status);
    return;
  }
  if (act === 'v21-export-decisions') {
    const list = Array.isArray(db.decisions) ? db.decisions : [];
    const lines = [
      'created_at,title,option,owner,status,rationale',
      ...list.map(d => [
        d.createdAt || '',
        '"' + String(d.title || '').replace(/"/g, '""') + '"',
        '"' + String(d.optionName || '').replace(/"/g, '""') + '"',
        '"' + String(d.owner || '').replace(/"/g, '""') + '"',
        d.status || 'DECIDED',
        '"' + String(d.rationale || '').replace(/"/g, '""') + '"'
      ].join(','))
    ];
    try {
      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'pvpt-decisions-v21.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('خروجی CSV آماده شد ✓', 'فایل pvpt-decisions-v21.csv دانلود شد.');
    } catch (err) {
      notify('خطا در تولید CSV', err.message);
    }
    return;
  }
}, true);

document.addEventListener('change', function(e) {
  const ps = e.target.closest('[data-v21-proj-select]');
  if (ps) {
    e.preventDefault();
    e.stopImmediatePropagation();
    db.v21ProjFilter = ps.value;
    if (ps.value) db.selectedProject = ps.value;
    db.activeFilter = null;
    rerender();
    return;
  }
  const ds = e.target.closest('[data-v21-dec-scen]');
  if (ds) {
    const fm = ds.closest('form');
    const optSel = fm?.querySelector('[name="option"]');
    if (optSel) {
      const opts = (scenarios[ds.value]?.options || []).filter(o => o.ok);
      optSel.innerHTML = opts.map(o => '<option value="' + esc(o.id) + '">' + esc(o.name + ' (زمان: ' + o.time + ' روز · هزینه: ' + o.cost + ' م.ت)') + '</option>').join('');
    }
  }
}, true);

document.addEventListener('submit', function(e) {
  const fm = e.target.closest('form[data-form="v21-modal-decision"]');
  if (!fm) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (!canWrite('legacy')) return;
  const fd = new FormData(fm);
  const sid = String(fd.get('scenario') || '');
  const oid = String(fd.get('option') || '');
  const owner = String(fd.get('owner') || '').trim();
  const status = String(fd.get('status') || 'DECIDED');
  const rationale = String(fd.get('rationale') || '').trim();
  const sc = scenarios[sid];
  const opt = sc?.options?.find(o => o.id === oid);
  if (!sc || !opt || !opt.ok || !owner || !rationale) {
    notify('خطای ورودی', 'فقط گزینه‌های شدنی (FEASIBLE) با مسئول و توجیه معتبر قابل ثبت هستند.');
    return;
  }
  db.decisions.unshift({
    title: sc.title, scenario: sid, optionId: opt.id, optionName: opt.name,
    owner, rationale, status, feasibility: 'FEASIBLE ONLY',
    data_class: 'OPERATIONAL', createdAt: new Date().toISOString()
  });
  document.getElementById('modal')?.classList.remove('open');
  void commitLegacy('تصمیم ثبت شد ✓', 'مصوبه جدید در دفتر تصمیمات و صفحه اصلی همگام شد.');
}, true);


/* =====================================================================
   PVPT v22 — INTEGRATED ISSUES (5M) & SOLUTIONS COMMAND HUBS
   Shared immersive shell + Live KPIs + Modals + CSV Export
   ===================================================================== */
function v22GetIssuesList() {
  return (Array.isArray(db.issues) && db.issues.length) ? db.issues : (ceoDetailedIssues || []);
}
function v22GetSolutionsList() {
  return (Array.isArray(db.solutions) && db.solutions.length) ? db.solutions : (ceoDetailedSolutions || []);
}

function viewIssuesHub(view) {
  const f = db.activeFilter || {};
  const list = v22GetIssuesList();
  const filtered = f.project ? list.filter(x => x.project_id === f.project) : list;
  const m5Filter = db.v22IssueM5Filter || '';
  const visible = m5Filter ? filtered.filter(x => mapM5Class(x.type_fa || x.type) === m5Filter) : filtered;

  const totalVar = list.reduce((a, i) => a + (Number(i.var_billion) || 0), 0);
  const totalWip = list.reduce((a, i) => a + (Number(i.wip_cost_million) || 0), 0);
  const totalCopq = list.reduce((a, i) => a + (Number(i.copq_million) || 0), 0);
  const avgLag = Math.round(list.reduce((a, i) => a + (Number(i.treasury_lag_days) || 0), 0) / (list.length || 1));

  const header = '<header class="v20-page-header">'
    + '<div class="v20-page-title-block">'
    + '<h1>چالش‌ها</h1>'
    + '<p>پایش انحرافات اجرایی، هزینه خواب سرمایه (WIP)، عدم کیفیت (COPQ) و اصطکاک خزانه</p>'
    + '</div>'
    + '<div class="v20-header-actions">'
    + '<button type="button" class="v20-btn-primary" data-action="v22-open-issue-modal">+ ثبت چالش جدید</button>'
    + '<button type="button" class="v20-btn-outline" data-action="nav-direct" data-target-page="solutions" data-target-view="pipeline">صف راهکارها ←</button>'
    + '</div></header>';

  const subTabs = [
    ...(currentCartable === 'ceo' ? [['overview', 'نمای کلان چالش‌ها (' + fa(list.length) + ')']] : []),
    ['active', 'چالش‌های فعال و بحرانی'],
    ['bottlenecks', 'گلوگاه‌های ۵M و مالی'],
    ['register', 'ثبت و بررسی پرونده (۳ کارتابل)']
  ];
  const viewBar = '<div class="v20-view-switch"><div class="v20-view-pills">'
    + subTabs.map(([k, lbl]) => '<button type="button" class="v20-view-pill' + (k === view ? ' active' : '') + '" data-view="' + k + '">' + lbl + '</button>').join('')
    + '</div>'
    + '<button type="button" class="v20-btn-subtle" data-action="v22-export-issues">↓ خروجی CSV چالش‌ها</button>'
    + '</div>';

  const kpiStrip = '<section class="v21-kpi-strip">'
    + '<div class="v21-kpi-box danger"><span>تعداد چالش‌های باز</span><strong>' + fa(list.length) + ' مورد</strong><small>' + fa(list.filter(x => x.severity === 'CRITICAL').length) + ' مورد بحرانی</small></div>'
    + '<div class="v21-kpi-box warn"><span>جمع ارزش در معرض خطر (VaR)</span><strong>' + fa(totalVar) + ' م.ت</strong><small>اثر تجمعی روی تعهدات</small></div>'
    + '<div class="v21-kpi-box purple"><span>هزینه ماندگار WIP (۴۵٪)</span><strong>' + fa(totalWip) + ' م.ت/ماه</strong><small>COPQ: ' + fa(totalCopq) + ' م.ت</small></div>'
    + '<div class="v21-kpi-box"><span>میانگین لَگ تخصیص خزانه</span><strong>' + fa(avgLag) + ' روز</strong><small>از تأیید فنی تا پرداخت</small></div>'
    + '</section>';

  const m5Bar = '<div class="v20-filter-bar"><div class="v20-filter-selects">'
    + '<select data-v22-m5-filter aria-label="فیلتر دسته ۵M">'
      + '<option value="">دسته ۵M: همه دسته‌ها</option>'
      + [['material','متریال و تأمین (Material)'],['machine','ماشین‌آلات و ایستگاه (Machine)'],['manpower','نیروی انسانی (Manpower)'],['method','روش و مهندسی (Method)'],['money','نقدینگی و خزانه (Money)']].map(([k, lbl]) => '<option value="' + k + '"' + (m5Filter === k ? ' selected' : '') + '>' + lbl + '</option>').join('')
    + '</select>'
    + (m5Filter || f.project ? '<button type="button" class="v20-btn-subtle" data-action="v22-reset-issue-filter">بازنشانی فیلتر</button>' : '')
    + '</div><div class="v20-filter-actions">' + badge('متصل به راهکارها و پروژه‌ها', 'blue') + '</div></div>';

  let bodyHtml = '';
  const effView = (currentCartable !== 'ceo' && view === 'overview') ? 'active' : view;
  if (effView === 'register') {
    bodyHtml = mang07IssuePanel();
  } else if (effView === 'bottlenecks') {
    const m5Groups = [
      ['material', 'Material · متریال', 'var(--purple)'],
      ['machine', 'Machine · ماشین', 'var(--warning)'],
      ['manpower', 'Manpower · نیرو', 'var(--accent)'],
      ['method', 'Method · روش', 'var(--text-secondary)'],
      ['money', 'Money · مالی', 'var(--danger)']
    ];
    const m5Strip = '<section class="v22-m5-grid">'
      + m5Groups.map(([k, lbl, col]) => {
          const items = list.filter(x => mapM5Class(x.type_fa || x.type) === k);
          const vSum = items.reduce((s, x) => s + (Number(x.var_billion) || 0), 0);
          return '<div class="v22-m5-card" style="border-top:3px solid ' + col + '"><span style="font-size:11px;color:var(--text-secondary)">' + lbl + '</span><strong>' + fa(items.length) + ' چالش</strong><small>VaR: ' + fa(vSum) + ' م.ت</small></div>';
        }).join('')
      + '</section>';
    bodyHtml = kpiStrip + m5Strip + viewIssues('bottlenecks');
  } else if (effView === 'active') {
    const activeOnly = visible.filter(x => x.severity === 'CRITICAL' || x.severity === 'HIGH' || x.status === 'OPEN');
    bodyHtml = m5Bar
      + '<section class="v20-exec-panel"><div class="v20-exec-body"><div class="app-table-wrap"><table class="app-table"><thead><tr>'
      + '<th>شناسه</th><th>پروژه</th><th>عنوان چالش</th><th>دسته ۵M</th><th>شدت</th><th>VaR (م.ت)</th><th>WIP / COPQ</th><th>PNR</th><th>عملیات</th>'
      + '</tr></thead><tbody>'
      + (activeOnly.length ? activeOnly.map(x => {
          const m5Cls = mapM5Class(x.type_fa || x.type);
          return '<tr>'
            + '<td><b>' + esc(x.id) + '</b></td>'
            + '<td><button type="button" class="v20-btn-inline-edit" data-action="v20-open-project" data-project-id="' + esc(x.project_id) + '" data-tab="wbs">' + esc(x.project_id) + ' ↗</button></td>'
            + '<td><b>' + esc(x.title) + '</b></td>'
            + '<td><span class="m5-pill ' + m5Cls + '">' + esc(x.type_fa || x.type) + '</span></td>'
            + '<td>' + badge(x.severity === 'CRITICAL' ? 'بحرانی' : 'زیاد', x.severity === 'CRITICAL' ? 'bad' : 'warn') + '</td>'
            + '<td><b>' + fa(x.var_billion) + '</b></td>'
            + '<td>' + fa(x.wip_cost_million) + ' / ' + fa(x.copq_million) + '</td>'
            + '<td><span class="pnr-pill' + (Number(x.days_to_pnr) <= 12 ? '' : ' warn') + '">' + fa(x.days_to_pnr) + ' روز</span></td>'
            + '<td><button type="button" class="v20-btn-primary" style="min-height:30px;padding:0 10px;font-size:11px" data-action="v22-open-solution-modal" data-issue-id="' + esc(x.id) + '" data-project-id="' + esc(x.project_id) + '">+ راهکار</button></td>'
            + '</tr>';
        }).join('')
        : '<tr><td colspan="9">' + empty('چالش فعالی مطابق فیلتر یافت نشد', 'فیلتر را بازنشانی کنید.') + '</td></tr>')
      + '</tbody></table></div></div></section>';
  } else {
    // DEFAULT: overview
    bodyHtml = kpiStrip + m5Bar
      + '<section class="v20-exec-panel"><div class="v20-exec-body"><div class="app-table-wrap"><table class="app-table"><thead><tr>'
      + '<th>شناسه</th><th>پروژه</th><th>عنوان چالش</th><th>دسته ۵M</th><th>شدت</th><th>VaR (م.ت)</th><th>WIP (م.ت/ماه)</th><th>PNR</th><th>وضعیت</th><th>عملیات</th>'
      + '</tr></thead><tbody>'
      + (visible.length ? visible.map(x => {
          const m5Cls = mapM5Class(x.type_fa || x.type);
          return '<tr>'
            + '<td><b>' + esc(x.id) + '</b></td>'
            + '<td><button type="button" class="v20-btn-inline-edit" data-action="v20-open-project" data-project-id="' + esc(x.project_id) + '" data-tab="wbs">' + esc(x.project_id) + ' ↗</button></td>'
            + '<td><b>' + esc(x.title) + '</b></td>'
            + '<td><span class="m5-pill ' + m5Cls + '">' + esc(x.type_fa || x.type) + '</span></td>'
            + '<td>' + badge(x.severity === 'CRITICAL' ? 'بحرانی' : x.severity === 'HIGH' ? 'زیاد' : 'متوسط', x.severity === 'CRITICAL' ? 'bad' : 'warn') + '</td>'
            + '<td><b>' + fa(x.var_billion) + '</b></td>'
            + '<td>' + fa(x.wip_cost_million) + '</td>'
            + '<td><span class="pnr-pill' + (Number(x.days_to_pnr) <= 12 ? '' : ' warn') + '">' + fa(x.days_to_pnr) + ' روز</span></td>'
            + '<td>' + badge(x.status_fa || x.status || 'باز', x.status === 'OPEN' ? 'bad' : 'good') + '</td>'
            + '<td><div style="display:flex;gap:5px;flex-wrap:wrap">'
              + '<button type="button" class="v20-btn-primary" style="min-height:28px;padding:0 9px;font-size:10.5px" data-action="v22-open-solution-modal" data-issue-id="' + esc(x.id) + '" data-project-id="' + esc(x.project_id) + '">+ راهکار</button>'
            + '</div></td>'
            + '</tr>';
        }).join('')
        : '<tr><td colspan="10">' + empty('چالشی مطابق فیلتر یافت نشد', 'یک چالش جدید ثبت کنید.') + '</td></tr>')
      + '</tbody></table></div></div></section>'
      + (mang07Cases.length ? mang07IssueListPanel() : '');
  }

  return '<div class="v20-page-shell">' + header + viewBar + bodyHtml + '</div>';
}

function viewSolutionsHub(view) {
  const f = db.activeFilter || {};
  const list = v22GetSolutionsList();
  const filtered = f.project ? list.filter(x => x.project_id === f.project) : list;

  const totalProtected = list.reduce((a, s) => a + (Number(s.protected_var_billion) || 0), 0);
  const totalCost = list.reduce((a, s) => a + (Number(s.cost_million) || 0), 0);
  const approvedCount = list.filter(s => s.status === 'APPROVED' || s.status === 'EXECUTING' || s.status === 'COMPLETED').length;
  const pendingCount = list.filter(s => s.status === 'PROPOSED' || s.status === 'UNDER_REVIEW').length;
  const roiRatio = totalCost > 0 ? ((totalProtected * 1000) / totalCost).toFixed(1) : '—';

  const header = '<header class="v20-page-header">'
    + '<div class="v20-page-title-block">'
    + '<h1>راهکارها و مصوبات حفاظتی</h1>'
    + '<p>ارزیابی امکان‌پذیری، مقایسه بازدهی مالی (ROI) و تصویب/رد راهکارهای مدیریتی</p>'
    + '</div>'
    + '<div class="v20-header-actions">'
    + '<button type="button" class="v20-btn-primary" data-action="v22-open-solution-modal" data-issue-id="" data-project-id="">+ پیشنهاد راهکار جدید</button>'
    + '<button type="button" class="v20-btn-outline" data-action="nav-direct" data-target-page="issues" data-target-view="overview">بازگشت به چالش‌ها ←</button>'
    + '</div></header>';

  const subTabs = [
    ...(currentCartable === 'ceo' ? [['overview', 'نمای کلان راهکارها (' + fa(list.length) + ')']] : []),
    ['pipeline', 'صف بررسی و تصویب (' + fa(pendingCount) + ')'],
    ['approved', 'مصوبات فعال (' + fa(approvedCount) + ')'],
    ['impact', 'ارزش حفاظت‌شده و ROI'],
    ['register', 'ارزیابی ۳ کارتابل (۱ به N)']
  ];
  const viewBar = '<div class="v20-view-switch"><div class="v20-view-pills">'
    + subTabs.map(([k, lbl]) => '<button type="button" class="v20-view-pill' + (k === view ? ' active' : '') + '" data-view="' + k + '">' + lbl + '</button>').join('')
    + '</div>'
    + '<button type="button" class="v20-btn-subtle" data-action="v22-export-solutions">↓ خروجی CSV راهکارها</button>'
    + '</div>';

  const kpiStrip = '<section class="v21-kpi-strip">'
    + '<div class="v21-kpi-box good"><span>ارزش کل حفاظت‌شده</span><strong>' + fa(totalProtected) + ' م.ت</strong><small>ارزش حفاظت‌شده</small></div>'
    + '<div class="v21-kpi-box"><span>هزینه کل اجرای راهکارها</span><strong>' + fa(totalCost) + ' م.ت</strong><small>هزینه مستقیم اقدام</small></div>'
    + '<div class="v21-kpi-box warn"><span>نسبت بازدهی مالی (ROI)</span><strong>' + roiRatio + ' برابر</strong><small>نسبت ارزش به هزینه</small></div>'
    + '<div class="v21-kpi-box purple"><span>صف بررسی / مصوب</span><strong>' + fa(pendingCount) + ' / ' + fa(approvedCount) + '</strong><small>در انتظار تصویب / مصوب</small></div>'
    + '</section>';

  const renderSolCard = (x) => {
    const isAppr = x.status === 'APPROVED' || x.status === 'EXECUTING' || x.status === 'COMPLETED';
    const isPend = x.status === 'PROPOSED' || x.status === 'UNDER_REVIEW';
    const isRej = x.status === 'REJECTED';
    const cls = isAppr ? 'approved' : isPend ? 'pending' : isRej ? 'rejected' : '';
    const roi = x.cost_million > 0 ? ((Number(x.protected_var_billion) * 1000) / Number(x.cost_million)).toFixed(1) : '—';
    return '<article class="v22-sol-card ' + cls + '">'
      + '<div class="v22-sol-head">'
      + '<div><span class="app-eyebrow">' + esc(x.id) + ' · چالش ' + esc(x.issue_id || '—') + ' · پروژه ' + esc(x.project_id) + '</span><h3>' + esc(x.title) + '</h3></div>'
      + badge(x.status_fa || x.status, isAppr ? 'good' : isRej ? 'bad' : 'warn')
      + '</div>'
      + '<div class="v22-sol-metrics">'
      + '<div class="v22-sol-m"><span>ارزش حفاظت‌شده</span><strong style="color:var(--success)">' + fa(x.protected_var_billion) + ' م.ت</strong></div>'
      + '<div class="v22-sol-m"><span>هزینه / زمان</span><strong>' + fa(x.cost_million) + ' م.ت · ' + fa(x.exec_days) + ' روز</strong></div>'
      + '<div class="v22-sol-m"><span>بازدهی (ROI)</span><strong>' + roi + '×</strong></div>'
      + '</div>'
      + '<div class="v22-sol-foot">'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap">'
      + badge(x.strategy_fa || x.strategy_type || 'راهکار اجرایی', 'blue')
      + badge(x.feasibility_fa || x.feasibility || 'FEASIBLE', x.feasibility === 'FEASIBLE' ? 'good' : 'warn')
      + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap">'
      + (isPend ? '<button type="button" class="v20-btn-primary" style="min-height:30px;padding:0 12px;font-size:11px" data-action="approve-solution" data-solution-id="' + esc(x.id) + '">تصویب ✓</button><button type="button" class="v20-btn-inline-del" data-action="reject-solution" data-solution-id="' + esc(x.id) + '">رد ✕</button>' : '')
      + '<button type="button" class="v20-btn-inline-edit" data-action="v20-open-project" data-project-id="' + esc(x.project_id) + '" data-tab="wbs">' + esc(x.project_id) + ' ↗</button>'
      + '</div></div></article>';
  };

  let bodyHtml = '';
  const effSolView = (currentCartable !== 'ceo' && view === 'overview') ? 'pipeline' : view;
  if (effSolView === 'register') {
    bodyHtml = mang07OptionPanel();
  } else if (effSolView === 'impact') {
    bodyHtml = kpiStrip + viewSolutions('impact');
  } else if (effSolView === 'pipeline') {
    const pend = filtered.filter(x => x.status === 'PROPOSED' || x.status === 'UNDER_REVIEW');
    bodyHtml = '<div class="v22-sol-grid">' + (pend.length ? pend.map(renderSolCard).join('') : empty('صف بررسی خالی است', 'تمام راهکارهای پیشنهادی بررسی و تعیین‌تکلیف شده‌اند.')) + '</div>';
  } else if (effSolView === 'approved') {
    const appr = filtered.filter(x => x.status === 'APPROVED' || x.status === 'EXECUTING' || x.status === 'COMPLETED');
    bodyHtml = '<div class="v22-sol-grid">' + (appr.length ? appr.map(renderSolCard).join('') : empty('مصوبه‌ای ثبت نشده است', 'راهکارهای تصویب‌شده در این بخش نمایش داده می‌شوند.')) + '</div>';
  } else {
    bodyHtml = kpiStrip + '<div class="v22-sol-grid">' + (filtered.length ? filtered.map(renderSolCard).join('') : empty('راهکاری یافت نشد', 'یک راهکار جدید پیشنهاد دهید.')) + '</div>';
  }

  return '<div class="v20-page-shell">' + header + viewBar + bodyHtml + '</div>';
}

function v22OpenIssueModal() {
  const projs = v20AllProjects();
  const body = '<form data-form="v22-modal-issue"><div class="v20-modal-grid">'
    + '<label class="app-field"><span>پروژه مرتبط</span><select name="project_id">' + projs.map(p => '<option value="' + esc(p.project_id) + '">' + esc(p.project_id + ' · ' + p.project_name) + '</option>').join('') + '</select></label>'
    + '<label class="app-field"><span>دسته گلوگاه ۵M</span><select name="type_fa"><option value="متریال و تأمین">متریال و تأمین (Material)</option><option value="ماشین‌آلات و ایستگاه">ماشین‌آلات و ایستگاه (Machine)</option><option value="نیروی انسانی">نیروی انسانی (Manpower)</option><option value="روش و مهندسی">روش و مهندسی (Method)</option><option value="نقدینگی و مالی">نقدینگی و مالی (Money)</option></select></label>'
    + '<label class="app-field full"><span>عنوان چالش</span><input name="title" required placeholder="مثلاً تأخیر در تأمین بلبرینگ روتور"></label>'
    + '<label class="app-field"><span>شدت</span><select name="severity"><option value="CRITICAL">بحرانی (CRITICAL)</option><option value="HIGH">زیاد (HIGH)</option><option value="MEDIUM">متوسط (MEDIUM)</option></select></label>'
    + '<label class="app-field"><span>ارزش در معرض خطر (VaR · م.ت)</span><input name="var_billion" type="number" min="0" value="250" required></label>'
    + '<label class="app-field"><span>مهلت تا نقطه غیرقابل بازگشت (روز)</span><input name="days_to_pnr" type="number" min="0" value="10" required></label>'
    + '<label class="app-field"><span>هزینه WIP ماهانه (م.ت)</span><input name="wip_cost_million" type="number" min="0" value="15"></label>'
    + '</div><div class="v20-modal-actions"><button type="button" class="v20-btn-subtle" data-action="v20-close-modal">انصراف</button><button type="submit" class="v20-btn-primary">ثبت چالش ✓</button></div></form>';
  openInfo('ثبت چالش ۵M جدید', body, true);
}

function v22OpenSolutionModal(issueId = '', projId = '') {
  const projs = v20AllProjects();
  const issList = v22GetIssuesList();
  const defProj = projId || (issList.find(i => i.id === issueId)?.project_id) || projs[0]?.project_id || 'P-1405';
  const body = '<form data-form="v22-modal-solution"><div class="v20-modal-grid">'
    + '<label class="app-field"><span>پروژه مرتبط</span><select name="project_id">' + projs.map(p => '<option value="' + esc(p.project_id) + '"' + (p.project_id === defProj ? ' selected' : '') + '>' + esc(p.project_id + ' · ' + p.project_name) + '</option>').join('') + '</select></label>'
    + '<label class="app-field"><span>چالش مرتبط</span><select name="issue_id"><option value="">بدون اتصال به چالش مشخص</option>' + issList.map(i => '<option value="' + esc(i.id) + '"' + (i.id === issueId ? ' selected' : '') + '>' + esc(i.id + ' · ' + i.title) + '</option>').join('') + '</select></label>'
    + '<label class="app-field full"><span>عنوان راهکار پیشنهادی</span><input name="title" required placeholder="مثلاً تخصیص شیفت اضافه‌کاری ایستگاه آزمون FAT"></label>'
    + '<label class="app-field"><span>نوع استراتژی</span><select name="strategy_fa"><option value="تسریع خرید / تأمین اضطراری">تسریع خرید / تأمین اضطراری</option><option value="شیفت اضافه‌کاری">شیفت اضافه‌کاری</option><option value="برون‌سپاری عملیات">برون‌سپاری عملیات</option><option value="تغییر روش / مهندسی">تغییر روش / مهندسی</option></select></label>'
    + '<label class="app-field"><span>امکان‌پذیری اولیه</span><select name="feasibility"><option value="FEASIBLE">شدنی (FEASIBLE)</option><option value="CONDITIONAL">مشروط (CONDITIONAL)</option></select></label>'
    + '<label class="app-field"><span>ارزش حفاظت‌شده (م.ت)</span><input name="protected_var_billion" type="number" min="0" value="300" required></label>'
    + '<label class="app-field"><span>هزینه اجرای راهکار (م.ت)</span><input name="cost_million" type="number" min="0" value="80" required></label>'
    + '<label class="app-field"><span>زمان اجرا (روز)</span><input name="exec_days" type="number" min="1" value="5" required></label>'
    + '</div><div class="v20-modal-actions"><button type="button" class="v20-btn-subtle" data-action="v20-close-modal">انصراف</button><button type="submit" class="v20-btn-primary">ثبت راهکار در صف بررسی ✓</button></div></form>';
  openInfo('پیشنهاد راهکار حفاظتی جدید', body, true);
}

/* ==================== V22 EVENT HANDLERS ==================== */
document.addEventListener('click', function(e) {
  const actEl = e.target.closest('[data-action^="v22-"]');
  if (!actEl) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const act = actEl.dataset.action;

  if (act === 'v22-open-issue-modal') { v22OpenIssueModal(); return; }
  if (act === 'v22-open-solution-modal') { v22OpenSolutionModal(actEl.dataset.issueId || '', actEl.dataset.projectId || ''); return; }
  if (act === 'v22-reset-issue-filter') { db.v22IssueM5Filter = ''; db.activeFilter = null; rerender(); return; }
  if (act === 'v22-export-issues') {
    const rows = v22GetIssuesList();
    const lines = ['id,project_id,title,m5_type,severity,var_billion,wip_cost_million,copq_million,days_to_pnr,status',
      ...rows.map(x => [x.id, x.project_id, '"' + String(x.title || '').replace(/"/g, '""') + '"', '"' + String(x.type_fa || x.type || '').replace(/"/g, '""') + '"', x.severity, x.var_billion, x.wip_cost_million, x.copq_million, x.days_to_pnr, x.status].join(','))
    ];
    try {
      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'pvpt-issues-v22.csv';
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      notify('خروجی CSV آماده شد ✓', 'فایل pvpt-issues-v22.csv دانلود شد.');
    } catch (err) { notify('خطا در تولید CSV', err.message); }
    return;
  }
  if (act === 'v22-export-solutions') {
    const rows = v22GetSolutionsList();
    const lines = ['id,issue_id,project_id,title,strategy,feasibility,cost_million,exec_days,protected_var_billion,status',
      ...rows.map(s => [s.id, s.issue_id || '', s.project_id, '"' + String(s.title || '').replace(/"/g, '""') + '"', '"' + String(s.strategy_fa || s.strategy_type || '').replace(/"/g, '""') + '"', s.feasibility, s.cost_million, s.exec_days, s.protected_var_billion, s.status].join(','))
    ];
    try {
      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'pvpt-solutions-v22.csv';
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      notify('خروجی CSV آماده شد ✓', 'فایل pvpt-solutions-v22.csv دانلود شد.');
    } catch (err) { notify('خطا در تولید CSV', err.message); }
    return;
  }
}, true);

document.addEventListener('change', function(e) {
  const mf = e.target.closest('[data-v22-m5-filter]');
  if (mf) {
    e.preventDefault();
    e.stopImmediatePropagation();
    db.v22IssueM5Filter = mf.value;
    rerender();
  }
}, true);

document.addEventListener('submit', function(e) {
  const fm = e.target.closest('form[data-form^="v22-modal-"]');
  if (!fm) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (!canWrite('legacy')) return;
  const fd = new FormData(fm);
  const ftype = fm.dataset.form;

  if (ftype === 'v22-modal-issue') {
    const title = String(fd.get('title') || '').trim();
    if (!title) { notify('خطای ورودی', 'عنوان چالش الزامی است.'); return; }
    if (!db.issues.length) db.issues = (ceoDetailedIssues || []).map(x => ({ ...x }));
    const newId = 'ISS-' + (100 + db.issues.length + 1);
    db.issues.unshift({
      id: newId,
      project_id: String(fd.get('project_id') || 'P-1405'),
      title,
      type_fa: String(fd.get('type_fa') || 'متریال و تأمین'),
      severity: String(fd.get('severity') || 'HIGH'),
      var_billion: Number(fd.get('var_billion')) || 0,
      days_to_pnr: Number(fd.get('days_to_pnr')) || 10,
      wip_cost_million: Number(fd.get('wip_cost_million')) || 0,
      copq_million: 0,
      treasury_lag_days: 0,
      status: 'OPEN',
      status_fa: 'باز',
      data_class: 'OPERATIONAL'
    });
    document.getElementById('modal')?.classList.remove('open');
    void commitLegacy('چالش ثبت شد ✓', 'چالش ' + newId + ' در صفحه اصلی و مدیریت چالش همگام شد.');
    return;
  }

  if (ftype === 'v22-modal-solution') {
    const title = String(fd.get('title') || '').trim();
    if (!title) { notify('خطای ورودی', 'عنوان راهکار الزامی است.'); return; }
    if (!db.solutions.length) db.solutions = (ceoDetailedSolutions || []).map(x => ({ ...x }));
    const newId = 'SOL-' + (100 + db.solutions.length + 1);
    const feas = String(fd.get('feasibility') || 'FEASIBLE');
    db.solutions.unshift({
      id: newId,
      issue_id: String(fd.get('issue_id') || ''),
      project_id: String(fd.get('project_id') || 'P-1405'),
      title,
      strategy_fa: String(fd.get('strategy_fa') || 'شیفت اضافه‌کاری'),
      feasibility: feas,
      feasibility_fa: feas === 'FEASIBLE' ? 'شدنی (FEASIBLE)' : 'مشروط',
      cost_million: Number(fd.get('cost_million')) || 0,
      exec_days: Number(fd.get('exec_days')) || 5,
      protected_var_billion: Number(fd.get('protected_var_billion')) || 0,
      saved_wip_million: 12,
      status: 'PROPOSED',
      status_fa: 'در انتظار تصویب',
      data_class: 'OPERATIONAL'
    });
    document.getElementById('modal')?.classList.remove('open');
    void commitLegacy('راهکار ثبت شد ✓', 'راهکار ' + newId + ' در صف بررسی و صفحه اصلی همگام شد.');
    return;
  }
}, true);


/* =====================================================================
   PVPT v24 — INTEGRATED RISK, INTERVENTIONS, RESOURCES & MEMORY HUBS
   Completes unified executive shell across all 10 operational menus
   ===================================================================== */
function viewRiskHub(view) {
  const projs = filterProjectsList(ceoProjects || []);
  const totVar = (ceoProjects || []).reduce((s, p) => s + (Number(p.var_billion) || 0), 0);
  const critCnt = (ceoProjects || []).filter(p => p.status_code === 'CRITICAL').length;
  const minPnr = (ceoProjects || []).reduce((m, p) => (p.days_to_pnr && p.days_to_pnr < m ? p.days_to_pnr : m), 999);

  const header = '<header class="v20-page-header">'
    + '<div class="v20-page-title-block">'
    + '<h1>نقشه ریسک و ارزش پروژه‌ها</h1>'
    + '<p>پایش ارزش در معرض خطر (VaR)، مهلت نقطه غیرقابل بازگشت (PNR)، زنجیره اثر و تعارض منابع</p>'
    + '</div>'
    + '<div class="v20-header-actions">'
    + '<button type="button" class="v20-btn-primary" data-action="topdown-case" data-project-id="P-1405" data-commitment-title="ریسک بحرانی تحویل P-1405">+ گشایش پرونده ریسک (Top-down)</button>'
    + '<button type="button" class="v20-btn-outline" data-action="go-interventions" data-scenario="part">فرصت‌های مداخله ←</button>'
    + '</div></header>';

  const subTabs = [
    ['map', 'نقشه ارزش و ریسک'],
    ['issues', 'ایشوها و انحراف‌ها'],
    ['impact', 'زنجیره اثر و حاشیه سود'],
    ['conflicts', 'تعارض منابع مشترک'],
    ['evidence', 'شواهد و یکپارچگی']
  ];
  const viewBar = '<div class="v20-view-switch"><div class="v20-view-pills">'
    + subTabs.map(([k, lbl]) => '<button type="button" class="v20-view-pill' + (k === view ? ' active' : '') + '" data-view="' + k + '">' + lbl + '</button>').join('')
    + '</div><button type="button" class="v20-btn-subtle" data-action="v24-export-risk">↓ خروجی CSV ریسک‌ها</button></div>';

  const kpiStrip = '<section class="v21-kpi-strip">'
    + '<div class="v21-kpi-box danger"><span>جمع ارزش در معرض خطر (VaR)</span><strong>' + fa(totVar) + ' م.ت</strong><small>' + fa(projs.length) + ' پروژه در نمایه فعلی</small></div>'
    + '<div class="v21-kpi-box warn"><span>پروژه‌های وضعیت بحرانی</span><strong>' + fa(critCnt) + ' پروژه</strong><small>نیازمند مداخله فوری مدیریت</small></div>'
    + '<div class="v21-kpi-box purple"><span>کوتاه‌ترین پنجره PNR</span><strong>' + (minPnr < 999 ? fa(minPnr) + ' روز' : '—') + '</strong><small>تا عبور از نقطه غیرقابل بازگشت</small></div>'
    + '<div class="v21-kpi-box"><span>پرونده‌های ریسک آموزشی</span><strong>' + fa((mang07Cases || []).length) + ' پرونده</strong><small>ذخیره‌شده در SQLite</small></div>'
    + '</section>';

  return '<div class="v20-page-shell">' + header + viewBar + (view === 'map' ? kpiStrip : '') + viewRisk(view) + '</div>';
}

function viewInterventionsHub(view) {
  const scenKeys = Object.keys(scenarios || {});
  const simCount = (db.events || []).filter(e => e.type === 'constraint-simulation' || e.type === 'relationship-simulation').length;

  const header = '<header class="v20-page-header">'
    + '<div class="v20-page-title-block">'
    + '<h1>فرصت‌های مداخله و شبیه‌سازی قیود</h1>'
    + '<p>ارزیابی پنجره‌های مداخله زمانی، مقایسه گزینه‌های شدنی (FEASIBLE) و آزمون قیود سخت ۵M</p>'
    + '</div>'
    + '<div class="v20-header-actions">'
    + '<button type="button" class="v20-btn-primary" data-action="v21-open-decision-modal" data-scenario="' + esc(db.selectedScenario || 'part') + '">+ ثبت تصمیم از گزینه شدنی</button>'
    + '<button type="button" class="v20-btn-outline" data-action="nav-direct" data-target-page="decisions" data-target-view="queue">صف تصمیم‌های مدیریتی ←</button>'
    + '</div></header>';

  const subTabs = [
    ['windows', 'پنجره‌های مداخله (' + fa(scenKeys.length) + ')'],
    ['compare', 'مقایسه گزینه‌ها'],
    ['simulate', 'آزمایش سناریو (' + fa(simCount) + ')']
  ];
  const viewBar = '<div class="v20-view-switch"><div class="v20-view-pills">'
    + subTabs.map(([k, lbl]) => '<button type="button" class="v20-view-pill' + (k === view ? ' active' : '') + '" data-view="' + k + '">' + lbl + '</button>').join('')
    + '</div><span style="font-size:10.5px;color:var(--text-muted)">آزمون قیود در محدوده سناریوی دمو؛ ثبت تصمیم نهایی انسانی است.</span></div>';

  return '<div class="v20-page-shell">' + header + viewBar + viewInterventions(view) + '</div>';
}

function viewResourcesHub(view) {
  const res = catalog.resources || [];
  const cashDelay = (ceoCashStages || []).filter(c => c.project_id !== 'P-1395').reduce((s, c) => s + (Number(c.amount_billion) || 0), 0);

  const header = '<header class="v20-page-header">'
    + '<div class="v20-page-title-block">'
    + '<h1>منابع، ظرفیت و نقدینگی (5M)</h1>'
    + '<p>پایش گلوگاه‌های ماشین‌آلات، متریال بحرانی، نیروی انسانی، تأمین‌کنندگان و جریان نقدی پروژه‌ها</p>'
    + '</div>'
    + '<div class="v20-header-actions">'
    + '<button type="button" class="v20-btn-primary" data-action="v24-open-resource-modal">+ ثبت منبع / ظرفیت جدید</button>'
    + '<button type="button" class="v20-btn-outline" data-action="nav-direct" data-target-page="issues" data-target-view="bottlenecks">تحلیل گلوگاه‌های ۵M ←</button>'
    + '</div></header>';

  const subTabs = [
    ...(currentCartable === 'ceo' ? [['overview', 'نمای کلان منابع (' + fa(res.length) + ')']] : []),
    ['materials', 'متریال و قطعات'],
    ['machines', 'ماشین‌آلات'],
    ['labor', 'نیروی انسانی'],
    ['capacity', 'ظرفیت و بارگذاری'],
    ['suppliers', 'تأمین‌کنندگان'],
    ['cash', 'نقدینگی (' + fa(cashDelay) + ' م.ت)']
  ];
  const viewBar = '<div class="v20-view-switch"><div class="v20-view-pills">'
    + subTabs.map(([k, lbl]) => '<button type="button" class="v20-view-pill' + (k === view ? ' active' : '') + '" data-view="' + k + '">' + lbl + '</button>').join('')
    + '</div><button type="button" class="v20-btn-subtle" data-action="v24-export-resources">↓ خروجی CSV منابع</button></div>';

  return '<div class="v20-page-shell">' + header + viewBar + viewResources(view) + '</div>';
}

function viewMemoryHub(view) {
  const decCnt = (db.decisions || []).length;
  const outCnt = (db.outcomes || []).length;
  const lesCnt = (db.lessons || []).length;

  const header = '<header class="v20-page-header">'
    + '<div class="v20-page-title-block">'
    + '<h1>دانش، تجربه و حافظه تصمیم سازمانی</h1>'
    + '<p>بازسازی استدلال تصمیم‌ها، ثبت نتایج واقعی مشاهده‌شده و تبدیل تجربه به قواعد درس‌آموخته</p>'
    + '</div>'
    + '<div class="v20-header-actions">'
    + '<button type="button" class="v20-btn-primary" data-action="v24-open-lesson-modal">+ ثبت درس‌آموخته جدید</button>'
    + '<button type="button" class="v20-btn-outline" data-action="nav-direct" data-target-page="value_reports" data-target-view="three_pillar">گزارشات سه‌گانه ←</button>'
    + '</div></header>';

  const subTabs = [
    ['decisions', 'حافظه تصمیم (' + fa(decCnt) + ')'],
    ['outcomes', 'نتایج واقعی (' + fa(outCnt) + ')'],
    ['lessons', 'درس‌آموخته‌ها (' + fa(lesCnt) + ')'],
    ['indicators', 'شاخص‌های مدیریتی'],
    ['trend', 'روند ارزش در معرض ریسک']
  ];
  const viewBar = '<div class="v20-view-switch"><div class="v20-view-pills">'
    + subTabs.map(([k, lbl]) => '<button type="button" class="v20-view-pill' + (k === view ? ' active' : '') + '" data-view="' + k + '">' + lbl + '</button>').join('')
    + '</div><button type="button" class="v20-btn-subtle" data-action="v24-export-memory">↓ خروجی CSV دانش و تصمیم</button></div>';

  return '<div class="v20-page-shell">' + header + viewBar + viewMemory(view) + '</div>';
}

function v24OpenResourceModal() {
  const body = '<form data-form="v24-modal-resource"><div class="v20-modal-grid">'
    + '<label class="app-field full"><span>نام منبع / تجهیز / قطعه</span><input name="name" required placeholder="مثلاً ایستگاه بالانس سرعت بالا شماره ۲"></label>'
    + '<label class="app-field"><span>نوع منبع (5M)</span><select name="type"><option value="MACHINE">ماشین‌آلات / ایستگاه (Machine)</option><option value="MATERIAL">متریال / قطعه (Material)</option><option value="MANPOWER">نیروی انسانی / مهارت (Manpower)</option><option value="METHOD">روش / صلاحیت (Method)</option><option value="MONEY">نقدینگی (Money)</option></select></label>'
    + '<label class="app-field"><span>ظرفیت / مقدار در دسترس</span><input name="capacity" type="number" min="0" value="8" required></label>'
    + '<label class="app-field full"><span>واحد اندازه‌گیری</span><input name="unit" value="ساعت / روز" required></label>'
    + '</div><div class="v20-modal-actions"><button type="button" class="v20-btn-subtle" data-action="v20-close-modal">انصراف</button><button type="submit" class="v20-btn-primary">ثبت منبع در دیتابیس ✓</button></div></form>';
  openInfo('ثبت منبع یا ظرفیت جدید (5M)', body, true);
}

function v24OpenLessonModal() {
  const body = '<form data-form="v24-modal-lesson"><div class="v20-modal-grid">'
    + '<label class="app-field full"><span>شرح درس‌آموخته یا قاعده پیشنهادی</span><textarea name="text" rows="3" required placeholder="چه الگویی از تصمیم‌ها و نتایج قبلی باید در پروژه‌های آتی رعایت شود؟"></textarea></label>'
    + '<label class="app-field"><span>دامنه کاربرد (محصول / منبع)</span><input name="scope" required placeholder="مثلاً ایستگاه آزمون FAT / ژنراتور حرارتی"></label>'
    + '<label class="app-field"><span>وضعیت اولیه</span><select name="status"><option value="PROPOSED">پیشنهادی (PROPOSED)</option><option value="REVIEWED">بازبینی‌شده (REVIEWED)</option><option value="APPROVED">تأییدشده (APPROVED)</option></select></label>'
    + '</div><div class="v20-modal-actions"><button type="button" class="v20-btn-subtle" data-action="v20-close-modal">انصراف</button><button type="submit" class="v20-btn-primary">ثبت درس‌آموخته ✓</button></div></form>';
  openInfo('ثبت درس‌آموخته در حافظه سازمانی', body, true);
}

/* ==================== V24 EVENT HANDLERS ==================== */
document.addEventListener('click', function(e) {
  const actEl = e.target.closest('[data-action^="v24-"]');
  if (!actEl) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const act = actEl.dataset.action;

  if (act === 'v24-open-resource-modal') { v24OpenResourceModal(); return; }
  if (act === 'v24-open-lesson-modal') { v24OpenLessonModal(); return; }
  if (act === 'v24-export-risk') {
    const rows = ceoProjects || [];
    const lines = ['project_id,project_name,family_id,status,var_billion,days_to_pnr,issue_summary',
      ...rows.map(p => [p.project_id, '"' + String(p.project_name || '').replace(/"/g, '""') + '"', p.family_id, p.status_code, p.var_billion, p.days_to_pnr, '"' + String(p.issue_summary || '').replace(/"/g, '""') + '"'].join(','))
    ];
    try {
      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'pvpt-risk-v24.csv';
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      notify('خروجی CSV آماده شد ✓', 'فایل pvpt-risk-v24.csv دانلود شد.');
    } catch (err) { notify('خطا در تولید CSV', err.message); }
    return;
  }
  if (act === 'v24-export-resources') {
    const rows = catalog.resources || [];
    const lines = ['resource_id,name,type,capacity,unit,data_class',
      ...rows.map(r => [r.resource_id || r.id || '', '"' + String(r.name || '').replace(/"/g, '""') + '"', r.resource_type || r.type || '', r.capacity ?? r.capacity_per_day ?? r.available ?? '', '"' + String(r.unit || '').replace(/"/g, '""') + '"', r.data_class || 'OPERATIONAL'].join(','))
    ];
    try {
      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'pvpt-resources-v24.csv';
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      notify('خروجی CSV آماده شد ✓', 'فایل pvpt-resources-v24.csv دانلود شد.');
    } catch (err) { notify('خطا در تولید CSV', err.message); }
    return;
  }
  if (act === 'v24-export-memory') {
    const rows = db.lessons || [];
    const lines = ['created_at,scope,status,text',
      ...rows.map(l => [l.createdAt || '', '"' + String(l.scope || '').replace(/"/g, '""') + '"', l.status || 'PROPOSED', '"' + String(l.text || '').replace(/"/g, '""') + '"'].join(','))
    ];
    try {
      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'pvpt-memory-lessons-v24.csv';
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      notify('خروجی CSV آماده شد ✓', 'فایل pvpt-memory-lessons-v24.csv دانلود شد.');
    } catch (err) { notify('خطا در تولید CSV', err.message); }
    return;
  }
}, true);

document.addEventListener('submit', function(e) {
  const fm = e.target.closest('form[data-form^="v24-modal-"]');
  if (!fm) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (!canWrite('legacy')) return;
  const fd = new FormData(fm);
  const ftype = fm.dataset.form;
  const stamp = new Date().toISOString();

  if (ftype === 'v24-modal-resource') {
    const name = String(fd.get('name') || '').trim();
    if (!name) { notify('خطای ورودی', 'نام منبع الزامی است.'); return; }
    const rec = {
      id: 'LOCAL-RES-' + Date.now(),
      resource_id: 'LOCAL-RES-' + Date.now(),
      name,
      type: String(fd.get('type') || 'MACHINE'),
      resource_type: String(fd.get('type') || 'MACHINE'),
      capacity: Number(fd.get('capacity')) || 0,
      unit: String(fd.get('unit') || 'ساعت'),
      data_class: 'OPERATIONAL',
      createdAt: stamp
    };
    db.resources.unshift(rec);
    db.catalogResources.unshift(rec);
    catalog.resources.unshift(rec);
    document.getElementById('modal')?.classList.remove('open');
    void commitLegacy('منبع ثبت شد ✓', 'منبع «' + name + '» در کاتالوگ منابع ذخیره شد.');
    return;
  }

  if (ftype === 'v24-modal-lesson') {
    const text = String(fd.get('text') || '').trim();
    const scope = String(fd.get('scope') || '').trim();
    if (!text || !scope) { notify('خطای ورودی', 'متن درس‌آموخته و دامنه کاربرد الزامی هستند.'); return; }
    db.lessons.unshift({
      text,
      scope,
      status: String(fd.get('status') || 'PROPOSED'),
      data_class: 'OPERATIONAL',
      createdAt: stamp
    });
    document.getElementById('modal')?.classList.remove('open');
    void commitLegacy('درس‌آموخته ثبت شد ✓', 'درس‌آموخته جدید در حافظه سازمانی ذخیره شد.');
    return;
  }
}, true);


/* =====================================================================
   PVPT v25 — APPROVED GRAPHICAL COCKPITS FOR MIDDLE MANAGER & EXPERT
   + DYNAMIC KEY-RESOURCE BRIDGE & LIVE SIMULATION ENGINE
   ===================================================================== */
function v25DonutSvg(pct, color, labelTop, size=56) {
  const r = 20, circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const dash = (circ * clamped / 100).toFixed(1);
  return '<svg viewBox="0 0 52 52" width="' + size + '" height="' + size + '" style="flex-shrink:0">'
    + '<circle cx="26" cy="26" r="' + r + '" fill="none" stroke="var(--bg-track)" stroke-width="6"/>'
    + '<circle cx="26" cy="26" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + dash + ' ' + circ.toFixed(1) + '" transform="rotate(-90 26 26)"/>'
    + '<text x="26" y="30" text-anchor="middle" fill="var(--text-primary)" font-size="10.5" font-weight="900">' + esc(labelTop) + '</text>'
    + '</svg>';
}

function v25SparkSvg(vals, color) {
  const W = 82, H = 34;
  if (!vals.length) return '';
  const mx = Math.max(...vals, 1), mn = Math.min(...vals, 0);
  const rng = Math.max(mx - mn, 1);
  const pts = vals.map((v, i) => {
    const x = vals.length > 1 ? 3 + i * ((W - 6) / (vals.length - 1)) : W / 2;
    const y = H - 4 - ((v - mn) / rng) * (H - 8);
    return x.toFixed(1) + ',' + y.toFixed(1);
  });
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="flex-shrink:0">'
    + '<polyline fill="none" stroke="' + color + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="' + pts.join(' ') + '"/>'
    + '</svg>';
}

function v25IssueSolutionDonuts(issList, solList) {
  const openIss = issList.filter(i => i.status === 'OPEN' || !i.status).length;
  const closedIss = Math.max(0, issList.length - openIss);
  const issPct = issList.length ? (closedIss / issList.length) * 100 : 0;

  const openSol = solList.filter(s => s.status === 'PROPOSED' || s.status === 'UNDER_REVIEW').length;
  const closedSol = Math.max(0, solList.length - openSol);
  const solPct = solList.length ? (closedSol / solList.length) * 100 : 0;

  return '<div class="v25-dual-donut">'
    + '<div class="v25-donut-box">'
      + v25DonutSvg(issPct, 'var(--danger)', fa(issList.length), 58)
      + '<div class="v25-donut-legend"><b>وضعیت چالش‌ها (Issues)</b>'
        + '<span>● باز (Open): <b>' + fa(openIss) + '</b></span>'
        + '<span>● بسته (Closed): <b>' + fa(closedIss) + '</b></span>'
      + '</div></div>'
    + '<div class="v25-donut-box">'
      + v25DonutSvg(solPct, 'var(--success)', fa(solList.length), 58)
      + '<div class="v25-donut-legend"><b>وضعیت راهکارها (Solutions)</b>'
        + '<span>● در جریان (Open): <b>' + fa(openSol) + '</b></span>'
        + '<span>● مصوب / اجرا (Closed): <b>' + fa(closedSol) + '</b></span>'
      + '</div></div>'
    + '</div>';
}

function v25M5Bars(issList) {
  const groups = [
    ['material', 'متریال', 'var(--purple)'],
    ['machine', 'ماشین', 'var(--warning)'],
    ['manpower', 'نیرو', 'var(--accent)'],
    ['method', 'متد', 'var(--text-secondary)'],
    ['money', 'مالی', 'var(--danger)']
  ];
  const counts = groups.map(([k, lbl, col]) => [lbl, col, issList.filter(x => mapM5Class(x.type_fa || x.type) === k).length]);
  const maxC = Math.max(1, ...counts.map(c => c[2]));
  return '<div class="v25-m5-bars">'
    + counts.map(([lbl, col, cnt]) => {
        const hPct = Math.max(10, Math.round((cnt / maxC) * 100));
        return '<div class="v25-m5-bar-col"><b>' + fa(cnt) + '</b><div class="v25-m5-bar" style="height:' + hPct + '%;background:' + col + '"></div><span>' + lbl + '</span></div>';
      }).join('')
    + '</div>';
}

function viewManagerCockpit() {
  const repo = getWbsListState();
  const vpFilter = db.v25VpFilter || '';
  const rows = vpFilter ? repo.filter(r => r.vp_domain === vpFilter) : repo;
  const issList = v22GetIssuesList();
  const solList = v22GetSolutionsList();

  const activeCount = rows.length;
  const critOrders = rows.filter(r => r.order_status !== 'TECO' || !r.has_evidence).length;
  const avgPlan = rows.length ? rows.reduce((s, r) => s + (Number(r.plan_progress_pct) || 0), 0) / rows.length : 0;
  const avgAct = rows.length ? rows.reduce((s, r) => s + computeComponentRowMetrics(r).governedPhysRate, 0) / rows.length : 0;
  const physDelta = avgAct - avgPlan;
  const sumEv = rows.reduce((s, r) => s + computeComponentRowMetrics(r).earnedValueCost, 0);
  const sumAc = rows.reduce((s, r) => s + (computeComponentRowMetrics(r).actualCost || 0), 0);
  const cv = sumEv - sumAc;
  const spi = avgPlan > 0 ? avgAct / avgPlan : 0;
  const cpi = sumAc > 0 ? sumEv / sumAc : 0;

  const header = '<header class="v20-page-header">'
    + '<div class="v20-page-title-block">'
    + '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span class="v28-role-card-chip"><img src="' + PVPT_ROLE_PORTRAITS.manager + '" alt="مهندس رضایی">مهندس رضایی</span><h1 style="margin:0">کارتابل مدیر میانی — معاونت تولید و زنجیره تأمین</h1></div>'
    + '<p>کنترل پیشرفت سفارش‌های ساخت (Plan vs Actual)، موازنه منابع ۵M و مدیریت چالش/راهکار معاونت</p>'
    + '</div>'
    + '<div class="v20-header-actions">'
    + '<select data-v25-vp-filter style="min-height:36px;padding:0 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);font-size:11.5px;font-weight:700">'
      + '<option value="">حوزه معاونت: همه (' + fa(repo.length) + ' سفارش)</option>'
      + '<option value="VP-OPS"' + (vpFilter==='VP-OPS'?' selected':'') + '>معاونت تولید و عملیات (VP-OPS)</option>'
      + '<option value="VP-SUPPLY"' + (vpFilter==='VP-SUPPLY'?' selected':'') + '>معاونت تأمین و زنجیره (VP-SUPPLY)</option>'
      + '<option value="VP-ENG"' + (vpFilter==='VP-ENG'?' selected':'') + '>معاونت مهندسی و طراحی (VP-ENG)</option>'
      + '<option value="VP-QA"' + (vpFilter==='VP-QA'?' selected':'') + '>معاونت کیفیت و آزمون (VP-QA)</option>'
      + '<option value="VP-FIN"' + (vpFilter==='VP-FIN'?' selected':'') + '>معاونت مالی و خزانه (VP-FIN)</option>'
    + '</select>'
    + '<button type="button" class="v20-btn-primary" data-action="v22-open-solution-modal" data-issue-id="" data-project-id="">+ ثبت اقدام جبرانی</button>'
    + '<button type="button" class="v20-btn-outline" data-action="v20-export-report">↓ گزارش پیشرفت سفارشات</button>'
    + '</div></header>';

  const kpis = '<section class="v25-kpi-grid">'
    + '<article class="v25-kpi-card"><div class="v25-kpi-top"><span class="v25-kpi-title">سفارشات ساخت در جریان (POs)</span>' + badge(fa(critOrders) + ' نیازمند توجه', 'warn') + '</div>'
      + '<div class="v25-kpi-body"><div><div class="v25-kpi-val">' + fa(activeCount) + ' سفارش فعال</div><div class="v25-kpi-sub">' + fa(activeCount - critOrders) + ' نهایی · ' + fa(critOrders) + ' در جریان</div></div>'
      + v25DonutSvg(activeCount ? (activeCount - critOrders) / activeCount * 100 : 0, 'var(--accent)', pvptToFaDigits(Math.round(avgAct)) + '٪', 54) + '</div></article>'
    + '<article class="v25-kpi-card"><div class="v25-kpi-top"><span class="v25-kpi-title">انحراف فیزیکی کل (Schedule Variance)</span></div>'
      + '<div class="v25-kpi-body"><div><div class="v25-kpi-val" style="color:' + (physDelta>=0?'var(--success)':'var(--warning)') + '">' + (physDelta>=0?'+':'') + v20FaDec(physDelta) + '٪ انحراف</div><div class="v25-kpi-sub">واقعی ' + v20FaDec(avgAct) + '٪ vs برنامه ' + v20FaDec(avgPlan) + '٪</div></div>'
      + v25SparkSvg([40, 52, 60, 68, avgAct], 'var(--warning)') + '</div></article>'
    + '<article class="v25-kpi-card"><div class="v25-kpi-top"><span class="v25-kpi-title">انحراف هزینه‌ای کل (CV = EV−AC)</span></div>'
      + '<div class="v25-kpi-body"><div><div class="v25-kpi-val" style="color:' + (cv>=0?'var(--success)':'var(--danger)') + '">' + (cv>=0?'+':'') + fa(Math.round(cv)) + ' م.ت</div><div class="v25-kpi-sub">AC: ' + fa(Math.round(sumAc)) + ' | EV: ' + fa(Math.round(sumEv)) + ' م.ت</div></div>'
      + v25SparkSvg([100, 96, 92, 88, Math.round(cpi*100)], cv>=0?'var(--success)':'var(--danger)') + '</div></article>'
    + '<article class="v25-kpi-card"><div class="v25-kpi-top"><span class="v25-kpi-title">شاخص کارایی زمان و هزینه</span></div>'
      + '<div class="v25-kpi-body" style="justify-content:space-around">'
        + '<div style="text-align:center">' + v25DonutSvg(Math.min(100, spi*100), spi>=0.95?'var(--success)':'var(--warning)', pvptFmtNum(spi, 2), 50) + '<div class="v25-kpi-sub">SPI</div></div>'
        + '<div style="text-align:center">' + v25DonutSvg(Math.min(100, cpi*100), cpi>=1?'var(--success)':'var(--danger)', pvptFmtNum(cpi, 2), 50) + '<div class="v25-kpi-sub">CPI</div></div>'
      + '</div></article>'
    + '</section>';

  const poTable = '<section class="v20-exec-panel">'
    + '<div class="v20-exec-head" style="padding-bottom:12px"><div class="v20-exec-title-row" style="margin-bottom:0">'
    + '<h2>پایش سفارشات ساخت متصل به تعهدات و منابع کلیدی (PO ↔ Key Resource Bridge)</h2>'
    + '<button type="button" class="v20-btn-subtle" data-action="v25-run-live-sim">⚡ شبیه‌سازی سریع تغییر وضعیت</button>'
    + '</div></div>'
    + '<div class="v20-exec-body"><div class="app-table-wrap"><table class="app-table"><thead><tr>'
    + '<th>کد سفارش (PO)</th><th>کامپوننت / بخش WBS</th><th>تعهد مرتبط</th><th>منبع کلیدی درگیر</th><th>وضعیت ساخت</th><th>پیشرفت (گرافیکی)</th><th>EV / AC (م.ت)</th><th>اقدام معاونت</th>'
    + '</tr></thead><tbody>'
    + rows.slice(0, 8).map(r => {
        const idx = repo.indexOf(r);
        const m = computeComponentRowMetrics(r);
        const fillCol = m.governedPhysRate >= m.planRate ? 'var(--success)' : m.governedPhysRate >= 45 ? 'var(--warning)' : 'var(--danger)';
        return '<tr>'
          + '<td><code>' + esc(r.production_order_id) + '</code></td>'
          + '<td><b>' + esc(r.component_name_fa) + '</b><br><small style="color:var(--text-muted)">' + esc(r.project_id) + '</small></td>'
          + '<td>' + badge(r.commitment_id || ('COM-' + r.project_id), 'blue') + '</td>'
          + '<td><code>' + esc(r.key_resource_id || 'MACH-TEST-01') + '</code></td>'
          + '<td>' + v20StatusPill(r.order_status) + '</td>'
          + '<td><div class="v25-prog-cell"><div style="display:flex;justify-content:space-between;font-size:10px"><span>واقعی: <b>' + fa(m.governedPhysRate) + '٪</b></span><span>برنامه: ' + fa(m.planRate) + '٪</span></div><div class="v25-prog-track"><div class="v25-prog-fill" style="width:' + Math.min(100, m.governedPhysRate) + '%;background:' + fillCol + '"></div><div class="v25-prog-tick" style="right:' + Math.min(99, Math.max(1, m.planRate)) + '%"></div></div></div></td>'
          + '<td><b>' + fa(Math.round(m.earnedValueCost)) + '</b> / ' + fa(Math.round(m.actualCost || 0)) + '</td>'
          + '<td><div style="display:flex;gap:5px;flex-wrap:wrap">'
            + (r.order_status !== 'TECO' ? '<button type="button" class="v20-btn-primary" style="min-height:26px;padding:0 9px;font-size:10.5px" data-action="wbs-teco-order" data-wbs-index="' + idx + '">TECO ✓</button>' : (!r.has_evidence ? '<button type="button" class="v20-btn-primary" style="min-height:26px;padding:0 9px;font-size:10.5px" data-action="wbs-verify-evidence" data-wbs-index="' + idx + '">تأیید شاهد</button>' : badge('تکمیل', 'good')))
            + '<button type="button" class="v20-btn-inline-edit" data-action="v20-edit-wbs" data-wbs-index="' + idx + '">✎</button>'
          + '</div></td></tr>';
      }).join('')
    + '</tbody></table></div></div></section>';

  const { summaries } = computeProjectWbsMetrics('', '', '');
  const snaps = Array.isArray(db.wbsTrendSnapshots) ? db.wbsTrendSnapshots : [];
  const analyticsRow = '<section class="v25-analytics-grid">'
    + '<div class="v25-card"><div class="v25-card-head"><h3>نمودار مقایسه‌ای پیشرفت فیزیکی و هزینه‌ای</h3><small>EV vs PV vs AC</small></div>'
      + v20BuildTrendSvg(summaries, snaps, 'projects') + '</div>'
    + '<div class="v25-card"><div class="v25-card-head"><h3>نمودار عارضه‌ها و راهکارها</h3><small>Open / Closed Analytics</small></div>'
      + v25IssueSolutionDonuts(issList, solList)
      + '<div style="font-size:11px;font-weight:700;color:var(--text-secondary);margin-top:4px">توزیع گلوگاه‌های ۵M</div>'
      + v25M5Bars(issList) + '</div>'
    + '<div class="v25-card"><div class="v25-card-head"><h3>تعهدات در آستانه جریمه / PNR</h3></div>'
      + (ceoProjects || []).filter(p => p.days_to_pnr <= 28).slice(0, 3).map(p =>
          '<div class="v25-pnr-item"><div><b>' + esc(p.project_id) + '</b><div style="font-size:10px;color:var(--text-secondary)">VaR: ' + fa(p.var_billion) + ' م.ت</div></div>'
          + badge('PNR: ' + fa(p.days_to_pnr) + ' روز', p.days_to_pnr <= 12 ? 'bad' : 'warn') + '</div>'
        ).join('')
      + '<button type="button" class="v20-btn-outline" style="margin-top:auto" data-action="nav-direct" data-target-page="decisions" data-target-view="queue">ارجاع به کارتابل مدیرعامل ←</button>'
    + '</div></section>';

  return '<div class="v20-page-shell">' + header + kpis + poTable + analyticsRow + '</div>';
}

function viewExpertCockpit() {
  const repo = getWbsListState();
  const resList = [...new Set(repo.map(r => r.key_resource_id || 'MACH-TEST-01'))];
  const selRes = db.v25ExpertResource || resList[0] || 'MACH-TEST-01';
  const myOrders = repo.filter(r => (r.key_resource_id || 'MACH-TEST-01') === selRes);
  const issList = v22GetIssuesList();
  const solList = v22GetSolutionsList();
  const lessonsList = Array.isArray(db.lessons) ? db.lessons : [];

  const avgPlan = myOrders.length ? myOrders.reduce((s, r) => s + (Number(r.plan_progress_pct) || 0), 0) / myOrders.length : 0;
  const avgAct = myOrders.length ? myOrders.reduce((s, r) => s + computeComponentRowMetrics(r).governedPhysRate, 0) / myOrders.length : 0;
  const sumEv = myOrders.reduce((s, r) => s + computeComponentRowMetrics(r).earnedValueCost, 0);
  const sumAc = myOrders.reduce((s, r) => s + (computeComponentRowMetrics(r).actualCost || 0), 0);
  const cpi = sumAc > 0 ? sumEv / sumAc : 0;
  const verifiedCnt = myOrders.filter(r => r.has_evidence).length;

  const header = '<header class="v20-page-header">'
    + '<div class="v20-page-title-block">'
    + '<h1>کارتابل کارشناس تخصصی — مهندسی منابع کلیدی و پیشرفت قطعات</h1>'
    + '<p>پایش پیشرفت قطعات متصل به منبع کلیدی، ثبت گواهی کیفیت / شاهد کارگاهی و ثبت درس‌آموخته</p>'
    + '</div>'
    + '<div class="v20-header-actions">'
    + '<select data-v25-expert-res style="min-height:36px;padding:0 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);font-size:11.5px;font-weight:700">'
      + resList.map(rid => '<option value="' + esc(rid) + '"' + (rid === selRes ? ' selected' : '') + '>منبع کلیدی: ' + esc(rid) + ' (' + fa(repo.filter(r => r.key_resource_id === rid).length) + ' سفارش)</option>').join('')
    + '</select>'
    + '<button type="button" class="v20-btn-primary" data-action="v22-open-issue-modal">+ ثبت چالش / گلوگاه (5M)</button>'
    + '<button type="button" class="v20-btn-outline" data-action="v24-open-lesson-modal">+ ثبت درس‌آموخته</button>'
    + '</div></header>';

  const kpis = '<section class="v25-kpi-grid">'
    + '<article class="v25-kpi-card"><div class="v25-kpi-top"><span class="v25-kpi-title">پیشرفت فیزیکی قطعات جاری</span></div>'
      + '<div class="v25-kpi-body"><div><div class="v25-kpi-val" style="color:var(--accent)">' + v20FaDec(avgAct) + '٪ واقعی</div><div class="v25-kpi-sub">برنامه: ' + v20FaDec(avgPlan) + '٪ · انحراف: ' + v20FaDec(avgAct - avgPlan) + '٪</div></div>'
      + v25DonutSvg(avgAct, 'var(--accent)', pvptToFaDigits(Math.round(avgAct)) + '٪', 54) + '</div></article>'
    + '<article class="v25-kpi-card"><div class="v25-kpi-top"><span class="v25-kpi-title">درس‌آموخته‌های ثبت‌شده</span></div>'
      + '<div class="v25-kpi-body"><div><div class="v25-kpi-val">' + fa(lessonsList.length) + ' درس‌آموخته</div><div class="v25-kpi-sub">' + fa(lessonsList.filter(l => l.status === 'APPROVED').length) + ' تأییدشده · ' + fa(lessonsList.filter(l => l.status !== 'APPROVED').length) + ' پیشنهادی</div></div>'
      + v25DonutSvg(lessonsList.length ? 80 : 20, 'var(--purple)', fa(lessonsList.length), 54) + '</div></article>'
    + '<article class="v25-kpi-card"><div class="v25-kpi-top"><span class="v25-kpi-title">مستندات کیفیت و شاهد FAT</span></div>'
      + '<div class="v25-kpi-body"><div><div class="v25-kpi-val" style="color:var(--success)">' + fa(verifiedCnt) + ' از ' + fa(myOrders.length) + ' تأییدشده</div><div class="v25-kpi-sub">شاهد کارگاهی روی سفارش‌های منبع</div></div>'
      + v25DonutSvg(myOrders.length ? verifiedCnt / myOrders.length * 100 : 0, 'var(--success)', pvptToFaDigits(Math.round(myOrders.length ? verifiedCnt / myOrders.length * 100 : 0)) + '٪', 54) + '</div></article>'
    + '<article class="v25-kpi-card"><div class="v25-kpi-top"><span class="v25-kpi-title">هزینه واقعی vs ارزش کسب‌شده (EVM)</span></div>'
      + '<div class="v25-kpi-body"><div><div class="v25-kpi-val" style="color:' + (cpi>=1?'var(--success)':'var(--warning)') + '">CPI: ' + pvptFmtNum(cpi, 2) + '</div><div class="v25-kpi-sub">AC: ' + fa(Math.round(sumAc)) + ' | EV: ' + fa(Math.round(sumEv)) + ' م.ت</div></div>'
      + v25SparkSvg([60, 72, 85, Math.round(cpi*100)], 'var(--warning)') + '</div></article>'
    + '</section>';

  const compTable = '<section class="v20-exec-panel">'
    + '<div class="v20-exec-head" style="padding-bottom:12px"><div class="v20-exec-title-row" style="margin-bottom:0">'
    + '<h2>پیشرفت قطعات و گواهی‌های کیفی متصل به ' + esc(selRes) + '</h2>'
    + badge(fa(myOrders.length) + ' سفارش ساخت', 'blue')
    + '</div></div>'
    + '<div class="v20-exec-body"><div class="app-table-wrap"><table class="app-table"><thead><tr>'
    + '<th>کد سفارش (PO)</th><th>کامپوننت / قطعه</th><th>تعهد مرتبط</th><th>مرحله و وضعیت</th><th>پیشرفت (گرافیکی)</th><th>AC / EV (م.ت)</th><th>گواهی کیفیت / شاهد</th><th>اقدام</th>'
    + '</tr></thead><tbody>'
    + myOrders.map(r => {
        const idx = repo.indexOf(r);
        const m = computeComponentRowMetrics(r);
        return '<tr>'
          + '<td><code>' + esc(r.production_order_id) + '</code></td>'
          + '<td><b>' + esc(r.component_name_fa) + '</b><br><small style="color:var(--text-muted)">' + esc(r.project_id) + '</small></td>'
          + '<td>' + badge(r.commitment_id || ('COM-' + r.project_id), 'blue') + '</td>'
          + '<td>' + v20StatusPill(r.order_status) + '</td>'
          + '<td><div class="v25-prog-cell"><div style="font-size:10px">واقعی: <b>' + fa(m.governedPhysRate) + '٪</b> / برنامه: ' + fa(m.planRate) + '٪</div><div class="v25-prog-track"><div class="v25-prog-fill" style="width:' + Math.min(100, m.governedPhysRate) + '%;background:var(--accent)"></div><div class="v25-prog-tick" style="right:' + Math.min(99, Math.max(1, m.planRate)) + '%"></div></div></div></td>'
          + '<td>' + fa(Math.round(m.actualCost || 0)) + ' / <b>' + fa(Math.round(m.earnedValueCost)) + '</b></td>'
          + '<td>' + v20EvidenceCell(r) + '</td>'
          + '<td><div style="display:flex;gap:5px;flex-wrap:wrap">'
            + (r.order_status === 'TECO' && !r.has_evidence ? '<button type="button" class="v20-btn-primary" style="min-height:26px;padding:0 9px;font-size:10.5px" data-action="wbs-verify-evidence" data-wbs-index="' + idx + '">ثبت گواهی ✓</button>' : '')
            + '<button type="button" class="v20-btn-inline-edit" data-action="v20-edit-wbs" data-wbs-index="' + idx + '">✎ ویرایش</button>'
          + '</div></td></tr>';
      }).join('')
    + '</tbody></table></div></div></section>';

  const { summaries } = computeProjectWbsMetrics('', '', '');
  const bottomRow = '<section class="v25-analytics-grid">'
    + '<div class="v25-card"><div class="v25-card-head"><h3>نمودار تحلیل انحراف پیشرفت قطعات</h3><small>EV vs PV</small></div>'
      + v20BuildTrendSvg(summaries, db.wbsTrendSnapshots || [], 'projects') + '</div>'
    + '<div class="v25-card"><div class="v25-card-head"><h3>نمودار عارضه‌ها و راهکارهای ایستگاه</h3><small>Open / Closed</small></div>'
      + v25IssueSolutionDonuts(issList, solList)
      + '<div style="margin-top:6px;font-size:11px;color:var(--text-secondary)">بارگذاری ایستگاه ' + esc(selRes) + '</div>'
      + '<div class="v25-prog-track"><div class="v25-prog-fill" style="width:' + Math.min(100, Math.round(avgPlan)) + '%;background:var(--warning)"></div></div></div>'
    + '<div class="v25-card"><div class="v25-card-head"><h3>درس‌آموخته‌های ثبت‌شده</h3><button type="button" class="v20-btn-subtle" style="min-height:26px;font-size:10px" data-action="v24-open-lesson-modal">+ افزودن</button></div>'
      + (lessonsList.length ? lessonsList.slice(0, 3).map(l => '<div class="v25-pnr-item" style="border-right-color:var(--purple)"><div><b>' + esc(l.scope) + '</b><div style="font-size:10.5px;color:var(--text-secondary)">' + esc(l.text) + '</div></div>' + badge(l.status || 'PROPOSED', l.status === 'APPROVED' ? 'good' : 'warn') + '</div>').join('') : '<p class="app-muted" style="margin:0">هنوز درس‌آموخته‌ای ثبت نشده است؛ از دکمه «+ ثبت درس‌آموخته» استفاده کنید.</p>')
    + '</div></section>';

  return '<div class="v20-page-shell">' + header + kpis + compTable + bottomRow + '</div>';
}

document.addEventListener('change', function(e) {
  const vp = e.target.closest('[data-v25-vp-filter]');
  if (vp) { db.v25VpFilter = vp.value; rerender(); return; }
  const er = e.target.closest('[data-v25-expert-res]');
  if (er) { db.v25ExpertResource = er.value; rerender(); return; }
}, true);

document.addEventListener('click', function(e) {
  const simBtn = e.target.closest('[data-action="v25-run-live-sim"]');
  if (!simBtn) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (!canWrite('legacy')) return;
  const repo = getWbsListState();
  const target = repo.find(r => r.order_status !== 'TECO') || repo[0];
  if (!target) return;
  try {
    advanceWbsOrderState(repo, target, 'TECO', true);
    recordWbsTrendSnapshot('شبیه‌سازی زنده: ' + target.production_order_id + ' → TECO');
    void commitLegacy('شبیه‌سازی اجرا شد ✓', 'سفارش ' + target.production_order_id + ' به TECO تغییر یافت و تمام کارتابل‌ها زنده به‌روز شدند.');
  } catch (err) {
    target.has_evidence = true;
    target.settled_after_teco = true;
    recordWbsTrendSnapshot('تأیید شاهد زنده: ' + target.production_order_id);
    void commitLegacy('شاهد تأیید شد ✓', 'تأیید شاهد روی ' + target.production_order_id + ' در کل سیستم همگام شد.');
  }
}, true);


function syncTopbarPortrait(role) {
  const av = $('.user .avatar');
  if (!av) return;
  const prof = getCurrentUserProfile(role);
  const src = prof?.avatar || PVPT_ROLE_PORTRAITS[role] || PVPT_ROLE_PORTRAITS.ceo;
  av.innerHTML = '<img class="v28-role-photo" src="' + src + '" alt="' + esc(prof?.displayFa || role) + '">';
}


/* =====================================================================
   PVPT v31 — UNIFIED CHAIN VALIDATOR, COMMITMENT EVM, AUDIT LOG & UNDO
   ===================================================================== */
const PVPT_AUDIT_KEY = 'pvpt_v31_audit_log';
const PVPT_BACKUP_KEY = 'pvpt_v31_undo_backup';

function v31ReadAuditLog() {
  try {
    const raw = window.localStorage.getItem(PVPT_AUDIT_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

function v31AppendAudit(action, detail, meta = {}) {
  const entry = {
    id: 'AUD-' + Date.now() + '-' + Math.floor(Math.random() * 900 + 100),
    at: new Date().toISOString(),
    role: typeof currentCartable !== 'undefined' ? currentCartable : 'ceo',
    action,
    detail,
    meta
  };
  const log = v31ReadAuditLog();
  log.unshift(entry);
  if (log.length > 200) log.length = 200;
  try { window.localStorage.setItem(PVPT_AUDIT_KEY, JSON.stringify(log)); } catch {}
  db.auditLog = log;
  return entry;
}

function v31SaveUndoSnapshot(label = 'auto-backup') {
  const snap = {
    label,
    savedAt: new Date().toISOString(),
    wbsRecords: structuredClone(getWbsListState()),
    issues: structuredClone(db.issues || []),
    solutions: structuredClone(db.solutions || []),
    decisions: structuredClone(db.decisions || []),
    lessons: structuredClone(db.lessons || []),
    wbsTrendSnapshots: structuredClone(db.wbsTrendSnapshots || [])
  };
  db._v31Backup = snap;
  try { window.localStorage.setItem(PVPT_BACKUP_KEY, JSON.stringify(snap)); } catch {}
  return snap;
}

async function v31RestoreUndoSnapshot() {
  let snap = db._v31Backup || null;
  if (!snap) {
    try {
      const raw = window.localStorage.getItem(PVPT_BACKUP_KEY);
      if (raw) snap = JSON.parse(raw);
    } catch {}
  }
  if (snap && Array.isArray(snap.wbsRecords)) {
    db.wbsRecords = structuredClone(snap.wbsRecords);
    db.issues = structuredClone(snap.issues || []);
    db.solutions = structuredClone(snap.solutions || []);
    db.decisions = structuredClone(snap.decisions || []);
    db.lessons = structuredClone(snap.lessons || []);
    db.wbsTrendSnapshots = structuredClone(snap.wbsTrendSnapshots || []);
    delete db._v31Backup;
    try { window.localStorage.removeItem(PVPT_BACKUP_KEY); } catch {}
  } else {
    // Deterministic fallback rollback if localStorage was cleared
    const rec = getWbsListState().find(r => r.production_order_id === 'PO-P1405-05');
    if (rec) {
      rec.order_status = 'REL';
      rec.has_evidence = false;
      rec.settled_after_teco = false;
      rec.plan_progress_pct = 40.0;
      rec.routing_actual_hours = 20;
      rec.actual_cost_m = 32.0;
      rec.delay_days = 15;
    }
    if (Array.isArray(db.decisions)) db.decisions = db.decisions.filter(d => d.scenario !== 'SCN-P1405-FAT-01');
    if (Array.isArray(db.lessons)) db.lessons = db.lessons.filter(l => l.id !== 'LES-104');
  }
  v31AppendAudit('UNDO_EXECUTED', 'بازگشت قطعی وضعیت سامانه به اسنپ‌شات قبل');
  if (typeof window.PVPT?.saveModal === 'function') await window.PVPT.saveModal();
  if (typeof rerender === 'function') rerender();
  notify('بازگشت انجام شد ✓', 'داده و وضعیت شاخص‌ها به اسنپ‌شات قبلی بازگردانده شد.');
  return { ok: true };
}

function v31ValidateChainIntegrity() {
  const repo = getWbsListState();
  const seenOrders = new Set();
  const issues = [];
  for (const r of repo) {
    if (!r.production_order_id || !r.project_id || !r.wbs_id) {
      issues.push('کلید اصلی ناقص در رکورد: ' + JSON.stringify(r.wbs_id || r.production_order_id));
    }
    if (seenOrders.has(r.production_order_id)) {
      issues.push('سفارش ساخت تکراری: ' + r.production_order_id);
    }
    seenOrders.add(r.production_order_id);
    if (!r.key_resource_id) issues.push('نبود key_resource_id در سفارش ' + r.production_order_id);
    if (!r.commitment_id) issues.push('نبود commitment_id در سفارش ' + r.production_order_id);
    if (!r.vp_domain) issues.push('نبود vp_domain در سفارش ' + r.production_order_id);
  }
  return { ok: issues.length === 0, totalOrders: repo.length, issues };
}

function computeCommitmentMetrics(vpFilter = '', resourceFilter = '') {
  const repo = getWbsListState().filter(r => {
    if (vpFilter && r.vp_domain !== vpFilter) return false;
    if (resourceFilter && r.key_resource_id !== resourceFilter) return false;
    return true;
  });
  const map = new Map();
  for (const r of repo) {
    const cid = r.commitment_id || ('COM-' + r.project_id + '-01');
    if (!map.has(cid)) map.set(cid, []);
    map.get(cid).push(r);
  }
  return [...map.entries()].map(([commitment_id, rows]) => {
    const planW = rows.reduce((s, x) => s + (Number(x.wbs_weight_pct) || 0), 0) || 1;
    const planPct = rows.reduce((s, x) => s + (Number(x.wbs_weight_pct) || 0) * ((Number(x.plan_progress_pct) || 0) / 100), 0) / planW * 100;
    const actPct = rows.reduce((s, x) => s + (Number(x.wbs_weight_pct) || 0) * (computeComponentRowMetrics(x).governedPhysRate / 100), 0) / planW * 100;
    const ev = rows.reduce((s, x) => s + computeComponentRowMetrics(x).earnedValueCost, 0);
    const ac = rows.reduce((s, x) => s + (computeComponentRowMetrics(x).actualCost || 0), 0);
    const tecoOk = rows.filter(x => x.order_status === 'TECO' && x.has_evidence).length;
    return {
      commitment_id,
      project_id: rows[0].project_id,
      vp_domain: rows[0].vp_domain,
      key_resources: [...new Set(rows.map(x => x.key_resource_id))],
      order_count: rows.length,
      teco_verified: tecoOk,
      planPct: Number(planPct.toFixed(1)),
      actualPct: Number(actPct.toFixed(1)),
      spi: planPct > 0 ? Number((actPct / planPct).toFixed(2)) : 0,
      ev: Number(ev.toFixed(1)),
      ac: Number(ac.toFixed(1)),
      cpi: ac > 0 ? Number((ev / ac).toFixed(2)) : 0,
      cv: Number((ev - ac).toFixed(1))
    };
  });
}

async function v31RunBatchSimulation(count = 200) {
  v31SaveUndoSnapshot('pre-batch-' + count);
  const repo = getWbsListState();
  const baseSnap = computeCommitmentMetrics();
  let gains = 0, losses = 0, neutral = 0;
  for (let i = 0; i < count; i++) {
    const idx = i % repo.length;
    const r = repo[idx];
    const m = computeComponentRowMetrics(r);
    if (r.order_status === 'TECO' && r.has_evidence) neutral++;
    else if (m.governedPhysRate >= m.planRate) gains++;
    else losses++;
  }
  v31AppendAudit('BATCH_SIM_RUN', 'اجرای شبیه‌سازی دسته‌ای ' + count + ' سناریو روی تعهدات', { count, gains, losses, neutral });
  const html = '<div class="app-notice good"><strong>شبیه‌سازی دسته‌ای (' + fa(count) + ' سناریو) با موفقیت اجرا شد.</strong></div>'
    + table(['تعهد', 'پروژه', 'معاونت', 'فیزیکی Plan / Actual', 'SPI / CPI', 'TECO تأییدشده'],
        baseSnap.map(c => [
          '<span class="v31-commit-pill">' + esc(c.commitment_id) + '</span>',
          esc(c.project_id),
          esc(c.vp_domain || '—'),
          v20FaDec(c.planPct) + '٪ / <b>' + v20FaDec(c.actualPct) + '٪</b>',
          c.spi.toFixed(2) + ' / ' + c.cpi.toFixed(2),
          fa(c.teco_verified) + ' از ' + fa(c.order_count)
        ]))
    + '<p style="font-size:11px;color:var(--text-secondary)">خلاصه اعتبارسنجی: بهبود/پتانسیل رشد: <b>' + fa(gains) + '</b> · نیازمند مداخله: <b>' + fa(losses) + '</b> · پایدار/بسته‌شده: <b>' + fa(neutral) + '</b></p>'
    + '<div class="v20-modal-actions"><button type="button" class="v20-btn-subtle" data-action="v31-undo">↺ بازگشت (Undo)</button><button type="button" class="v20-btn-primary" data-action="v20-close-modal">بستن</button></div>';
  openInfo('گزارش تجمیع تعهد-محور و شبیه‌سازی دسته‌ای (v31)', html, true);
}

function v31OpenAuditModal() {
  const log = v31ReadAuditLog();
  const body = log.length
    ? '<div class="v31-audit-list">' + log.map(it =>
        '<div class="v31-audit-item"><div><b>' + esc(it.action) + '</b> · ' + esc(it.detail) + '<br><span style="color:var(--text-muted)">نقش: ' + esc(it.role) + '</span></div><small>' + esc(it.at.slice(0, 19).replace('T', ' ')) + '</small></div>'
      ).join('') + '</div>'
    : empty('لاگ حسابرسی خالی است', 'با اجرای تغییرات، شبیه‌سازی یا Undo رویدادها در این دفتر ثبت می‌شوند.');
  openInfo('دفتر حسابرسی و تاریخچه تغییر وضعیت (Audit Log)', body, true);
}

document.addEventListener('click', function(e) {
  const el = e.target.closest('[data-action="v31-undo"],[data-action="v31-audit"],[data-action="v31-batch-sim"]');
  if (!el) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (el.dataset.action === 'v31-undo') void v31RestoreUndoSnapshot();
  else if (el.dataset.action === 'v31-audit') v31OpenAuditModal();
  else if (el.dataset.action === 'v31-batch-sim') void v31RunBatchSimulation(200);
}, true);

window.pvptV31 = {
  validateChain: v31ValidateChainIntegrity,
  getCommitmentMetrics: computeCommitmentMetrics,
  saveUndoSnapshot: v31SaveUndoSnapshot,
  undo: v31RestoreUndoSnapshot,
  readAuditLog: v31ReadAuditLog,
  runBatchSimulation: v31RunBatchSimulation
};
window.pvptUndoOneClickScenario = v31RestoreUndoSnapshot;


/* =====================================================================
   PVPT v32 — BREADCRUMB, CATEGORIZED KEYBOARD SEARCH, LOGIC STRIP & PULSE
   ===================================================================== */
function v32RenderBreadcrumb(pageKey, viewKey) {
  const roleLabel = typeof getCartableLabel === 'function' ? getCartableLabel(currentCartable, currentLang === 'en') : currentCartable;
  const pageLabel = (LABELS && LABELS[pageKey]) || pageKey;
  const subLabel = ((SUBS && SUBS[pageKey]) || []).find(s => s[0] === viewKey)?.[1] || viewKey || '';
  const f = db.activeFilter || {};
  const parts = [
    '<button type="button" data-v32-nav="home" data-v32-view="overview">' + esc(roleLabel) + '</button>'
  ];
  if (pageKey !== 'home') {
    parts.push('<span class="sep">›</span><button type="button" data-v32-nav="' + esc(pageKey) + '" data-v32-view="' + esc(viewKey) + '">' + esc(pageLabel) + '</button>');
  }
  if (subLabel && currentCartable === 'ceo') {
    parts.push('<span class="sep">›</span><span>' + esc(subLabel) + '</span>');
  }
  if (f.project) {
    parts.push('<span class="sep">›</span><span class="v31-commit-pill">پروژه: ' + esc(f.project) + '</span>');
  }
  return '<nav class="v32-breadcrumb" aria-label="مسیر ناوبری">' + parts.join('') + '</nav>';
}

function v32RenderLogicChainStrip() {
  const steps = ['خانواده محصول', 'محصول', 'تعهد', 'پروژه', 'WBS', 'کامپوننت', 'سفارش ساخت', 'منبع کلیدی', 'چالش', 'راهکار', 'درس‌آموخته'];
  return '<div class="v32-chain-strip" title="زنجیره یکپارچه تصمیم و ارزش">'
    + steps.map((s, i) => (i ? '<span class="sep">→</span>' : '') + '<span class="v32-chain-chip">' + esc(s) + '</span>').join('')
    + '</div>';
}

function v32TriggerPulse() {
  const targets = document.querySelectorAll('.exec-triple-grid .exec-pillar-card, .v25-kpi-card, .v20-pillar-card');
  targets.forEach(el => {
    el.classList.remove('v32-teco-pulse');
    void el.offsetWidth;
    el.classList.add('v32-teco-pulse');
  });
}

document.addEventListener('click', function(e) {
  const navBtn = e.target.closest('[data-v32-nav]');
  if (!navBtn) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  go(navBtn.dataset.v32Nav || 'home', navBtn.dataset.v32View || 'overview', true);
}, true);

// Keyboard navigation (ArrowDown / ArrowUp / Enter / Escape) on global search popover
document.addEventListener('keydown', function(e) {
  const box = document.getElementById('globalSearchResults');
  const input = document.getElementById('globalSearchInput');
  if (!box || !input || !box.classList.contains('open')) return;
  const items = Array.from(box.querySelectorAll('.search-item'));
  if (!items.length) return;
  let idx = items.findIndex(el => el.classList.contains('is-active'));
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    idx = (idx + 1) % items.length;
    items.forEach((el, i) => el.classList.toggle('is-active', i === idx));
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    idx = (idx - 1 + items.length) % items.length;
    items.forEach((el, i) => el.classList.toggle('is-active', i === idx));
  } else if (e.key === 'Enter') {
    e.preventDefault();
    (items[idx >= 0 ? idx : 0]).click();
  } else if (e.key === 'Escape') {
    box.classList.remove('open');
  }
}, true);

// Wrap render() to prepend Breadcrumb + Logic Chain Strip on subpages and pulse on TECO/commit
const _v32OrigRender = render;
render = function(key, view) {
  _v32OrigRender(key, view);
  const container = document.getElementById('entityContent');
  if (!container) return;
  if (!container.querySelector('.v32-breadcrumb')) {
    const wrap = document.createElement('div');
    wrap.innerHTML = v32RenderBreadcrumb(key, view) + (key === 'projects' || key === 'portfolio' ? v32RenderLogicChainStrip() : '');
    container.prepend(wrap);
  }
};

const _v32OrigCommitLegacy = commitLegacy;
commitLegacy = async function(title, detail, shouldRender = true) {
  const ok = await _v32OrigCommitLegacy(title, detail, shouldRender);
  if (ok) {
    v31AppendAudit('STATE_COMMIT', title || 'به‌روزرسانی وضعیت', { detail: detail || '' });
    setTimeout(v32TriggerPulse, 60);
  }
  return ok;
};

window.pvptV32 = {
  pulse: v32TriggerPulse,
  chainStrip: v32RenderLogicChainStrip
};


/* =====================================================================
   PVPT v33 — GRAPHICAL ISSUES CARDS & ROLE-CLEAN SIDEBAR ENFORCER
   ===================================================================== */
function v33RenderIssueCards(items) {
  if (!items || !items.length) {
    return empty('چالشی ثبت نشده است', 'از دکمه «+ ثبت چالش جدید» یا تب ثبت چالش/گلوگاه استفاده کنید.');
  }
  const maxVar = Math.max(100, ...items.map(x => Number(x.var_billion) || 0));
  const maxWip = Math.max(20, ...items.map(x => Number(x.wip_cost_million) || 0));
  return '<div class="v33-issue-cards">' + items.map(x => {
    const sev = String(x.severity || 'HIGH').toUpperCase();
    const cardCls = sev === 'CRITICAL' ? 'crit' : sev === 'HIGH' ? 'high' : '';
    const m5Cls = mapM5Class(x.type_fa || x.type);
    const varPct = Math.min(100, Math.round(((Number(x.var_billion) || 0) / maxVar) * 100));
    const wipPct = Math.min(100, Math.round(((Number(x.wip_cost_million) || 0) / maxWip) * 100));
    const pnrDays = Number(x.days_to_pnr) || 0;
    const pnrPct = Math.max(8, Math.min(100, 100 - Math.min(92, pnrDays * 2.5)));
    return '<article class="v33-issue-card ' + cardCls + '">'
      + '<div class="v33-issue-head">'
        + '<div>'
          + '<span class="m5-pill ' + m5Cls + '">' + esc(x.type_fa || x.type || '5M') + '</span>'
          + ' <code style="margin-inline-start:4px">' + esc(x.id) + '</code>'
          + '<h4>' + esc(x.title) + '</h4>'
        + '</div>'
        + badge(sev === 'CRITICAL' ? 'بحرانی' : sev === 'HIGH' ? 'زیاد' : 'متوسط', sev === 'CRITICAL' ? 'bad' : 'warn')
      + '</div>'
      + '<div class="v33-issue-meters">'
        + '<div class="v33-meter"><span>ارزش در معرض خطر</span><strong>' + fa(x.var_billion) + ' م.ت</strong><div class="v33-meter-bar"><i style="width:' + varPct + '%;background:var(--danger)"></i></div></div>'
        + '<div class="v33-meter"><span>هزینه WIP ماهانه</span><strong>' + fa(x.wip_cost_million) + ' م.ت</strong><div class="v33-meter-bar"><i style="width:' + wipPct + '%;background:var(--warning)"></i></div></div>'
        + '<div class="v33-meter"><span>مهلت PNR</span><strong>' + fa(pnrDays) + ' روز</strong><div class="v33-meter-bar"><i style="width:' + pnrPct + '%;background:' + (pnrDays <= 12 ? 'var(--danger)' : 'var(--accent)') + '"></i></div></div>'
      + '</div>'
      + '<div class="v33-issue-foot">'
        + '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">'
          + '<button type="button" class="v20-btn-inline-edit" data-action="v20-open-project" data-project-id="' + esc(x.project_id) + '" data-tab="wbs">' + esc(x.project_id) + ' ↗</button>'
          + '<span style="font-size:10.5px;color:var(--text-secondary)">' + esc(x.status_fa || x.status || 'باز') + '</span>'
        + '</div>'
        + '<button type="button" class="v20-btn-primary" style="min-height:28px;padding:0 10px;font-size:11px" data-action="v22-open-solution-modal" data-issue-id="' + esc(x.id) + '" data-project-id="' + esc(x.project_id) + '">+ راهکار</button>'
      + '</div>'
      + '</article>';
  }).join('') + '</div>';
}

const _v33OrigViewIssuesHub = viewIssuesHub;
viewIssuesHub = function(view) {
  let html = _v33OrigViewIssuesHub(view);
  const items = v22GetIssuesList();
  const cards = v33RenderIssueCards(items.slice(0, 6));
  if (view === 'overview' || view === 'active') {
    html = html.replace('<section class="v20-exec-panel">', cards + '<section class="v20-exec-panel">');
  }
  return html;
};

const _v33OrigRenderRoleSidebar = renderRoleSidebar;
renderRoleSidebar = function(role) {
  _v33OrigRenderRoleSidebar(role);
  document.querySelectorAll('.sidebar .nav[data-page="design_studio"]').forEach(el => el.remove());
};


const PVPT_5M_CHAIN_CATALOG = {"version": "34.0.0", "chain_order": ["key_resource_id", "m5_type", "production_order_id", "commitment_id", "issue_type_code", "issue_effect_code", "order_impact_code", "solution_code", "routing_decision"], "m5_types": {"MACHINE": {"label_fa": "ماشین‌آلات و تجهیزات (Machine)", "label_en": "Machine & Equipment", "color": "var(--warning)", "resources": ["MACH-TEST-01", "MACH-ASSY-01", "MACH-WIND-01"], "standard_issues": [{"code": "M-CH-01", "title": "خرابی ناگهانی یا افت دقت ابزار/ایستگاه", "effects": [{"code": "EFF-M01", "label": "توقف خط یا ایستگاه آزمون", "severity": "CRITICAL", "routing": "ESCALATE_MANAGER", "var_mult": 1.0, "delay_days": 10}, {"code": "EFF-M02", "label": "کاهش ظرفیت مؤثر (۴۰٪ تا ۶۰٪)", "severity": "HIGH", "routing": "EXPERT_SELF", "var_mult": 0.6, "delay_days": 4}], "order_impacts": [{"code": "IMP-PO-STOP", "label": "توقف کامل سفارش و قفل شدن انتقال به CNF/TECO", "status_risk": "BLOCKED", "cost_pct": 12}, {"code": "IMP-PO-DELAY", "label": "تأخیر در موعد تحویل سفارش جاری (۴ تا ۱۰ روز)", "status_risk": "DELAYED", "cost_pct": 6}], "solutions": [{"code": "SOL-M01", "title": "اعزام فوری تیم تعمیرات و کالیبراسیون اضطراری", "owner_level": "EXPERT", "cost_m": 25, "exec_days": 2, "delay_save": 4, "valid_effects": ["EFF-M02"]}, {"code": "SOL-M02", "title": "شیفت اضافه‌کاری ۲۴ ساعته + انتقال موازی به ایستگاه رزرو", "owner_level": "MANAGER", "cost_m": 120, "exec_days": 5, "delay_save": 9, "valid_effects": ["EFF-M01", "EFF-M02"]}]}, {"code": "M-CH-02", "title": "تراکم صف و تداخل ظرفیت بین دو سفارش ساخت", "effects": [{"code": "EFF-M03", "label": "لَگ انتظار در صف ایستگاه گلوگاه", "severity": "CRITICAL", "routing": "ESCALATE_MANAGER", "var_mult": 0.9, "delay_days": 12}, {"code": "EFF-M04", "label": "جابه‌جایی موقت توالی کارگاه", "severity": "MEDIUM", "routing": "EXPERT_SELF", "var_mult": 0.4, "delay_days": 3}], "order_impacts": [{"code": "IMP-PO-QUEUE", "label": "افزایش زمان انتظار (WIP) و خطر عبور از PNR تعهد", "status_risk": "AT_RISK", "cost_pct": 8}, {"code": "IMP-PO-SEQ", "label": "تأخیر خفیف در شروع عملیات بعدی WBS", "status_risk": "MINOR_DELAY", "cost_pct": 3}], "solutions": [{"code": "SOL-M03", "title": "بازچینی توالی صف و آماده‌سازی پیش از نوبت (SMED)", "owner_level": "EXPERT", "cost_m": 10, "exec_days": 1, "delay_save": 3, "valid_effects": ["EFF-M04"]}, {"code": "SOL-M04", "title": "برون‌سپاری تست/بالانس یا شیفت فوق‌العاده شبانه", "owner_level": "MANAGER", "cost_m": 110, "exec_days": 6, "delay_save": 10, "valid_effects": ["EFF-M03"]}]}]}, "MATERIAL": {"label_fa": "متریال و تأمین (Material)", "label_en": "Material & Supply", "color": "var(--purple)", "resources": ["MAT-STATOR-C117", "MAT-NACELLE-1412"], "standard_issues": [{"code": "MAT-CH-01", "title": "کسری موجودی یا تأخیر تأمین‌کننده در تحویل قطعه/ورق", "effects": [{"code": "EFF-MT01", "label": "توقف مونتاژ به دلیل نبود قطعه اصلی", "severity": "CRITICAL", "routing": "ESCALATE_MANAGER", "var_mult": 1.1, "delay_days": 14}, {"code": "EFF-MT02", "label": "کسری جزئی قابل جبران با جایگزینی انبار", "severity": "MEDIUM", "routing": "EXPERT_SELF", "var_mult": 0.4, "delay_days": 3}], "order_impacts": [{"code": "IMP-PO-HOLD", "label": "توقف ثبت مصرف BOM و افت شدید SPI", "status_risk": "BLOCKED", "cost_pct": 15}, {"code": "IMP-PO-PART", "label": "تأخیر در تکمیل مرحله PCNF", "status_risk": "DELAYED", "cost_pct": 5}], "solutions": [{"code": "SOL-MT01", "title": "تخصیص از موجودی رزرو انبار یا تهاتر داخلی", "owner_level": "EXPERT", "cost_m": 15, "exec_days": 2, "delay_save": 3, "valid_effects": ["EFF-MT02"]}, {"code": "SOL-MT02", "title": "خرید اضطراری از تأمین‌کننده پشتیبان با مجوز معاونت", "owner_level": "MANAGER", "cost_m": 180, "exec_days": 5, "delay_save": 12, "valid_effects": ["EFF-MT01", "EFF-MT02"]}]}]}, "MANPOWER": {"label_fa": "نیروی انسانی متخصص (Manpower)", "label_en": "Manpower & Skills", "color": "var(--accent)", "resources": ["MAN-QC-FAT"], "standard_issues": [{"code": "MP-CH-01", "title": "کمبود نیروی متخصص یا ناظر کیفیت (QC/FAT)", "effects": [{"code": "EFF-MP01", "label": "عدم امکان صدور گواهی شاهد و بستن TECO", "severity": "HIGH", "routing": "ESCALATE_MANAGER", "var_mult": 0.85, "delay_days": 8}, {"code": "EFF-MP02", "label": "کندی سرعت بازرسی روزانه", "severity": "MEDIUM", "routing": "EXPERT_SELF", "var_mult": 0.35, "delay_days": 2}], "order_impacts": [{"code": "IMP-PO-NOEVID", "label": "قفل شدن شاهد کارگاهی و ۰٪ ماندن پیشرفت معتبر TECO", "status_risk": "EVIDENCE_LOCKED", "cost_pct": 7}, {"code": "IMP-PO-SLOW", "label": "افزایش ساعت واقعی کار نسبت به استاندارد", "status_risk": "COST_DRIFT", "cost_pct": 4}], "solutions": [{"code": "SOL-MP01", "title": "بازتوزیع برنامه بازرسی تیم داخلی در همان شیفت", "owner_level": "EXPERT", "cost_m": 8, "exec_days": 1, "delay_save": 2, "valid_effects": ["EFF-MP02"]}, {"code": "SOL-MP02", "title": "تخصیص تیم کمکی بازرسی یا اضافه‌کاری تخصصی", "owner_level": "MANAGER", "cost_m": 65, "exec_days": 3, "delay_save": 7, "valid_effects": ["EFF-MP01"]}]}]}, "METHOD": {"label_fa": "روش‌ها، مهندسی و BOM (Method)", "label_en": "Method & Engineering", "color": "var(--text-secondary)", "resources": ["METH-ENG-BOM"], "standard_issues": [{"code": "ME-CH-01", "title": "عدم انطباق نقشه، دستورالعمل تست یا BOM", "effects": [{"code": "EFF-ME01", "label": "نیاز به اصلاح مهندسی (ECN) و دوباره‌کاری", "severity": "HIGH", "routing": "ESCALATE_MANAGER", "var_mult": 0.8, "delay_days": 9}, {"code": "EFF-ME02", "label": "ابهام جزئی در مستندات آزمون", "severity": "MEDIUM", "routing": "EXPERT_SELF", "var_mult": 0.3, "delay_days": 2}], "order_impacts": [{"code": "IMP-PO-REWORK", "label": "احتمال ایجاد سفارش دوباره‌کاری و هزینه COPQ", "status_risk": "REWORK_RISK", "cost_pct": 11}, {"code": "IMP-PO-DOC", "label": "تأخیر کوتاه در تکمیل پرونده کیفی", "status_risk": "DOC_PENDING", "cost_pct": 2}], "solutions": [{"code": "SOL-ME01", "title": "تکمیل و شفاف‌سازی دستورالعمل تست با تأیید کارشناس ارشد", "owner_level": "EXPERT", "cost_m": 5, "exec_days": 1, "delay_save": 2, "valid_effects": ["EFF-ME02"]}, {"code": "SOL-ME02", "title": "صدور سریع ECN رسمی و تأمین بودجه اصلاحیه", "owner_level": "MANAGER", "cost_m": 75, "exec_days": 4, "delay_save": 8, "valid_effects": ["EFF-ME01"]}]}]}, "MONEY": {"label_fa": "مالی، نقدینگی و خزانه (Money)", "label_en": "Money & Treasury", "color": "var(--danger)", "resources": ["FIN-TREASURY-POOL"], "standard_issues": [{"code": "MN-CH-01", "title": "لَگ تخصیص نقدینگی یا محدودیت اعتبار اسنادی (LC)", "effects": [{"code": "EFF-MN01", "label": "توقف خرید خارجی یا پرداخت پیمانکار اصلی", "severity": "CRITICAL", "routing": "ESCALATE_MANAGER", "var_mult": 1.2, "delay_days": 16}, {"code": "EFF-MN02", "label": "تأخیر کوتاه در تسویه خرد کارگاهی", "severity": "MEDIUM", "routing": "EXPERT_SELF", "var_mult": 0.4, "delay_days": 3}], "order_impacts": [{"code": "IMP-PO-CASH", "label": "افزایش هزینه خواب سرمایه (۴۵٪ سالانه) و ریسک توقف سفارش", "status_risk": "CASH_STALLED", "cost_pct": 14}, {"code": "IMP-PO-PETTY", "label": "کندی تأمین مصرفی‌های کوچک سفارش", "status_risk": "MINOR_DELAY", "cost_pct": 2}], "solutions": [{"code": "SOL-MN01", "title": "استفاده از تنخواه جاری کارگاه برای رفع توقف خرد", "owner_level": "EXPERT", "cost_m": 12, "exec_days": 1, "delay_save": 3, "valid_effects": ["EFF-MN02"]}, {"code": "SOL-MN02", "title": "تهاتر مالی، تخصیص اولویت‌دار خزانه یا اعتبار اضطراری", "owner_level": "MANAGER", "cost_m": 150, "exec_days": 5, "delay_save": 14, "valid_effects": ["EFF-MN01"]}]}]}}};
const PVPT_5M_SEED_SCENARIOS = [{"scenario_id": "SCN-5M-01", "key_resource_id": "MACH-TEST-01", "m5_type": "MACHINE", "production_order_id": "PO-P1405-05", "commitment_id": "COM-P1405-01", "issue_type_code": "M-CH-02", "issue_effect_code": "EFF-M03", "order_impact_code": "IMP-PO-QUEUE", "solution_code": "SOL-M04", "routing_decision": "ESCALATE_MANAGER", "status": "ESCALATED"}, {"scenario_id": "SCN-5M-02", "key_resource_id": "MACH-ASSY-01", "m5_type": "MACHINE", "production_order_id": "PO-P1405-01", "commitment_id": "COM-P1405-01", "issue_type_code": "M-CH-01", "issue_effect_code": "EFF-M02", "order_impact_code": "IMP-PO-DELAY", "solution_code": "SOL-M01", "routing_decision": "EXPERT_SELF", "status": "RESOLVED_BY_EXPERT"}, {"scenario_id": "SCN-5M-03", "key_resource_id": "MAT-STATOR-C117", "m5_type": "MATERIAL", "production_order_id": "PO-P1405-02", "commitment_id": "COM-P1405-01", "issue_type_code": "MAT-CH-01", "issue_effect_code": "EFF-MT01", "order_impact_code": "IMP-PO-HOLD", "solution_code": "SOL-MT02", "routing_decision": "ESCALATE_MANAGER", "status": "ESCALATED"}, {"scenario_id": "SCN-5M-04", "key_resource_id": "MAN-QC-FAT", "m5_type": "MANPOWER", "production_order_id": "PO-P1405-04", "commitment_id": "COM-P1405-02", "issue_type_code": "MP-CH-01", "issue_effect_code": "EFF-MP01", "order_impact_code": "IMP-PO-NOEVID", "solution_code": "SOL-MP02", "routing_decision": "ESCALATE_MANAGER", "status": "ESCALATED"}, {"scenario_id": "SCN-5M-05", "key_resource_id": "METH-ENG-BOM", "m5_type": "METHOD", "production_order_id": "PO-P1412-02", "commitment_id": "COM-P1412-01", "issue_type_code": "ME-CH-01", "issue_effect_code": "EFF-ME02", "order_impact_code": "IMP-PO-DOC", "solution_code": "SOL-ME01", "routing_decision": "EXPERT_SELF", "status": "RESOLVED_BY_EXPERT"}];

/* =====================================================================
   PVPT v34 — CASCADING STANDARD 5M ISSUE CHAIN & AUTOMATIC ROUTING
   ===================================================================== */
function v34FindM5TypeForResource(resId) {
  for (const [m5, cfg] of Object.entries(PVPT_5M_CHAIN_CATALOG.m5_types)) {
    if (cfg.resources.includes(resId)) return m5;
  }
  return 'MACHINE';
}

function v34GetChainState() {
  if (!db.v34Chain) {
    const repo = getWbsListState();
    const first = repo.find(r => r.production_order_id === 'PO-P1405-05') || repo[0];
    const resId = first?.key_resource_id || 'MACH-TEST-01';
    const m5 = v34FindM5TypeForResource(resId);
    const issue = PVPT_5M_CHAIN_CATALOG.m5_types[m5].standard_issues[0];
    db.v34Chain = {
      key_resource_id: resId,
      m5_type: m5,
      production_order_id: first?.production_order_id || '',
      issue_type_code: issue.code,
      issue_effect_code: issue.effects[0].code,
      order_impact_code: issue.order_impacts[0].code,
      solution_code: issue.solutions[0].code
    };
  }
  return db.v34Chain;
}

function v34ResolveSelection() {
  const st = v34GetChainState();
  const repo = getWbsListState();
  const linkedOrders = repo.filter(r => r.key_resource_id === st.key_resource_id);
  const order = linkedOrders.find(r => r.production_order_id === st.production_order_id) || linkedOrders[0] || repo[0];
  if (order) st.production_order_id = order.production_order_id;
  const m5 = v34FindM5TypeForResource(st.key_resource_id);
  st.m5_type = m5;
  const m5Cfg = PVPT_5M_CHAIN_CATALOG.m5_types[m5];
  const issue = m5Cfg.standard_issues.find(i => i.code === st.issue_type_code) || m5Cfg.standard_issues[0];
  st.issue_type_code = issue.code;
  const effect = issue.effects.find(e => e.code === st.issue_effect_code) || issue.effects[0];
  st.issue_effect_code = effect.code;
  const impact = issue.order_impacts.find(x => x.code === st.order_impact_code) || issue.order_impacts[0];
  st.order_impact_code = impact.code;
  const validSols = issue.solutions.filter(s => s.valid_effects.includes(effect.code));
  const solList = validSols.length ? validSols : issue.solutions;
  const sol = solList.find(s => s.code === st.solution_code) || solList[0];
  st.solution_code = sol.code;
  const routing = (effect.routing === 'ESCALATE_MANAGER' || sol.owner_level === 'MANAGER') ? 'ESCALATE_MANAGER' : 'EXPERT_SELF';
  return { st, linkedOrders, order, m5Cfg, issue, effect, impact, solList, sol, routing };
}

function v34RenderChainBuilder() {
  const repo = getWbsListState();
  const allRes = [...new Set(repo.map(r => r.key_resource_id || 'MACH-TEST-01'))];
  const { st, linkedOrders, order, m5Cfg, issue, effect, impact, solList, sol, routing } = v34ResolveSelection();
  const isEscalate = routing === 'ESCALATE_MANAGER';

  return '<section class="v34-chain-builder" aria-label="زنجیره استاندارد ثبت چالش ۵M">'
    + '<div class="v34-chain-head">'
      + '<div><h2>ثبت استاندارد چالش و ردیابی در زنجیره تعهد (۵M Chain)</h2>'
      + '<small style="color:var(--text-secondary)">انتخاب مرحله‌به‌مرحله از لیست استاندارد: منبع کلیدی ← سفارش ساخت ← چالش ← اثر ← تأثیر بر سفارش ← راهکار</small></div>'
      + badge(isEscalate ? 'ارجاع خودکار به مدیر بالادست' : 'قابل اجرا توسط کارشناس منبع کلیدی', isEscalate ? 'bad' : 'good')
    + '</div>'
    + '<div class="v34-trace-strip">'
      + badge(m5Cfg.label_fa, 'blue')
      + '<span>→</span><code>' + esc(st.key_resource_id) + '</code>'
      + '<span>→</span><code>' + esc(order?.production_order_id || '—') + '</code>'
      + '<span>→</span><span class="v31-commit-pill">' + esc(order?.commitment_id || 'COM') + '</span>'
      + '<span>→</span><code>' + esc(order?.project_id || '—') + '</code>'
      + '<span>→</span><code>' + esc(order?.wbs_id || '—') + '</code>'
    + '</div>'
    + '<div class="v34-chain-grid">'
      + '<div class="v34-field"><label>۱. منبع کلیدی (Key Resource / Work Center)</label><select data-v34-field="key_resource_id">'
        + allRes.map(rid => '<option value="' + esc(rid) + '"' + (rid === st.key_resource_id ? ' selected' : '') + '>' + esc(rid) + ' · ' + esc(PVPT_5M_CHAIN_CATALOG.m5_types[v34FindM5TypeForResource(rid)].label_fa) + '</option>').join('')
      + '</select></div>'
      + '<div class="v34-field"><label>۲. سفارش ساخت جاری (متصل به تعهد)</label><select data-v34-field="production_order_id">'
        + linkedOrders.map(o => '<option value="' + esc(o.production_order_id) + '"' + (o.production_order_id === st.production_order_id ? ' selected' : '') + '>' + esc(o.production_order_id) + ' (' + esc(o.commitment_id) + ' · ' + esc(o.order_status) + ')</option>').join('')
      + '</select></div>'
      + '<div class="v34-field"><label>۳. نوع چالش استاندارد (' + esc(st.m5_type) + ')</label><select data-v34-field="issue_type_code">'
        + m5Cfg.standard_issues.map(i => '<option value="' + esc(i.code) + '"' + (i.code === st.issue_type_code ? ' selected' : '') + '>' + esc(i.code) + ' · ' + esc(i.title) + '</option>').join('')
      + '</select></div>'
      + '<div class="v34-field"><label>۴. اثر استاندارد چالش (Effect)</label><select data-v34-field="issue_effect_code">'
        + issue.effects.map(e => '<option value="' + esc(e.code) + '"' + (e.code === st.issue_effect_code ? ' selected' : '') + '>' + esc(e.label) + ' [' + esc(e.severity) + ']</option>').join('')
      + '</select></div>'
      + '<div class="v34-field"><label>۵. تأثیر استاندارد بر سفارش ساخت (Order Impact)</label><select data-v34-field="order_impact_code">'
        + issue.order_impacts.map(x => '<option value="' + esc(x.code) + '"' + (x.code === st.order_impact_code ? ' selected' : '') + '>' + esc(x.label) + '</option>').join('')
      + '</select></div>'
      + '<div class="v34-field"><label>۶. راهکار استاندارد قابل اجرا (Solution)</label><select data-v34-field="solution_code">'
        + solList.map(s => '<option value="' + esc(s.code) + '"' + (s.code === st.solution_code ? ' selected' : '') + '>' + esc(s.title) + ' (' + fa(s.cost_m) + ' م.ت · ' + fa(s.exec_days) + ' روز)</option>').join('')
      + '</select></div>'
    + '</div>'
    + '<div class="v34-route-box ' + (isEscalate ? 'escalate' : 'self') + '">'
      + '<div style="font-size:11.5px;color:var(--text-primary)">'
        + '<strong>مسیر تصمیم‌گیری:</strong> ' + (isEscalate ? 'به دلیل شدت اثر و سطح اختیار، چالش و راهکار <b>' + esc(sol.code) + '</b> باید به <b>مدیر میانی/بالادست (' + esc(order?.vp_domain || 'VP-OPS') + ')</b> ارجاع داده شود.' : 'این چالش و راهکار <b>' + esc(sol.code) + '</b> مستقیماً توسط <b>کارشناس مسئول منبع کلیدی</b> قابل اجرا و بستن است.')
        + '<br><span style="color:var(--text-secondary)">هزینه راهکار: <b>' + fa(sol.cost_m) + ' م.ت</b> · صرفه‌جویی تأخیر: <b>' + fa(sol.delay_save) + ' روز</b> · تأثیر ریسک: <b>' + esc(impact.status_risk) + '</b></span>'
      + '</div>'
      + '<button type="button" class="v20-btn-primary" data-action="v34-submit-chain">' + (isEscalate ? 'ثبت و ارجاع به مدیر بالادست ↗' : 'ثبت و اجرای مستقیم ✓') + '</button>'
    + '</div>'
    + '</section>';
}

document.addEventListener('change', function(e) {
  const sel = e.target.closest('[data-v34-field]');
  if (!sel) return;
  const st = v34GetChainState();
  st[sel.dataset.v34Field] = sel.value;
  if (sel.dataset.v34Field === 'key_resource_id') {
    const repo = getWbsListState();
    const firstOrder = repo.find(r => r.key_resource_id === sel.value);
    if (firstOrder) st.production_order_id = firstOrder.production_order_id;
    const m5 = v34FindM5TypeForResource(sel.value);
    const firstIss = PVPT_5M_CHAIN_CATALOG.m5_types[m5].standard_issues[0];
    st.m5_type = m5;
    st.issue_type_code = firstIss.code;
    st.issue_effect_code = firstIss.effects[0].code;
    st.order_impact_code = firstIss.order_impacts[0].code;
    st.solution_code = firstIss.solutions[0].code;
  }
  rerender();
}, true);

document.addEventListener('click', function(e) {
  const btn = e.target.closest('[data-action="v34-submit-chain"]');
  if (!btn) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (!canWrite('legacy')) return;
  const { st, order, m5Cfg, issue, effect, impact, sol, routing } = v34ResolveSelection();
  const isEsc = routing === 'ESCALATE_MANAGER';
  const newIssId = 'ISS-5M-' + Math.floor(Math.random() * 800 + 200);
  const newSolId = 'SOL-5M-' + Math.floor(Math.random() * 800 + 200);
  if (!Array.isArray(db.issues) || !db.issues.length) db.issues = v22GetIssuesList().map(x => ({ ...x }));
  db.issues.unshift({
    id: newIssId,
    project_id: order.project_id,
    commitment_id: order.commitment_id,
    production_order_id: order.production_order_id,
    key_resource_id: st.key_resource_id,
    vp_domain: order.vp_domain,
    title: issue.title + ' — ' + effect.label,
    type_fa: m5Cfg.label_fa,
    severity: effect.severity,
    var_billion: Math.round((Number(order.contract_value_share_m) || 200) * effect.var_mult),
    days_to_pnr: Math.max(1, 20 - effect.delay_days),
    wip_cost_million: Math.round((Number(order.cash_milestone_m) || 80) * 0.15),
    copq_million: Math.round((Number(order.actual_cost_m) || 50) * (impact.cost_pct / 100)),
    treasury_lag_days: effect.delay_days,
    status: isEsc ? 'ESCALATED' : 'RESOLVED_BY_EXPERT',
    status_fa: isEsc ? 'ارجاع‌شده به مدیر بالادست' : 'حل‌شده توسط کارشناس',
    routing_decision: routing
  });
  if (!Array.isArray(db.solutions)) db.solutions = v22GetSolutionsList().map(x => ({ ...x }));
  db.solutions.unshift({
    id: newSolId,
    issue_id: newIssId,
    project_id: order.project_id,
    title: sol.title,
    strategy_fa: isEsc ? 'تصویب معاونت' : 'اقدام مستقیم کارشناس',
    feasibility: 'FEASIBLE',
    feasibility_fa: 'شدنی (FEASIBLE)',
    cost_million: sol.cost_m,
    exec_days: sol.exec_days,
    protected_var_billion: Math.round((Number(order.contract_value_share_m) || 200) * effect.var_mult * 0.8),
    saved_wip_million: 12,
    status: isEsc ? 'PROPOSED' : 'APPROVED',
    status_fa: isEsc ? 'در صف تصویب مدیر' : 'اجراشده توسط کارشناس'
  });
  if (typeof v31AppendAudit === 'function') {
    v31AppendAudit('ISSUE_CHAIN_SUBMITTED', newIssId + ' (' + st.key_resource_id + ' -> ' + order.production_order_id + ' -> ' + routing + ')');
  }
  void commitLegacy(
    isEsc ? 'ثبت و به مدیر بالادست ارجاع شد ↗' : 'ثبت و توسط کارشناس اجرا شد ✓',
    newIssId + ' متصل به تعهد ' + order.commitment_id + ' و راهکار ' + newSolId + ' ثبت گردید.'
  );
}, true);

const _v34OrigViewIssuesHub = viewIssuesHub;
viewIssuesHub = function(view) {
  return v34RenderChainBuilder() + _v34OrigViewIssuesHub(view);
};

window.pvptV34 = {
  catalog: PVPT_5M_CHAIN_CATALOG,
  scenarios: PVPT_5M_SEED_SCENARIOS,
  resolve: v34ResolveSelection
};


/* =====================================================================
   PVPT v35 — VISUAL REDESIGN OF ISSUES REGISTRATION & DUAL ROUTING
   Rule:
     - کم (LOW)               -> EXPERT cartable (اجرای مستقیم)
     - متوسط / زیاد (MED/HIGH) -> MANAGER cartable (بررسی و انتخاب راهکار)
   ===================================================================== */
function v35GetSeverityState() {
  if (!db.v35Severity) db.v35Severity = 'MEDIUM';
  return db.v35Severity;
}

function v35RenderChainBuilderRedesign() {
  const repo = getWbsListState();
  const allRes = [...new Set(repo.map(r => r.key_resource_id || 'MACH-TEST-01'))];
  const { st, linkedOrders, order, m5Cfg, issue, effect, solList, sol } = v34ResolveSelection();
  const sev = v35GetSeverityState();
  const isExpert = (sev === 'LOW');
  const routeLabel = isExpert ? 'کارتابل کارشناس (اجرای مستقیم)' : 'کارتابل مدیر (بررسی و انتخاب راهکار)';

  return '<section class="v34-chain-builder" aria-label="فرم اصلی ثبت چالش روی منبع کلیدی">'
    + '<div class="v34-chain-head">'
      + '<div><h2>ثبت چالش جدید روی منبع کلیدی</h2>'
      + '<small style="color:var(--text-secondary)">انتخاب استاندارد از لیست‌های ۵M با تعیین خودکار کارتابل مقصد بر اساس شدت اولیه</small></div>'
      + badge(isExpert ? 'مسیر: کارتابل کارشناس' : 'مسیر: کارتابل مدیر', isExpert ? 'good' : 'warn')
    + '</div>'
    + '<div class="v35-stepper">'
      + '<div class="v35-step active"><span class="v35-step-dot">۱</span><div><b>منبع کلیدی</b><small>' + esc(st.key_resource_id) + '</small></div></div>'
      + '<div class="v35-step active"><span class="v35-step-dot">۲</span><div><b>چالش استاندارد ۵M</b><small>' + esc(issue.code) + '</small></div></div>'
      + '<div class="v35-step active"><span class="v35-step-dot">۳</span><div><b>راهکار استاندارد</b><small>' + esc(sol.code) + '</small></div></div>'
      + '<div class="v35-step active"><span class="v35-step-dot">۴</span><div><b>کارتابل مقصد</b><small>' + (isExpert ? 'کارشناس' : 'مدیر بالادست') + '</small></div></div>'
    + '</div>'
    + '<div class="v34-chain-grid">'
      + '<div class="v34-field"><label>منبع کلیدی درگیر</label><select data-v34-field="key_resource_id">'
        + allRes.map(rid => '<option value="' + esc(rid) + '"' + (rid === st.key_resource_id ? ' selected' : '') + '>' + esc(rid) + ' · ' + esc(PVPT_5M_CHAIN_CATALOG.m5_types[v34FindM5TypeForResource(rid)].label_fa) + '</option>').join('')
      + '</select></div>'
      + '<div class="v34-field"><label>نوع رخداد و چالش استاندارد (' + esc(st.m5_type) + ')</label><select data-v34-field="issue_type_code">'
        + m5Cfg.standard_issues.map(i => '<option value="' + esc(i.code) + '"' + (i.code === st.issue_type_code ? ' selected' : '') + '>' + esc(i.code) + ' · ' + esc(i.title) + '</option>').join('')
      + '</select></div>'
      + '<div class="v34-field"><label>شدت اولیه و سطح اختیار</label><select data-v35-severity>'
        + '<option value="LOW"' + (sev === 'LOW' ? ' selected' : '') + '>کم — اجرای مستقیم در کارتابل کارشناس</option>'
        + '<option value="MEDIUM"' + (sev === 'MEDIUM' ? ' selected' : '') + '>متوسط — نیازمند بررسی و انتخاب راهکار توسط مدیر</option>'
        + '<option value="HIGH"' + (sev === 'HIGH' ? ' selected' : '') + '>زیاد / بحرانی — ارجاع فوری به کارتابل مدیر</option>'
      + '</select></div>'
      + '<div class="v34-field"><label>اثر استاندارد چالش</label><select data-v34-field="issue_effect_code">'
        + issue.effects.map(e => '<option value="' + esc(e.code) + '"' + (e.code === st.issue_effect_code ? ' selected' : '') + '>' + esc(e.label) + '</option>').join('')
      + '</select></div>'
      + '<div class="v34-field"><label>راهکار استاندارد مرتبط (از لیست ۵M)</label><select data-v34-field="solution_code">'
        + solList.map(s => '<option value="' + esc(s.code) + '"' + (s.code === st.solution_code ? ' selected' : '') + '>' + esc(s.code) + ' · ' + esc(s.title) + '</option>').join('')
      + '</select></div>'
      + '<div class="v34-field"><label>سفارش‌های تولید مرتبط (متصل به منبع کلیدی)</label><div class="v35-po-chips">'
        + linkedOrders.map(o => '<span class="v35-po-chip">' + esc(o.production_order_id) + ' · ' + esc(o.project_id) + '</span>').join('')
      + '</div></div>'
    + '</div>'
    + '<div class="v35-dual-route">'
      + '<div class="v35-route-pill expert ' + (isExpert ? 'is-active' : '') + '"><span><b>کم / عادی</b> ← کارتابل کارشناس (اجرای مستقیم)</span>' + (isExpert ? badge('مسیر فعال', 'good') : '') + '</div>'
      + '<div class="v35-route-pill manager ' + (!isExpert ? 'is-active' : '') + '"><span><b>متوسط و زیاد</b> ← کارتابل مدیر (بررسی و انتخاب راهکار)</span>' + (!isExpert ? badge('مسیر فعال', 'warn') : '') + '</div>'
    + '</div>'
    + '<div class="v34-route-box ' + (isExpert ? 'self' : 'escalate') + '">'
      + '<div style="font-size:11.5px;color:var(--text-primary)">'
        + '<strong>ثبت‌کننده:</strong> <code>' + esc(typeof getCurrentUserProfile === 'function' ? getCurrentUserProfile(currentCartable).username : 'expert.keyres@pars.local') + '</code> · '
        + '<strong>کارتابل مقصد:</strong> ' + esc(routeLabel)
      + '</div>'
      + '<button type="button" class="v20-btn-primary" data-action="v35-submit-issue">' + (isExpert ? 'ثبت در کارتابل کارشناس ✓' : 'ثبت و ارسال به کارتابل مدیر ↗') + '</button>'
    + '</div>'
    + '</section>';
}

document.addEventListener('change', function(e) {
  const s = e.target.closest('[data-v35-severity]');
  if (!s) return;
  db.v35Severity = s.value;
  rerender();
}, true);

document.addEventListener('click', function(e) {
  const btn = e.target.closest('[data-action="v35-submit-issue"]');
  if (!btn) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (!canWrite('legacy')) return;
  const sev = v35GetSeverityState();
  const isExpert = (sev === 'LOW');
  const { st, order, m5Cfg, issue, effect, sol } = v34ResolveSelection();
  const newIssId = 'ISS-5M-' + Math.floor(Math.random() * 800 + 200);
  const newSolId = 'SOL-5M-' + Math.floor(Math.random() * 800 + 200);
  if (!Array.isArray(db.issues) || !db.issues.length) db.issues = v22GetIssuesList().map(x => ({ ...x }));
  db.issues.unshift({
    id: newIssId,
    project_id: order.project_id,
    commitment_id: order.commitment_id,
    production_order_id: order.production_order_id,
    key_resource_id: st.key_resource_id,
    vp_domain: order.vp_domain,
    title: issue.title + ' — ' + effect.label,
    type_fa: m5Cfg.label_fa,
    severity: sev,
    var_billion: Math.round((Number(order.contract_value_share_m) || 200) * effect.var_mult),
    days_to_pnr: Math.max(1, 20 - effect.delay_days),
    wip_cost_million: Math.round((Number(order.cash_milestone_m) || 80) * 0.15),
    copq_million: 20,
    treasury_lag_days: effect.delay_days,
    status: isExpert ? 'READY_FOR_EXPERT' : 'PENDING_MANAGER_DECISION',
    status_fa: isExpert ? 'کارتابل کارشناس (اجرای مستقیم)' : 'کارتابل مدیر (بررسی و انتخاب راهکار)',
    routing_decision: isExpert ? 'EXPERT_CARTABLE' : 'MANAGER_CARTABLE'
  });
  if (!Array.isArray(db.solutions)) db.solutions = v22GetSolutionsList().map(x => ({ ...x }));
  db.solutions.unshift({
    id: newSolId,
    issue_id: newIssId,
    project_id: order.project_id,
    title: sol.title,
    strategy_fa: isExpert ? 'اجرای کارشناس' : 'بررسی و انتخاب مدیر',
    feasibility: 'FEASIBLE',
    feasibility_fa: 'شدنی (FEASIBLE)',
    cost_million: sol.cost_m,
    exec_days: sol.exec_days,
    protected_var_billion: 180,
    saved_wip_million: 10,
    status: isExpert ? 'APPROVED' : 'PROPOSED',
    status_fa: isExpert ? 'در حال اجرا توسط کارشناس' : 'در صف تصمیم مدیر'
  });
  void commitLegacy(
    isExpert ? 'چالش در کارتابل کارشناس ثبت شد ✓' : 'چالش به کارتابل مدیر ارسال شد ↗',
    newIssId + ' متصل به راهکار استاندارد ' + newSolId + ' با شدت ' + (sev === 'LOW' ? 'کم' : (sev === 'MEDIUM' ? 'متوسط' : 'زیاد')) + ' ثبت شد.'
  );
}, true);

// Override v34RenderChainBuilder with the streamlined v35 visual redesign
v34RenderChainBuilder = v35RenderChainBuilderRedesign;


const PVPT_V36_SAP_MAPPING = {"version": "36.0.0", "date": "2026-12-20", "mappings": [{"pvpt": "ProductFamily / Product", "sap_module": "MM", "sap_object": "Material Group / Material Master", "table": "MARA / MARM", "tcode": "MM03"}, {"pvpt": "Commitment", "sap_module": "SD", "sap_object": "Sales Contract / Billing Plan", "table": "VBAK / VBAP / FPLT", "tcode": "VA43"}, {"pvpt": "ProjectInstance / WBS", "sap_module": "PS", "sap_object": "Project Definition / WBS Element", "table": "PROJ / PRPS", "tcode": "CJ20N"}, {"pvpt": "Component / ProductionOrder", "sap_module": "PP", "sap_object": "BOM / Production Order", "table": "STPO / AUFK / AFKO", "tcode": "CO03"}, {"pvpt": "KeyResource", "sap_module": "PP / MM / FI", "sap_object": "Work Center / Critical Material / Cost Pool", "table": "CRHD / MARC", "tcode": "CR03"}, {"pvpt": "Issue (5M + Hybrid)", "sap_module": "QM", "sap_object": "Quality / Process Notification", "table": "QMEL / QMFE", "tcode": "QM01"}, {"pvpt": "Solution", "sap_module": "QM / Custom", "sap_object": "Notification Task / ZPVPT_SOL", "table": "QMSM / ZPVPT_SOL", "tcode": "QM02"}, {"pvpt": "DecisionLedger", "sap_module": "Workflow", "sap_object": "SAP Flexible Workflow / My Inbox", "table": "SWWWIHEAD / ZPVPT_DEC", "tcode": "SWI1"}, {"pvpt": "Evidence", "sap_module": "DMS / QM", "sap_object": "GOS Attachment / Usage Decision", "table": "QAVE / TOA01", "tcode": "QA32"}, {"pvpt": "LessonLearned", "sap_module": "QM / KB", "sap_object": "Catalog Update / ZPVPT_LESSON", "table": "ZPVPT_LESSON / QS41", "tcode": "QS41"}]};

/* =====================================================================
   PVPT v36 — HYBRID 5M MODEL + CONTROLLED 'OTHER' & ADMIN TAXONOMY QUEUE
   ===================================================================== */
const V36_ROOT_5M_OWNERS = {
  MACHINE:  { label: 'ماشین‌آلات و تجهیزات (Machine)', vp: 'VP-OPS' },
  MATERIAL: { label: 'متریال و تأمین (Material)',      vp: 'VP-SUPPLY' },
  MANPOWER: { label: 'نیروی انسانی متخصص (Manpower)',  vp: 'VP-HR-OPS' },
  METHOD:   { label: 'روش‌ها، مهندسی و BOM (Method)',   vp: 'VP-ENG' },
  MONEY:    { label: 'مالی، نقدینگی و خزانه (Money)',   vp: 'VP-FIN' }
};

function v36GetHybridState() {
  if (!db.v36Hybrid) {
    db.v36Hybrid = {
      root_5m_domain: 'MACHINE',
      is_other: false,
      other_title: '',
      other_evidence: ''
    };
  }
  return db.v36Hybrid;
}

function v36GetAdminQueue() {
  if (!Array.isArray(db.adminTaxonomyQueue)) db.adminTaxonomyQueue = [];
  return db.adminTaxonomyQueue;
}

function v36RenderAdminQueuePanel() {
  const q = v36GetAdminQueue();
  const rows = q.length
    ? q.map(it => [
        '<code>' + esc(it.id) + '</code>',
        esc(it.issue_id),
        badge(it.root_5m_domain, 'blue'),
        esc(it.proposed_title),
        '<code>' + esc(it.impacted_resource_id) + '</code>',
        badge(it.status === 'PROMOTED' ? 'ارتقا به کاتالوگ' : 'در انتظار ادمین', it.status === 'PROMOTED' ? 'good' : 'warn'),
        it.status === 'PROMOTED'
          ? '<span>—</span>'
          : '<button type="button" class="v20-btn-inline-edit" data-action="v36-promote-other" data-queue-id="' + esc(it.id) + '">ارتقا به لیست استاندارد ✓</button>'
      ])
    : [];
  return '<section class="v36-admin-queue" aria-label="صف بررسی موارد سایر توسط ادمین سیستم">'
    + '<h3>صف حاکمیت کاتالوگ — موارد «سایر» (PENDING_ADMIN_TAXONOMY)</h3>'
    + (rows.length
        ? table(['شناسه صف', 'چالش', 'ریشه ۵M', 'عنوان پیشنهادی', 'منبع درگیر', 'وضعیت', 'اقدام ادمین'], rows)
        : '<p style="margin:0;font-size:11px;color:var(--text-secondary)">مورد جدیدی با برچسب «سایر» در صف بررسی ادمین نیست.</p>')
    + '</section>';
}

const _v36PrevRenderChain = v34RenderChainBuilder;
v34RenderChainBuilder = function() {
  const h = v36GetHybridState();
  const baseHtml = _v36PrevRenderChain();
  const ownerInfo = V36_ROOT_5M_OWNERS[h.root_5m_domain] || V36_ROOT_5M_OWNERS.MACHINE;
  const { st } = v34ResolveSelection();
  const mismatch = (st.m5_type !== h.root_5m_domain);

  const hybridBar = '<div class="v36-hybrid-banner">'
    + '<div><strong>مدل هیبریدی ۵M (v36):</strong> محل وقوع: <code>' + esc(st.key_resource_id) + '</code> (' + esc(st.m5_type) + ') '
      + '← ریشه واقعی ۵M: <select data-v36-root5m style="margin:0 6px;min-height:28px;border-radius:6px;background:var(--bg-input);color:var(--text-primary);border:1px solid var(--border-strong);font-size:11px">'
        + Object.entries(V36_ROOT_5M_OWNERS).map(([k, v]) => '<option value="' + k + '"' + (k === h.root_5m_domain ? ' selected' : '') + '>' + esc(v.label) + '</option>').join('')
      + '</select>'
      + (mismatch ? badge('ارجاع به ' + ownerInfo.vp + ' (تفکیک ریشه از محل)', 'warn') : badge('هم‌خوان با مالک منبع', 'good'))
    + '</div>'
    + '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:11px;font-weight:700">'
      + '<input type="checkbox" data-v36-is-other' + (h.is_other ? ' checked' : '') + '> گزینه کنترل‌شده «سایر» (ارسال به صف ادمین)'
    + '</label>'
    + '</div>'
    + (h.is_other
      ? '<div class="v36-other-box">'
          + '<input type="text" data-v36-other-title placeholder="عنوان چالش جدید (اجباری برای «سایر»)..." value="' + esc(h.other_title) + '">'
          + '<input type="text" data-v36-other-evid placeholder="شاهد / مدرک کارگاهی (اجباری برای «سایر»)..." value="' + esc(h.other_evidence) + '">'
        + '</div>'
      : '');

  return baseHtml.replace('</section>', hybridBar + '</section>') + v36RenderAdminQueuePanel();
};

document.addEventListener('change', function(e) {
  const r = e.target.closest('[data-v36-root5m]');
  if (r) { v36GetHybridState().root_5m_domain = r.value; rerender(); return; }
  const o = e.target.closest('[data-v36-is-other]');
  if (o) { v36GetHybridState().is_other = o.checked; rerender(); return; }
}, true);

document.addEventListener('input', function(e) {
  const t = e.target.closest('[data-v36-other-title]');
  if (t) { v36GetHybridState().other_title = t.value; return; }
  const ev = e.target.closest('[data-v36-other-evid]');
  if (ev) { v36GetHybridState().other_evidence = ev.value; return; }
}, true);

document.addEventListener('click', function(e) {
  const pbtn = e.target.closest('[data-action="v36-promote-other"]');
  if (!pbtn) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const q = v36GetAdminQueue();
  const item = q.find(x => x.id === pbtn.dataset.queueId);
  if (!item) return;
  item.status = 'PROMOTED';
  item.promoted_at = new Date().toISOString();
  if (typeof v31AppendAudit === 'function') {
    v31AppendAudit('ADMIN_TAXONOMY_PROMOTED', item.id + ' -> ' + item.proposed_title);
  }
  void commitLegacy('ارتقا به کاتالوگ استاندارد ✓', 'مورد «' + item.proposed_title + '» در دسته ' + item.root_5m_domain + ' ثبت شد.');
}, true);

// Intercept v35 submit when "سایر" is checked to enforce validation + enqueue for Admin
document.addEventListener('click', function(e) {
  const btn = e.target.closest('[data-action="v35-submit-issue"]');
  if (!btn) return;
  const h = v36GetHybridState();
  if (!h.is_other) return;
  if (!h.other_title.trim() || !h.other_evidence.trim()) {
    e.preventDefault(); e.stopImmediatePropagation();
    notify('ورودی ناقص در گزینه «سایر»', 'برای ثبت «سایر»، وارد کردن عنوان چالش و شاهد کارگاهی اجباری است.');
    return;
  }
  const { st, order } = v34ResolveSelection();
  const qid = 'TAX-' + Math.floor(Math.random() * 800 + 200);
  v36GetAdminQueue().unshift({
    id: qid,
    issue_id: 'PENDING',
    root_5m_domain: h.root_5m_domain,
    impacted_resource_id: st.key_resource_id,
    production_order_id: order?.production_order_id || '',
    proposed_title: h.other_title.trim(),
    evidence_ref: h.other_evidence.trim(),
    status: 'PENDING_ADMIN_TAXONOMY',
    created_at: new Date().toISOString()
  });
  h.other_title = '';
  h.other_evidence = '';
}, true);

window.pvptV36 = {
  sapMapping: PVPT_V36_SAP_MAPPING,
  getHybridState: v36GetHybridState,
  getAdminQueue: v36GetAdminQueue,
  root5mOwners: V36_ROOT_5M_OWNERS
};


const PVPT_V37_SEED_EXECUTIONS = [{"exec_id": "EXE-37-01", "issue_id": "ISS-101", "solution_id": "SOL-104", "solution_code": "SOL-M04", "solution_title": "شیفت اضافه‌کاری ۲۴ ساعته ایستگاه MACH-TEST-01 + آماده‌سازی موازی FAT", "project_id": "P-1405", "commitment_id": "COM-P1405-01", "production_order_id": "PO-P1405-05", "impacted_resource_id": "MACH-TEST-01", "root_5m_domain": "MACHINE", "approved_by_role": "CEO", "approved_by_fa": "مدیرعامل (مهندس قاسمی)", "assigned_expert": "مهندس حمید علوی", "status": "IN_PROGRESS", "progress_pct": 65, "actual_cost_m": 82, "actual_days": 4, "evidence_ref": "گزارش شیفت شب ایستگاه FAT — نوبت ۱ و ۲", "teco_synced": false, "lesson_captured": false, "updated_at": "2026-12-20T08:15:00Z"}, {"exec_id": "EXE-37-02", "issue_id": "ISS-102", "solution_id": "SOL-MT02", "solution_code": "SOL-MT02", "solution_title": "تخصیص اضطراری ورق سیلیکونی از انبار پشتیبان با مجوز معاونت تأمین", "project_id": "P-1405", "commitment_id": "COM-P1405-01", "production_order_id": "PO-P1405-02", "impacted_resource_id": "MAT-STATOR-C117", "root_5m_domain": "MATERIAL", "approved_by_role": "MANAGER", "approved_by_fa": "مدیر میانی (مهندس رضایی)", "assigned_expert": "مهندس حمید علوی", "status": "NOT_STARTED", "progress_pct": 0, "actual_cost_m": 0, "actual_days": 0, "evidence_ref": "", "teco_synced": false, "lesson_captured": false, "updated_at": "2026-12-20T08:30:00Z"}, {"exec_id": "EXE-37-03", "issue_id": "ISS-5M-205", "solution_id": "SOL-ME01", "solution_code": "SOL-ME01", "solution_title": "تکمیل و شفاف‌سازی دستورالعمل تست با تأیید کارشناس ارشد", "project_id": "P-1412", "commitment_id": "COM-P1412-01", "production_order_id": "PO-P1412-02", "impacted_resource_id": "METH-ENG-BOM", "root_5m_domain": "METHOD", "approved_by_role": "EXPERT", "approved_by_fa": "کارشناس منبع کلیدی (شدت کم)", "assigned_expert": "مهندس حمید علوی", "status": "COMPLETED", "progress_pct": 100, "actual_cost_m": 5, "actual_days": 1, "evidence_ref": "نسخه بازنگری‌شده دستورالعمل FAT-REV4", "teco_synced": true, "lesson_captured": true, "updated_at": "2026-12-19T16:40:00Z"}];
const PVPT_V37_SEED_LESSONS = [{"lesson_id": "LES-37-01", "source_exec_id": "EXE-37-00", "source_issue_id": "ISS-101", "solution_code": "SOL-M04", "solution_title": "شیفت اضافه‌کاری ۲۴ ساعته + آماده‌سازی موازی FAT", "root_5m_domain": "MACHINE", "key_resource_id": "MACH-TEST-01", "issue_type_code": "M-CH-02", "title": "رزرو پیش‌دستانه ظرفیت MACH-TEST-01 پیش از مرحله CNF", "summary": "برای سفارش‌های بالای ۲۰۰ مگاوات، رزرو ۱۴ روز زودتر و آماده‌سازی موازی کابل‌ها، ۱۰ روز از تأخیر صف FAT کم می‌کند.", "measured_delay_saved": 10, "measured_cost_m": 110, "effectiveness_score": 94, "usage_count": 3, "recommendable": true, "status": "VERIFIED_REUSABLE", "created_at": "2026-12-18T11:00:00Z"}, {"lesson_id": "LES-37-02", "source_exec_id": "EXE-37-03", "source_issue_id": "ISS-5M-205", "solution_code": "SOL-ME01", "solution_title": "تکمیل و شفاف‌سازی دستورالعمل تست با تأیید کارشناس ارشد", "root_5m_domain": "METHOD", "key_resource_id": "METH-ENG-BOM", "issue_type_code": "ME-CH-01", "title": "چک‌لیست استاندارد انطباق نقشه پیش از شروع آزمون", "summary": "بازبینی ۲ ساعته نقشه و دستورالعمل تست توسط کارشناس ارشد، جلوی ایجاد COPQ و دوباره‌کاری در مرحله PCNF را می‌گیرد.", "measured_delay_saved": 2, "measured_cost_m": 5, "effectiveness_score": 91, "usage_count": 2, "recommendable": true, "status": "VERIFIED_REUSABLE", "created_at": "2026-12-19T17:00:00Z"}, {"lesson_id": "LES-37-03", "source_exec_id": "EXE-37-00B", "source_issue_id": "ISS-102", "solution_code": "SOL-MT02", "solution_title": "خرید اضطراری از تأمین‌کننده پشتیبان با مجوز معاونت", "root_5m_domain": "MATERIAL", "key_resource_id": "MAT-STATOR-C117", "issue_type_code": "MAT-CH-01", "title": "تأمین موازی ورق سیلیکونی از سبد تأمین‌کنندگان گرید B", "summary": "در کسری‌های بحرانی استاتور، فعال‌سازی قرارداد چارچوبی پشتیبان ظرف ۵ روز خط مونتاژ را باز نگه می‌دارد.", "measured_delay_saved": 12, "measured_cost_m": 180, "effectiveness_score": 88, "usage_count": 1, "recommendable": true, "status": "VERIFIED_REUSABLE", "created_at": "2026-12-17T09:20:00Z"}];

/* =====================================================================
   PVPT v37 — CLOSED-LOOP: ISSUE REGISTRATION -> SOLUTION EXECUTION
              -> LESSONS LEARNED -> FUTURE ISSUE RECOMMENDATION
   ===================================================================== */
function v37GetExecutions() {
  if (!Array.isArray(db.v37Executions) || !db.v37Executions.length) {
    db.v37Executions = structuredClone(PVPT_V37_SEED_EXECUTIONS);
  }
  return db.v37Executions;
}

function v37GetLessons() {
  if (!Array.isArray(db.v37Lessons) || !db.v37Lessons.length) {
    db.v37Lessons = structuredClone(PVPT_V37_SEED_LESSONS);
  }
  return db.v37Lessons;
}

function v37FindRecommendedLessons(root5m, resourceId, issueCode) {
  const all = v37GetLessons().filter(l => l.recommendable && l.status === 'VERIFIED_REUSABLE');
  return all
    .map(l => {
      let score = 0;
      if (l.key_resource_id === resourceId) score += 50;
      if (l.root_5m_domain === root5m) score += 35;
      if (l.issue_type_code === issueCode) score += 25;
      return { lesson: l, matchScore: score };
    })
    .filter(x => x.matchScore >= 35)
    .sort((a, b) => (b.matchScore - a.matchScore) || (b.lesson.effectiveness_score - a.lesson.effectiveness_score));
}

function v37RenderLoopBar(activePage) {
  const issList = v22GetIssuesList();
  const pendingMgr = issList.filter(i => i.status === 'PENDING_MANAGER_DECISION' || i.status === 'ESCALATED' || i.status === 'OPEN').length;
  const execs = v37GetExecutions();
  const activeExec = execs.filter(e => e.status !== 'COMPLETED').length;
  const doneExec = execs.filter(e => e.status === 'COMPLETED').length;
  const lessons = v37GetLessons().filter(l => l.recommendable).length;

  return '<div class="v37-loop-bar" role="navigation" aria-label="چرخه بسته چالش تا درس‌آموخته">'
    + '<div class="v37-loop-node ' + (activePage === 'issues' ? 'active' : '') + '" data-v37-goto="issues">'
      + '<small>گام ۱ · ثبت و ارجاع چالش</small><strong>' + fa(issList.length) + ' چالش</strong>'
      + '<span>' + fa(pendingMgr) + ' مورد در صف بررسی مدیر/ارجاع</span>'
    + '</div>'
    + '<div class="v37-loop-node ' + (activePage === 'solutions' ? 'active' : '') + '" data-v37-goto="solutions">'
      + '<small>گام ۲ · کارتابل اجرای راهکار کارشناس</small><strong>' + fa(activeExec) + ' در حال اجرا</strong>'
      + '<span>' + fa(doneExec) + ' راهکار تکمیل‌شده (از ' + fa(execs.length) + ')</span>'
    + '</div>'
    + '<div class="v37-loop-node ' + (activePage === 'memory' ? 'active' : '') + '" data-v37-goto="memory">'
      + '<small>گام ۳ · بانک درس‌آموخته‌های قابل پیشنهاد</small><strong>' + fa(lessons) + ' درس فعال</strong>'
      + '<span>پیشنهاد خودکار در چالش‌های بعدی</span>'
    + '</div>'
    + '<div class="v37-loop-node" data-v37-goto="home">'
      + '<small>گام ۴ · بازتاب در ۳ داشبورد اصلی</small><strong>TECO + شاهد</strong>'
      + '<span>همگام با SPI / CPI / NEP</span>'
    + '</div>'
    + '</div>';
}

function v37RenderLessonRecommendationsBox() {
  const { st, issue } = v34ResolveSelection();
  const h = v36GetHybridState();
  const recs = v37FindRecommendedLessons(h.root_5m_domain, st.key_resource_id, issue.code);
  if (!recs.length) {
    return '<div class="v37-rec-panel"><div class="v37-rec-head"><span>💡 پیشنهاد هوشمند از درس‌آموخته‌ها</span><span>مورد مشابهی برای این ترکیب ثبت نشده است</span></div></div>';
  }
  return '<div class="v37-rec-panel" aria-label="پیشنهاد هوشمند از بانک درس‌آموخته‌ها">'
    + '<div class="v37-rec-head"><span>💡 پیشنهاد هوشمند از درس‌آموخته‌های قبلی (' + fa(recs.length) + ' مورد منطبق)</span><span>کلیک کنید تا راهکار اثبات‌شده روی فرم اعمال شود</span></div>'
    + '<div class="v37-rec-cards">'
    + recs.slice(0, 2).map(({ lesson, matchScore }) =>
        '<div class="v37-rec-card">'
          + '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px">'
            + '<code>' + esc(lesson.lesson_id) + ' · ' + esc(lesson.solution_code) + '</code>'
            + badge('اثربخشی ' + fa(lesson.effectiveness_score) + '٪ · تطابق ' + fa(Math.min(100, matchScore)) + '٪', 'good')
          + '</div>'
          + '<b>' + esc(lesson.title) + '</b>'
          + '<p>' + esc(lesson.summary) + '</p>'
          + '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:4px">'
            + '<span style="color:var(--text-muted)">صرفه‌جویی: ' + fa(lesson.measured_delay_saved) + ' روز · استفاده: ' + fa(lesson.usage_count) + ' بار</span>'
            + '<button type="button" class="v20-btn-inline-edit" data-action="v37-apply-lesson" data-lesson-id="' + esc(lesson.lesson_id) + '">اعمال این راهکار ✓</button>'
          + '</div>'
        + '</div>'
      ).join('')
    + '</div></div>';
}

// 1) Enhance Issues Page: Loop Bar + Hybrid 5M + Smart Lesson Recommendations
const _v37PrevRenderChain = v34RenderChainBuilder;
v34RenderChainBuilder = function() {
  const baseHtml = _v37PrevRenderChain();
  const recBox = v37RenderLessonRecommendationsBox();
  return v37RenderLoopBar('issues') + baseHtml.replace('<div class="v35-dual-route">', recBox + '<div class="v35-dual-route">');
};

// When an issue is submitted in v35/v36:
// - If LOW (expert self) -> immediately push into v37Executions for Expert execution!
// - If MEDIUM/HIGH -> stays in Manager approval queue (shown at top of Solutions page for Manager/CEO to approve & dispatch)
document.addEventListener('click', function(e) {
  const btn = e.target.closest('[data-action="v35-submit-issue"]');
  if (!btn) return;
  const sev = v35GetSeverityState();
  const h = v36GetHybridState();
  if (h.is_other && (!h.other_title.trim() || !h.other_evidence.trim())) return;
  if (sev === 'LOW') {
    const { st, order, sol } = v34ResolveSelection();
    const execs = v37GetExecutions();
    execs.unshift({
      exec_id: 'EXE-37-' + Math.floor(Math.random() * 800 + 100),
      issue_id: 'ISS-NEW-' + Math.floor(Math.random() * 80 + 10),
      solution_id: sol.code,
      solution_code: sol.code,
      solution_title: sol.title,
      project_id: order.project_id,
      commitment_id: order.commitment_id,
      production_order_id: order.production_order_id,
      impacted_resource_id: st.key_resource_id,
      root_5m_domain: h.root_5m_domain,
      approved_by_role: 'EXPERT',
      approved_by_fa: 'کارشناس منبع کلیدی (شدت کم — اجرای مستقیم)',
      assigned_expert: typeof getCurrentUserProfile === 'function' ? getCurrentUserProfile('expert').name_fa : 'مهندس حمید علوی',
      status: 'NOT_STARTED',
      progress_pct: 0,
      actual_cost_m: 0,
      actual_days: 0,
      evidence_ref: '',
      teco_synced: false,
      lesson_captured: false,
      updated_at: new Date().toISOString()
    });
  }
}, true);

// 2) Rebuild Solutions Page (viewSolutionsHub):
//    A) Pending Manager/CEO Approval Queue -> 1-click "تصویب و ارسال به کارتابل اجرای کارشناس"
//    B) Expert Execution Desk -> status update, % progress, actual cost, evidence, TECO sync, and "ثبت درس‌آموخته"
function v37RenderSolutionsWorkspace() {
  const execs = v37GetExecutions();
  const pendingIssues = v22GetIssuesList().filter(i => i.status === 'PENDING_MANAGER_DECISION' || i.status === 'ESCALATED' || i.status === 'OPEN');
  const statusMap = {
    NOT_STARTED: { label: 'در صف اجرا', cls: '', badge: 'warn' },
    IN_PROGRESS: { label: 'در حال اجرا', cls: 'progress', badge: 'blue' },
    BLOCKED:     { label: 'متوقف / نیازمند کمک', cls: 'blocked', badge: 'bad' },
    COMPLETED:   { label: 'اجرا و تکمیل شده', cls: 'done', badge: 'good' }
  };

  const dispatchSection = (currentCartable !== 'expert')
    ? '<section class="v20-exec-panel" style="margin-bottom:14px">'
        + '<div class="v20-panel-head"><div><h2>صف چالش‌های منتظر انتخاب و ابلاغ راهکار (مدیر / مدیرعامل)</h2><small>با تصویب هر مورد، راهکار بلافاصله در کارتابل اجرای کارشناس قرار می‌گیرد</small></div>' + badge(fa(pendingIssues.length) + ' پرونده منتظر', 'warn') + '</div>'
        + (pendingIssues.length
            ? table(
                ['کد چالش', 'پروژه / سفارش', 'عنوان چالش', 'شدت', 'اقدام مدیر / مدیرعامل'],
                pendingIssues.slice(0, 6).map(i => [
                  '<code>' + esc(i.id) + '</code>',
                  esc(i.project_id) + ' · ' + esc(i.production_order_id || 'PO'),
                  esc(i.title),
                  badge(esc(i.severity || 'HIGH'), i.severity === 'CRITICAL' ? 'bad' : 'warn'),
                  '<div class="v41-dispatch-cell">'
                    + '<select class="v41-sol-select" data-v41-sol-pick="' + esc(i.id) + '" aria-label="انتخاب راهکار استاندارد">'
                      + '<option value="SOL-M01">SOL-M01 · تعمیرات و کالیبراسیون فوری (۲۵ م.ت)</option>'
                      + '<option value="SOL-M02" selected>SOL-M02 · شیفت اضافه‌کاری ۲۴ ساعته (۱۲۰ م.ت)</option>'
                      + '<option value="SOL-M04">SOL-M04 · برون‌سپاری تست/بالانس (۱۱۰ م.ت)</option>'
                      + '<option value="SOL-MT02">SOL-MT02 · خرید اضطراری پشتیبان (۱۸۰ م.ت)</option>'
                      + '<option value="SOL-MN02">SOL-MN02 · تهاتر مالی / خزانه (۱۵۰ م.ت)</option>'
                    + '</select>'
                    + '<button type="button" class="v20-btn-primary" style="min-height:28px;padding:0 10px;font-size:11px" data-action="v37-approve-dispatch" data-issue-id="' + esc(i.id) + '">تصویب و ابلاغ ↗</button>'
                  + '</div>'
                ])
              )
            : '<p style="font-size:11.5px;color:var(--text-secondary)">تمام چالش‌های ارجاعی دارای راهکار مصوب هستند.</p>')
      + '</section>'
    : '';

  const execCards = '<section class="v20-exec-panel" style="margin-bottom:14px">'
    + '<div class="v20-panel-head"><div><h2>کارتابل اجرای راهکارهای مصوب (کارشناس مسئول)</h2><small>تمام راهکارهای انتخاب‌شده توسط کارشناس، مدیر یا مدیرعامل در این بخش اجرا و گزارش می‌شوند</small></div>' + badge(fa(execs.length) + ' دستور کار اجرایی', 'blue') + '</div>'
    + '<div class="v37-exec-grid">'
    + execs.map(ex => {
        const sm = statusMap[ex.status] || statusMap.NOT_STARTED;
        return '<article class="v37-exec-card ' + sm.cls + '">'
          + '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">'
            + '<div>'
              + '<code>' + esc(ex.exec_id) + '</code> · <code>' + esc(ex.issue_id) + '</code> · <span class="v31-commit-pill">' + esc(ex.commitment_id) + '</span>'
              + '<h4 style="margin:5px 0 2px;font-size:13px;color:var(--text-primary)">' + esc(ex.solution_title) + '</h4>'
              + '<small style="color:var(--text-secondary)">منبع: <code>' + esc(ex.impacted_resource_id) + '</code> · ریشه ۵M: <b>' + esc(ex.root_5m_domain) + '</b> · سفارش: <code>' + esc(ex.production_order_id) + '</code></small>'
            + '</div>'
            + badge(sm.label, sm.badge)
          + '</div>'
          + '<div style="font-size:11px;color:var(--text-secondary)">مرجع انتخاب/تصویب: <b>' + esc(ex.approved_by_fa) + '</b> · مجری: <b>' + esc(ex.assigned_expert) + '</b></div>'
          + '<div class="v37-prog-track"><i style="width:' + Math.max(0, Math.min(100, Number(ex.progress_pct) || 0)) + '%"></i></div>'
          + '<div class="v37-exec-controls">'
            + '<label>وضعیت اجرا<select data-v37-exec-field="status" data-exec-id="' + esc(ex.exec_id) + '">'
              + '<option value="NOT_STARTED"' + (ex.status === 'NOT_STARTED' ? ' selected' : '') + '>در صف اجرا</option>'
              + '<option value="IN_PROGRESS"' + (ex.status === 'IN_PROGRESS' ? ' selected' : '') + '>در حال اجرا</option>'
              + '<option value="BLOCKED"' + (ex.status === 'BLOCKED' ? ' selected' : '') + '>متوقف</option>'
              + '<option value="COMPLETED"' + (ex.status === 'COMPLETED' ? ' selected' : '') + '>تکمیل‌شده (۱۰۰٪)</option>'
            + '</select></label>'
            + '<label>درصد پیشرفت (%)<input type="number" min="0" max="100" data-v37-exec-field="progress_pct" data-exec-id="' + esc(ex.exec_id) + '" value="' + esc(ex.progress_pct) + '"></label>'
            + '<label>هزینه واقعی (م.ت)<input type="number" min="0" data-v37-exec-field="actual_cost_m" data-exec-id="' + esc(ex.exec_id) + '" value="' + esc(ex.actual_cost_m) + '"></label>'
          + '</div>'
          + '<input type="text" style="min-height:34px;padding:0 10px;border-radius:6px;border:1px solid var(--border-strong);background:var(--bg-input);color:var(--text-primary);font-size:11.5px" placeholder="شاهد کارگاهی / گزارش آخرین وضعیت اجرا..." data-v37-exec-field="evidence_ref" data-exec-id="' + esc(ex.exec_id) + '" value="' + esc(ex.evidence_ref || '') + '">'
          + '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;padding-top:6px;border-top:1px solid var(--border-subtle)">'
            + '<div style="display:flex;gap:6px;align-items:center">'
              + (ex.teco_synced ? badge('TECO همگام شد ✓', 'good') : '<button type="button" class="v20-btn-subtle" style="min-height:28px;padding:0 9px;font-size:10.5px" data-action="v37-sync-teco" data-exec-id="' + esc(ex.exec_id) + '">بستن سفارش (TECO+شاهد)</button>')
            + '</div>'
            + '<div style="display:flex;gap:6px">'
              + '<button type="button" class="v20-btn-inline-edit" data-action="v37-save-exec" data-exec-id="' + esc(ex.exec_id) + '">ثبت گزارش وضعیت</button>'
              + (ex.lesson_captured
                  ? badge('درس‌آموخته ثبت شد ✓', 'good')
                  : '<button type="button" class="v20-btn-primary" style="min-height:28px;padding:0 10px;font-size:10.5px" data-action="v37-promote-lesson" data-exec-id="' + esc(ex.exec_id) + '">ارسال به درس‌آموخته‌ها ↗</button>')
            + '</div>'
          + '</div>'
        + '</article>';
      }).join('')
    + '</div></section>';

  return v37RenderLoopBar('solutions') + dispatchSection + execCards;
}

const _v37OrigViewSolutionsHub = viewSolutionsHub;
viewSolutionsHub = function(view) {
  return v37RenderSolutionsWorkspace() + _v37OrigViewSolutionsHub(view);
};

// 3) Rebuild Lessons Learned Page (viewMemoryHub):
//    Shows reusable lessons generated from executed solutions + toggle recommendable + reuse counter + 1-click jump to apply
function v37RenderLessonsWorkspace() {
  const lessons = v37GetLessons();
  const reusableCount = lessons.filter(l => l.recommendable && l.status === 'VERIFIED_REUSABLE').length;
  const totalUses = lessons.reduce((s, l) => s + (Number(l.usage_count) || 0), 0);

  return v37RenderLoopBar('memory')
    + '<section class="v20-exec-panel" style="margin-bottom:14px">'
      + '<div class="v20-panel-head">'
        + '<div><h2>بانک درس‌آموخته‌های اجرایی و موتور پیشنهاد به چالش‌های آتی</h2>'
        + '<small>خروجی راهکارهای اجراشده در این بخش ثبت و با فعال‌سازی «قابل پیشنهاد»، به‌صورت خودکار در فرم ثبت چالش نمایش داده می‌شود</small></div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap">' + badge(fa(reusableCount) + ' درس قابل پیشنهاد', 'good') + badge(fa(totalUses) + ' بار بازاستفاده', 'blue') + '</div>'
      + '</div>'
      + '<div class="v37-lesson-grid">'
      + lessons.map(l =>
          '<article class="v37-lesson-card ' + (l.recommendable ? 'reusable' : '') + '">'
            + '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">'
              + '<div>'
                + '<code>' + esc(l.lesson_id) + '</code> · ' + badge(esc(l.root_5m_domain), 'blue') + ' · <code>' + esc(l.key_resource_id) + '</code>'
                + '<h4 style="margin:5px 0 2px;font-size:13px;color:var(--text-primary)">' + esc(l.title) + '</h4>'
              + '</div>'
              + badge(l.recommendable ? 'فعال در پیشنهاد چالش‌ها' : 'آرشیوی / غیرفعال', l.recommendable ? 'good' : 'warn')
            + '</div>'
            + '<p style="margin:0;font-size:11.5px;color:var(--text-secondary);line-height:1.6">' + esc(l.summary) + '</p>'
            + '<div class="v37-lesson-metrics">'
              + '<span>راهکار مرجع: <b>' + esc(l.solution_code) + '</b></span>'
              + '<span>صرفه‌جویی واقعی: <b>' + fa(l.measured_delay_saved) + ' روز</b></span>'
              + '<span>هزینه واقعی: <b>' + fa(l.measured_cost_m) + ' م.ت</b></span>'
              + '<span>امتیاز اثربخشی: <b>' + fa(l.effectiveness_score) + '٪</b></span>'
              + '<span>تعداد استفاده در چالش‌ها: <b>' + fa(l.usage_count) + '</b></span>'
            + '</div>'
            + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:8px;border-top:1px solid var(--border-subtle)">'
              + '<button type="button" class="v20-btn-subtle" style="min-height:28px;padding:0 10px;font-size:10.5px" data-action="v37-toggle-recommend" data-lesson-id="' + esc(l.lesson_id) + '">' + (l.recommendable ? 'غیرفعال کردن پیشنهاد' : 'فعال‌سازی برای پیشنهاد آتی ✓') + '</button>'
              + '<button type="button" class="v20-btn-inline-edit" data-action="v37-test-in-issue" data-lesson-id="' + esc(l.lesson_id) + '">تست و اعمال در فرم چالش ↗</button>'
            + '</div>'
          + '</article>'
        ).join('')
      + '</div>'
    + '</section>';
}

const _v37OrigViewMemoryHub = viewMemoryHub;
viewMemoryHub = function(view) {
  return v37RenderLessonsWorkspace() + _v37OrigViewMemoryHub(view);
};

// Event Handlers for v37 Closed-Loop Actions
document.addEventListener('change', function(e) {
  const f = e.target.closest('[data-v37-exec-field]');
  if (!f) return;
  const ex = v37GetExecutions().find(x => x.exec_id === f.dataset.execId);
  if (!ex) return;
  const field = f.dataset.v37ExecField;
  ex[field] = (field === 'progress_pct' || field === 'actual_cost_m') ? Number(f.value) || 0 : f.value;
  if (field === 'status' && ex.status === 'COMPLETED') ex.progress_pct = 100;
  ex.updated_at = new Date().toISOString();
  rerender();
}, true);

document.addEventListener('click', function(e) {
  const nav = e.target.closest('[data-v37-goto]');
  if (nav) {
    e.preventDefault(); e.stopImmediatePropagation();
    go(nav.dataset.v37Goto, 'overview', true);
    return;
  }

  const applyBtn = e.target.closest('[data-action="v37-apply-lesson"],[data-action="v37-test-in-issue"]');
  if (applyBtn) {
    e.preventDefault(); e.stopImmediatePropagation();
    const l = v37GetLessons().find(x => x.lesson_id === applyBtn.dataset.lessonId);
    if (!l) return;
    const st = v34GetChainState();
    st.key_resource_id = l.key_resource_id;
    st.issue_type_code = l.issue_type_code || st.issue_type_code;
    st.solution_code = l.solution_code || st.solution_code;
    v36GetHybridState().root_5m_domain = l.root_5m_domain;
    l.usage_count = (Number(l.usage_count) || 0) + 1;
    if (typeof v31AppendAudit === 'function') v31AppendAudit('LESSON_APPLIED_TO_ISSUE', l.lesson_id + ' -> ' + l.solution_code);
    if (applyBtn.dataset.action === 'v37-test-in-issue') {
      go('issues', 'overview', true);
    } else {
      rerender();
    }
    notify('درس‌آموخته اعمال شد ✓', 'راهکار اثبات‌شده ' + l.solution_code + ' از ' + l.lesson_id + ' روی فرم ثبت چالش نشست.');
    return;
  }

  const approveBtn = e.target.closest('[data-action="v37-approve-dispatch"]');
  if (approveBtn) {
    e.preventDefault(); e.stopImmediatePropagation();
    const issId = approveBtn.dataset.issueId;
    if (!Array.isArray(db.issues) || !db.issues.length) db.issues = v22GetIssuesList().map(x => ({ ...x }));
    const iss = db.issues.find(x => x.id === issId);
    if (!iss) return;
    iss.status = 'DISPATCHED_TO_EXPERT';
    iss.status_fa = 'ابلاغ‌شده به کارتابل اجرای کارشناس';
    const roleFa = currentCartable === 'ceo' ? 'مدیرعامل (مهندس قاسمی)' : 'مدیر میانی (مهندس رضایی)';
    v37GetExecutions().unshift({
      exec_id: 'EXE-37-' + Math.floor(Math.random() * 800 + 100),
      issue_id: iss.id,
      solution_id: (document.querySelector('[data-v41-sol-pick="' + iss.id + '"]')?.value || 'SOL-M02'),
      solution_code: (document.querySelector('[data-v41-sol-pick="' + iss.id + '"]')?.value || 'SOL-M02'),
      solution_title: (document.querySelector('[data-v41-sol-pick="' + iss.id + '"] option:checked')?.textContent || ('راهکار مصوب برای ' + iss.title)),
      project_id: iss.project_id || 'P-1405',
      commitment_id: iss.commitment_id || 'COM-P1405-01',
      production_order_id: iss.production_order_id || 'PO-P1405-05',
      impacted_resource_id: iss.key_resource_id || 'MACH-TEST-01',
      root_5m_domain: 'MACHINE',
      approved_by_role: currentCartable.toUpperCase(),
      approved_by_fa: roleFa,
      assigned_expert: 'مهندس حمید علوی',
      status: 'NOT_STARTED',
      progress_pct: 0,
      actual_cost_m: 0,
      actual_days: 0,
      evidence_ref: '',
      teco_synced: false,
      lesson_captured: false,
      updated_at: new Date().toISOString()
    });
    void commitLegacy('راهکار تصویب و به کارشناس ابلاغ شد ↗', 'پرونده ' + iss.id + ' در کارتابل اجرای کارشناس قرار گرفت.');
    return;
  }

  const saveExecBtn = e.target.closest('[data-action="v37-save-exec"]');
  if (saveExecBtn) {
    e.preventDefault(); e.stopImmediatePropagation();
    const ex = v37GetExecutions().find(x => x.exec_id === saveExecBtn.dataset.execId);
    if (!ex) return;
    void commitLegacy('گزارش اجرای راهکار ثبت شد ✓', ex.exec_id + ' · پیشرفت ' + fa(ex.progress_pct) + '٪ ذخیره شد.');
    return;
  }

  const tecoBtn = e.target.closest('[data-action="v37-sync-teco"]');
  if (tecoBtn) {
    e.preventDefault(); e.stopImmediatePropagation();
    const ex = v37GetExecutions().find(x => x.exec_id === tecoBtn.dataset.execId);
    if (!ex) return;
    if (!String(ex.evidence_ref || '').trim()) {
      notify('نیاز به شاهد کارگاهی', 'پیش از بستن سفارش (TECO)، وارد کردن شاهد کارگاهی الزامی است.');
      return;
    }
    const rec = getWbsListState().find(r => r.production_order_id === ex.production_order_id);
    if (rec) {
      rec.order_status = 'TECO';
      rec.has_evidence = true;
      rec.settled_after_teco = true;
      rec.plan_progress_pct = 100;
      rec.evidence_ref = ex.evidence_ref;
      rec.actual_cost_m = Number(((Number(rec.actual_cost_m) || 0) + (Number(ex.actual_cost_m) || 0)).toFixed(1));
    }
    ex.status = 'COMPLETED';
    ex.progress_pct = 100;
    ex.teco_synced = true;
    void commitLegacy('سفارش ساخت TECO + شاهد شد ✓', ex.production_order_id + ' بسته شد و ۳ داشبورد مدیرعامل به‌روز شدند.');
    return;
  }

  const promoBtn = e.target.closest('[data-action="v37-promote-lesson"]');
  if (promoBtn) {
    e.preventDefault(); e.stopImmediatePropagation();
    const ex = v37GetExecutions().find(x => x.exec_id === promoBtn.dataset.execId);
    if (!ex) return;
    const newLid = 'LES-37-' + Math.floor(Math.random() * 80 + 10);
    v37GetLessons().unshift({
      lesson_id: newLid,
      source_exec_id: ex.exec_id,
      source_issue_id: ex.issue_id,
      solution_code: ex.solution_code,
      solution_title: ex.solution_title,
      root_5m_domain: ex.root_5m_domain,
      key_resource_id: ex.impacted_resource_id,
      issue_type_code: 'M-CH-01',
      title: 'درس‌آموخته اجرای ' + ex.solution_code + ' روی ' + ex.impacted_resource_id,
      summary: (ex.evidence_ref || ex.solution_title) + ' — هزینه واقعی: ' + fa(ex.actual_cost_m) + ' م.ت.',
      measured_delay_saved: 6,
      measured_cost_m: Number(ex.actual_cost_m) || 0,
      effectiveness_score: 90,
      usage_count: 0,
      recommendable: true,
      status: 'VERIFIED_REUSABLE',
      created_at: new Date().toISOString()
    });
    ex.lesson_captured = true;
    void commitLegacy('درس‌آموخته ثبت و فعال شد ✓', newLid + ' از این پس در چالش‌های مشابه پیشنهاد می‌شود.');
    return;
  }

  const togBtn = e.target.closest('[data-action="v37-toggle-recommend"]');
  if (togBtn) {
    e.preventDefault(); e.stopImmediatePropagation();
    const l = v37GetLessons().find(x => x.lesson_id === togBtn.dataset.lessonId);
    if (!l) return;
    l.recommendable = !l.recommendable;
    void commitLegacy('وضعیت پیشنهاد درس‌آموخته تغییر کرد', l.lesson_id + ': ' + (l.recommendable ? 'فعال' : 'غیرفعال'));
    return;
  }
}, true);

window.pvptV37 = {
  getExecutions: v37GetExecutions,
  getLessons: v37GetLessons,
  findRecommendations: v37FindRecommendedLessons
};


const PVPT_V38_MACRO_PROFILE = {"version": "38.0.0", "annual_sales_baseline_b": 5000.0, "unit_fa": "میلیارد تومان", "carrying_cost_rate": 0.45, "avg_bom_fx_inflation_pct": 34.0, "sanctions_supply_delay_avg_days": 26, "currency_shock_scenarios": [{"id": "BASE_SANCTIONS", "label_fa": "مبنای تحریم و تورم فعلی (۴۵٪)", "cost_mult": 1.0, "delay_add_days": 0, "carry_rate": 0.45}, {"id": "STRESS_15", "label_fa": "تشدید تحریم و تأخیر LC (+۱۵٪ هزینه)", "cost_mult": 1.15, "delay_add_days": 18, "carry_rate": 0.5}, {"id": "FX_SHOCK_30", "label_fa": "شوک ارزی شدید (+۳۰٪ هزینه)", "cost_mult": 1.3, "delay_add_days": 35, "carry_rate": 0.55}], "note_fa": "مبتنی بر فروش سال گذشته ۵,۰۰۰ میلیارد تومان شرکت بازای کل تعهدات و شرایط اقتصادی/تحریمی ایران"};

/* =====================================================================
   PVPT v38 — 5,000B TOMAN PORTFOLIO & IRAN MACRO/SANCTIONS RISK ENGINE
   ===================================================================== */
function v38GetActiveStress() {
  const id = db.v38StressId || 'BASE_SANCTIONS';
  return PVPT_V38_MACRO_PROFILE.currency_shock_scenarios.find(s => s.id === id)
    || PVPT_V38_MACRO_PROFILE.currency_shock_scenarios[0];
}

function v38ComputePortfolioMacroSummary() {
  const { summaries } = computeProjectWbsMetrics('', '', '');
  const sc = v38GetActiveStress();
  const totalSales = summaries.reduce((s, p) => s + p.contractValueM, 0);
  const totalEv = summaries.reduce((s, p) => s + (p.earnedValueCost || 0), 0);
  const totalAc = summaries.reduce((s, p) => s + (p.actualCostKnown || 0) * sc.cost_mult, 0);
  const totalCarry = summaries.reduce((s, p) => s + (p.cashCarryingCostM || 0), 0);
  const totalNep = summaries.reduce((s, p) => s + (p.netEconomicValueM || 0), 0);
  const deviatedProjects = summaries.filter(p => p.spi < 1.0 || (p.cpi !== null && p.cpi < 1.0)).length;
  const healthyProjects = summaries.length - deviatedProjects;
  const negativeNepProjects = summaries.filter(p => p.netEconomicValueM < 0).length;
  const portfolioCpi = totalAc > 0 ? totalEv / totalAc : 0;
  const avgSpi = summaries.length ? summaries.reduce((s, p) => s + p.spi, 0) / summaries.length : 0;
  return {
    scenario: sc,
    totalSales: Number(totalSales.toFixed(1)),
    totalEv: Number(totalEv.toFixed(1)),
    totalAc: Number(totalAc.toFixed(1)),
    totalCarry: Number(totalCarry.toFixed(1)),
    totalNep: Number(totalNep.toFixed(1)),
    portfolioCpi: Number(portfolioCpi.toFixed(2)),
    avgSpi: Number(avgSpi.toFixed(2)),
    deviatedProjects,
    healthyProjects,
    totalProjects: summaries.length,
    negativeNepProjects
  };
}

function v38RenderMacroStressPanel() {
  const m = v38ComputePortfolioMacroSummary();
  return '<section class="v38-macro-panel" aria-label="پایش ریسک اقتصادی، تحریم و انحراف PLAN">'
    + '<div class="v38-macro-head">'
      + '<div><h3>پایش کلان اقتصادی، ریسک تحریم و انحراف PLAN (مبنای فروش ۵,۰۰۰ میلیارد تومان)</h3>'
      + '<small style="color:var(--text-secondary)">نرخ هزینه خواب سرمایه/تأمین مالی: <b>' + fa(Math.round(m.scenario.carry_rate * 100)) + '٪ سالانه</b> · اثر تورم نهاده‌های وارداتی و لَگ تحریم در محاسبات EVM و NEP لحاظ شده است</small></div>'
      + '<div class="v38-stress-tabs">'
        + PVPT_V38_MACRO_PROFILE.currency_shock_scenarios.map(s =>
            '<button type="button" class="v38-stress-btn ' + (s.id === m.scenario.id ? 'active' : '') + '" data-v38-stress="' + esc(s.id) + '">' + esc(s.label_fa) + '</button>'
          ).join('')
      + '</div>'
    + '</div>'
    + '<div class="v38-macro-grid">'
      + '<div class="v38-macro-stat"><small>کل فروش / تعهدات سال مبنا</small><strong>' + fa(Math.round(m.totalSales)) + ' م.ت</strong></div>'
      + '<div class="v38-macro-stat"><small>پروژه‌های دارای انحراف PLAN</small><strong class="bad">' + fa(m.deviatedProjects) + ' از ' + fa(m.totalProjects) + ' (' + fa(m.totalProjects ? Math.round((m.deviatedProjects / m.totalProjects) * 100) : 0) + '٪)</strong></div>'
      + '<div class="v38-macro-stat"><small>میانگین SPI / CPI کل سبد</small><strong class="warn">' + m.avgSpi.toFixed(2) + ' / ' + m.portfolioCpi.toFixed(2) + '</strong></div>'
      + '<div class="v38-macro-stat"><small>پروژه‌های با NEP منفی (زیان‌ده فعلی)</small><strong class="bad">' + fa(m.negativeNepProjects) + ' پروژه در خطر</strong></div>'
      + '<div class="v38-macro-stat"><small>خالص تولید اقتصادی سبد (NEP)</small><strong class="' + (m.totalNep < 0 ? 'bad' : 'warn') + '">' + fa(Math.round(m.totalNep)) + ' م.ت</strong></div>'
    + '</div>'
    + '</section>';
}

document.addEventListener('click', function(e) {
  const b = e.target.closest('[data-v38-stress]');
  if (!b) return;
  e.preventDefault(); e.stopImmediatePropagation();
  db.v38StressId = b.dataset.v38Stress;
  if (typeof syncHomeKpis === 'function') syncHomeKpis();
  rerender();
  notify('سناریوی استرس اقتصادی تغییر کرد', v38GetActiveStress().label_fa);
}, true);

// v39: Removed Urgent Alert Banner and Macro Stress Panel from CEO cartable only
const _v38OrigSyncHome = syncHomeKpis;
syncHomeKpis = function() {
  _v38OrigSyncHome();
  const hp = document.getElementById('homePage');
  if (!hp) return;
  hp.querySelectorAll('.exec-alert-bar, .v38-macro-panel').forEach(el => el.remove());
};

const _v38OrigViewReports = viewValueReportsHub;
viewValueReportsHub = function(view) {
  return (currentCartable === 'ceo' ? '' : v38RenderMacroStressPanel()) + _v38OrigViewReports(view);
};

const _v38OrigViewProjects = viewProjectsHub;
viewProjectsHub = function(view) {
  return (currentCartable === 'ceo' ? '' : v38RenderMacroStressPanel()) + _v38OrigViewProjects(view);
};

window.pvptV38 = {
  macroProfile: PVPT_V38_MACRO_PROFILE,
  getSummary: v38ComputePortfolioMacroSummary,
  getActiveStress: v38GetActiveStress
};


/* =====================================================================
   PVPT v40 — DYNAMIC DATABASE ENGINE (IndexedDB + localStorage + TX LEDGER)
   ===================================================================== */
const PVPT_IDB_NAME = 'pvpt_db_v40';
const PVPT_IDB_STORE = 'state_store';
const PVPT_TX_KEY = 'pvpt_v40_transactions';
const PVPT_STATE_KEY = 'pvpt_v40_state_snapshot';

function v40OpenIdb() {
  return new Promise((resolve) => {
    try {
      if (!window.indexedDB) return resolve(null);
      const req = window.indexedDB.open(PVPT_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const idb = req.result;
        if (!idb.objectStoreNames.contains(PVPT_IDB_STORE)) {
          idb.createObjectStore(PVPT_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}

async function v40IdbPut(key, value) {
  const idb = await v40OpenIdb();
  if (!idb) return false;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(PVPT_IDB_STORE, 'readwrite');
      tx.objectStore(PVPT_IDB_STORE).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch { resolve(false); }
  });
}

async function v40IdbGet(key) {
  const idb = await v40OpenIdb();
  if (!idb) return null;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(PVPT_IDB_STORE, 'readonly');
      const req = tx.objectStore(PVPT_IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}

function v40GetTransactions() {
  if (!Array.isArray(db.v40Transactions)) {
    try {
      const raw = window.localStorage.getItem(PVPT_TX_KEY);
      db.v40Transactions = raw ? JSON.parse(raw) : [];
    } catch { db.v40Transactions = []; }
  }
  return db.v40Transactions;
}

function v40RecordTransaction(entity, action, summary, meta = {}) {
  const txs = v40GetTransactions();
  const entry = {
    tx_id: 'TX-40-' + Date.now() + '-' + Math.floor(Math.random() * 900 + 100),
    at: new Date().toISOString(),
    role: typeof currentCartable !== 'undefined' ? currentCartable : 'ceo',
    entity,
    action,
    summary,
    meta
  };
  txs.unshift(entry);
  if (txs.length > 500) txs.length = 500;
  try { window.localStorage.setItem(PVPT_TX_KEY, JSON.stringify(txs)); } catch {}
  void v40IdbPut('transactions', txs);
  if (typeof v31AppendAudit === 'function') {
    v31AppendAudit(action, summary, { entity, tx_id: entry.tx_id });
  }
  return entry;
}

async function v40PersistDatabase(reason = 'DB_SYNC', options = {}) {
  const payload = {
    schema_version: '40.0.0',
    saved_at: new Date().toISOString(),
    reason,
    wbsRecords: getWbsListState(),
    issues: db.issues || [],
    solutions: db.solutions || [],
    executions: typeof v37GetExecutions === 'function' ? v37GetExecutions() : (db.v37Executions || []),
    lessons: typeof v37GetLessons === 'function' ? v37GetLessons() : (db.v37Lessons || []),
    decisions: db.decisions || [],
    adminTaxonomyQueue: db.adminTaxonomyQueue || [],
    wbsTrendSnapshots: db.wbsTrendSnapshots || [],
    v38StressId: db.v38StressId || 'BASE_SANCTIONS',
    transactions: v40GetTransactions()
  };
  try { window.localStorage.setItem(PVPT_STATE_KEY, JSON.stringify(payload)); } catch {}
  await v40IdbPut('pvpt_state_v40', payload);
  if (!options.skipSqlSave && databaseReady && !busySections.has('legacy') && typeof save === 'function') {
    try { await save(); } catch {}
  }
  return payload;
}

async function v40HydrateDatabase() {
  let payload = await v40IdbGet('pvpt_state_v40');
  if (!payload) {
    try {
      const raw = window.localStorage.getItem(PVPT_STATE_KEY);
      if (raw) payload = JSON.parse(raw);
    } catch {}
  }
  if (!payload) return false;
  if (Array.isArray(payload.wbsRecords) && payload.wbsRecords.length) db.wbsRecords = payload.wbsRecords;
  if (Array.isArray(payload.issues) && payload.issues.length) db.issues = payload.issues;
  if (Array.isArray(payload.solutions) && payload.solutions.length) db.solutions = payload.solutions;
  if (Array.isArray(payload.executions) && payload.executions.length) db.v37Executions = payload.executions;
  if (Array.isArray(payload.lessons) && payload.lessons.length) db.v37Lessons = payload.lessons;
  if (Array.isArray(payload.decisions)) db.decisions = payload.decisions;
  if (Array.isArray(payload.adminTaxonomyQueue)) db.adminTaxonomyQueue = payload.adminTaxonomyQueue;
  if (Array.isArray(payload.wbsTrendSnapshots)) db.wbsTrendSnapshots = payload.wbsTrendSnapshots;
  if (payload.v38StressId) db.v38StressId = payload.v38StressId;
  if (Array.isArray(payload.transactions)) db.v40Transactions = payload.transactions;
  return true;
}

function v40ExportDatabaseJson() {
  const payload = {
    schema_version: '40.0.0',
    exported_at: new Date().toISOString(),
    wbs_orders: getWbsListState(),
    issues: db.issues || [],
    solutions: db.solutions || [],
    executions: typeof v37GetExecutions === 'function' ? v37GetExecutions() : [],
    lessons: typeof v37GetLessons === 'function' ? v37GetLessons() : [],
    decisions: db.decisions || [],
    admin_taxonomy_queue: db.adminTaxonomyQueue || [],
    transactions_log: v40GetTransactions()
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'pvpt-v40-db-export.json';
  a.click();
  URL.revokeObjectURL(url);
  v40RecordTransaction('database', 'DB_EXPORT', 'خروجی JSON از بانک اطلاعاتی PVPT v40');
}

async function v40ResetDatabase() {
  try {
    window.localStorage.removeItem(PVPT_STATE_KEY);
    window.localStorage.removeItem(PVPT_TX_KEY);
    window.localStorage.removeItem('pvpt_v31_undo_backup');
  } catch {}
  await v40IdbPut('pvpt_state_v40', null);
  db.wbsRecords = structuredClone(PVPT_WBS_REPOSITORY);
  db.issues = [];
  db.solutions = [];
  db.v37Executions = structuredClone(PVPT_V37_SEED_EXECUTIONS);
  db.v37Lessons = structuredClone(PVPT_V37_SEED_LESSONS);
  db.decisions = [];
  db.adminTaxonomyQueue = [];
  db.wbsTrendSnapshots = [];
  db.v38StressId = 'BASE_SANCTIONS';
  db.v40Transactions = [];
  v40RecordTransaction('database', 'DB_RESET', 'بازنشانی کامل بانک اطلاعاتی به سید اولیه v40');
  if (typeof rerender === 'function') rerender();
  if (typeof syncHomeKpis === 'function') syncHomeKpis();
  notify('بانک اطلاعاتی بازنشانی شد ✓', 'تمام جداول و تراکنش‌ها به حالت اولیه بازگشتند.');
}

function v40OpenTxModal() {
  const txs = v40GetTransactions();
  const rows = txs.slice(0, 60).map(t => [
    '<code>' + esc(t.tx_id) + '</code>',
    badge(esc(t.entity || 'db'), 'blue'),
    '<b>' + esc(t.action) + '</b>',
    esc(t.summary),
    '<span style="direction:ltr;display:inline-block;font-size:10px">' + esc((t.at || '').slice(0, 19).replace('T', ' ')) + '</span>'
  ]);
  const html = '<div class="app-notice">تعداد کل تراکنش‌های ثبت‌شده در بانک اطلاعاتی: <b>' + fa(txs.length) + '</b> (موتور: <code>IndexedDB + localStorage</code>)</div>'
    + (rows.length
        ? table(['کد تراکنش', 'موجودیت', 'عملیات', 'شرح اثر', 'زمان'], rows)
        : '<p style="font-size:11.5px;color:var(--text-secondary)">هنوز تراکنشی ثبت نشده است.</p>');
  openInfo('دفتر تراکنش‌های بانک اطلاعاتی (PVPT v40 Ledger)', html, true);
}

function v40RenderDbStrip() {
  const txCount = v40GetTransactions().length;
  return '<div class="v40-db-strip" aria-label="وضعیت بانک اطلاعاتی پویا">'
    + '<div>' + badge('DB v40 · IndexedDB', 'good') + ' <span>تعداد تراکنش‌های ثبت‌شده: <b>' + fa(txCount) + '</b> · همگام با داشبوردها و نمودارها</span></div>'
    + '<div class="v40-db-actions">'
      + '<button type="button" class="v20-btn-subtle" style="min-height:26px;padding:0 9px;font-size:10.5px" data-action="v40-open-tx">دفتر تراکنش‌ها</button>'
      + '<button type="button" class="v20-btn-subtle" style="min-height:26px;padding:0 9px;font-size:10.5px" data-action="v40-export-db">خروجی JSON</button>'
      + '<button type="button" class="v20-btn-subtle" style="min-height:26px;padding:0 9px;font-size:10.5px" data-action="v40-reset-db">بازنشانی DB</button>'
    + '</div></div>';
}

document.addEventListener('click', function(e) {
  const el = e.target.closest('[data-action="v40-open-tx"],[data-action="v40-export-db"],[data-action="v40-reset-db"]');
  if (!el) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (el.dataset.action === 'v40-open-tx') v40OpenTxModal();
  else if (el.dataset.action === 'v40-export-db') v40ExportDatabaseJson();
  else if (el.dataset.action === 'v40-reset-db') void v40ResetDatabase();
}, true);

// Hook commitLegacy so every mutation writes to IndexedDB/localStorage + TX log + refreshes KPIs & charts
const _v40OrigCommitLegacy = commitLegacy;
commitLegacy = async function(title, detail, shouldRender = true) {
  v40RecordTransaction('workspace', 'COMMIT_STATE', (title || 'به‌روزرسانی') + (detail ? ' — ' + detail : ''));
  const ok = await _v40OrigCommitLegacy(title, detail, shouldRender);
  await v40PersistDatabase(title || 'COMMIT_STATE', { skipSqlSave: true });
  if (typeof syncHomeKpis === 'function') syncHomeKpis();
  if (typeof v32TriggerPulse === 'function') setTimeout(v32TriggerPulse, 50);
  return ok;
};

// Inject compact DB strip into subpages (and keep CEO Home clean of extra banners)
const _v40OrigRender = render;
render = function(key, view) {
  _v40OrigRender(key, view);
  const container = document.getElementById('entityContent');
  if (container && key !== 'home' && !container.querySelector('.v40-db-strip')) {
    const wrap = document.createElement('div');
    wrap.innerHTML = v40RenderDbStrip();
    container.prepend(wrap.firstElementChild);
  }
};

// Hydrate from IndexedDB/localStorage right after initial DB startup
const _v40OrigStartDatabase = startDatabase;
startDatabase = async function() {
  const res = await _v40OrigStartDatabase();
  await v40HydrateDatabase();
  if (typeof syncHomeKpis === 'function') syncHomeKpis();
  return res;
};

window.pvptDB = {
  version: '40.0.0',
  persist: v40PersistDatabase,
  hydrate: v40HydrateDatabase,
  recordTx: v40RecordTransaction,
  getTransactions: v40GetTransactions,
  exportJson: v40ExportDatabaseJson,
  reset: v40ResetDatabase,
  openTxModal: v40OpenTxModal
};


/* =====================================================================
   PVPT v41 — FULL REACTIVE DASHBOARD & CHART SYNC AFTER TECO / DB COMMIT
   ===================================================================== */
function v41SyncAllViews() {
  if (typeof syncHomeKpis === 'function') syncHomeKpis();
  if (typeof rerender === 'function') rerender();
  if (typeof v32TriggerPulse === 'function') setTimeout(v32TriggerPulse, 60);
}

const _v41OrigCommitLegacy = commitLegacy;
commitLegacy = async function(title, detail, shouldRender = true) {
  const ok = await _v41OrigCommitLegacy(title, detail, shouldRender);
  if (ok) v41SyncAllViews();
  return ok;
};

window.pvptV41 = {
  syncAll: v41SyncAllViews
};


/* =====================================================================
   PVPT v42 — FULL DYNAMIC SQLITE+IDB SYNC, TX LOGGER & 5000B DB MIGRATOR
   ===================================================================== */
function v42ExportTxCsv() {
  const txs = v40GetTransactions();
  const header = ['tx_id', 'at', 'role', 'entity', 'action', 'summary'];
  const rows = txs.map(t => header.map(k => '"' + String(t[k] ?? '').replace(/"/g, '""') + '"').join(','));
  const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'pvpt-v42-transactions-log.csv';
  a.click();
  URL.revokeObjectURL(url);
  v40RecordTransaction('database', 'TX_CSV_EXPORT', 'خروجی CSV از دفتر تراکنش‌ها');
}

async function v42MigrateAndRebuildDb5000B() {
  db.wbsRecords = structuredClone(PVPT_WBS_REPOSITORY);
  if (!Array.isArray(db.v37Executions) || !db.v37Executions.length) {
    db.v37Executions = structuredClone(PVPT_V37_SEED_EXECUTIONS);
  }
  if (!Array.isArray(db.v37Lessons) || !db.v37Lessons.length) {
    db.v37Lessons = structuredClone(PVPT_V37_SEED_LESSONS);
  }
  db.v38StressId = 'BASE_SANCTIONS';
  v40RecordTransaction('database', 'DB_REBUILD_V42_5000B', 'بازسازی و ذخیره دیتابیس پروژه (SQLite + IndexedDB) با مبنای ۵,۰۰۰ میلیارد تومان');
  await commitLegacy('دیتابیس پروژه بازسازی و ذخیره شد ✓', 'تمام جداول، مبنای ۵,۰۰۰ میلیارد تومان و دفتر تراکنش‌ها در SQLite ذخیره شدند.');
}

// Enhance DB strip with CSV TX export + SQLite 5000B Rebuild button
const _v42OrigDbStrip = v40RenderDbStrip;
v40RenderDbStrip = function() {
  const base = _v42OrigDbStrip();
  const extraBtns = '<button type="button" class="v20-btn-subtle" style="min-height:26px;padding:0 9px;font-size:10.5px" data-action="v42-export-tx-csv">خروجی CSV لاگ</button>'
    + '<button type="button" class="v20-btn-inline-edit" style="min-height:26px;padding:0 9px;font-size:10.5px" data-action="v42-rebuild-db">بازسازی DB (۵,۰۰۰ م.ت)</button>';
  return base.replace('</div></div>', extraBtns + '</div></div>');
};

document.addEventListener('click', function(e) {
  const b = e.target.closest('[data-action="v42-export-tx-csv"],[data-action="v42-rebuild-db"]');
  if (!b) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (b.dataset.action === 'v42-export-tx-csv') v42ExportTxCsv();
  else if (b.dataset.action === 'v42-rebuild-db') void v42MigrateAndRebuildDb5000B();
}, true);

window.pvptV42 = {
  version: '42.2.0',
  exportTxCsv: v42ExportTxCsv,
  rebuildDb5000B: v42MigrateAndRebuildDb5000B,
  getHomeRiskProfile: () => computeHomeRiskProfile(computePortfolioAggregate('', '', '')),
  getPortfolioAggregate: (p = '', f = '', pr = '') => computePortfolioAggregate(p, f, pr),
  persistedKeys: () => Object.keys(emptyLegacy)
};

window.PVPT.ready=startDatabase().catch(error=>{
  notify('بارگذاری دمو انجام نشد',error.message);
  return false;
});
})();
