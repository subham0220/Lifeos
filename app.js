const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const now=()=>{const t=iso(new Date);return t<'2027-01-01'?'2027-01-01':t>'2027-12-31'?'2027-12-31':t};
const back=(n,d=now())=>{const x=new Date(d+'T12:00');x.setDate(x.getDate()-n);return iso(x)};
const P={steps:8000,exercise:30,study:60,water:2.5,sleep:7,screen:180,speaking:15,listening:10,words:5,budget:30000};
let T={...P,...JSON.parse(localStorage.t||'{}')},R=[],db,edit=null,page='Home';
if(localStorage.dark==='1')document.documentElement.className='dark';

// name: fields as key:type, type d date, n number, a long text, m time, or choices
const F={
Tasks:'date:d,title,priority:High|Medium|Low,area:Work|Study|Personal|Business|Goal for today,time:m,repeat:None|Daily|Weekly|Monthly,status:Pending|Done',
Habits:'title',
Study:'date:d,branch:Instrumentation|Electrical|GATE 2028,topic:Pressure transmitters|Flow transmitters|Level transmitters|Temperature transmitters|Control valves|Positioners|Calibration|HART|Foundation Fieldbus|Profibus|Modbus|PLC|DCS|Yokogawa CENTUM VP|SCADA|Industrial networking|OPC DA/UA|Troubleshooting|P&ID and drawings|Loop checking and commissioning|Electrical fundamentals|Motors|MCC/PCC panels|VFD and drives|Generators|Transformers|Circuit breakers|Protection|Distribution|Electrical drawings|Cable sizing|Earthing|Preventive maintenance|Electrical safety|Other,minutes:n,type:Study|Work experience|Quiz|Revision|Monthly assessment,progress_percent:n,score:n,notes:a',
English:'date:d,speaking:n,listening:n,words:n,vocabulary:a,area:Speaking|Grammar|Listening|Reading|Writing|Workplace|Interview|Technical|Monthly assessment,confidence:1|2|3|4|5,log:a',
Health:'date:d,steps:n,exercise:n,walk_km:n,run_km:n,water:n,sleep:n,sleep_quality:Good|Fair|Poor,weight:n,energy:1|2|3|4|5,notes:a',
Business:'date:d,type:Idea|Market research|Competitor|Supplier|Customer lead|Product|BOM|Quotation|Task|Monthly target|Monthly review,title,product:Junction box|Electrical panel|Distribution board|Other,material:MS|SS304|Other,contact,cost:n,selling_price:n,status:Open|In progress|Done,notes:a',
Skills:'title,level:Beginner|Intermediate|Advanced,date:d,target_date:d,daily_minutes:n,progress_percent:n,goal:a,practice:a',
Sports:'date:d,sport:Cricket|Football|Badminton|Running|Cycling|Other,minutes:n,performance:1|2|3|4|5,weekly_target_minutes:n,notes:a',
Wellness:'date:d,instagram:n,facebook:n,youtube:n,whatsapp:n,other_apps:n,total_screen:n,entertainment:n,education:n,work:n,incoming_min:n,outgoing_min:n,calls:n,screen_free_hours:n',
Finance:'date:d,flow:Expense|Income|Savings|Investment|Lent|Borrowed|Lent repaid|Borrowed repaid,category:Salary|Other income|Home|Food|Shopping|Transport|Petrol|Recharge|Medical|Entertainment|Family|Personal|Business|Savings|EPF|NPS|SIP|Loan,amount:n,person,notes',
Goals:'title,period:Yearly|Quarterly|Monthly|Weekly,target,date:d,progress_percent:n,status:Not started|In progress|Done,description:a,milestones:a',
Journal:'date:d,type:Daily|Weekly review|Monthly review,achieved:a,learned:a,mistakes:a,improve_tomorrow:a,best_moment:a'};
const PAGES=['Home','Planner','Habits','Career','English','Fitness','Business','Skills','Sports','Wellness','Finance','Goals','Journal','Reports','Settings'],COL={Planner:'Tasks',Career:'Study',Fitness:'Health'};

