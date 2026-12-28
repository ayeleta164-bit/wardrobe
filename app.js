'use strict';
const REPO='ayeleta164-bit/wardrobe-data',API='https://api.github.com/repos/'+REPO;
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={g(k,d){try{return JSON.parse(localStorage.getItem('wardrobe.'+k))??d}catch{return d}},s(k,v){try{localStorage.setItem('wardrobe.'+k,JSON.stringify(v))}catch{}}};
const WHY={'1':['רוצה לקנות','לחכות לסייל','אמדוד בחנות','הצבע','הגזרה','הבד'],'-1':['נראה זול','יקר לי','הגזרה לא בשבילי','ארוך או גדול עליי','לא הצבע שלי','לא אוהבת את הבד','יש לי דומה'],'0':['נראה זול','יקר לי','לא בטוחה','לחכות לסייל']};
const PG={stores:['רשימת החנויות','store'],all:['כל הצילומים','cam'],shop:['לקנייה','bag'],mine:['הבחירות שלי','heart']};
let tok=LS.g('token',''),D=LS.g('catalog',null),F=LS.g('feedback',{}),dirty=LS.g('dirty',false),sha={},fsha=null,tab='home',q='',col='',sty='',openS1='',cop=false,cur=null,timer,saving=false;
const say=t=>{const e=$('#st');e.textContent=t||'what to wear?';const z=$('#st2');if(z)z.textContent=t||''},nis=n=>`<bdi>${Number(n).toLocaleString('he-IL')} ₪</bdi>`,by=i=>D.P.find(p=>p.id==i),fb=k=>F[k]||{v:0,r:[],n:''};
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
store:'<path class="f" d="M7 11h34l3 10c-3 5-8 5-10 1-3 4-7 4-10 0-3 4-7 4-10 0-3 4-8 3-10-1z"/><path d="M8 10h32l4 11c-2 5-8 5-10 1-3 4-7 4-10 0-3 4-7 4-10 0-3 4-8 3-10-1zM9 26v15h30V26M27 41V30h7v11M14 30h8v6h-8z"/>',
hang:'<path class="f" d="M24 21L42 35H6z"/><path d="M20 13c0-7 9-7 9-1 0 4-5 4-5 9M24 21C17 26 11 30 6 34c-2 3 0 4 2 4h32c3 0 4-2 2-4-5-4-11-8-18-13z"/>',
skirt:'<path class="f" d="M16 15h16l8 24H8z"/><path d="M16 9h16v5H16zM16 14C14 23 11 32 7 39c11 4 23 4 34 0-4-7-7-16-9-25M20 20c-1 6-2 12-4 18M28 20c1 6 2 12 4 18"/>',
cam:'<path class="f" d="M8 18h32v20H8z"/><path d="M7 16h8l3-5h12l3 5h8v23H7z"/><circle cx="24" cy="27" r="7"/><path d="M36 21h1"/>',
bag:'<path class="f" d="M11 21h27l2 19H9z"/><path d="M10 17h28l3 24H7zM17 21v-7c0-9 14-9 14 0v7"/>',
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
const LK1='עם קישור לקנייה',NO='לא בשבילי',no=a=>a.some(x=>fb(x.id).v==-1)?[NO]:[];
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
const two=k=>`<button data-v="${esc(k)}" data-x="1" aria-label="אהבתי" aria-pressed="${fb(k).v==1}">${svg('<path d="M24 41C12 33 5 25 8 16c3-8 13-8 16 1 4-9 14-8 16 0 2 9-5 17-16 24z"/>')}</button><button data-v="${esc(k)}" data-x="-1" aria-label="לא בשבילי" aria-pressed="${fb(k).v==-1}">${ic('x')}</button>`;
const over=k=>`<div class="ov" data-ov="${esc(k)}">${two(k)}</div>`;
const inner=k=>`<div class="v">${two(k)}<button class="lnk" data-n="${esc(k)}">${esc(txt(k))||'הערה'}</button></div>`;
const vote=k=>`<div data-k="${esc(k)}">${inner(k)}</div>`;
const LT={source:'המקור',maybe:'נראה כמו המקור',similar:'דומה, לא המקור',insta:''};
const ok=x=>(x.links||[]).filter(l=>/^https:\/\//.test(l.u));
const an=(l,c='')=>`<a class="lk ${c}" href="${esc(l.u)}" target="_blank" rel="noopener noreferrer"><bdi>${esc(l.k=='insta'?'אינסטגרם':l.t)}</bdi>${LT[l.k]?`<small>${LT[l.k]}</small>`:''}</a>`;
const lks=x=>{const a=ok(x);return a.length?`<div class="lks">${a.map(l=>an(l)).join('')}</div>`:'<p class="s">עוד אין קישור לצילום הזה</p>'};
const one=x=>buy(x).map(l=>an(l,'sm')).join('');
const sc=x=>`<article><div class="pw"><button class="ph" data-s="${esc(x.id)}" aria-label="${esc(x.text)}">${pic('img/t/'+x.id+'.jpg',x.text)}</button>${over(x.id)}</div>${one(x)}</article>`;
const pc=(p,v=1)=>`<article class="c"><div class="pw"><button class="ph" data-p="${esc(p.id)}" aria-label="${esc(p.name)}">${pic('img/p/'+p.id+'.jpg',p.name)}</button>${v?over(p.id):''}</div><h3>${esc(p.name)}</h3><p class="s">${esc(p.brand)}</p>${price(p)}${v&&/^https:\/\//.test(p.url)?`<a class="lk sm buy" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">לקנייה</a>`:''}</article>`;
const cats=(all,a)=>`<div class="cats"><button data-o="" aria-pressed="${!openS1}">${all}</button>${a.map(k=>`<button data-o="${esc(k)}" aria-pressed="${openS1==k}">${esc(k)}</button>`).join('')}</div>`;
const buy=x=>ok(x).filter(l=>l.k!='insta');
const go=(t,k='')=>{shut();history.pushState({tab:t,openS1:k},'');nav(t,k)};
const nav=(t,k)=>{const from=tab;if(from=='home')homeY=scrollY;tab=t;openS1=k||'';draw();scrollTo(0,t=='home'?homeY:0)};let homeY=0;
const rw=(p,k,icon,n,c)=>`<button class="rw" data-h="${esc(p)}" data-g="${esc(k)}">${ic(icon)}<span class="n">${esc(n)}</span><span class="c">${c}</span></button>`;
function list(){$('#cols').hidden=!cop&&!col;$('#cols').innerHTML=Object.keys(CO).filter(c=>D.S.some(x=>x.colors.includes(c))).map(c=>`<button data-c="${esc(c)}" aria-pressed="${col==c}" aria-label="${esc(c)}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="${CO[c]}"/></svg></button>`).join('');
const a=found();$('#res').innerHTML=q||col||sty?`<div class="res"><span role="status">${a.length==1?'צילום אחד':a.length+' צילומים'}${col||sty?' · '+esc([col,sty].filter(Boolean).join(' · ')):''}</span><button class="lnk" id="clr">ניקוי</button></div>`+(a.length?`<div class="g">${a.map(sc).join('')}</div>`:'<p class="note">לא נמצא צילום מתאים. נסי מילה אחרת.</p>'):
`<div class="sq">${rw('all','','cam','כל הצילומים',D.S.length)}${rw('shop','','bag','לקנייה',D.P.length)}${(D.B||[]).length?rw('stores','','store','רשימת החנויות',D.B.length):''}${rw('mine','','heart','הבחירות שלי',Object.keys(F).filter(k=>k!='_general'&&F[k].v!=-1&&(F[k].v||txt(k))).length)}</div><div class="foot">✦</div>`;hydrate($('#res'))}
function draw(){if(!tok)return connect();const H=tab=='home';$('header').hidden=!H;if(!D||!D.S){$('header').hidden=false;$('#m').innerHTML='<p class="t">opening…</p>';return}let h='';
if(H){$('#m').innerHTML=`<div class="search">${ic('find')}<input id="q" type="search" aria-label="חיפוש בצילומים" placeholder="חיפוש: סריג אדום, פריז…" value="${esc(q)}"><button id="cb">צבע</button></div><div class="cols" id="cols"></div><div id="res"></div>`;list();return}
const [T,Ic]=PG[tab];
if(tab=='all')h=cats('הכול',[LK1,...no(D.S)])+`<div class="g">${D.S.filter(x=>openS1==NO?fb(x.id).v==-1:!openS1||buy(x).length).map(sc).join('')}</div>`;
if(tab=='stores'){const bl=k=>D.B.filter(b=>b.k==k&&/^https:\/\//.test(b.u)).map(b=>`<a class="st" href="${esc(b.u)}" target="_blank" rel="noopener noreferrer"><span><b><bdi>${esc(b.n)}</bdi></b>${b.s?`<small>${esc(b.s)}</small>`:''}</span></a>`).join('');h=bl('mine')+`<p class="t">maybe also</p>`+bl('idea')}
if(tab=='shop')h=cats('הכול',[...new Set(D.P.map(p=>p.cat)),...no(D.P)])+`<div class="g">${D.P.filter(p=>openS1==NO?fb(p.id).v==-1:!openS1||p.cat==openS1).map(p=>pc(p)).join('')}</div>`;
if(tab=='mine'){const ks=Object.keys(F).filter(k=>k!='_general'&&F[k].v!=-1&&(F[k].v||txt(k))),grp=(t,v)=>{const a=ks.filter(k=>fb(k).v==v);return a.length?`<section class="o"><h2>${t}</h2>`+a.map(k=>`<div class="li">${by(k)||shot(k)?`<button class="ph" data-${by(k)?'p':'s'}="${esc(k)}" aria-label="${esc(name(k))}">${pic((by(k)?'img/p/':'img/t/')+k+'.jpg',name(k))}</button>`:`<div class="ph">${(o=>o?pic('img/p/'+o.items[0]+'.jpg',name(k)):'')(D.O.find(o=>o.id==k))}</div>`}<div><h3>${esc(name(k))}</h3>${vote(k)}</div></div>`).join('')+'</section>':''};
h=`<section class="o"><h2><label for="gen">הערה כללית</label></h2><textarea id="gen" rows="3" placeholder="מה לחפש, תקציב, משהו שראית…">${esc(fb('_general').n)}</textarea></section>`+(ks.length?grp('אהבתי',1)+grp('הערות בלבד',0):'<p class="note">עוד לא סימנת כלום.</p>')+'<p><button class="lnk" id="out">ניתוק המכשיר הזה</button></p><div class="last"></div>'}
$('#m').innerHTML=`<div class="bar"><button id="back">${ic('ch')}<span>חזרה</span></button><span id="st2"></span></div><div class="hd">${ic(Ic)}<h1>${esc(T)}</h1></div>`+h;hydrate($('#m'))}
function connect(err=''){$('header').hidden=false;$('#m').innerHTML=`<div class="con"><h2>חיבור ראשוני</h2><p>פעם אחת בכל מכשיר. המפתח נשמר רק כאן.</p><label for="tk">מפתח גישה</label><input id="tk" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" dir="ltr" placeholder="github_pat_…"><button class="pri" id="go">חיבור</button><p class="err" role="alert">${esc(err)}</p></div>`}
async function start(){try{await load()}catch(e){if([401,403,404].includes(e.status)){const m=e.status==401?'המפתח לא תקין או שפג תוקפו.':'למפתח אין גישה למאגר wardrobe-data.';tok='';LS.s('token','');say('');connect(m)}else say(D?'לא מחובר, מוצג העותק האחרון':'אין חיבור')}}
function refresh(k){document.querySelectorAll('[data-k]').forEach(e=>{if(e.dataset.k==k)e.innerHTML=inner(k)});document.querySelectorAll('[data-ov]').forEach(e=>{if(e.dataset.ov==k)e.innerHTML=two(k)})}
function set(k,o){F[k]={...fb(k),...o,t:new Date().toISOString()};touch();refresh(k)}
function why(k,focus){cur=k;const x=fb(k),w=$('#why'),d=$('#dlg');(d.open?d:document.body).append(w);w.hidden=false;const opts=[...new Set([...WHY[x.v],...x.r])];
w.innerHTML=`<div class="wh"><b>${x.v==1?'מה אהבת?':x.v==-1?'למה לא?':'הערה'}</b><button id="done">סיום</button></div><div class="rs">${opts.map(r=>`<button data-r="${esc(r)}" aria-pressed="${x.r.includes(r)}">${esc(r)}</button>`).join('')}</div><textarea id="nn" rows="1" aria-label="הערה חופשית" placeholder="לכתוב במילים שלי…">${esc(x.n)}</textarea>`;if(focus)$('#nn').focus()}
function shut(){cur=null;$('#why').hidden=true;document.body.append($('#why'))}
function open(h){shut();const d=$('#dlg');[...d.children].forEach(c=>c.id!='why'&&c.remove());d.insertAdjacentHTML('afterbegin',`<button class="x" aria-label="סגירה">${ic('x')}</button>`+h);if(!d.open)d.showModal();d.scrollTop=0}
let AL=[],ai=0;
// אלבום: כל התמונות של התיקייה זו ליד זו, מחליקים ביניהן
function album(l,i){AL=l;ai=-1;open(`<div class="alb" dir="ltr" tabindex="0" aria-label="החלקה בין תמונות">${l.map(([t,x])=>`<div><img class="big" data-src="img/${t}/${esc(x.id)}.jpg" alt="${esc(x.text||x.name)}"></div>`).join('')}</div>${l.length>1?`<div class="cnt" dir="ltr"><button data-mv="-1" aria-label="התמונה הקודמת">${ic('ch','pv')}</button><span role="status"></span><button data-mv="1" aria-label="התמונה הבאה">${ic('ch','nx')}</button></div>`:''}<div id="det"></div>`);
const a=$('.alb');a.scrollLeft=i*a.clientWidth;show(i);a.addEventListener('scroll',()=>{const n=Math.round(a.scrollLeft/a.clientWidth);if(n!=ai&&AL[n])show(n)},{passive:true})}
function show(i){if(ai>=0)shut();ai=i;const [t,x]=AL[i],im=$('.alb').querySelectorAll('img');$('#det').innerHTML=t=='s'?detS(x):detP(x);
for(const j of [i,i+1,i-1]){const e=im[j];if(e&&!e.dataset.on){e.dataset.on=1;img(e.dataset.src).then(u=>e.src=u,()=>{delete e.dataset.on;e.alt='התמונה לא נטענה'})}}
const c=$('.cnt');if(c){c.querySelector('span').textContent=`${i+1} / ${AL.length}`;c.querySelector('[data-mv="-1"]').disabled=!i;c.querySelector('[data-mv="1"]').disabled=i==AL.length-1}}
function slide(i,sm){const a=$('.alb');if(a&&AL[i])a.scrollTo({left:i*a.clientWidth,behavior:sm&&!matchMedia('(prefers-reduced-motion:reduce)').matches?'smooth':'auto'})}
addEventListener('resize',()=>$('#dlg').open&&slide(ai));
$('#dlg').addEventListener('keydown',e=>{if(/^(TEXTAREA|INPUT)$/.test(e.target.tagName)||!$('.alb'))return;const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();slide(ai+d,true)}});
const detS=x=>(`<div class="d1"><h2>${esc(x.text)}</h2>${lks(x)}<div class="tags">${facets(x).map(v=>`<button data-go="${esc(v)}">${esc(v)}</button>`).join('')}</div>${vote(x.id)}</div>`);
const detP=p=>(`<div class="d1"><h2>${esc(p.name)}</h2><p class="s">${esc(p.brand)}</p>${price(p)}${vote(p.id)}<dl>${[['מידות זמינות',p.sizes],['המידה שכנראה מתאימה לך',p.mine],['בד',p.fabric],['התאמה לגובה שלך (הערכה)',p.fit],['משלוח והחזרה',p.ship],['חנות בישראל',p.store],['מחיר ומלאי נבדקו',p.checked]].map(r=>`<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>${/^https:\/\//.test(p.url)?`<a class="pri" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">לעמוד המוצר</a>`:''}</div>`);
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b){if(e.target.id=='dlg')$('#dlg').close();return}const s=b.dataset;
if(s.h)go(s.h,s.g);else if(b.id=='back')history.state?.tab?history.back():nav('home');else if('o'in s){shut();openS1=s.o;const x=b.parentNode.scrollLeft;draw();const w=$('.cats');w.scrollLeft=x;w.querySelector('[aria-pressed=true]').focus({preventScroll:true})}else if(b.id=='cb'){cop=!cop;if(!cop)col='';list()}
else if(s.c){const x=$('#cols').scrollLeft;col=col==s.c?'':s.c;list();$('#cols').scrollLeft=x}else if(s.go){$('#dlg').close();if(tab!='home')history.pushState(null,'');tab='home';q=openS1='';col=CO[s.go]?s.go:'';sty=col?'':s.go;draw();scrollTo(0,0)}else if(b.id=='clr'){q=col=sty='';cop=false;draw()}
else if(s.s||s.p){const l=[...(b.closest('.row')||$('#m')).querySelectorAll('.ph[data-s],.ph[data-p]')];album(l.map(e=>e.dataset.s?['s',shot(e.dataset.s)]:['p',by(e.dataset.p)]),l.indexOf(b))}
else if(s.mv)slide(ai+ +s.mv,true);
else if(s.v){const n=fb(s.v).v==s.x?0:+s.x,quick=n>0&&b.closest('.ov');set(s.v,{v:n,r:n?[]:fb(s.v).r});n&&!quick?why(s.v):shut()}
else if(s.n)why(s.n,true);else if(s.r){const r=fb(cur).r;set(cur,{r:r.includes(s.r)?r.filter(z=>z!=s.r):[...r,s.r]});b.setAttribute('aria-pressed',fb(cur).r.includes(s.r))}
else if(b.id=='done'){shut();if(tab=='mine'&&!$('#dlg').open)draw()}else if(b.className=='x')$('#dlg').close();
else if(b.id=='go'){tok=$('#tk').value.trim();if(tok){LS.s('token',tok);draw();start()}}
else if(b.id=='out'){if(dirty){say('יש שינויים שעוד לא נשמרו');return}Object.keys(localStorage).filter(k=>k.startsWith('wardrobe.')).forEach(k=>localStorage.removeItem(k));caches.delete('wardrobe-img').finally(()=>location.reload())}});
document.addEventListener('input',e=>{if(e.target.id=='nn'&&cur)set(cur,{n:e.target.value});if(e.target.id=='q'){q=e.target.value;list()}if(e.target.id=='gen')set('_general',{n:e.target.value})});
addEventListener('popstate',e=>{if($('#dlg').open)$('#dlg').close();const t=e.state||{};nav(t.tab||'home',t.openS1)});
$('#dlg').addEventListener('close',()=>{shut();if(tab=='mine')draw()});
addEventListener('online',()=>tok&&start());document.addEventListener('visibilitychange',()=>{if(document.hidden){if(dirty&&tok){clearTimeout(timer);push()}}else if(tok&&!cur&&!$('#dlg').open&&!['gen','q'].includes(document.activeElement?.id))start()});
if('serviceWorker'in navigator){const W=navigator.serviceWorker;let had=!!W.controller,nw=false;
// גרסה חדשה: טוענים מחדש כשלא באמצע משהו
const fresh=()=>{if(nw&&!$('#dlg').open&&!cur&&!/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)){nw=false;location.reload()}};
W.addEventListener('controllerchange',()=>{if(had){nw=true;fresh()}had=true});$('#dlg').addEventListener('close',()=>setTimeout(fresh,300));
W.register('sw.js',{updateViaCache:'none'}).then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden){r.update().catch(()=>{});fresh()}})).catch(()=>{})}
draw();if(tok)start();
