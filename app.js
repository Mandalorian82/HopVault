'use strict';
const $=id=>document.getElementById(id), status=t=>$('status').textContent=t;
let db,user,state={stock:[],archive:[]},view='Bestand',busy=false;
const places=['Bestellt','Kühlschrank Garage','Kühlschrank','Weinkühlschrank','Ungeklärt'];
// Accept both current codes and legacy code 4 on import/migration.
const placeFromCode=v=>({'1':'Kühlschrank Garage','2':'Kühlschrank','3':'Weinkühlschrank','4':'Kühlschrank Garage','Bestellt':'Bestellt','Kühlschrank':'Kühlschrank','Kühlschrank Garage':'Kühlschrank Garage','Weinkühlschrank':'Weinkühlschrank'}[String(v).trim()]||'Ungeklärt');
const exportPlace=b=>({'Kühlschrank':2,'Kühlschrank Garage':1,'Weinkühlschrank':3}[b.place]??(b.place==='Ungeklärt'?b.legacyPlace:b.place));
const tabs=['SL1','SL2','SL3','Bestand','Jetzt trinken','MyHop'];
const today=()=>new Date().toISOString().slice(0,10), id=()=>crypto.randomUUID();
const text=v=>v==null?'':String(v), date=v=>v instanceof Date?v.toISOString().slice(0,10):typeof v==='number'?new Date(Date.UTC(1899,11,30)+v*86400000).toISOString().slice(0,10):text(v);
const keyOf=b=>[b.brewery,b.name].map(s=>text(s).trim().toLowerCase()).join('|');

// Original spreadsheet planning dates, not MHD or measured freshness.
const excelPlans = {"apex|lucid vortex ipa": {"planned": "2026-09-01", "ordered": "2026-07-01"}, "electric bear|i see pride, i see power": {"planned": "2026-09-01", "ordered": "2026-07-20"}, "vocation|crush hour": {"planned": "2026-09-01", "ordered": "2026-08-18"}, "åben|bryg 61": {"planned": "2026-10-01", "ordered": "2025-11-03"}, "electric bear|hazed & confused": {"planned": "2026-10-01", "ordered": "2026-07-20"}, "electric bear|the really really pharcyde": {"planned": "2026-10-01", "ordered": "2026-07-20"}, "electric bear|werrrd!": {"planned": "2026-10-01", "ordered": "2026-07-20"}, "garage beer co.|drumsticks": {"planned": "2026-10-01", "ordered": "2026-07-27"}, "garage beer co.|viduka": {"planned": "2026-10-01", "ordered": "2026-07-27"}, "basqueland|the attenbrew": {"planned": "2026-10-01", "ordered": "2026-08-15"}, "neon raptor|retro racer": {"planned": "2026-10-01", "ordered": "2026-05-13"}, "nepo|matcha ipa non alcoholic": {"planned": "2026-10-01", "ordered": "2026-09-01"}, "oso|money": {"planned": "2026-10-01", "ordered": "2026-01-13"}, "polly's brew co.|root & stem": {"planned": "2026-10-01", "ordered": "2026-06-16"}, "polly's brew co.|street rod": {"planned": "2026-10-01", "ordered": "2026-06-16"}, "redwillow|west coast pale": {"planned": "2026-10-01", "ordered": "2025-08-08"}, "redwillow|wreckless": {"planned": "2026-10-01", "ordered": "2025-08-08"}, "redwillow|weightless": {"planned": "2026-10-01", "ordered": "2025-08-08"}, "blackout|fiasco": {"planned": "2026-11-01", "ordered": "2026-09-16"}, "cloudwater|fresh af": {"planned": "2026-11-01", "ordered": "2026-09-11"}, "locals only|liquid smoke": {"planned": "2026-11-01", "ordered": "2026-10-14"}, "nepo|hoppy pils non alcoholic": {"planned": "2026-11-01", "ordered": "2026-09-01"}, "oso|cause & effect": {"planned": "2026-11-01", "ordered": "2026-08-19"}, "pentrich|are you friendly pirates": {"planned": "2026-11-01", "ordered": "2026-09-09"}, "pentrich|confeti moment": {"planned": "2026-11-01", "ordered": "2026-09-09"}, "polly's brew co.|casual afterlife": {"planned": "2026-11-01", "ordered": "2026-08-23"}, "polly's brew co.|pineapple krush": {"planned": "2026-11-01", "ordered": "2026-08-23"}, "spartacus|haven": {"planned": "2026-11-01", "ordered": "2026-10-14"}, "track|newhouse": {"planned": "2026-11-01", "ordered": "2026-06-26"}, "two flints|ddh nectaron": {"planned": "2026-11-01", "ordered": "2026-10-04"}, "vocation|love & hate": {"planned": "2026-11-01", "ordered": "2026-08-18"}, "basqueland|x-ray eyes": {"planned": "2026-12-01", "ordered": "2026-01-13"}, "blackout|double aura": {"planned": "2026-12-01", "ordered": "2026-09-16"}, "cerv. equilibrew|upside down": {"planned": "2026-12-01", "ordered": "2026-10-14"}, "garage beer co.|lalas": {"planned": "2026-12-01", "ordered": "2026-07-27"}, "nepo|free panda": {"planned": "2026-12-01", "ordered": "2026-09-01"}, "nepo|rasperry berliner weisse": {"planned": "2026-12-01", "ordered": "2026-09-01"}, "octopus|octopus' garden": {"planned": "2026-12-01", "ordered": "2026-10-14"}, "oso|badlands": {"planned": "2026-12-01", "ordered": "2026-08-19"}, "oso|hop slop": {"planned": "2026-12-01", "ordered": "2026-08-19"}, "oso|la leche - crosby kiwi blend": {"planned": "2026-12-01", "ordered": "2026-08-19"}, "oso|rambler": {"planned": "2026-12-01", "ordered": "2026-01-13"}, "pentrich|hammock district": {"planned": "2026-12-01", "ordered": "2026-09-09"}, "tesla|double nikola": {"planned": "2026-12-01", "ordered": "2026-10-14"}, "vocation|tiger trail": {"planned": "2026-12-01", "ordered": "2026-08-18"}, "vocation|life & death": {"planned": "2027-01-01", "ordered": "2026-08-18"}, "cloudwater|lo": {"planned": "2027-02-01", "ordered": "2026-09-11"}, "two flints|time to move on": {"planned": "2026-12-01", "ordered": "2026-10-04"}, "two flints|never end": {"planned": "2026-12-01", "ordered": "2026-10-04"}, "two flints|ddh mosaic wc ipa": {"planned": "2027-01-01", "ordered": "2026-10-04"}};
const christmasNames = new Set(["from the bine", "mania", "september", "su su maru", "nemo", "dora #93"]);
function isChristmas(b){return text(b.brewery).trim().toLowerCase()==='badlands'&&christmasNames.has(text(b.name).trim().toLowerCase())&&b.ordered==='2026-11-25';}
function refreshImportedPlans(n){
 if(n.drinkWindowRevision===1)return false;
 for(const b of n.stock){const old=excelPlans[keyOf(b)];if(old&&b.ordered===old.ordered&&b.planned===old.planned){b.originalExcelPlan=b.planned;b.planned='';}if(isChristmas(b)){b.occasionStart='2026-12-24';b.occasionEnd='2026-12-31';}}
 n.drinkWindowRevision=1;return true;
}