const tx=f=>new Promise((ok,no)=>{const t=db.transaction('r','readwrite');f(t.objectStore('r'));t.oncomplete=ok;t.onerror=t.onabort=()=>{alert('Save failed: '+t.error);no(t.error)}});
const load=()=>new Promise(ok=>db.transaction('r').objectStore('r').getAll().onsuccess=e=>{R=e.target.result;ok()});
const put=async(...a)=>{await tx(s=>a.forEach(x=>s.put(x)));await load()};
const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2);
const of=c=>R.filter(x=>x.c===c);
const sum=(c,k,a=now(),b=a,f=()=>1)=>of(c).filter(x=>x.date>=a&&x.date<=b&&f(x)).reduce((s,x)=>s+(+x[k]||0),0);
const done=(h,d)=>R.some(x=>x.id===h+'|'+d);
function streak(h){let best=0,run=0;for(let i=364;i>=0;i--){const d=back(i);if(done(h,d))best=Math.max(best,++run);else if(i)run=0}return[run,best]}
function score(d){const h=of('Habits'),pc=(v,t)=>Math.min(1,v/(t||1));
const t=of('Tasks').filter(x=>x.date===d),screen=of('Wellness').some(x=>x.date===d);
const a=[pc(h.filter(x=>done(x.id,d)).length,h.length),pc(t.filter(x=>x.status==='Done').length,t.length),pc(sum('Study','minutes',d),T.study),
(pc(sum('Health','steps',d),T.steps)+pc(sum('Health','exercise',d),T.exercise))/2,+of('Finance').some(x=>x.date===d),+(screen&&sum('Wellness','total_screen',d)<=T.screen)];
return Math.round(a.reduce((s,v)=>s+v)/a.length*100)}
const avg=(n,off=0)=>Math.round([...Array(n)].reduce((s,_,i)=>s+score(back(i+off)),0)/n);
const card=(t,v)=>`<div class="c"><small>${t}</small><b class="v">${v}</b></div>`;
const bars=(t,f)=>{const v=[...Array(14)].map((_,i)=>f(back(13-i))),m=Math.max(1,...v);return`<div class="c"><h2>${t}, last 14 days</h2><div class="bars">${v.map(x=>`<i title="${x}" style="height:${x/m*100}%"></i>`).join('')}</div></div>`};
function insights(){const a=now(),w=back(6),o=[],s=sum('Study','minutes',w,a),p=sum('Study','minutes',back(13),back(7));
if(s>p)o.push('You studied more this week than last week.');if(!sum('Study','minutes',w,a,x=>x.type==='Revision'))o.push('No technical revision logged in 7 days.');
if(sum('Wellness','total_screen')>T.screen)o.push('Screen time is over your limit today.');
if(sum('Finance','amount',a.slice(0,8)+'01',a,x=>x.flow==='Expense')>T.budget)o.push('This month’s expenses are above budget.');
if(sum('Health','steps',w,a)>sum('Health','steps',back(13),back(7)))o.push('Your walking has improved this week.');return o}

