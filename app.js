'use strict';
const REPO='ayeleta164-bit/wardrobe-data',API='https://api.github.com/repos/'+REPO;
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={g(k,d){try{return JSON.parse(localStorage.getItem('wardrobe.'+k))??d}catch{return d}},s(k,v){try{localStorage.setItem('wardrobe.'+k,JSON.stringify(v))}catch{}}};
const WHY={'1':['רוצה לקנות','לחכות לסייל','אמדוד בחנות','הצבע','הגזרה','הבד'],'-1':['נראה זול','יקר לי','הגזרה לא בשבילי','ארוך או גדול עליי','לא הצבע שלי','לא אוהבת את הבד','יש לי דומה'],'0':['נראה זול','יקר לי','לא בטוחה','לחכות לסייל']};
const TABS=[['shots','צילומים','cam'],['shop','לקנייה','bag'],['outfits','שילובים','dress'],['mine','הבחירות','heart']];
let tok=LS.g('token',''),D=LS.g('catalog',null),F=LS.g('feedback',{}),dirty=LS.g('dirty',false),sha={},fsha=null,tab='shots',f='הכול',q='',col='',sty='',openS1='',cur=null,timer,saving=false;
const say=t=>{const e=$('#st');e.textContent=t||'what to wear?'},nis=n=>`<bdi>${Number(n).toLocaleString('he-IL')} ₪</bdi>`,by=i=>D.P.find(p=>p.id==i),fb=k=>F[k]||{v:0,r:[],n:''};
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

