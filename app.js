'use strict';
const REPO='ayeleta164-bit/wardrobe-data',API='https://api.github.com/repos/'+REPO;
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={g(k,d){try{return JSON.parse(localStorage.getItem('wardrobe.'+k))??d}catch{return d}},s(k,v){try{localStorage.setItem('wardrobe.'+k,JSON.stringify(v))}catch{}}};
const WHY={'1':['רוצה לקנות','לחכות לסייל','אמדוד בחנות','הצבע','הגזרה','הבד'],'-1':['נראה זול','יקר לי','הגזרה לא בשבילי','ארוך או גדול עליי','לא הצבע שלי','לא אוהבת את הבד','יש לי דומה'],'0':['נראה זול','יקר לי','לא בטוחה','לחכות לסייל']};
const TABS=[['shots','צילומים'],['looks','לוקים'],['shop','לקנייה'],['outfits','שילובים'],['mine','הבחירות']];
let tok=LS.g('token',''),D=LS.g('catalog',null),F=LS.g('feedback',{}),dirty=LS.g('dirty',false),sha={},fsha=null,tab='shots',f='הכול',q='',pick=[],cur=null,timer,saving=false;
const say=t=>$('#st').textContent=t,nis=n=>`<bdi>${Number(n).toLocaleString('he-IL')} ₪</bdi>`,by=i=>D.P.find(p=>p.id==i),fb=k=>F[k]||{v:0,r:[],n:''};
const shot=i=>(D.S||[]).find(x=>x.id==i);
const name=k=>k=='_general'?'הערה כללית':by(k)?by(k).name:(D.O.find(o=>o.id==k)||{}).name||(D.L.find(l=>l.id==k)||{}).title||(shot(k)||{}).text||k;

// GitHub
async function gh(p,o={}){const r=await fetch(API+p,{cache:'no-store',...o,headers:{Authorization:'Bearer '+tok,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...o.headers}});if(!r.ok){const e=new Error('GitHub '+r.status);e.status=r.status;throw e}return r}
const enc=s=>{const b=new TextEncoder().encode(s);let o='';b.forEach(c=>o+=String.fromCharCode(c));return btoa(o)},dec=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
const urls={};
function img(path){return urls[path]??=(async()=>{const h=sha[path]||LS.g('sha',{})[path];if(!h)throw 0;const key='https://wardrobe.local/'+h;let c=null;try{c=await caches.open('wardrobe-img');const m=await c.match(key);if(m)return URL.createObjectURL(await m.blob())}catch{}
const b=await(await gh('/git/blobs/'+h,{headers:{Accept:'application/vnd.github.raw+json'}})).blob();const j=new Blob([b],{type:'image/jpeg'});try{await c?.put(key,new Response(j))}catch{}return URL.createObjectURL(j)})().catch(e=>{delete urls[path];throw e})}
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);img(e.target.dataset.src).then(u=>e.target.src=u,()=>e.target.alt='התמונה לא נטענה')}}),{rootMargin:'500px'});
const hydrate=r=>r.querySelectorAll('img[data-src]:not([src])').forEach(i=>io.observe(i));
function merge(a,b){const o={...a};for(const k in b)if(!o[k]||(b[k].t||'')>(o[k].t||''))o[k]=b[k];return o}
async function pullF(){try{const j=await(await gh('/contents/feedback.json')).json();fsha=j.sha;return JSON.parse(dec(j.content))}catch(e){if(e.status==404){fsha=null;return{}}throw e}}
async function load(){say('טוענת…');const t=await(await gh('/git/trees/main?recursive=1')).json();sha=Object.fromEntries(t.tree.filter(x=>x.type=='blob').map(x=>[x.path,x.sha]));LS.s('sha',sha);
const c=JSON.parse(await(await gh('/git/blobs/'+sha['catalog.json'],{headers:{Accept:'application/vnd.github.raw+json'}})).text());D=c;LS.s('catalog',c);F=merge(await pullF(),F);LS.s('feedback',F);say('');if(!cur)draw();if(dirty)push()}
function touch(){dirty=true;LS.s('dirty',true);LS.s('feedback',F);say('שומרת…');clearTimeout(timer);timer=setTimeout(push,1500)}
async function push(n=0){if(saving){clearTimeout(timer);timer=setTimeout(push,1500);return}saving=true;let again=false;
try{F=merge(await pullF(),F);const s=JSON.stringify(F,null,1);await gh('/contents/feedback.json',{method:'PUT',body:JSON.stringify({message:'עדכון בחירות',content:enc(s),branch:'main',...(fsha?{sha:fsha}:{})})});
if(JSON.stringify(F,null,1)==s){dirty=false;LS.s('dirty',false);say('נשמר')}else again=true}
catch(e){if((e.status==409||e.status==422)&&n<3)again=true;else say(e.status==401||e.status==403?'אין הרשאת שמירה':'יישמר כשיהיה חיבור')}
saving=false;if(again)setTimeout(()=>push(n+1),600)}