function form(c){const e=edit&&of(c).find(x=>x.id===edit)||{};return`<form class="c" data-c="${c}"><h2>${e.id?'Edit':'Add'} entry</h2><div class="g">${F[c].split(',').map(s=>{let[k,t]=s.split(':'),v=e[k]??(t==='d'?now():''),n=k.replace(/_/g,' '),i;
if(t&&t.includes('|'))i=`<select name="${k}">${t.split('|').map(o=>`<option ${o===v?'selected':''}>${o}</option>`).join('')}</select>`;
else if(t==='a')i=`<textarea name="${k}">${esc(v)}</textarea>`;
else i=`<input name="${k}" value="${esc(v)}" ${t==='n'?'type="number" min="0" step="any"':t==='d'?'type="date" min="2027-01-01" max="2027-12-31" required':t==='m'?'type="time"':k==='title'?'required':''}>`;
return`<label>${n}${i}</label>`}).join('')}</div><p><button class="p">Save entry</button></p></form>`}
function list(c){const k=F[c].split(',').map(s=>s.split(':')[0]),r=of(c).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
return`<div class="c"><h2>Entries (${r.length})</h2><button data-a="csv" data-v="${c}">Export CSV</button><table>${r.slice(0,100).map(x=>`<tr><td>${k.filter(n=>x[n]!==''&&x[n]!=null).map(n=>`<small>${n.replace(/_/g,' ')}</small> ${esc(x[n])}`).join(', ')}</td><td><button data-a="edit" data-v="${x.id}">Edit</button> <button data-a="del" data-v="${x.id}">Delete</button></td></tr>`).join('')||'<tr><td>Nothing yet. Add your first entry above.</td></tr>'}</table></div>`}