function el(tag,t,parent){const e=document.createElement(tag);e.textContent=t;parent?.append(e);return e}
function btn(t,p,fn){const e=el('button',t,p);e.type='button';e.onclick=fn;return e}
async function save(next){if(busy)throw Error('Speicherung läuft');busy=true;try{const {error}=await db.from('hopvault_rows').upsert({user_id:user.id,data:next,updated_at:new Date().toISOString()});if(error)throw error;state=next;render();status('Gespeichert');}finally{busy=false}}
async function action(fn){try{await fn()}catch(e){status('Fehler: '+e.message)}}
$('url').value=localStorage.getItem('hv_url')||'https://ytpzwolovifmdnbosstj.supabase.co';$('email').value=localStorage.getItem('hv_email')||'';$('key').value=localStorage.getItem('hv_key')||'';
async function loadSession(u){user=u;const r=await db.from('hopvault_rows').select('data').eq('user_id',user.id).maybeSingle();if(r.error)throw r.error;state=r.data?.data||{stock:[],archive:[]}; $('login').hidden=true;$('main').hidden=false;$('topActions').hidden=false;$('pw').value='';render();status('Angemeldet');}
function client(){return supabase.createClient($('url').value.trim().replace(/\/rest\/v1\/?$|\/$/g,''),$('key').value.trim(),{auth:{persistSession:true,autoRefreshToken:true}});}
$('connect').onclick=()=>action(async()=>{db=client();const {data,error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('pw').value});if(error)throw error;localStorage.setItem('hv_email',$('email').value.trim());localStorage.setItem('hv_url',$('url').value.trim());localStorage.setItem('hv_key',$('key').value.trim());await loadSession(data.user);});
$('logout').onclick=()=>action(async()=>{await db.auth.signOut();location.reload()});
function switchView(t){view=t;for(const panel of [ready,hopPanel,smart,rulesPanel,myPanel,$('editor')])panel.hidden=true;$('tools').hidden=true;$('menuToggle').setAttribute('aria-expanded','false');render();window.scrollTo(0,0);}
for(const t of tabs){const e=btn(t,$('nav'),()=>switchView(t));e.dataset.cat=t;}
const filterToggle=btn('Filter',$('nav'),()=>{const open=$('filters').hidden;$('filters').hidden=!open;$('search').hidden=!open;filterToggle.setAttribute('aria-expanded',String(open));});filterToggle.id='filterToggle';filterToggle.setAttribute('aria-expanded','false');
$('menuToggle').onclick=()=>{const open=$('tools').hidden;$('tools').hidden=!open;$('menuToggle').setAttribute('aria-expanded',String(open));};
for(const t of ['Bestellt','Archiv','Sonstige'])btn(t,$('tools'),()=>switchView(t));
$('search').oninput=render;
const defaultRules={wet:[4,8],nz:[4,10],ddh:[5,10],hazy:[6,12],aroma:[6,12],ipa:[8,14],west:[8,16]};
const ruleNames={wet:'Wet Hop IPA',nz:'NZ / Galaxy / Nectaron / Superdelic',ddh:'DDH / TDH',hazy:'NEIPA / Hazy',aroma:'Citra / Mosaic / Strata',ipa:'IPA',west:'West Coast IPA'};
const validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v));
function estimate(b){
 if(!b.planned&&validDate(b.occasionStart)&&validDate(b.occasionEnd))return {end:b.occasionStart,source:'Weihnachtsbier',occasion:true,rangeEnd:b.occasionEnd};
 const manual=[b.planned,b.window].map(v=>/^\d{4}-\d{2}$/.test(v||'')?v+'-01':v).find(validDate);if(manual)return {end:manual,source:'Manuell'};
 if(!validDate(b.ordered))return null;
 const style=text(b.style).toLowerCase(), hops=text(b.hops).toLowerCase();
 if(!/ipa|pale ale|neipa|dipa|tipa|qipa|oat cream/.test(style))return null;
 const keys=[];if(/wet[ -]?hop/.test(style))keys.push('wet');if(/riwaka|nelson|peacharine|motueka|nectaron|galaxy|superdelic|rakau|wai[ -]?iti|kohatu|kohia|wakatu|pacific jade|pacifica|moutere/.test(hops)||/nz ipa|new zealand/.test(style))keys.push('nz');if(/ddh|tdh|dry hop/.test(style))keys.push('ddh');if(/hazy|neipa|new england|oat cream/.test(style))keys.push('hazy');if(/citra|mosaic|strata/.test(hops))keys.push('aroma');keys.push(/west coast|\bwc\b/.test(style)?'west':'ipa');
 const rules={...defaultRules,...(state.freshnessRules||{})};const k=keys.sort((a,b)=>(rules[a][0]+rules[a][1])-(rules[b][0]+rules[b][1]))[0];const lo=Math.min(16,Math.max(0,rules[k][0])),hi=Math.min(16,Math.max(lo,rules[k][1]));
 const base=Date.parse(b.ordered), day=86400000, start=new Date(base+lo*7*day).toISOString().slice(0,10), end=new Date(base+hi*7*day).toISOString().slice(0,10);let target=new Date(base+(lo+hi)*3.5*day).toISOString().slice(0,10);
 // MHD is separate; if known, avoid suggesting a later month.
 let m=text(b.mhd).trim(), cap='';if(validDate(m))cap=m;else{const match=m.match(/^(\d{1,2})[./-](\d{4})$/);if(match&&+match[1]>=1&&+match[1]<=12)cap=new Date(Date.UTC(+match[2],+match[1],0)).toISOString().slice(0,10);}
 if(b.sl==='SL1')target=new Date(Math.min(Date.parse(target),base+42*day)).toISOString().slice(0,10);
 const offset=({'Kühlschrank Garage':7,'Kühlschrank':0,'Weinkühlschrank':-7})[b.place]||0;target=new Date(Date.parse(target)+offset*day).toISOString().slice(0,10);if(cap&&cap<target)target=cap;if(b.sl==='SL1')target=new Date(Math.min(Date.parse(target),base+56*day)).toISOString().slice(0,10);
 return {end:target,source:ruleNames[k],start,rangeEnd:end};
}
function daysLeft(b){const e=estimate(b);return e?Math.round((Date.parse(e.end)-Date.parse(today()))/86400000):null;}
function monthLabel(v){return validDate(v)?new Intl.DateTimeFormat('de-CH',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(v+'T00:00:00Z')):'';}
function freshness(b){const e=estimate(b);if(e?.occasion)return 'Weihnachten: 24.–31. Dezember 2026';return e?monthLabel(e.end)+' · '+e.source+(e.start?' · Richtwert ab Bestellung':''):'Kein Trinkmonat';}
function displayHop(h){return text(h).split(/(\s+|-)/).map(w=>/^(hbc|cgj|cgx|t90|bbc|id7|cryo)$/i.test(w)&&!/^cryo$/i.test(w)?w.toUpperCase():w.charAt(0).toUpperCase()+w.slice(1)).join('');}
const hopKeys=b=>[...new Set(text(b.hops).split(/[,;\n]+/).map(hopEvidenceKey).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'));
const sortDate=b=>estimate(b)?.end||'';
const compareText=(a,b)=>text(a).localeCompare(text(b),'de',{numeric:true,sensitivity:'base'});
const placeOrder=b=>({'Kühlschrank':2,'Kühlschrank Garage':1,'Weinkühlschrank':3,'Bestellt':4,'Ungeklärt':5}[b.place]||6);
const allowedSort=['default','date','hop','place','brewery','name'];
const savedSort=localStorage.getItem('hv_sort');$('sortBy').value='default';
$('sortBy').onchange=()=>{localStorage.setItem('hv_sort',$('sortBy').value);render()};
$('filterHop').onchange=$('filterPlace').onchange=$('filterBrew').onchange=$('filterMonth').onchange=()=>render();$('recommend').onclick=()=>{switchView('Jetzt trinken');$('filters').hidden=$('search').hidden=true;filterToggle.setAttribute('aria-expanded','false');};
$('resetFilters').onclick=()=>{$('filterHop').value='';$('filterPlace').value='';$('search').value='';$('filterBrew').value='';$('filterMonth').value='';$('sortBy').value='default';render()};
const monthKey=b=>sortDate(b).slice(0,7);
const due=b=>{const e=estimate(b);return !!e&&(e.occasion?today()>=e.end:monthKey(b)<=today().slice(0,7));};
const displayGroup=b=>b.place==='Bestellt'?'Bestellt':due(b)?'Jetzt geniessen':monthKey(b)||'Ohne Trinkfenster';
function rowsFor(tab){return tab==='Archiv'?state.archive:state.stock.filter(b=>{if(tab==='Bestand')return true;if(tab==='Bestellt')return b.place==='Bestellt';if(b.place==='Bestellt')return false;if(tab==='Jetzt trinken')return quickPicks().some(x=>x.b.id===b.id);if(tab==='MyHop')return false;if(tab==='Sonstige')return !b.sl;return b.sl===tab;});}
function fillSelect(id,values,label){const s=$(id),prev=s.value;s.replaceChildren();el('option','Alle',s).value='';for(const v of values)el('option',label(v),s).value=v;s.value=values.includes(prev)?prev:'';}
function reminder(b,right){const now=due(b),soon=daysLeft(b)!==null&&daysLeft(b)<=28;if(['SL1','SL3'].includes(b.sl)){if(!now&&!soon)return;const wrap=el('span','',right);wrap.className='hop-indicator';wrap.title=now?'Trinkfenster erreicht':'Trinkfenster nähert sich';wrap.setAttribute('role','img');wrap.setAttribute('aria-label',wrap.title);wrap.innerHTML=`<svg viewBox="0 0 40 48" width="23" height="28" aria-hidden="true"><g stroke="#AE9052" stroke-width="1.8" stroke-linejoin="round" fill="${now?'#C9AE73':'none'}"><path d="M20 7 Q8 8 9 21 Q0 29 20 45 Q40 29 31 21 Q32 8 20 7Z"/><path d="M20 7 Q9 16 20 24 Q31 16 20 7Z"/><path d="M9 16 Q7 28 20 34 Q21 22 9 16Z"/><path d="M31 16 Q33 28 20 34 Q19 22 31 16Z"/><path d="M9 28 Q9 38 20 45 Q23 36 9 28Z"/><path d="M31 28 Q31 38 20 45 Q17 36 31 28Z"/><path d="M20 7 Q18 3 23 1" fill="none"/></g></svg>`;}else if(now){const star=el('span','☆',right);star.className='due-star';star.title='Trinkfenster erreicht';}}
function countExemplars(rows){return rows.reduce((sum,b)=>{const n=Number(b.qty??1);return sum+(Number.isFinite(n)&&n>=0?n:0);},0);}
function render(){
 for(const button of $('nav').querySelectorAll('button[data-cat]')){const tab=button.dataset.cat;button.textContent=`${tab} (${countExemplars(rowsFor(tab).filter(b=>tab!=='Bestand'||b.place!=='Bestellt'))})`;button.setAttribute('aria-pressed',String(tab===view));}
 const archive=view==='Archiv';$('filterPlace').disabled=archive||view==='Bestellt'||['1','2','3'].includes(view);
 const options=[...new Set((archive?state.archive:state.stock).flatMap(hopKeys))].sort(compareText);
 const sel=$('filterHop'),previous=sel.value;sel.replaceChildren();const all=el('option','Alle',sel);all.value='';for(const k of options){const o=el('option',displayHop(k),sel);o.value=k;}sel.value=options.includes(previous)?previous:'';
 const source=archive?state.archive:state.stock;
 fillSelect('filterBrew',[...new Set(source.map(b=>b.brewery).filter(Boolean))].sort(compareText),v=>v);
 fillSelect('filterMonth',[...new Set(source.filter(b=>b.place!=='Bestellt').map(monthKey).filter(Boolean))].sort(),v=>monthLabel(v+'-01'));
 $('filterMonth').disabled=archive;
 let rows=rowsFor(view);
 const q=$('search').value.toLowerCase(),hop=sel.value,place=$('filterPlace').value,sort=$('sortBy').value,brew=$('filterBrew').value,month=$('filterMonth').value;
 rows=rows.filter(b=>[b.name,b.brewery,b.style,b.hops].join(' ').toLowerCase().includes(q)&&(!hop||hopKeys(b).includes(hop))&&(archive||!place||b.place===place)&&(!brew||b.brewery===brew)&&(archive||!month||b.place!=='Bestellt'&&monthKey(b)===month));
 filterToggle.textContent='Filter'+([q,hop,place,brew,month].filter(Boolean).length?` (${[q,hop,place,brew,month].filter(Boolean).length})`:'');
 const stats=new Map(inferHopProfile(state).map(x=>[x.name,x]));
 const alphabetical=(a,b)=>compareText(a.brewery,b.brewery)||compareText(a.name,b.name);
 rows.sort((a,b)=>{let c=0;if(!archive){c=Number(a.place==='Bestellt')-Number(b.place==='Bestellt');if(c)return c;}if(sort==='default'||sort==='date'){if(!archive){c=Number(!due(a))-Number(!due(b));if(c)return c;}c=compareText((archive?text(a.archived).slice(0,7):monthKey(a))||'9999',(archive?text(b.archived).slice(0,7):monthKey(b))||'9999');if(c)return c;if(view==='SL1'&&sort==='default')return (Number(a.rank)||999)-(Number(b.rank)||999)||(affinity(b,stats)??-2)-(affinity(a,stats)??-2)||alphabetical(a,b);return alphabetical(a,b);}if(sort==='hop')c=compareText(hopKeys(a).join(', ')||'\uffff',hopKeys(b).join(', ')||'\uffff');else if(sort==='place')c=placeOrder(a)-placeOrder(b);else if(sort==='brewery')return alphabetical(a,b);return c||compareText(a.name,b.name);});
 const available=rows.filter(b=>b.place!=='Bestellt'),ordered=rows.filter(b=>b.place==='Bestellt');
 $('summary').textContent=`${view}: ${new Set((archive?rows:available).map(keyOf)).size} Sorten · ${countExemplars(archive?rows:available)} ${archive?'Archiveinträge':'verfügbar'}${ordered.length?' · '+countExemplars(ordered)+' bestellt':''}`;
 const p=$('list');p.replaceChildren();if(!rows.length){el('p','Keine passenden Biere.',p);return;}
 const grouped=!archive&&['default','date'].includes(sort);let lastGroup=null;
 for(const b of rows){const group=displayGroup(b);if(grouped&&group!==lastGroup){const heading=el('h2',/^\d{4}-\d{2}$/.test(group)?monthLabel(group+'-01'):group,p);heading.className='month-heading';lastGroup=group;}const a=el('article','',p);a.dataset.cat=archive?'Archiv':b.place==='Bestellt'?'Bestellt':b.sl||'Sonstige';const toggle=btn('',a,()=>{detail.hidden=!detail.hidden;toggle.setAttribute('aria-expanded',String(!detail.hidden));});toggle.className='beer-toggle';toggle.setAttribute('aria-expanded','false');
 const head=el('span','',toggle);head.className='beer-head';const brewery=el('strong',b.brewery,head);brewery.className='brewery';const title=el('span',' – '+b.name,head);title.className='beer-name';
 const meta=el('span',`${b.style} · ${b.abv==null?'?':b.abv} %`,toggle);meta.className='beer-meta';meta.style.display='block';
 const hops=el('span',text(b.hops).split(/[,;\n]+/).map(h=>displayHop(h.trim())).join(' · '),toggle);hops.className='beer-hops';hops.style.display='block';
 const loc=el('span',archive?[b.mark,b.archived].filter(Boolean).join(' · '):[b.place==='Bestellt'?'Bestellt':b.place==='Ungeklärt'?'Ort offen':'',b.occasionStart?'24.–31. Dezember 2026':!grouped&&b.place!=='Bestellt'&&sortDate(b)?monthLabel(sortDate(b)):''].filter(Boolean).join(' · '),toggle);loc.className='beer-date';loc.style.display='block';
 const right=el('div','',a);right.className='beer-right';if(!archive&&b.place!=='Bestellt')reminder(b,right);const qty=el('span',`${b.qty??1}×`,right);qty.className='storage '+(archive?'storage-neutral':b.place==='Bestellt'?'storage-ordered':placeOrder(b)<=3?'storage-'+placeOrder(b):'storage-neutral');qty.title=archive?'Archiv':b.place||'Ort offen';qty.setAttribute('aria-label',`${b.qty??1} Exemplare · ${qty.title}`);
 const detail=el('div','',a);detail.className='beer-detail-wrap';detail.hidden=true;if(!archive){el('div','Lagerort: '+(b.place||'Ungeklärt'),detail);el('div',freshness(b),detail);if(b.ordered)el('div','Bestellt: '+b.ordered,detail);if(b.mhd)el('div','MHD: '+b.mhd,detail);}
 btn('Bearbeiten',detail,()=>edit(b,archive));if(archive){ratingSummary(b,toggle);btn('Bewerten',detail,()=>rateBeer(b));btn('In Bestand zurück',detail,()=>action(()=>restoreBeer(b.id)));}if(!archive&&b.place==='Bestellt'){const rec=storageSuggestion(b);el('p','Lagervorschlag: '+(rec||'Kein freier Platz'),detail);if(rec)btn('Einlagern: '+rec,detail,()=>action(async()=>{const n=structuredClone(state);const x=n.stock.find(x=>x.id===b.id);x.place=rec;x.legacyPlace=String(placeOrder(x));await save(n)}));}if(!archive){const move=el('select','',detail);const empty=el('option',b.place==='Bestellt'?'Einlagern …':'Umlagern …',move);empty.value='';for(const p of places.slice(1,4)){if(p===b.place)continue;const o=el('option',p,move);o.value=p;}move.onchange=()=>action(async()=>{if(!move.value)return;const n=structuredClone(state),x=n.stock.find(x=>x.id===b.id);if(!x)throw Error('Eintrag fehlt');x.place=move.value;x.legacyPlace=String(placeOrder(x));await save(n);});}if(!archive&&b.place!=='Bestellt')btn('1 ausbuchen',detail,()=>action(async()=>{const n=structuredClone(state),x=n.stock.find(x=>x.id===b.id);if(!x)return;const entry={...x,id:id(),sourceId:x.id,qty:1,archived:today()};n.archive.push(entry);if(--x.qty===0)n.stock=n.stock.filter(y=>y.id!==b.id);if(x.sl==='SL2'&&!n.stock.some(y=>keyOf(y)===keyOf(x)&&y.qty>=2&&y.place!=='Bestellt'))for(const y of n.stock.filter(y=>keyOf(y)===keyOf(x)))y.sl='';await save(n);showUndo(entry.id)}));
 }
}

const fields=[['brewery','Brauerei'],['name','Bier'],['style','Stil (eigene Schreibweise)'],['hops','Hopfen'],['abv','Alkohol %','number'],['qty','Menge','number'],['place','Lagerort',places],['sl','Shortlist',['','SL1','SL2','SL3']],['rank','SL1 Rang (optional)','number'],['ordered','Bestelldatum','date'],['planned','Trinkmonat (manuell)','month'],['window','Frühere manuelle Planung','date'],['mhd','MHD (Text)'],['mark','Markierung (Favorit / Nochmals)'],['archived','Archivdatum','date']];
function edit(b={},archive=false){const form=$('form');form.replaceChildren();$('editor').hidden=false;for(const [k,label,type] of fields){const l=el('label',label,form);let e;if(Array.isArray(type)){e=document.createElement('select');for(const v of type){const o=el('option',v||'Keine',e);o.value=v}}else{e=document.createElement('input');e.type=type||'text';if(k==='abv')e.step='0.1';if(k==='qty'||k==='rank')e.min='1';}e.name=k;e.value=k==='planned'?text(b[k]).slice(0,7):b[k]??(k==='qty'?1:k==='place'?'Bestellt':'');if(['brewery','name','qty'].includes(k))e.required=true;l.append(e)}btn('Abbrechen',form,()=>$('editor').hidden=true);const submit=el('button','Speichern',form);submit.type='submit';form.onsubmit=e=>{e.preventDefault();action(async()=>{const d=Object.fromEntries(new FormData(form));if(d.planned)d.planned=b.planned&&b.planned.slice(0,7)===d.planned?b.planned:d.planned+'-01';d.qty=Number(d.qty);d.abv=d.abv===''?null:Number(d.abv);if(!Number.isInteger(d.qty)||d.qty<1)throw Error('Ungültige Menge');const n=structuredClone(state),arr=archive?n.archive:n.stock;const x={...b,...d,id:b.id||id()};if(!archive&&placeOrder(x)<=3)x.legacyPlace=String(placeOrder(x));if(!archive){const same=arr.filter(y=>y.id!==x.id&&keyOf(y)===keyOf(x));for(const y of same)y.sl=x.sl;if(x.sl==='SL2'&&x.qty<2)throw Error('SL2 benötigt ein Paar am selben Ort');}const i=arr.findIndex(y=>y.id===x.id);if(i<0)arr.push(x);else arr[i]=x;await save(n);$('editor').hidden=true})};$('editor').scrollIntoView()}
$('add').onclick=()=>edit();
function val(c){const v=c.value;return v&&typeof v==='object'&&!(v instanceof Date)?v.result??v.text??(v.richText||[]).map(x=>x.text).join(''):v}
$('file').onchange=()=>action(async()=>{if(state.stock.length||state.archive.length)throw Error('Import nur in leere Datenbank, um Duplikate zu vermeiden');const f=$('file').files[0];if(!f)return;const w=new ExcelJS.Workbook();await w.xlsx.load(await f.arrayBuffer());const s=w.getWorksheet('IPA Sammlung'),a=w.getWorksheet('Getrunken');if(!s||!a)throw Error('Tabellenblätter fehlen');const n={stock:[],archive:[],storageVersion:2};s.eachRow((r,i)=>{if(i===1||!val(r.getCell(3)))return;const v=j=>val(r.getCell(j)),tr=v(9),loc=text(v(7));n.stock.push({id:id(),number:v(1),brewery:text(v(2)),name:text(v(3)),style:text(v(4)),hops:text(v(5)),abv:v(6)==null?null:Math.round(Number(v(6))*1000)/10,legacyPlace:loc,place:loc==='4'?'Kühlschrank Garage':loc==='3'?'Weinkühlschrank':placeFromCode(loc),ordered:date(v(8)),sl:/^SL[123]$/.test(text(tr))?text(tr):'',planned:/^SL[123]$/.test(text(tr))?'':date(tr),window:'',qty:Number(v(10))||1})});a.eachRow((r,i)=>{if(i===1||!val(r.getCell(2)))return;const v=j=>val(r.getCell(j));n.archive.push({id:id(),brewery:text(v(1)),name:text(v(2)),style:text(v(3)),hops:text(v(4)),abv:v(5)==null?null:Math.round(Number(v(5))*1000)/10,legacyF:v(6),ordered:date(v(7)),mark:text(v(8)),qty:1})});if(!confirm(`${n.stock.length} Bestandszeilen und ${n.archive.length} Archiveinträge importieren? Lagercodes 1, 2, 3 sowie der alte Code 4 werden automatisch zugeordnet.`))return;refreshImportedPlans(n);await save(n)});
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
$('backup').onclick=()=>download(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),'HopVault-backup.json');
$('export').onclick=()=>action(async()=>{const w=new ExcelJS.Workbook(),s=w.addWorksheet('IPA Sammlung'),a=w.addWorksheet('Getrunken');s.addRow([state.stock.reduce((t,b)=>t+b.qty,0),'Brauerei','Bier','Stil','Hopfen','Alk.','Ort','Bestellung','Trinken','Menge']);const dt=v=>v?new Date(v+'T00:00:00Z'):null;state.stock.forEach((b,i)=>s.addRow([i+1,b.brewery,b.name,b.style,b.hops,b.abv==null?null:b.abv/100,exportPlace(b),dt(b.ordered),b.sl||dt(sortDate(b)),b.qty]));a.addRow(['Getrunken']);state.archive.forEach(b=>a.addRow([b.brewery,b.name,b.style,b.hops,b.abv==null?null:b.abv/100,b.legacyF??null,dt(b.ordered),b.mark]));s.getColumn(6).numFmt='0.0%';a.getColumn(5).numFmt='0.0%';s.getColumn(8).numFmt='dd.mm.yyyy';s.getColumn(9).numFmt='dd.mm.yyyy';a.getColumn(7).numFmt='dd.mm.yyyy';for(const sheet of [s,a])sheet.columns.forEach(c=>c.width=22);download(new Blob([await w.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'HopVault.xlsx')});

// Smart Import: browser OCR and editable preview, no paid API.
function parseBeerScreenshot(raw){
 const lines=raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const out=[]; let brewery='';
 const field=/^(?:Stil|Style|Zutaten|Ingredients|Alkoholgehalt|Alkohol|ABV|Farbe|Inhalt|Best before|MHD)\s*:/i;
 const isStyle=x=>/^(?:Stil|Style)\s*:/i.test(x);
 const heading=x=>x&&!field.test(x)&&!/[(),:%]/.test(x)&&/^[\p{L}\d][\p{L}\d\s&'’./-]*$/u.test(x);
 for(let i=0;i<lines.length;i++){
  if(!isStyle(lines[i]))continue;
  const name=heading(lines[i-1])?lines[i-1]:'';
  if(!out.length&&heading(lines[i-2]))brewery=lines[i-2];
  let end=lines.length;for(let j=i+1;j<lines.length;j++)if(isStyle(lines[j])){end=j-1;break;}
  const block=lines.slice(i,end).join(' ');
  const style=lines[i].replace(/^.*?:\s*/,'');
  const normalized=({'india pale ale':'IPA','double india pale ale':'DIPA','double ipa':'DIPA','triple india pale ale':'TIPA','triple ipa':'TIPA','new england ipa':'NEIPA'})[style.toLowerCase()]||style;
  const hops=block.match(/(?:Hopfen|Hops)\s*\(([^)]*)\)/i)?.[1]||'';
  const abv=block.match(/(?:Alkoholgehalt|Alkohol|ABV)\s*:\s*(\d+(?:[.,]\d+)?)\s*%/i)?.[1]?.replace(',','.')||'';
  const mhd=block.match(/(?:Best before|MHD)\s*:\s*(\d{1,2}[./-]\d{2,4}(?:[./-]\d{2,4})?)/i)?.[1]||'';
  out.push({brewery,name,style:normalized,hops,abv,mhd});
 }
 return out;
}
const smart=el('section','',$('main'));smart.hidden=true;
$('main').insertBefore(smart,$('search'));
const smartButton=btn('Smart Import 📸',$('tools'),()=>{smart.hidden=!smart.hidden;if(!smart.hidden)smart.scrollIntoView({block:'nearest'});});
el('h2','Screenshot importieren',smart);
el('p','Bild wählen, erkannte Daten prüfen und erst dann speichern. Neue Bestellungen werden als Bestellt erfasst.',smart);
const shot=document.createElement('input');shot.type='file';shot.accept='image/*';smart.append(shot);
const msg=el('p','',smart);msg.setAttribute('role','status');
const rawBox=document.createElement('textarea');rawBox.placeholder='Erkannter Text (bei Bedarf korrigieren)';smart.append(rawBox);
const review=el('div','',smart);let scanning=false;
function showReview(rows){
 review.replaceChildren();if(!rows.length){el('p','Keine Biere erkannt. Prüfe den Text oder füge einen Datensatz manuell hinzu.',review);return;}
 el('h2',`${rows.length} Bier(e) erkannt – bitte prüfen`,review);
 const entries=[];
 for(const b of rows){const box=el('article','',review),inputs={};const selected=document.createElement('input');selected.type='checkbox';selected.checked=true;const lab=el('label','Übernehmen',box);lab.prepend(selected);
  for(const [k,label] of [['brewery','Brauerei'],['name','Bier'],['style','Stil (frei anpassbar)'],['hops','Hopfen'],['abv','Alkohol %'],['mhd','MHD'],['qty','Menge'],['ordered','Bestelldatum']]){const l=el('label',label,box),inp=document.createElement('input');inp.value=k==='ordered'?today():k==='qty'?'':b[k]||'';if(k==='qty'||k==='abv'){inp.type='number';inp.min=k==='qty'?'1':'0';inp.step=k==='qty'?'1':'0.1';}if(k==='ordered')inp.type='date';if(k==='qty')inp.placeholder='Bitte eingeben';l.append(inp);inputs[k]=inp;}
  const matches=state.stock.filter(x=>keyOf(x)===keyOf(b));if(matches.length)el('p','Bereits im Bestand – nur übernehmen, wenn es eine weitere Bestellung ist.',box);
  entries.push({selected,inputs});
 }
 const commit=btn('Ausgewählte Biere als bestellt speichern',review,async()=>{commit.disabled=true;try{const n=structuredClone(state);let added=0;for(const e of entries){if(!e.selected.checked)continue;const d=Object.fromEntries(Object.entries(e.inputs).map(([k,v])=>[k,v.value.trim()]));if(!d.brewery||!d.name||!d.style||!Number.isInteger(Number(d.qty))||Number(d.qty)<1)throw Error('Bitte Brauerei, Bier, Stil und Menge prüfen.');d.qty=Number(d.qty);d.abv=d.abv===''?null:Number(d.abv);if(d.abv!==null&&(!Number.isFinite(d.abv)||d.abv<0||d.abv>100))throw Error('Alkoholgehalt prüfen.');const same=n.stock.filter(x=>keyOf(x)===keyOf(d));if(same.length&&!confirm(`${d.name} ist bereits vorhanden. Weitere Bestellung über ${d.qty} Exemplar(e) hinzufügen?`))continue;n.stock.push({...d,id:id(),place:'Bestellt',legacyPlace:'',sl:same[0]?.sl||'',planned:'',window:''});added++;}if(!added){msg.textContent='Keine Datensätze gespeichert.';return;}await save(n);view='Bestellt';render();review.replaceChildren();rawBox.value='';shot.value='';msg.textContent=`${added} Datensatz/Datensätze gespeichert.`;}catch(e){msg.textContent='Fehler: '+e.message;}finally{commit.disabled=false;}});
}
btn('Text erneut auswerten',smart,()=>showReview(parseBeerScreenshot(rawBox.value)));
btn('Datensatz manuell vorbereiten',smart,()=>showReview([{brewery:'',name:'',style:'',hops:'',abv:'',mhd:''}]));
shot.onchange=async()=>{if(scanning||!shot.files[0])return;scanning=true;shot.disabled=true;review.replaceChildren();rawBox.value='';let worker;try{msg.textContent='Texterkennung wird geladen …';if(!window.Tesseract)await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';script.onload=resolve;script.onerror=()=>{script.remove();reject(Error('Texterkennung konnte nicht geladen werden'));};document.head.append(script);});worker=await Tesseract.createWorker('deu+eng',1,{logger:m=>{if(m.status==='recognizing text')msg.textContent=`Texterkennung: ${Math.round(m.progress*100)} %`;}});const r=await worker.recognize(shot.files[0]);rawBox.value=r.data.text;showReview(parseBeerScreenshot(rawBox.value));msg.textContent='Texterkennung abgeschlossen. Bitte Angaben prüfen.';}catch(e){msg.textContent='Fehler: '+e.message+' – du kannst den Text auch manuell einfügen.';}finally{if(worker)try{await worker.terminate()}catch{}scanning=false;shot.disabled=false;}};

// Hop Library: personal preferences, separate from consumption and freshness.
const hopKey=s=>text(s).trim().replace(/\s+/g,' ').toLocaleLowerCase('de');
function hopCatalog(data){
 const map=new Map();
 for(const b of [...data.stock,...data.archive])for(const raw of text(b.hops).split(/[,;\n]+/)){
  const name=raw.trim();if(name&&!map.has(hopKey(name)))map.set(hopKey(name),name);
 }
 for(const h of Object.values(data.hopProfile||{}))if(h?.name)map.set(hopKey(h.name),h.name);
 return [...map.values()].sort((a,b)=>a.localeCompare(b,'de'));
}
const hopPanel=el('section','',$('main'));hopPanel.hidden=true;
$('main').insertBefore(hopPanel,$('search'));
btn('Hop Library',$('tools'),()=>{hopPanel.hidden=!hopPanel.hidden;if(!hopPanel.hidden){smart.hidden=true;drawHops();hopPanel.scrollIntoView({block:'nearest'});}});
el('h2','Mein Hopfenprofil',hopPanel);

const hopSearch=document.createElement('input');hopSearch.placeholder='Hopfen suchen';hopPanel.append(hopSearch);
const hopFilter=document.createElement('select');for(const [v,t] of [['all','Alle'],['rated','Bewertet'],['new','Unbewertet']]){const o=el('option',t,hopFilter);o.value=v;}hopPanel.append(hopFilter);
const hopAdd=document.createElement('input');hopAdd.placeholder='Neue Hopfensorte';hopPanel.append(hopAdd);
const hopStatus=el('p','',hopPanel);hopStatus.setAttribute('role','status');
const hopRows=el('div','',hopPanel);
async function writeHop(name,rating){
 if(busy)throw Error('Speicherung läuft');const n=structuredClone(state);n.hopProfile=n.hopProfile||{};const k=hopKey(name);if(!k||['__proto__','constructor','prototype'].includes(k))throw Error('Ungültiger Name');n.hopProfile[k]={name,rating};await save(n);drawHops();hopStatus.textContent='Hopfenprofil gespeichert.';
}
btn('Hopfen hinzufügen',hopPanel,async()=>{try{const name=hopAdd.value.trim();if(!name)return;if(hopCatalog(state).some(h=>hopKey(h)===hopKey(name)))throw Error('Hopfen bereits vorhanden');await writeHop(name,null);hopAdd.value='';}catch(e){hopStatus.textContent=e.message;}});
function drawHops(){
 const catalog=hopCatalog(state),profile=state.hopProfile||{},q=hopKey(hopSearch.value);hopRows.replaceChildren();
 el('p',`${catalog.length} Bezeichnungen · ${catalog.filter(h=>Number.isInteger(profile[hopKey(h)]?.rating)).length} bewertet`,hopRows);
 for(const name of catalog){const value=profile[hopKey(name)]?.rating??null;if(!hopKey(name).includes(q)||hopFilter.value==='rated'&&value===null||hopFilter.value==='new'&&value!==null)continue;
 const row=el('label',displayHop(name)+' ',hopRows),select=document.createElement('select');for(const [v,t] of [['','Nicht bewertet'],['1','1 – Mag ich weniger'],['2','2 – Eher nicht'],['3','3 – Neutral'],['4','4 – Mag ich'],['5','5 – Lieblingshopfen']]){const o=el('option',t,select);o.value=v;}select.value=value===null?'':String(value);row.append(select);select.onchange=async()=>{select.disabled=true;try{await writeHop(name,select.value===''?null:Number(select.value));}catch(e){hopStatus.textContent='Fehler: '+e.message;drawHops();}finally{select.disabled=false;}};
 }
}
hopSearch.oninput=drawHops;hopFilter.onchange=drawHops;

// Read-only preference evidence; no changes to inventory or manual ratings.
function hopEvidenceKey(s){const k=hopKey(s);return ({'azaca':'azacca','bru1':'bru-1','nelson':'nelson sauvin','idaho7':'idaho 7','id7':'idaho 7'})[k]||k;}
function inferHopProfile(data){
 const beers=new Map();
 for(const b of [...data.stock,...data.archive]){const key=keyOf(b);if(!beers.has(key))beers.set(key,{hops:new Set(),sl:false,fav:false,again:false});const x=beers.get(key);for(const h of text(b.hops).split(/[,;\n]+/)){const k=hopEvidenceKey(h);if(k)x.hops.add(k);} }
 for(const b of data.stock)if(b.sl==='SL1')beers.get(keyOf(b)).sl=true;
 for(const b of data.archive){const x=beers.get(keyOf(b)),m=hopKey(b.mark);if(m==='favorit'||b.favorite)x.fav=true;if(m==='nochmals'||b.again)x.again=true;if(Number.isFinite(b.rating)){(x.ratings??=[]).push(b.rating);}}
 const stats=new Map();let total=0,positive=0;
 for(const b of beers.values()){if(!b.hops.size)continue;total++;const avg=b.ratings?.length?b.ratings.reduce((a,v)=>a+v,0)/b.ratings.length:null;const signal=avg!==null?(avg>=4):b.fav||b.again||b.sl;if(signal)positive++;for(const h of b.hops){if(!stats.has(h))stats.set(h,{name:h,n:0,yes:0,fav:0,again:0,sl:0});const s=stats.get(h);s.n++;s.yes+=Number(signal);if(avg!==null){s.ratingSum=(s.ratingSum||0)+avg;s.ratingN=(s.ratingN||0)+1;}s.fav+=Number(b.fav);s.again+=Number(b.again);s.sl+=Number(b.sl);}}
 const base=total?positive/total:0;return [...stats.values()].map(s=>({...s,rate:(s.yes+5*base)/(s.n+5),base})).sort((a,b)=>b.rate-a.rate||b.n-a.n||a.name.localeCompare(b.name));
}
const dna=el('section','',hopPanel);hopPanel.insertBefore(dna,hopSearch);
el('h2','My Hop DNA – automatisch',dna);

const dnaRows=el('div','',dna);
const dnaAll=document.createElement('input');dnaAll.type='checkbox';const dnaLabel=el('label',' Alle Hinweise anzeigen',dna);dnaLabel.prepend(dnaAll);
function drawDNA(){dnaRows.replaceChildren();const stats=inferHopProfile(state);const strong=stats.filter(s=>s.n>=3&&s.yes>=2&&s.rate>s.base);const rows=dnaAll.checked?stats:strong.slice(0,10);if(!rows.length)el('p','Noch keine ausreichend gestützten Hinweise.',dnaRows);for(const s of rows){const a=el('article','',dnaRows);el('strong',displayHop(s.name),a);el('div',`${s.yes} von ${s.n} verschiedenen Bieren mit positivem Signal`,a);el('small',`SL1: ${s.sl} · Favorit: ${s.fav} · Nochmals: ${s.again}${s.n<3?' · Wenige Daten':''}`,a);}}
dnaAll.onchange=drawDNA;
const oldDrawHops=drawHops;drawHops=function(){oldDrawHops();drawDNA();};hopSearch.oninput=drawHops;hopFilter.onchange=drawHops;

// Situation-based suggestions, never automatic assignments or consumption targets.
const ready=el('section','',$('main'));ready.hidden=true;$('main').insertBefore(ready,$('search'));
el('h2','Auswahl & Lagerung',ready);

const situation=document.createElement('select');for(const [v,t] of [['SL1','SL1'],['SL2','SL2'],['SL3','SL3']]){const o=el('option',t,situation);o.value=v;}ready.append(situation);situation.hidden=true;
const readyRows=el('div','',ready);readyRows.hidden=true;
btn('Auswahl & Lagerung',$('tools'),()=>{ready.hidden=!ready.hidden;if(!ready.hidden){hopPanel.hidden=true;smart.hidden=true;drawCapacity();ready.scrollIntoView({block:'nearest'});}});
function affinity(b,stats){const keys=[...new Set(text(b.hops).split(/[,;\n]+/).map(hopEvidenceKey).filter(Boolean))];let sum=0,n=0;for(const k of keys){const manual=Object.values(state.hopProfile||{}).find(h=>h&&hopEvidenceKey(h.name)===k&&Number.isInteger(h.rating));const s=stats.get(k);if(manual){sum+=(manual.rating-3)/2;n++;}else if(s&&s.n>=3){sum+=s.ratingN?Math.max(-1,Math.min(1,(s.ratingSum/s.ratingN-3)/2)):Math.max(-1,Math.min(1,(s.rate-s.base)*4));n++;}}return n?sum/n:null;}
function preferredPlace(b,sl){if(sl==='SL3')return 'Kühlschrank';if(/ipa|pale ale|neipa|dipa|tipa|qipa|oat cream/i.test(b.style)||sl==='SL1')return ['Kühlschrank','Kühlschrank Garage'].includes(b.place)?b.place:'Kühlschrank Garage';return b.place==='Ungeklärt'?'Weinkühlschrank':b.place;}
function drawReady(){
 readyRows.replaceChildren();const sl=situation.value,stats=new Map(inferHopProfile(state).map(s=>[s.name,s]));const groups=new Map();
 for(const b of state.stock){const k=keyOf(b);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(b);}
 const candidates=[];let existing=0;
 for(const [k,all] of groups){const available=all.filter(b=>['Kühlschrank','Kühlschrank Garage','Weinkühlschrank'].includes(b.place));if(!available.length)continue;const b=available[0], assigned=all.find(x=>x.sl==='SL1')?'SL1':all.find(x=>x.sl==='SL2')?'SL2':all.find(x=>x.sl==='SL3')?'SL3':'';
 const qty=available.reduce((a,x)=>a+x.qty,0),byPlace={};for(const x of available)byPlace[x.place]=(byPlace[x.place]||0)+x.qty;const pair=Object.values(byPlace).some(q=>q>=2);const dates=available.map(daysLeft).filter(x=>x!==null),days=dates.length?Math.min(...dates):null,match=affinity(b,stats);const urgent=days!==null&&days<=14&&!available.some(x=>estimate(x)?.occasion&&!due(x));const freshScore=days===null?0:days<=14?0.6:0.1;
 if(sl==='Frische'){if(!urgent&&!available.some(x=>x.planned&&x.planned<=today()))continue;}else if(assigned===sl){existing++;}else if(assigned)continue;else if(sl==='SL1'&&!(match!==null&&match>0.12))continue;else if(sl==='SL2'&&(!pair||match!==null&&match>0.12))continue;else if(sl==='SL3'&&(!urgent||match!==null&&match>0.12))continue;
 if(sl==='SL2'&&!pair&&assigned!==sl)continue;
 const score=sl==='SL1'?(match??0)*4+freshScore:sl==='SL2'?(match===null?1:1-Math.abs(match))+freshScore:sl==='SL3'?freshScore+(qty===1?0.3:0)+(b.place==='Kühlschrank'?0.2:0)+(match??0):freshScore+(match??0);
 candidates.push({all,b,assigned,qty,pair,days,match,score,byPlace});}
 candidates.sort((a,b)=>Number(b.assigned===sl)-Number(a.assigned===sl)||b.score-a.score||a.b.name.localeCompare(b.b.name));
 if(sl!=='Frische')el('small',`${existing} zugeordnet · Ziel ${sl==='SL2'?'max. 12':sl==='SL1'?'ca. 10–15':'max. 10'}`,readyRows);
 const limit=sl==='Frische'?Infinity:Math.max(0,(sl==='SL2'?12:10)-existing);let proposed=0;
 for(const c of candidates){if(sl!=='Frische'&&c.assigned!==sl&&proposed++>=limit)continue;const {b,assigned,qty,days,match,byPlace}=c;const a=el('article','',readyRows);el('h2',((assigned==='SL1'||sl==='SL1')&&days!==null&&days<=14?'★ ':'')+b.name,a);el('div',`${b.brewery} · ${b.style} · ${qty}× · ${assigned||'Keine SL'}`,a);el('div',Object.entries(byPlace).map(([p,q])=>`${p}: ${q}×`).join(' · '),a);el('small',freshness(b),a);
 const target=preferredPlace(b,sl==='Frische'?assigned:sl);el('div','Lagerungsvorschlag: '+target,a);
 if(sl!=='Frische'&&!assigned)btn('Vorschlag '+sl+' übernehmen',a,()=>action(async()=>{const n=structuredClone(state);for(const x of n.stock.filter(x=>keyOf(x)===keyOf(b)))x.sl=sl;await save(n);drawReady();}));
 if(assigned===sl)btn('Aus Shortlist entfernen',a,()=>action(async()=>{const n=structuredClone(state);for(const x of n.stock.filter(x=>keyOf(x)===keyOf(b)))x.sl='';await save(n);drawReady();}));btn('Bearbeiten / Lagerort ändern',a,()=>edit(b));
 }
 if(!candidates.length)el('p','Keine passenden Einträge gefunden.',readyRows);
}
situation.onchange=drawReady;
const renderBase=render;render=function(){renderBase();if(!ready.hidden){drawReady();drawCapacity();}};

const rulesPanel=el('section','',$('main'));rulesPanel.hidden=true;$('main').insertBefore(rulesPanel,$('search'));
btn('Trinkfenster-Regeln',$('tools'),()=>{rulesPanel.hidden=!rulesPanel.hidden;if(!rulesPanel.hidden)drawRules();});
function drawRules(){rulesPanel.replaceChildren();el('h2','Trinkfenster · Wochen ab Bestellung',rulesPanel);el('small','Persönliche Richtwerte, keine Haltbarkeitsfristen. Manuelle Daten haben Vorrang.',rulesPanel);const inputs={};for(const k of Object.keys(defaultRules)){const row=el('div','',rulesPanel);row.className='row';el('span',ruleNames[k],row);inputs[k]=[];for(const v of (state.freshnessRules?.[k]||defaultRules[k])){const i=document.createElement('input');i.type='number';i.min=0;i.max=104;i.step=1;i.value=v;i.style.width='75px';i.setAttribute('aria-label',ruleNames[k]+(inputs[k].length?' bis':' ab'));row.append(i);inputs[k].push(i);}}btn('Speichern',rulesPanel,()=>action(async()=>{const n=structuredClone(state);n.freshnessRules={};for(const [k,p] of Object.entries(inputs)){const v=p.map(x=>Number(x.value));if(p.some(x=>!x.value.trim())||!v.every(x=>Number.isInteger(x)&&x>=0&&x<=104)||v[0]>v[1])throw Error('Wochen prüfen');n.freshnessRules[k]=v;}await save(n);rulesPanel.hidden=true;}));btn('Standardwerte',rulesPanel,()=>action(async()=>{const n=structuredClone(state);delete n.freshnessRules;await save(n);drawRules();}));}


const coldPlaces=places.slice(1,4), storageColors=['#AED3EB','#BBD9CB','#E5C3D2'];
function availableQty(p){return countExemplars(state.stock.filter(b=>b.place===p));}
function storageSuggestion(b){const fragile=b.sl==='SL1'||/wet hop|ddh|tdh|hazy|neipa/i.test(b.style)||/riwaka|nelson|peacharine|nectaron|galaxy|superdelic|motueka/i.test(b.hops);const order=fragile?coldPlaces:[coldPlaces[1],coldPlaces[0],coldPlaces[2]];return order.find(p=>state.capacities?.[p]==null||availableQty(p)+(Number(b.qty)||1)<=state.capacities[p])||null;}
const capacityPanel=el('div','',ready);
function drawCapacity(){capacityPanel.replaceChildren();el('h2','Lagerkapazität',capacityPanel);let total=0,used=0,known=true;const inputs={};coldPlaces.forEach((p,i)=>{const a=el('article','',capacityPanel),q=availableQty(p),cap=state.capacities?.[p];used+=q;if(cap==null)known=false;else total+=cap;el('strong',p+' · '+[5,7,9][i]+' °C',a);el('div',q+' / '+(cap??'–')+' Biere'+(cap!=null?' · '+Math.max(0,cap-q)+' frei':''),a);const bar=el('div','',a);bar.className='hv-capbar';const fill=el('span','',bar);fill.style.background=storageColors[i];fill.style.width=(cap?Math.min(100,q/cap*100):0)+'%';const l=el('label','Kapazität',a);const input=el('input','',l);input.type='number';input.min='0';input.step='1';input.value=cap??'';inputs[p]=input;});const ordered=countExemplars(state.stock.filter(b=>b.place==='Bestellt'));el('p',`${used} gelagert · ${ordered} bestellt${known?' · '+(total-used)+' freie Plätze · nach Lieferung '+(total-used-ordered):''}`,capacityPanel);btn('Kapazitäten speichern',capacityPanel,()=>action(async()=>{const n=structuredClone(state);n.capacities={};for(const [p,e] of Object.entries(inputs)){if(e.value==='')continue;const v=Number(e.value);if(!Number.isInteger(v)||v<0)throw Error('Kapazität prüfen');n.capacities[p]=v;}await save(n);}));}
function ratingSummary(b,p){if(b.rating!=null||b.favorite||b.again||b.note){const e=el('span',[b.rating!=null?Number(b.rating).toFixed(2)+' / 5':'',b.favorite?'Favorit':'',b.again?'Nochmals':'',b.note].filter(Boolean).join(' · '),p);e.className='hv-rating';e.style.display='block';}}
function rateBeer(b){const form=$('form');form.replaceChildren();$('editor').hidden=false;el('h2','Bier bewerten: '+b.name,form);const label=el('label','Bewertung (freiwillig)',form),out=el('strong',b.rating==null?'Nicht bewertet':Number(b.rating).toFixed(2)+' / 5',label);const slider=el('input','',label);slider.type='range';slider.min='0.25';slider.max='5';slider.step='.25';slider.value=b.rating??4;let value=b.rating??null;const update=()=>{value=Number(slider.value);out.textContent=value.toFixed(2)+' / 5';};slider.oninput=update;btn('−',label,()=>{slider.value=Math.max(.25,Number(slider.value)-.25);update()});btn('+',label,()=>{slider.value=Math.min(5,Number(slider.value)+.25);update()});btn('Ohne Bewertung',label,()=>{value=null;out.textContent='Nicht bewertet'});const checks={};for(const [k,t] of [['favorite','Favorit'],['again','Nochmals']]){const l=el('label',t,form),e=el('input','',l);e.type='checkbox';e.checked=!!b[k]||b.mark===t;checks[k]=e;}const note=el('textarea','',form);note.placeholder='Persönliche Stichworte';note.value=b.note||'';btn('Abbrechen',form,()=>$('editor').hidden=true);btn('Bewertung speichern',form,()=>action(async()=>{const n=structuredClone(state),x=n.archive.find(y=>y.id===b.id);if(!x)throw Error('Eintrag fehlt');Object.assign(x,{rating:value,favorite:checks.favorite.checked,again:checks.again.checked,note:note.value,archived:x.archived||today()});await save(n);$('editor').hidden=true;}));form.onsubmit=e=>e.preventDefault();$('editor').scrollIntoView();}
async function restoreBeer(aid){const n=structuredClone(state),b=n.archive.find(x=>x.id===aid);if(!b)return;const x=n.stock.find(x=>x.id===b.sourceId&&x.place===b.place&&keyOf(x)===keyOf(b));if(x){x.qty+=Number(b.qty||1);if(b.sl==='SL2'&&x.qty>=2&&!x.sl)x.sl='SL2';}else{const restored={...b,id:id(),place:b.place||'Ungeklärt',sl:b.sl==='SL2'&&b.qty<2?'':b.sl||''};delete restored.archived;delete restored.sourceId;n.stock.push(restored);}n.archive=n.archive.filter(x=>x.id!==aid);await save(n);}
function showUndo(aid){document.querySelector('.hv-undo')?.remove();const e=el('div','Bier archiviert',document.body);e.className='hv-undo';btn('Rückgängig',e,()=>action(async()=>{await restoreBeer(aid);e.remove()}));setTimeout(()=>e.remove(),12000);}
function candidates94(){const stats=new Map(inferHopProfile(state).map(x=>[x.name,x])),groups=new Map();for(const b of state.stock.filter(b=>coldPlaces.includes(b.place))){const k=keyOf(b);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(b);}return [...groups].map(([k,all])=>{const b=all[0],qty=countExemplars(all),match=affinity(b,stats),pair=coldPlaces.some(p=>countExemplars(all.filter(x=>x.place===p))>=2),assigned=all.some(x=>x.sl),days=daysLeft(b),treasure=match!==null&&match>.12&&!state.rejected?.[k+'|SL1'];return {k,b,all,qty,match,pair,assigned,days,treasure};}).filter(c=>!c.assigned&&!c.all.some(x=>estimate(x)?.occasion&&!due(x)));}
function quickPicks(){const cs=candidates94().filter(c=>!c.treasure&&c.qty===1),used=new Set(),out=[];const known=new Set(state.archive.map(b=>keyOf(b))),brews=new Set(state.archive.map(b=>b.brewery));const add=(label,rows)=>{for(const c of rows.filter(c=>!used.has(c.k)).slice(0,3)){used.add(c.k);out.push({...c,label});}};add('Charakter & Bitterkeit',cs.filter(c=>/rambler|west coast|bitter|english ipa/i.test(c.b.name+' '+c.b.style)||state.archive.some(a=>keyOf(a)===c.k&&/bitter|herb/i.test(a.note))).sort((a,b)=>(a.days??999)-(b.days??999)));add('Überfällig',cs.filter(c=>c.days!==null&&c.days<0).sort((a,b)=>a.days-b.days));add('Experiment',cs.filter(c=>!known.has(c.k)).sort((a,b)=>Number(brews.has(a.b.brewery))-Number(brews.has(b.b.brewery))||(a.match??0)-(b.match??0)));return out;}
const myPanel=el('section','',$('main'));myPanel.hidden=true;myPanel.className='hv-recs';$('main').insertBefore(myPanel,$('search'));let mySL='SL1';
function drawMyHop(){myPanel.replaceChildren();el('h2','MyHop',myPanel);for(const sl of ['SL1','SL2','SL3'])btn(sl,myPanel,()=>{mySL=sl;drawMyHop()}).setAttribute('aria-pressed',String(mySL===sl));const existing=new Set(state.stock.filter(b=>b.sl===mySL&&b.place!=='Bestellt').map(keyOf)).size,limit=Math.max(0,({SL1:15,SL2:12,SL3:10}[mySL])-existing);el('p',`${existing} zugeordnet · ${limit} mögliche Plätze`,myPanel);const rows=candidates94().filter(c=>!state.rejected?.[c.k+'|'+mySL]&&(mySL==='SL1'?c.treasure:mySL==='SL2'?c.pair&&!c.treasure:c.qty===1&&!c.treasure&&c.match!==null&&c.match>0&&!/rambler|west coast|bitter/i.test(c.b.name+' '+c.b.style))).sort((a,b)=>mySL==='SL1'?(b.match??0)-(a.match??0)||(a.days??999)-(b.days??999):(a.days??999)-(b.days??999)).slice(0,limit);for(const c of rows){const a=el('article','',myPanel);el('strong',c.b.brewery+' – '+c.b.name,a);el('div',c.b.hops+' · '+c.qty+'×',a);el('small',freshness(c.b),a);btn('In '+mySL+' aufnehmen',a,()=>action(async()=>{const n=structuredClone(state);for(const b of n.stock.filter(x=>keyOf(x)===c.k&&x.place!=='Bestellt'&&!x.sl))b.sl=mySL;await save(n);drawMyHop()}));btn('Ablehnen',a,()=>action(async()=>{const n=structuredClone(state);(n.rejected??={})[c.k+'|'+mySL]=true;await save(n);drawMyHop()}));}if(!rows.length)el('p','Keine passenden weiteren Empfehlungen.',myPanel);btn('Abgelehnte Vorschläge wieder zulassen',myPanel,()=>action(async()=>{const n=structuredClone(state);delete n.rejected;await save(n);drawMyHop()}));}
const render94=render;render=function(){render94();myPanel.hidden=view!=='MyHop';$('list').hidden=view==='MyHop';$('summary').hidden=view==='MyHop';if(view==='MyHop'){drawMyHop();const b=$('nav').querySelector('[data-cat="MyHop"]');if(b)b.textContent='MyHop';}else if(view==='Jetzt trinken'){const p=$('list'),picks=quickPicks(),articles=[...p.querySelectorAll('article')];const original=rowsFor(view);for(const a of articles){const name=a.querySelector('.beer-head')?.textContent;const c=picks.find(x=>x.b.brewery+' – '+x.b.name===name);if(c)a.dataset.quick=c.label;}p.replaceChildren();for(const label of ['Experiment','Überfällig','Charakter & Bitterkeit']){const h=el('h2',label,p);h.className='month-heading';const matches=articles.filter(a=>a.dataset.quick===label);if(!matches.length)el('p','Keine passenden Biere.',p);else matches.forEach(a=>p.append(a));}}const b=$('nav').querySelector('[data-cat="MyHop"]');if(b)b.textContent='MyHop';};
if($('url').value&&$('key').value)action(async()=>{db=client();const {data,error}=await db.auth.getSession();if(error)throw error;if(data.session)await loadSession(data.session.user);});