// Search
const norm=s=>String(s).toLowerCase().replace(/[׳'’`"״]/g,'');
const facets=x=>[...x.items,...x.colors,...x.style];
const hay=x=>norm([x.who,x.text,...facets(x),txt(x.id)].join(' ')).split(/[\s,.:()]+/);
const hit=(w,t)=>w.includes(t)||(t.length>3&&/^[והבל]/.test(t)&&w.startsWith(t.slice(1)))||(t.length>3&&/(ים|ות)$/.test(t)&&w.startsWith(t.slice(0,-2)))||(t.length>3&&/[הת]$/.test(t)&&w.startsWith(t.slice(0,-1)));
const found=()=>{const ts=norm(q).split(/\s+/).filter(Boolean);return D.S.filter(x=>pick.every(p=>facets(x).includes(p))&&(!ts.length||(h=>ts.every(t=>h.some(w=>hit(w,t))))(hay(x))))};
const LT={source:'המקור',maybe:'נראה כמו המקור',similar:'דומה, לא המקור',insta:''};
const ok=x=>(x.links||[]).filter(l=>/^https:\/\//.test(l.u));
const an=(l,c='')=>`<a class="lk ${c}" href="${esc(l.u)}" target="_blank" rel="noopener noreferrer"><bdi>${esc(l.t)}</bdi>${LT[l.k]?`<small>${LT[l.k]}</small>`:''}</a>`;
const lks=x=>{const a=ok(x);return a.length?`<div class="lks">${a.map(l=>an(l)).join('')}</div>`:'<p class="s">עוד אין קישור לצילום הזה</p>'};
const one=x=>{const l=ok(x).find(l=>l.k=='source'||l.k=='insta');return l?an({...l,k:'insta'},'sm'):''};
const sc=x=>`<article class="c"><button class="ph tall" data-s="${esc(x.id)}" aria-label="${esc(x.text)}">${pic('img/t/'+x.id+'.jpg',x.text)}</button>${one(x)||`<p class="s"><bdi>${esc(x.who||'מקור לא ידוע')}</bdi></p>`}</article>`;
function results(){const a=found();$('#res').innerHTML=`<p class="s" role="status">${a.length==1?'צילום אחד':a.length+' צילומים'}${pick.length||q?' <button class="nt" id="clr">ניקוי החיפוש</button>':''}</p>`+(a.length?`<div class="g three">${a.map(sc).join('')}</div>`:'<p class="note">לא נמצא צילום שמתאים לכל המילים. נסי פחות מילים.</p>');hydrate($('#res'))}
function groups(){$('#fac').innerHTML=[['items','פריט'],['colors','צבע'],['style','סגנון']].map(([k,t])=>{const n={};D.S.forEach(x=>x[k].forEach(v=>n[v]=(n[v]||0)+1));return`<div class="fr"><b>${t}</b><div class="chips">${Object.keys(n).sort((a,b)=>pick.includes(b)-pick.includes(a)||n[b]-n[a]).map(v=>`<button data-q="${esc(v)}" aria-pressed="${pick.includes(v)}">${esc(v)}</button>`).join('')}</div></div>`}).join('')}

// Views
const pic=(p,a,c='')=>`<img class="${c}" data-src="${esc(p)}" alt="${esc(a)}">`;
const price=p=>`<p class="pr"><span class="${p.old?'sale':''}">${nis(p.price)}</span>${p.old?`<s>${nis(p.old)}</s>`:''}</p>`;
const txt=k=>{const x=fb(k);return[...x.r,x.n].filter(Boolean).join(' · ')};
const inner=k=>`<div class="v"><button data-v="${esc(k)}" data-x="1" aria-pressed="${fb(k).v==1}">אהבתי</button><button data-v="${esc(k)}" data-x="-1" aria-pressed="${fb(k).v==-1}">לא בשבילי</button></div><button class="nt" data-n="${esc(k)}">${esc(txt(k))||'להוסיף הערה'}</button>`;
const vote=k=>`<div data-k="${esc(k)}">${inner(k)}</div>`;
const pc=(p,v=1)=>`<article class="c"><button class="ph" data-p="${esc(p.id)}" aria-label="${esc(p.name)}">${pic('img/p/'+p.id+'.jpg',p.name)}</button><h3>${esc(p.name)}</h3><p class="s">${esc(p.brand)}</p>${price(p)}${v?vote(p.id):''}</article>`;
const lc=l=>`<article class="c"><button class="ph" data-l="${esc(l.id)}" aria-label="${esc(l.title)}">${pic('img/l/'+l.id+'.jpg',l.title)}</button><h3>${esc(l.title)}</h3><p class="s"><bdi>${esc(l.who)}</bdi></p>${vote(l.id)}</article>`;
const chips=a=>`<div class="chips">${['הכול',...a].map(c=>`<button data-f="${esc(c)}" aria-pressed="${f==c}">${esc(c)}</button>`).join('')}</div>`;
function draw(){if(!tok)return connect();$('#nav').hidden=false;$('#nav').innerHTML=TABS.map(t=>`<button data-t="${t[0]}" aria-current="${tab==t[0]}">${t[1]}</button>`).join('');if(!D){$('#m').innerHTML='<div class="art"><img src="hanger.svg" alt=""><p>המלתחה נפתחת…</p></div>';return}let h='';
if(tab=='shots'){if(!D.S){$('#m').innerHTML='';return}$('#m').innerHTML=`<input id="q" type="search" aria-label="חיפוש בצילומים" placeholder="חיפוש: סריג אדום, kathmartini…" value="${esc(q)}"><div id="fac"></div><div id="res"></div>`;groups();results();return}
if(tab=='looks')h=chips([...new Set(D.L.flatMap(l=>l.tags))])+`<div class="g">${D.L.filter(l=>f=='הכול'||l.tags.includes(f)).map(lc).join('')}</div>`;
if(tab=='shop')h=chips([...new Set(D.P.map(p=>p.cat))])+`<div class="g">${D.P.filter(p=>f=='הכול'||p.cat==f).map(p=>pc(p)).join('')}</div>`;
if(tab=='outfits')h='<div class="art"><img src="dress.svg" alt=""><p>שילובים מוכנים</p></div>'+D.O.map(o=>{const i=o.items.map(by).filter(Boolean);return`<section class="o"><h2>${esc(o.name)}</h2><p class="s">${esc(o.tag)} · ${nis(i.reduce((a,p)=>a+p.price,0))} לכל הפריטים, לפני משלוח</p><div class="row">${i.map(p=>pc(p,0)).join('')}</div><p class="note">${esc(o.tip)}</p>${vote(o.id)}</section>`}).join('')+'<div class="last"></div>';
if(tab=='mine'){const ks=Object.keys(F).filter(k=>k!='_general'&&(F[k].v||txt(k))),grp=(t,v)=>{const a=ks.filter(k=>fb(k).v==v);return a.length?`<h2>${t}</h2>`+a.map(k=>`<div class="li">${by(k)||shot(k)||D.L.find(l=>l.id==k)?`<button class="ph" data-${by(k)?'p':D.L.find(l=>l.id==k)?'l':'s'}="${esc(k)}" aria-label="${esc(name(k))}">${pic((by(k)?'img/p/':D.L.find(l=>l.id==k)?'img/l/':'img/t/')+k+'.jpg',name(k))}</button>`:'<span></span>'}<div><h3>${esc(name(k))}</h3>${vote(k)}</div></div>`).join(''):''};
h=`<h2><label for="gen">הערה כללית</label></h2><textarea id="gen" rows="3" placeholder="מה לחפש, תקציב, משהו שראית…">${esc(fb('_general').n)}</textarea>`+(ks.length?grp('אהבתי',1)+grp('לא בשבילי',-1)+grp('הערות בלבד',0):'<p class="note">עוד לא סימנת לוקים או פריטים.</p>')+'<p><button class="nt" id="out">ניתוק המכשיר הזה</button></p><div class="last"></div>'}
$('#m').innerHTML=h;hydrate($('#m'))}
function connect(err=''){$('#nav').hidden=true;$('#m').innerHTML=`<div class="con"><div class="art"><img src="hanger.svg" alt=""></div><h2>חיבור חד-פעמי</h2><p>הדביקי את מפתח הגישה למאגר הפרטי. הוא נשמר רק במכשיר הזה.</p><label for="tk">מפתח גישה</label><input id="tk" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" dir="ltr"><button class="pri" id="go">חיבור</button><p class="err" role="alert">${esc(err)}</p></div>`}
async function start(){try{await load()}catch(e){if([401,403,404].includes(e.status)){const m=e.status==401?'המפתח לא תקין או שפג תוקפו.':'למפתח אין גישה למאגר wardrobe-data.';tok='';LS.s('token','');connect(m)}else say(D?'לא מחובר, מוצג העותק האחרון':'אין חיבור')}}
function refresh(k){document.querySelectorAll('[data-k]').forEach(e=>{if(e.dataset.k==k)e.innerHTML=inner(k)})}
function set(k,o){F[k]={...fb(k),...o,t:new Date().toISOString()};touch();refresh(k)}
function why(k,focus){cur=k;const x=fb(k),w=$('#why'),d=$('#dlg');(d.open?d:document.body).append(w);w.hidden=false;const opts=[...new Set([...WHY[x.v],...x.r])];
w.innerHTML=`<div><div class="wh"><b>${x.v==1?'מה אהבת?':x.v==-1?'למה לא?':'הערה'}</b><button id="done">סיום</button></div><div class="chips">${opts.map(r=>`<button data-r="${esc(r)}" aria-pressed="${x.r.includes(r)}">${esc(r)}</button>`).join('')}</div><textarea id="nn" rows="1" aria-label="הערה חופשית" placeholder="לכתוב במילים שלי…">${esc(x.n)}</textarea></div>`;if(focus)$('#nn').focus()}
function shut(){cur=null;$('#why').hidden=true;document.body.append($('#why'))}
function open(h){shut();const d=$('#dlg');[...d.children].forEach(c=>c.id!='why'&&c.remove());d.insertAdjacentHTML('afterbegin','<button class="x" aria-label="סגירה">×</button>'+h);if(!d.open)d.showModal();d.scrollTop=0;hydrate(d)}
const openP=p=>open(`<div class="d"><div>${pic('img/p/'+p.id+'.jpg',p.name,'big')}</div><div><p class="s">${esc(p.brand)}</p><h2>${esc(p.name)}</h2>${price(p)}${vote(p.id)}<dl>${[['מידות זמינות',p.sizes],['המידה שכנראה מתאימה לך',p.mine],['בד',p.fabric],['התאמה לגובה שלך (הערכה)',p.fit],['משלוח והחזרה',p.ship],['חנות בישראל',p.store],['למה בחרתי',p.why],['מקור',p.near],['מחיר ומלאי נבדקו',p.checked]].map(r=>`<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>${/^https:\/\//.test(p.url)?`<a class="buy" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">לעמוד המוצר</a>`:''}</div></div>`);
const openL=l=>{const s=l.sim.map(by).filter(Boolean);open(`<div class="d"><div>${pic('img/l/'+l.id+'.jpg',l.title,'big')}</div><div><p class="s"><bdi>${esc(l.who)}</bdi></p><h2>${esc(l.title)}</h2><p class="s">${esc(l.tags.join(' · '))}</p>${vote(l.id)}${s.length?`<h3>ברוח הזאת, לקנייה</h3><div class="sim">${s.map(p=>pc(p,0)).join('')}</div>`:'<p>עוד לא מצאתי פריט שמתאים ללוק הזה.</p>'}</div></div>`)};
const openS=x=>open(`<div class="d"><div>${pic('img/s/'+x.id+'.jpg',x.text,'full')}</div><div><p class="s"><bdi>${esc(x.who||'מקור לא ידוע')}</bdi></p><h2>${esc(x.text)}</h2>${lks(x)}<div class="chips wrap">${facets(x).map(v=>`<button data-go="${esc(v)}">${esc(v)}</button>`).join('')}</div>${vote(x.id)}</div></div>`);
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b){if(e.target.id=='dlg')$('#dlg').close();return}const s=b.dataset;
if(s.t){shut();tab=s.t;f='הכול';draw();scrollTo(0,0)}else if(s.f){shut();f=s.f;draw()}else if(s.q){pick=pick.includes(s.q)?pick.filter(v=>v!=s.q):[...pick,s.q];b.setAttribute('aria-pressed',pick.includes(s.q));results()}else if(s.go){$('#dlg').close();tab='shots';q='';pick=[s.go];draw();scrollTo(0,0)}else if(b.id=='clr'){q='';pick=[];draw()}else if(s.s)openS(shot(s.s));else if(s.p)openP(by(s.p));else if(s.l)openL(D.L.find(l=>l.id==s.l));
else if(s.v){const n=fb(s.v).v==s.x?0:+s.x;set(s.v,{v:n,r:n?[]:fb(s.v).r});n?why(s.v):shut()}
else if(s.n)why(s.n,true);else if(s.r){const r=fb(cur).r;set(cur,{r:r.includes(s.r)?r.filter(q=>q!=s.r):[...r,s.r]});b.setAttribute('aria-pressed',fb(cur).r.includes(s.r))}
else if(b.id=='done')shut();else if(b.className=='x')$('#dlg').close();
else if(b.id=='go'){tok=$('#tk').value.trim();if(tok){LS.s('token',tok);draw();start()}}
else if(b.id=='out'){if(dirty){say('יש שינויים שעוד לא נשמרו');return}Object.keys(localStorage).filter(k=>k.startsWith('wardrobe.')).forEach(k=>localStorage.removeItem(k));caches.delete('wardrobe-img').finally(()=>location.reload())}});
document.addEventListener('input',e=>{if(e.target.id=='nn'&&cur)set(cur,{n:e.target.value});if(e.target.id=='q'){q=e.target.value;results()}if(e.target.id=='gen')set('_general',{n:e.target.value})});
$('#dlg').addEventListener('close',()=>{shut();if(tab=='mine')draw()});
addEventListener('online',()=>tok&&start());document.addEventListener('visibilitychange',()=>{if(document.hidden){if(dirty&&tok){clearTimeout(timer);push()}}else if(tok&&!cur&&!$('#dlg').open&&!['gen','q'].includes(document.activeElement?.id))start()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
draw();if(tok)start();