const V={
Menu:()=>`<div class="g">${PAGES.map(p=>`<a class="c" href="#${p}">${p}</a>`).join("")}</div>`,
Home(){const d=now(),s=score(d),t=of('Tasks'),Q=['Small steps, every day.','Discipline beats motivation.','Learn it, then practise it.','Start before you feel ready.'];
const day=Math.round((new Date(d)-new Date('2027-01-01'))/864e5)+1,m=+d.slice(8),h=of('Habits');
return`<div class="c"><h2>Welcome. ${new Date(d+'T12:00').toDateString()}</h2><div class="ring" style="--p:${s}"><span>${s}%</span></div><p>Today’s discipline score. ${Q[day%4]}</p><label>2027 progress: day ${day} of 365<progress max="365" value="${day}" style="width:100%"></progress></label></div><div class="g">${
card('Tasks done',t.filter(x=>x.date===d&&x.status==='Done').length+'/'+t.filter(x=>x.date===d).length)+card('Habits',h.filter(x=>done(x.id,d)).length+'/'+h.length)+card('Steps',sum('Health','steps'))+card('Study hours',(sum('Study','minutes')/60).toFixed(1))+card('Exercise min',sum('Health','exercise'))+card('Screen min',sum('Wellness','total_screen'))+card('Spent today','₹'+sum('Finance','amount',d,d,x=>x.flow==='Expense'))+card('Saved today','₹'+sum('Finance','amount',d,d,x=>/Savings|Investment/.test(x.flow)))+card('7-day score',avg(7)+'%')+card('Month score',avg(m)+'%')}</div><div class="c"><h2>Upcoming tasks</h2>${t.filter(x=>x.status!=='Done'&&x.date>=d).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5).map(x=>`<p>${x.date} ${esc(x.title)}</p>`).join('')||'<p>No pending tasks.</p>'}</div><div class="c"><h2>Insights</h2>${insights().map(x=>`<p>${x}</p>`).join('')||'<p>Log a few days to see insights.</p>'}</div>`+bars('Discipline score',score)},
Habits(){const d=now();return`<div class="c"><h2>Today</h2>${of('Habits').map(h=>{const[c,b]=streak(h.id),g=[...Array(30)].map((_,i)=>back(29-i)).filter(x=>x>='2027-01-01');const n=g.filter(x=>done(h.id,x)).length;return`<p><label><input type="checkbox" data-h="${h.id}" ${done(h.id,d)?'checked':''}> ${esc(h.title)}</label><small>Streak ${c}, best ${b}, ${Math.round(n/g.length*100)}% done, ${g.length-n} missed (30 days)</small></p><div class="heat">${g.map(x=>`<i title="${x}" class="${done(h.id,x)?'on':''}"></i>`).join('')}</div>`}).join('')}</div>`+form('Habits')+list('Habits')},
Career:()=>`<div class="c"><h2>Study timer</h2><b class="v" id="tm">0:00</b><button data-a="timer">${localStorage.start?'Stop and save':'Start'}</button></div><div class="g">${card('Instrumentation hours, 7 days',(sum('Study','minutes',back(6),now(),x=>x.branch==='Instrumentation')/60).toFixed(1))+card('Electrical hours, 7 days',(sum('Study','minutes',back(6),now(),x=>x.branch==='Electrical')/60).toFixed(1))}</div>`+bars('Study minutes',d=>sum('Study','minutes',d))+form('Study')+list('Study'),
Fitness(){let run=0,best=0;for(let i=364;i>=0;i--){run=sum('Health','steps',back(i))>=T.steps?run+1:0;best=Math.max(best,run)}
return`<div class="c">Automatic step counting needs device sensors or an integration this app doesn’t have. Enter steps from your phone’s health app.</div><div class="g">${card('Step goal today',Math.round(sum('Health','steps')/T.steps*100)+'%')+card('7-day average',Math.round(sum('Health','steps',back(6),now())/7))+card('Month steps',sum('Health','steps',now().slice(0,8)+'01',now()))+card('Best streak',best+' days')}</div>`+bars('Steps',d=>sum('Health','steps',d))+form('Health')+list('Health')},
Wellness(){const s=sum('Wellness','total_screen');return`<div class="c">A website can’t read Android call logs or app usage. Copy figures (in minutes) from Settings › Digital Wellbeing and your call log.</div><div class="g">${card('Wellness score today',of('Wellness').some(x=>x.date===now())?Math.max(0,Math.round(100-Math.max(0,s-T.screen)/T.screen*100)):'Not logged')+card('Limit',s>T.screen?'Over by '+(s-T.screen)+' min':T.screen+' min')+card('Call min today',sum('Wellness','incoming_min')+sum('Wellness','outgoing_min'))}</div>`+bars('Screen minutes',d=>sum('Wellness','total_screen',d))+form('Wellness')+list('Wellness')},
Finance(){const a=now().slice(0,8)+'01',f=(n,x=a)=>sum('Finance','amount',x,now(),r=>r.flow===n),all=n=>f(n,'2027-01-01'),cat={};of('Finance').filter(x=>x.flow==='Expense'&&x.date>=a).forEach(x=>cat[x.category]=(cat[x.category]||0)+ +x.amount);
return`<div class="g">${card('Month income',f('Income'))+card('Month expenses',f('Expense'))+card('Budget left',T.budget-f('Expense'))+card('Saved and invested',f('Savings')+f('Investment'))+card('Others owe you',all('Lent')-all('Lent repaid'))+card('You owe',all('Borrowed')-all('Borrowed repaid'))}</div><div class="c"><h2>This month by category</h2><table>${Object.entries(cat).map(([k,v])=>`<tr><td>${k}</td><td>₹${v}</td></tr>`).join('')}</table></div><div class="c"><h2>Retirement projection</h2><div class="g" id="rc">${[['Age now',30],['Retire at',45],['Saved ₹',0],['Monthly ₹',10000],['Return %',10],['Inflation %',6]].map(([l,v])=>`<label>${l}<input type="number" value="${v}"></label>`).join('')}</div><p id="ro"></p></div>`+form('Finance')+list('Finance')},
Goals:()=>form('Goals')+list('Goals'),
Reports(){const r=(n,a)=>`<tr><th>${n}</th><td>${(sum('Study','minutes',a,now())/60).toFixed(1)}</td><td>${sum('Health','exercise',a,now())}</td><td>${sum('Wellness','total_screen',a,now())}</td><td>${sum('Finance','amount',a,now(),x=>x.flow==='Expense')}</td></tr>`;
const d=now(),m=d.slice(0,7),first=new Date(m+'-01T12:00'),len=new Date(2027,first.getMonth()+1,0).getDate();
return`<div class="c"><table><tr><th></th><th>Study h</th><th>Exercise min</th><th>Screen min</th><th>Spent ₹</th></tr>${r('7 days',back(6))+r('Month',m+'-01')+r('Year','2027-01-01')}</table></div><div class="c"><h2>${first.toLocaleString('en',{month:'long'})} calendar</h2><div class="g" style="grid-template-columns:repeat(7,1fr)">${'<i></i>'.repeat(first.getDay())}${[...Array(len)].map((_,i)=>{const x=m+'-'+String(i+1).padStart(2,'0');return`<div>${i+1}${R.some(y=>(y.c==='Tasks'||y.c==='Goals')&&y.date===x)?' •':''}</div>`}).join('')}</div></div>`},
Settings:()=>`<form class="c" id="st"><h2>Targets and limits</h2><div class="g">${Object.keys(P).map(k=>`<label>${k}<input name="${k}" type="number" min="1" step="any" value="${T[k]}" required></label>`).join('')}</div><p><button class="p">Save targets</button></p></form><div class="c"><h2>Your data</h2><p>Last backup: ${localStorage.backup||'never'}</p><button data-a="backup">Download backup</button> <button data-a="reset">Reset all data</button><label>Restore from backup<input type="file" id="imp" accept=".json"></label></div><div class="c"><button data-a="theme">Switch light or dark</button> <button data-a="notify">Allow reminders</button><p>Reminders work only while the app is open or running; Android may pause it in the background.</p></div>`};