// Drawings
const svg=(p,c='')=>`<svg class="d ${c}" viewBox="0 0 48 48" aria-hidden="true">${p}</svg>`;
const I={
cam:'<path class="f" d="M8 18h32v20H8z"/><path d="M7 16h8l3-5h12l3 5h8v23H7z"/><circle cx="24" cy="27" r="7"/><path d="M36 21h1"/>',
bag:'<path class="f" d="M11 21h27l2 19H9z"/><path d="M10 17h28l3 24H7zM17 21v-7c0-9 14-9 14 0v7"/>',
dress:'<path class="f" d="M18 21h12l9 20c-9 4-21 4-30 0z"/><path d="M16 6c1 5 0 8-1 11 3 3 6 3 9 0 3 3 6 3 9 0-1-3-2-6-1-11M15 17l3 6h12l3-6M18 23C16 30 12 36 8 41c6 3 14 3 20 3M30 23c2 7 6 13 10 18l-5 2M22 29l-2 9M27 29l2 9"/>',
heart:'<path class="f" d="M24 40C13 32 7 25 9 17c2-7 11-8 15 0 5-8 13-7 15 0 2 8-4 15-15 23z"/><path d="M24 41C12 33 5 25 8 16c3-8 13-8 16 1 4-9 14-8 16 0 2 9-5 17-16 24z"/>',
coat:'<path class="f" d="M16 12h16l3 30H13z"/><path d="M18 7l-8 6-5 21 6 2 3-12-2 19h24l-2-19 3 12 6-2-5-21-8-6M18 7l6 10 6-10M18 7c4 3 8 3 12 0M24 17v26M28 25h1M28 32h1"/>',
knit:'<path class="f" d="M15 14h18v25H15z"/><path d="M18 8l-8 4-6 21 6 3 5-13v18h18V23l5 13 6-3-6-21-8-4c-3 5-9 5-12 0zM15 37h18M20 18l4 4 4-4M20 25l4 4 4-4"/>',
jeans:'<path class="f" d="M15 13h18l5 28H26l-2-17-2 17H10z"/><path d="M15 7h18l6 35H27l-3-20-3 20H9zM15 12h18M24 12v7M16 13c1 4 0 6-2 7M32 13c-1 4 0 6 2 7M24 9h.5"/>',
pants:'<path class="f" d="M16 12h16l4 30h-9l-3-19-3 19h-9z"/><path d="M16 7h16l5 36H27l-3-22-3 22H11zM16 12h16M19 13l-2 28M29 13l2 28"/>',
shirt:'<path class="f" d="M16 14h16v28H16z"/><path d="M18 7l-9 5-5 20 6 2 5-12v20h18V22l5 12 6-2-5-20-9-5-6 6zM24 13v29M27 20h.5M27 27h.5M27 34h.5"/>',
scarf:'<path class="f" d="M13 11h22v8H13zM17 19h7v18h-7z"/><path d="M12 13c5-6 19-6 24 0 1 5-2 7-5 8H17c-4-1-6-4-5-8zM17 21l-2 17h8l2-17M25 21l4 13 6-2-4-11M16 38l-1 4M19 38v4M22 38v4M16 27h8M16 32h8"/>',
bagh:'<path class="f" d="M8 24h32c1 11-4 17-16 17S7 35 8 24z"/><path d="M7 22h34c2 13-5 20-17 20S5 35 7 22zM13 22C14 2 34 2 35 22M24 22v5"/>',
shoe:'<path class="f" d="M7 29c10 2 13 5 23 5 7 0 11 1 11 4H7z"/><path d="M7 21c5 4 9 3 13 1 4 6 9 7 15 8 5 1 7 4 6 9H7zM7 35h34M20 22l-3 4M24 26l-3 3"/>',
bikini:'<path class="f" d="M10 15c5-1 9 2 12 7H9zM38 15c-5-1-9 2-12 7h13z"/><path d="M10 6v9c6-1 10 3 12 8H8l2-8M38 6v9c-6-1-10 3-12 8h14l-2-8M22 23h4M9 33h30c-5 1-10 5-13 9h-4c-3-4-8-8-13-9z"/>',
set:'<path class="f" d="M15 11h18v11H15zM16 27h16l2 15h-8l-2-9-2 9h-8z"/><path d="M18 6l-8 5 2 7 4-2v7h16v-7l4 2 2-7-8-5c-3 4-9 4-12 0zM16 27h16l3 16h-9l-2-10-2 10h-9z"/>',
find:'<circle cx="21" cy="21" r="13"/><path d="M31 31l11 11"/>',x:'<path d="M11 12l26 25M37 11L11 38"/>',ch:'<path d="M8 16l16 16 16-16"/>'};
const ic=(n,c)=>svg(I[n],c);
const GR=[['מעילים וג׳קטים','coat',['מעיל','ג׳קט','ז׳קט','בומבר']],['סריגים','knit',['סריג','סווטשירט']],['ג׳ינסים','jeans',['ג׳ינס']],['מכנסיים','pants',['מכנסיים','מכנסיים קצרים']],['שמלות וחצאיות','dress',['שמלה','חצאית']],['חולצות וטופים','shirt',['חולצה','מכופתרת','טופ','טופ שקוף','גופייה']],['סטים','set',['סט']],['צעיפים וכובעים','scarf',['צעיף','בנדנה','כובע','כפפות']],['תיקים','bagh',['תיק']],['נעליים','shoe',['נעליים','לואפרס','מוקסינים','סניקרס','עקבים','מגפיים','כפכפים']],['בגדי ים','bikini',['בגד ים']]];
const CO={'שחור':'#2a2a30','לבן':'#fff','שמנת':'#f3e7d0','בז׳':'#dcc7a4','קאמל':'#c08c55','חום':'#6f4a35','אפור':'#a9adb5','כחול':'#3f5b94','תכלת':'#b5d2ee','אדום':'#c8303c','בורדו':'#742636','ורוד':'#f2aebf','קורל':'#ef8a76','צהוב':'#f0d066','ירוק':'#5f8f6b','זית':'#7d7d4c','זהב':'#d8b15a'};
// Search
const norm=s=>String(s).toLowerCase().replace(/[׳'’`"״]/g,'');
const facets=x=>[...x.items,...x.colors,...x.style];
const hay=x=>norm([x.who,x.text,...facets(x),txt(x.id)].join(' ')).split(/[\s,.:()]+/);
const hit=(w,t)=>w.includes(t)||(t.length>3&&/^[והבל]/.test(t)&&w.startsWith(t.slice(1)))||(t.length>3&&/(ים|ות)$/.test(t)&&w.startsWith(t.slice(0,-2)))||(t.length>3&&/[הת]$/.test(t)&&w.startsWith(t.slice(0,-1)));
const found=()=>{const ts=norm(q).split(/\s+/).filter(Boolean);return D.S.filter(x=>(!col||x.colors.includes(col))&&(!sty||facets(x).includes(sty))&&(!ts.length||(h=>ts.every(t=>h.some(w=>hit(w,t))))(hay(x))))};

// Views
const pic=(p,a,c='')=>`<img class="${c}" data-src="${esc(p)}" alt="${esc(a)}">`;
const price=p=>`<p class="pr"><span class="${p.old?'sale':''}">${nis(p.price)}</span>${p.old?`<s>${nis(p.old)}</s>`:''}</p>`;
const txt=k=>{const x=fb(k);return[...x.r,x.n].filter(Boolean).join(' · ')};
const inner=k=>`<div class="v"><button data-v="${esc(k)}" data-x="1" aria-pressed="${fb(k).v==1}">${svg('<path d="M24 41C12 33 5 25 8 16c3-8 13-8 16 1 4-9 14-8 16 0 2 9-5 17-16 24z"/>')}אהבתי</button><button data-v="${esc(k)}" data-x="-1" aria-pressed="${fb(k).v==-1}">${ic('x')}לא בשבילי</button></div><button class="lnk" data-n="${esc(k)}">${esc(txt(k))||'להוסיף הערה'}</button>`;
const vote=k=>`<div data-k="${esc(k)}">${inner(k)}</div>`;
const who=w=>`<p class="who ${/[א-ת]/.test(w)?'he':''}">${esc(w)}</p>`;
const sc=x=>`<article><button class="ph" data-s="${esc(x.id)}" aria-label="${esc(x.text)}">${pic('img/t/'+x.id+'.jpg',x.text)}</button>${who(x.who)}</article>`;
const pc=(p,v=1)=>`<article class="c"><button class="ph" data-p="${esc(p.id)}" aria-label="${esc(p.name)}">${pic('img/p/'+p.id+'.jpg',p.name)}</button><h3>${esc(p.name)}</h3><p class="s">${esc(p.brand)}</p>${price(p)}${v?vote(p.id):''}</article>`;
const sec=(k,icon,n,body)=>`<section class="sec"><button class="sh" data-o="${esc(k)}" aria-expanded="${openS1==k}">${ic(icon)}<span class="n">${esc(k)}</span><span class="c">${n}</span>${ic('ch','ch')}</button>${openS1==k?`<div class="g">${body()}</div>`:''}</section>`;
function list(){const on=q||col||sty,a=found();$('#cols').innerHTML=Object.keys(CO).filter(c=>D.S.some(x=>x.colors.includes(c))).map(c=>`<button data-c="${esc(c)}" aria-pressed="${col==c}"><svg class="d" viewBox="0 0 48 48" aria-hidden="true"><path fill="${CO[c]}" d="M24 6c11-1 19 7 18 18 0 11-8 18-18 18S6 35 6 24 13 7 24 6z"/></svg>${esc(c)}</button>`).join('');
$('#res').innerHTML=on?`<div class="res"><span role="status">${a.length==1?'צילום אחד':a.length+' צילומים'}${col||sty?' · '+esc([col,sty].filter(Boolean).join(' · ')):''}</span><button class="lnk" id="clr">ניקוי</button></div>`+(a.length?`<div class="g">${a.map(sc).join('')}</div>`:'<p class="note">לא נמצא צילום מתאים. נסי מילה אחרת.</p>'):`<p class="t">my looks</p>`+sec('כל הצילומים','cam',D.S.length,()=>D.S.map(sc).join(''))+GR.map(([n,i,v])=>{const s=D.S.filter(x=>x.items.some(y=>v.includes(y)));return s.length?sec(n,i,s.length,()=>s.map(sc).join('')):''}).join('');hydrate($('#res'))}
const SI={'ג׳ינסים':'jeans','מכנסיים':'pants','מכופתרות':'shirt','סריגים':'knit','ג׳קטים':'coat','מעילים':'coat','שמלות':'dress','נעליים':'shoe','תיקים':'bagh','אקססוריז':'scarf'};
function draw(){if(!tok)return connect();$('#nav').hidden=false;$('#nav').innerHTML=TABS.map(t=>`<button data-t="${t[0]}" aria-current="${tab==t[0]}">${ic(t[2])}<span>${t[1]}</span></button>`).join('');if(!D||!D.S){$('#m').innerHTML='<p class="t">opening…</p>';return}let h='';
if(tab=='shots'){$('#m').innerHTML=`<label class="search">${ic('find')}<input id="q" type="search" aria-label="חיפוש בצילומים" placeholder="חיפוש: סריג אדום, פריז…" value="${esc(q)}"></label><div class="cols" id="cols"></div><div id="res"></div>`;list();return}
if(tab=='shop')h='<p class="t">to buy</p>'+[...new Set(D.P.map(p=>p.cat))].map(c=>{const a=D.P.filter(p=>p.cat==c);return sec(c,SI[c]||'bag',a.length,()=>a.map(p=>pc(p)).join(''))}).join('');
if(tab=='outfits')h='<p class="t">put together</p>'+D.O.map(o=>{const i=o.items.map(by).filter(Boolean);return`<section class="o"><h2>${esc(o.name)}</h2><p class="s">${esc(o.tag)} · ${nis(i.reduce((a,p)=>a+p.price,0))} לכל הפריטים, לפני משלוח</p><div class="row">${i.map(p=>pc(p,0)).join('')}</div><p class="note">${esc(o.tip)}</p>${vote(o.id)}</section>`}).join('')+'<div class="last"></div>';
if(tab=='mine'){const ks=Object.keys(F).filter(k=>k!='_general'&&(F[k].v||txt(k))),grp=(t,v)=>{const a=ks.filter(k=>fb(k).v==v);return a.length?`<section class="o"><h2>${t}</h2>`+a.map(k=>`<div class="li">${by(k)||shot(k)?`<button class="ph" data-${by(k)?'p':'s'}="${esc(k)}" aria-label="${esc(name(k))}">${pic((by(k)?'img/p/':'img/t/')+k+'.jpg',name(k))}</button>`:ic('dress')}<div><h3>${esc(name(k))}</h3>${vote(k)}</div></div>`).join('')+'</section>':''};
h=`<p class="t">my notes</p><section class="o"><h2><label for="gen">הערה כללית</label></h2><textarea id="gen" rows="3" placeholder="מה לחפש, תקציב, משהו שראית…">${esc(fb('_general').n)}</textarea></section>`+(ks.length?grp('אהבתי',1)+grp('לא בשבילי',-1)+grp('הערות בלבד',0):'<p class="note">עוד לא סימנת כלום.</p>')+'<p><button class="lnk" id="out">ניתוק המכשיר הזה</button></p><div class="last"></div>'}
$('#m').innerHTML=h;hydrate($('#m'))}
function connect(err=''){$('#nav').hidden=true;$('#m').innerHTML=`<div class="con"><h2>חיבור ראשוני</h2><p>פעם אחת בכל מכשיר. המפתח נשמר רק כאן.</p><label for="tk">מפתח גישה</label><input id="tk" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" dir="ltr" placeholder="github_pat_…"><button class="pri" id="go">חיבור</button><p class="err" role="alert">${esc(err)}</p></div>`}
async function start(){try{await load()}catch(e){if([401,403,404].includes(e.status)){const m=e.status==401?'המפתח לא תקין או שפג תוקפו.':'למפתח אין גישה למאגר wardrobe-data.';tok='';LS.s('token','');say('');connect(m)}else say(D?'לא מחובר, מוצג העותק האחרון':'אין חיבור')}}
function refresh(k){document.querySelectorAll('[data-k]').forEach(e=>{if(e.dataset.k==k)e.innerHTML=inner(k)})}
function set(k,o){F[k]={...fb(k),...o,t:new Date().toISOString()};touch();refresh(k)}
function why(k,focus){cur=k;const x=fb(k),w=$('#why'),d=$('#dlg');(d.open?d:document.body).append(w);w.hidden=false;const opts=[...new Set([...WHY[x.v],...x.r])];
w.innerHTML=`<div class="wh"><b>${x.v==1?'מה אהבת?':x.v==-1?'למה לא?':'הערה'}</b><button id="done">סיום</button></div><div class="rs">${opts.map(r=>`<button data-r="${esc(r)}" aria-pressed="${x.r.includes(r)}">${esc(r)}</button>`).join('')}</div><textarea id="nn" rows="1" aria-label="הערה חופשית" placeholder="לכתוב במילים שלי…">${esc(x.n)}</textarea>`;if(focus)$('#nn').focus()}
function shut(){cur=null;$('#why').hidden=true;document.body.append($('#why'))}
function open(h){shut();const d=$('#dlg');[...d.children].forEach(c=>c.id!='why'&&c.remove());d.insertAdjacentHTML('afterbegin',`<button class="x" aria-label="סגירה">${ic('x')}</button>`+h);if(!d.open)d.showModal();d.scrollTop=0;hydrate(d)}
const openS=x=>open(`<div class="d1">${pic('img/s/'+x.id+'.jpg',x.text,'big')}${who(x.who)}<h2>${esc(x.text)}</h2><div class="tags">${facets(x).map(v=>`<button data-go="${esc(v)}">${esc(v)}</button>`).join('')}</div>${vote(x.id)}</div>`);
const openP=p=>open(`<div class="d1">${pic('img/p/'+p.id+'.jpg',p.name,'big')}<h2>${esc(p.name)}</h2><p class="s">${esc(p.brand)}</p>${price(p)}${vote(p.id)}<dl>${[['מידות זמינות',p.sizes],['המידה שכנראה מתאימה לך',p.mine],['בד',p.fabric],['התאמה לגובה שלך (הערכה)',p.fit],['משלוח והחזרה',p.ship],['חנות בישראל',p.store],['מקור',p.near],['מחיר ומלאי נבדקו',p.checked]].map(r=>`<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>${/^https:\/\//.test(p.url)?`<a class="pri" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">לעמוד המוצר</a>`:''}</div>`);
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b){if(e.target.id=='dlg')$('#dlg').close();return}const s=b.dataset;
if(s.t){shut();tab=s.t;openS1='';draw()}else if(s.o){shut();openS1=openS1==s.o?'':s.o;const y=b.getBoundingClientRect().top;tab=='shots'?list():draw();const n=[...document.querySelectorAll('[data-o]')].find(z=>z.dataset.o==s.o);scrollBy(0,n.getBoundingClientRect().top-y);n.focus({preventScroll:true})}
else if(s.c){const x=$('#cols').scrollLeft;col=col==s.c?'':s.c;list();$('#cols').scrollLeft=x}else if(s.go){$('#dlg').close();tab='shots';q='';col=CO[s.go]?s.go:'';sty=col?'':s.go;draw();$('#cols').scrollIntoView()}else if(b.id=='clr'){q=col=sty='';draw()}
else if(s.s)openS(shot(s.s));else if(s.p)openP(by(s.p));
else if(s.v){const n=fb(s.v).v==s.x?0:+s.x;set(s.v,{v:n,r:n?[]:fb(s.v).r});n?why(s.v):shut()}
else if(s.n)why(s.n,true);else if(s.r){const r=fb(cur).r;set(cur,{r:r.includes(s.r)?r.filter(z=>z!=s.r):[...r,s.r]});b.setAttribute('aria-pressed',fb(cur).r.includes(s.r))}
else if(b.id=='done')shut();else if(b.className=='x')$('#dlg').close();
else if(b.id=='go'){tok=$('#tk').value.trim();if(tok){LS.s('token',tok);draw();start()}}
else if(b.id=='out'){if(dirty){say('יש שינויים שעוד לא נשמרו');return}Object.keys(localStorage).filter(k=>k.startsWith('wardrobe.')).forEach(k=>localStorage.removeItem(k));caches.delete('wardrobe-img').finally(()=>location.reload())}});
document.addEventListener('input',e=>{if(e.target.id=='nn'&&cur)set(cur,{n:e.target.value});if(e.target.id=='q'){q=e.target.value;list()}if(e.target.id=='gen')set('_general',{n:e.target.value})});
$('#dlg').addEventListener('close',()=>{shut();if(tab=='mine')draw()});
addEventListener('online',()=>tok&&start());document.addEventListener('visibilitychange',()=>{if(document.hidden){if(dirty&&tok){clearTimeout(timer);push()}}else if(tok&&!cur&&!$('#dlg').open&&!['gen','q'].includes(document.activeElement?.id))start()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
$('#art').innerHTML=ic('dress');draw();if(tok)start();