function render(){const c=COL[page]||page;$('#m').innerHTML=`<h2>${page}</h2>`+(V[page]?V[page]():form(c)+list(c));
const nav=['Home','Planner','Habits','Fitness','Finance'];
$('#n').innerHTML=nav.map(p=>`<a href="#${p}" class="${p===page?'on':''}">${p}</a>`).join('')+'<a href="#Menu">More</a>';
retire()}
function retire(){if(!$('#rc'))return;const[a,r,s,m,g,i]=[...$('#rc').querySelectorAll('input')].map(x=>+x.value),y=Math.max(0,r-a),n=y*12,q=g/1200,v=s*(1+q)**n+(q?m*((1+q)**n-1)/q:m*n);$('#ro').textContent=`Projected: ₹${Math.round(v).toLocaleString('en-IN')}. In today’s money: ₹${Math.round(v/(1+i/100)**y).toLocaleString('en-IN')}. An estimate, not a guaranteed return.`}
function save(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()}

onsubmit=async e=>{e.preventDefault();const f=e.target,o=Object.fromEntries(new FormData(f));
if(f.id==='st'){T=Object.fromEntries(Object.entries(o).map(([k,v])=>[k,+v]));localStorage.t=JSON.stringify(T);return alert('Targets saved')}
const c=f.dataset.c,old=of(c).find(x=>x.id===edit);
if(c==='Finance'){if(!(+o.amount>0))return alert('Enter an amount above 0.');if(of(c).some(x=>x.id!==edit&&['date','flow','category','amount','person','notes'].every(k=>x[k]===o[k]))&&!confirm('This looks like a duplicate. Save anyway?'))return}
f.querySelector('button').disabled=true;await put({...old,...o,id:old?.id||id(),c});
if(c==='Tasks'&&o.status==='Done'&&o.repeat!=='None'&&old?.status!=='Done'){const d=new Date(o.date+'T12:00');if(o.repeat==='Monthly'){const day=d.getDate();d.setMonth(d.getMonth()+1,1);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))}else d.setDate(d.getDate()+(o.repeat==='Daily'?1:7));
if(iso(d)<='2027-12-31')await put({...o,c,id:id(),date:iso(d),status:'Pending'})}
edit=null;render()};
onclick=async e=>{const b=e.target.closest('[data-a]');if(!b)return;const{a,v}=b.dataset;
if(a==='edit'){edit=v;render();scrollTo(0,0)}
if(a==='del'&&confirm('Delete this record?')){await tx(s=>s.delete(v));await load();render()}
if(a==='csv'){const k=F[v].split(',').map(s=>s.split(':')[0]),q=x=>{x=String(x??'');if(/^[=+\-@]/.test(x))x="'"+x;return'"'+x.replace(/"/g,'""')+'"'};save(v+'.csv','\ufeff'+[k,...of(v).map(r=>k.map(n=>r[n]))].map(r=>r.map(q).join(',')).join('\n'),'text/csv')}
if(a==='backup'){localStorage.backup=now();save('lifeos-backup-'+now()+'.json',JSON.stringify({app:'lifeos',targets:T,records:R}),'application/json');render()}
if(a==='reset'&&confirm('Erase every record? Download a backup first.')&&confirm('This cannot be undone. Erase?')){await tx(s=>s.clear());localStorage.clear();location.reload()}
if(a==='theme'){localStorage.dark=document.documentElement.classList.toggle('dark')?'1':'0'}
if(a==='notify')window.Notification?Notification.requestPermission():alert('Not supported here.');
if(a==='timer'){if(localStorage.start){const min=Math.round((Date.now()-localStorage.start)/6e4);delete localStorage.start;if(min)await put({id:id(),c:'Study',date:now(),branch:'Instrumentation',topic:'Other',type:'Study',minutes:String(min)})}else localStorage.start=Date.now();render()}};
onchange=async e=>{const t=e.target;if(t.dataset.h){const k=t.dataset.h+'|'+now();if(t.checked)await put({id:k,c:'Check',date:now()});else{await tx(s=>s.delete(k));await load()}render()}
if(t.id==='imp'){try{const j=JSON.parse(await t.files[0].text());if(j.app!=='lifeos'||!j.records.every(x=>x.id&&x.c&&/^[\w|-]+$/.test(x.id)))throw 0;if(!confirm('Merge this backup into your data?'))return;await put(...j.records);T={...P,...j.targets};localStorage.t=JSON.stringify(T);render();alert('Restored')}catch{alert('That file is not a valid backup.')}}};
oninput=e=>{if(e.target.closest('#rc'))retire()};
onhashchange=()=>{page=location.hash.slice(1)||'Home';edit=null;render()};
setInterval(()=>{if($('#tm')&&localStorage.start){const s=(Date.now()-localStorage.start)/1000|0;$('#tm').textContent=(s/60|0)+':'+String(s%60).padStart(2,'0')}
const d=new Date,hm=d.toTimeString().slice(0,5);if(window.Notification?.permission==='granted')of('Tasks').filter(x=>x.date===iso(d)&&x.time===hm&&x.status!=='Done').forEach(x=>navigator.serviceWorker?.ready.then(r=>r.showNotification(x.title,{tag:x.id})))},1000);
const q=indexedDB.open('lifeos',1);q.onupgradeneeded=()=>q.result.createObjectStore('r',{keyPath:'id'});
q.onsuccess=async()=>{db=q.result;await load();
if(!localStorage.seed&&!R.length){const h=['Wake up on time','Study technical subjects','English speaking','Exercise','Complete daily steps','Drink enough water','Read and learn','Track expenses','Control social media','Sleep on time'].map((title,i)=>({id:'h'+i,c:'Habits',title}));
const g=['Master instrumentation engineering','Improve electrical engineering','Prepare for GATE 2028','Improve English and communication','Improve health and fitness','Hit daily step targets','Develop my business','Learn new skills','Play sports regularly','Reduce screen time','Control social media','Monitor call duration','Improve savings','Build discipline','Healthy family and personal life'].map((title,i)=>({id:'g'+i,c:'Goals',title,period:'Yearly',date:'2027-12-31',progress_percent:'0',status:'Not started'}));await put(...h,...g)}
localStorage.seed=1;navigator.storage?.persist?.();onhashchange()};
navigator.serviceWorker?.register('sw.js');
