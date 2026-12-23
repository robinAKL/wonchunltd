/* 旺群購物｜智能導購 Demo（網頁版）
   全站商品（旺群官網 2026-12-23，848 款）：分類、商品頁、購物車、結帳（示意，不扣款）、會員、說明頁，全部在站內，不會跳到旺群正式網站。
   幫我挑與搜尋：有 Claude API 時由 /api/guide 從全目錄挑；沒有時用本地規則（specials.js）與關鍵字搜尋（search.js）。
   資料只存在這個瀏覽器（localStorage），不下單、不付款。 */
(function(){
'use strict';
const W=window.WonChun,D=window.WonChunData,SP=window.WonChunSpecials,CAT=window.WonChunCatalog,Q=window.WonChunSearch;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const A='assets/',UPDATED='2026-12-23';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fa=c=>`<i class="fa" aria-hidden="true">&#x${c};</i>`;

/* 商品表：全站目錄＋舊版特價資料（特價配組規則用到的 key 不變） */
const MAP={2561:'pork',3077:'chicken',2563:'cabbage',2562:'shrimp',2564:'mushroom'},G={},BYID={};
const CN=Object.fromEntries(CAT.categories.map(c=>[c.path,c.name]));
for(const [id,k] of Object.entries(MAP)){const p=W.products[k];G[k]={key:k,id,name:p.name,price:p.price,was:0,disc:'',img:p.image,cats:[],tags:[]};BYID[id]=k;}
for(const p of [...D.products,...D.specials]){const k=MAP[p.id]||p.id;p.key=k;BYID[p.id]=k;if(G[k]){G[k].name=p.name;continue;}G[k]={key:k,id:p.id,name:p.name,price:p.price,was:p.was,disc:p.disc,img:A+p.img,cats:[],tags:[]};}
for(const p of D.specials)G[p.key].special=true;
for(const p of CAT.products){
 const k=MAP[p.id]||p.id;BYID[p.id]=k;const g=G[k];
 if(g){g.cats=p.c;g.tags=p.t;if(p.s)g.special=true;}
 else G[k]={key:k,id:p.id,name:p.n,price:p.p,was:p.w,disc:p.d,img:p.i||A+'logo.png',cats:p.c,tags:p.t,special:p.s};
}
const ALL=Object.keys(G),N=CAT.products.length;
const short=k=>G[k].name.replace(/【[^】]*】|[(（][^)）]*[)）]/g,'').replace(/^君品饌(手打|台式)?|^龍宏/,'').trim()||G[k].name;
const ITEMS=ALL.map(k=>({key:k,name:G[k].name,special:!!G[k].special,catNames:G[k].cats.map(c=>CN[c]).filter(Boolean).join(' ')}));

/* 分類：43 個原站分類＋3 個虛擬分類 */
const VC={sale:'秒殺團購・特價',all:'全部商品',clear:'臨期出清'};
const catName=p=>VC[p]||CN[p]||'商品';
const inCat=p=>p==='sale'?ALL.filter(k=>G[k].special&&G[k].cats.length):p==='all'?ALL.filter(k=>G[k].cats.length):p==='clear'?ALL.filter(k=>/臨期|即期|出清|BBD/i.test(G[k].name)):ALL.filter(k=>G[k].cats.some(c=>c===p||c.startsWith(p+'/')));
const COUNT={};for(const c of CAT.categories)COUNT[c.path]=inCat(c.path).length;for(const v in VC)COUNT[v]=inCat(v).length;
const TOPS=CAT.categories.filter(c=>!c.path.includes('/')&&COUNT[c.path]),SUBS=p=>CAT.categories.filter(c=>c.path.startsWith(p+'/')&&COUNT[c.path]);
const SPECIALS=inCat('sale');
const BRANDS=['義美','龍宏','君品饌','維力','新光','愛之味','光泉','薌園','可樂果','金蘭','梅甄園','工研','黑松','統一','御茶園','盛香珍','波的多','波蜜','味王','康寶','旺群','來一客','味丹','原萃','立頓','孔雀','乖乖','阿Q','卡迪那','廣達香','德昌','真好家','牛頭牌','泰山','滿漢','員山農會','明治'].map(b=>[b,ALL.filter(k=>G[k].name.includes(b)).length]).filter(x=>x[1]);

/* 三位示例顧客：只從這波特價裡挑 */
const WHO={
 a:{label:'愛煮火鍋',reason:'你選了火鍋。這波鍋底、肉片和丸子都在特價。',items:[['2575','先選鍋底'],['3900','換一種肉片'],['3901','換一種肉片'],['1507','加一包丸子'],['1506','換一種丸子'],['4509','換一種肉片']]},
 b:{label:'吃全素',reason:'你選了全素。這裡只列品名寫明全素的特價品。',items:[['5294','湯麵，4 入'],['2273','一包 250g'],['919','配麵小菜'],['920','配麵小菜'],['921','配麵小菜'],['4524','調味']]},
 c:{label:'第一次來',reason:'先看寫了原價的三款，再挑幾樣小包裝試味道。',items:[['5505','省最多的一款'],['884','一箱 20 包'],['4981','一包 210g'],['5293','一包 4 入'],['5137','經濟包零嘴'],['2521','台式甜不辣']]}
};
for(const w of Object.values(WHO))w.items=w.items.filter(([k])=>G[k]);

/* 狀態 */
const S={region:'north',q:'',tab:'all',ask:{text:'',use:'hotpot',budget:5000,avoid:'',people:0},out:'rest',set:null,ai:null,aiq:'',aiNote:'',as:null,
 cSort:'rec',cSale:false,cShow:40,sShow:40,sCat:'',method:'delivery',pay:'bank',slide:0};
const cart={};let who='c',remember=false,viewObs,timer;const seen=new Set();
const PK='wonchun-demo-v4-preferences',EK='wonchun-demo-v4-events',OK='wonchun-demo-v5-orders',CK='wonchun-demo-v5-cart';
try{const p=JSON.parse(localStorage.getItem(PK)||'null');if(p&&p.consent===true&&WHO[p.persona]){who=p.persona;remember=true;}}catch{}
let events=[];try{events=JSON.parse(localStorage.getItem(EK)||'[]');if(!Array.isArray(events))events=[];}catch{}
let orders=[];try{orders=JSON.parse(localStorage.getItem(OK)||'[]');if(!Array.isArray(orders))orders=[];}catch{}
try{const c=JSON.parse(sessionStorage.getItem(CK)||'{}');for(const [k,q] of Object.entries(c))if(G[k]&&q>0)cart[k]=Math.min(99,q|0);}catch{}
const saveCart=()=>{try{sessionStorage.setItem(CK,JSON.stringify(cart));}catch{}};
const qs=new URLSearchParams(location.search),source=['line','wechat','facebook'].includes(qs.get('source'))?qs.get('source'):'homepage',session='demo-'+Math.random().toString(36).slice(2,10);
const DEF=[['guide_view','「幫我挑」進入畫面','有多少人看到導購'],['special_filter','點特價用途（火鍋、烤肉⋯）','哪種用途最多人要'],['intent_submit','按「幫我挑」，或在搜尋框打需求','打字或下拉、需求與預算分布'],['ai_request','送給智能小幫手（幫我挑、搜尋）','AI 使用量'],['ai_result','小幫手回傳商品或一組','AI 成功率、一組幾樣'],['ai_fallback','小幫手沒回應，改用本地規則','可用性'],['guide_no_set','預算或條件配不出一組','缺哪種特價、預算差多少'],['set_view','看到配好的一組','配組觸及'],['set_customize','換一款、移除、加一樣、換一組','配組互動率'],['search_submit','送出搜尋','零結果率'],['search_recovery','用俗稱找到商品','俗稱救回'],['category_view','進入分類頁','分類熱度'],['product_view','打開商品頁','商品興趣'],['recommendation_view','喜好推薦區進入畫面','推薦觸及'],['recommendation_click','從推薦加入購物車','推薦加購率'],['preference_save','勾選記住喜好','自願記住'],['preference_clear','取消或清除喜好','可撤回'],['campaign_open','從團購群點進特價組','群組導流'],['share_set','按「分享這一組」複製','分享次數、發到哪種群'],['image_search','用照相機上傳圖片找商品','有多少人拿海報或照片來找'],['group_ad_paste','在搜尋框貼上廣告文字','看到廣告來找商品的人數'],['fulfilment_select','選擇取貨地區','配送偏好'],['add_to_cart','加入購物車','加購率、整組占比'],['cart_view','查看購物車','加購後查看'],['checkout_start','進入結帳頁','結帳率'],['order_submit_demo','示意結帳送出（不扣款）','流程走完'],['purchase','正式網店付款成功後','實際成交，待平台串接']];

/* 路由：#home #search #cart #checkout #done/單號 #orders #account #cat/路徑 #p/商品 #page/說明頁 #share #insights */
const PAGES={about:'關於我們',contact:'聯係方式',group:'參加團購',brands:'代理品牌',partner:'合作方式',join:'加入會員',pay:'支付方式',shipping:'配送政策',returns:'退換貨政策'};
function parse(){
 const h=decodeURIComponent(location.hash.slice(1)),i=h.indexOf('/'),r=i<0?h:h.slice(0,i),arg=i<0?'':h.slice(i+1);
 if(['search','cart','share','insights','checkout','account','orders'].includes(r))return {r,arg};
 if(r==='done'&&arg)return {r,arg};
 if(r==='cat'&&(VC[arg]||CN[arg]))return {r,arg};
 if(r==='p'&&G[arg])return {r,arg};
 if(r==='page'&&PAGES[arg])return {r,arg};
 return {r:'home',arg:''};
}
const route=()=>parse().r;
function track(event,o={}){events.push({event,time:new Date().toISOString(),session_id:session,source,page:route(),...o});events=events.slice(-300);try{localStorage.setItem(EK,JSON.stringify(events));}catch{}}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2800);}
const count=()=>Object.values(cart).reduce((a,b)=>a+b,0),sum=()=>Object.entries(cart).reduce((n,[k,q])=>n+G[k].price*q,0),cartSaved=()=>Object.entries(cart).reduce((n,[k,q])=>n+SP.saved(G[k])*q,0);
const price=p=>`<span class="price">${p.was?`<s>${W.money(p.was)}</s>`:''}${W.money(p.price)}</span>`;
const qty=k=>cart[k]?`<button data-dec="${k}" aria-label="減少 ${esc(G[k].name)}">−</button><span>${cart[k]}</span><button data-inc="${k}" aria-label="增加 ${esc(G[k].name)}">+</button>`:`<button class="addone" data-inc="${k}" aria-label="加入購物車：${esc(G[k].name)}">加入購物車</button>`;
function card(k,o={}){
 const p=G[k],f=SP.flags(p.name),s=SP.saved(p);
 return `<article class="card"><a class="im" href="#p/${k}"><img src="${p.img}" alt="${esc(p.name)}" loading="lazy">${p.disc?`<span class="off">${esc(p.disc)}</span>`:p.special?'<span class="off">特價</span>':''}</a>${o.why?`<div class="why">${esc(o.why)}</div>`:''}<h4><a href="#p/${k}">${esc(p.name)}</a></h4>${price(p)}<div class="info">${s?`<b>省 ${W.money(s)}</b>`:''}${f.map(x=>`<span>${x}</span>`).join('')}</div><div class="qty" data-qty="${k}">${qty(k)}</div></article>`;
}
const grid=ks=>`<div class="grid">${ks.map(k=>card(k)).join('')}</div>`;
const regions=()=>[['north','北岸／西區／東區'],['central','中區／CBD'],['pickup','East Tamaki 自取'],['other','其他地區']].map(([v,t])=>`<option value="${v}" ${S.region===v?'selected':''}>${t}</option>`).join('');
const quick=()=>`<div class="quick"><span>試試：</span><button data-say="餃子">餃子</button><button data-say="泡麵">泡麵</button><button data-say="不辣的泡麵推薦">不辣的泡麵推薦</button><button data-go="guide">幫我挑一組</button></div>`;
const ship=()=>`<div class="ship">${fa('f0d1')}<select data-region aria-label="取貨地區">${regions()}</select><span data-when></span></div>`;
const searchBox=id=>`<div class="search"><form data-search><input id="${id}" aria-label="搜尋商品，或說說想吃什麼" autocomplete="off" placeholder="搜尋 ${N} 款商品，或說說想吃什麼" value="${esc(S.q)}"><button type="button" class="cam" data-cam aria-label="用圖片找商品" title="用圖片找商品">${fa('f030')}</button><button aria-label="搜尋">${fa('f002')}</button></form><i class="camtag" data-new="3 照相機：用圖片找商品" aria-hidden="true"></i><div data-suggest></div></div>`;
const crumbs=list=>`<nav class="crumbs" aria-label="目前位置"><a href="#home">首頁</a>${list.map(([t,h])=>`<span>›</span>${h?`<a href="${h}">${esc(t)}</a>`:`<span>${esc(t)}</span>`}`).join('')}</nav>`;

/* 頁首、分類選單、頁尾 */
function catMenu(){
 return `<div class="catmenu" id="catmenu" hidden><div class="wrap"><button class="x" data-closecat aria-label="關閉分類">${fa('f00d')} 關閉</button>
 <div><h5><a href="#cat/sale">${VC.sale}<small>${COUNT.sale}</small></a></h5><ul><li><a href="#cat/all">全部商品<small>${COUNT.all}</small></a></li><li><a href="#cat/clear">臨期出清<small>${COUNT.clear}</small></a></li><li><a href="#guide">幫我挑一組</a></li></ul></div>
 ${TOPS.map(t=>`<div><h5><a href="#cat/${t.path}">${esc(t.name)}<small>${COUNT[t.path]}</small></a></h5>${SUBS(t.path).length?`<ul>${SUBS(t.path).map(s=>`<li><a href="#cat/${s.path}">${esc(s.name)}<small>${COUNT[s.path]}</small></a></li>`).join('')}</ul>`:''}</div>`).join('')}</div></div>`;
}
function top(){
 const nav=[['秒殺團購','#cat/sale'],['臨期出清','#cat/clear'],['特價活動','#sale'],['新鮮熟食','#cat/113'],['自有品牌','#cat/108'],['新品到貨','#cat/106'],['搶先預購','#cat/104']];
 $('#top').innerHTML=`<div class="bar"><div class="wrap"><div data-new="1 先看到出貨日">${ship()}</div><a href="#account">${fa('f023')}登錄賬戶</a><a href="#page/join">${fa('f044')}我要開戶</a><span>|</span><a href="#orders">${fa('f017')}我的訂單</a><span>|</span><a href="#cart">${fa('f07a')}購物車</a><span>|</span><a href="#page/contact">${fa('f025')}聯係我們</a><span>|</span><button class="en" data-en>ENGLISH</button></div></div>
 <header><div class="wrap head"><a class="logo" href="#home"><img src="${A}logo.png" alt="旺群購物"></a><div data-new="2 搜尋聽得懂說法">${searchBox('q')}</div><button class="topcart" data-go="cart" aria-label="查看購物車"><span class="ic">${fa('f07a')}<b data-count></b></span><span data-total></span></button></div>
 <nav class="main wrap" aria-label="主選單"><button class="cat" data-cat aria-expanded="false" aria-controls="catmenu">${fa('f0c9')} 商品分類</button><div class="links"><a class="gonav" href="#guide">幫我挑</a>${nav.map(([t,h])=>`<a href="${h}">${t}</a>`).join('')}</div></nav>
 <div class="mhead"><a class="logo" href="#home"><img src="${A}logo.png" alt="旺群購物"></a><button class="cam" data-cam data-new="3 用圖片找" aria-label="用圖片找商品">${fa('f030')}</button><button class="s" data-msearch data-new="2 搜尋">${fa('f002')}搜索</button><button class="menu" data-cat aria-label="商品分類">${fa('f0ca')}</button></div><div class="msearch" hidden>${searchBox('mq')}</div></header><div class="mship" data-new="1 先看到出貨日">${ship()}</div>${catMenu()}`;
 const col=(h,l)=>`<div><h5>${h}</h5>${l.map(([t,s])=>`<a href="${s[0]==='#'?s:'#page/'+s}">${t}</a>`).join('')}</div>`;
 $('#foot').innerHTML=`<div class="wrap cols"><div><img src="${A}logo.png" alt="" width="170"><p class="addr">Unit 3, 8 Laidlaw Way<br>East Tamaki, Auckland</p></div>${col('關於我們',[['關於我們','about'],['聯係方式','contact'],['參加團購','group'],['代理品牌','brands'],['合作方式','partner']])}${col('客戶服務',[['加入會員','join'],['我的賬戶','#account'],['支付方式','pay'],['配送政策','shipping'],['退換貨政策','returns']])}<div class="note"><h5>關於這份示意</h5>${N} 款商品、價格、海報與 Logo 取自旺群官網（${UPDATED}），活動以官網為準。智能導購由 InnoPro 製作，商品推薦與配組是示意，上架前由旺群審核。這個網站不會下單、不會付款。<a href="#insights">提案檢視：事件紀錄</a><a href="#share">提案檢視：團購群特價卡</a></div></div>`;
}
function refresh(){
 $$('[data-count]').forEach(e=>e.textContent=count());
 $$('[data-total]').forEach(e=>e.textContent=W.money(sum()));
 const at=document.activeElement&&document.activeElement.closest('[data-qty]'),keep=at&&at.dataset.qty,sec=at&&at.closest('section,.pd');
 $$('[data-qty]').forEach(e=>e.innerHTML=qty(e.dataset.qty));
 if(keep&&sec){const b=$(`[data-qty="${keep}"] [data-inc]`,sec);if(b)b.focus({preventScroll:true});}
 const d=W.delivery(S.region),r=route();let h='';
 $$('[data-when]').forEach(e=>e.innerHTML=`<b>${d.date}</b>，${d.cutoff}`);$$('select[data-region]').forEach(e=>e.value=S.region);
 if(!['cart','insights','checkout','done'].includes(r)&&count())h+=`<div class="mcart"><span>${count()} 件</span>${price({price:sum()})}<span>${d.date}</span><button data-go="cart">查看購物車</button></div>`;
 h+=`<nav class="tabs" aria-label="手機底部選單"><a href="#home">${fa('f290')}商城首頁</a><a href="#cat/sale">${fa('f0c0')}秒殺團購</a><button class="d" data-go="guide"><img src="${A}shiba.png" alt="">幫我挑</button><a href="#page/join">${fa('f044')}快速註冊</a><a href="#account">${fa('f2be')}賬戶登錄</a></nav>`;
 $('#overlay').innerHTML=h;badge();placeTray();
}
/* 換一款的清單接在被點商品那一排的正下方（每排幾格看目前寬度） */
function placeTray(){
 const t=$('.slots>.traybox');if(!t)return;
 const ul=t.parentElement,li=[...ul.children].filter(x=>x!==t),i=li.findIndex(x=>x.classList.contains('on'));if(i<0)return;
 const n=getComputedStyle(ul).gridTemplateColumns.split(' ').length,last=li[Math.min(li.length,(Math.floor(i/n)+1)*n)-1];
 if(last.nextElementSibling!==t)last.after(t);
}
window.addEventListener('resize',placeTray);
const showTray=()=>{const t=$('.traybox');if(t)t.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});};
function menu(open){const m=$('#catmenu');if(!m)return;m.hidden=open===undefined?!m.hidden:!open;$$('[data-cat]').forEach(b=>b.setAttribute('aria-expanded',String(!m.hidden)));document.body.classList.toggle('menuopen',!m.hidden);}

/* Claude 智能小幫手 */
const AI={on:null,hist:[],cache:new Map()};
fetch('api/guide',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{AI.on=!!(j&&j.ok&&j.ai);badge();}).catch(()=>{AI.on=false;badge();});
function badge(){$$('[data-aibadge]').forEach(e=>{e.className='aib '+(AI.on?'on':AI.on===false?'off':'');e.textContent=AI.on?'Claude 智能導購':AI.on===false?'本地規則模式':'連線中…';e.title=AI.on?`由 Claude 從 ${N} 款商品挑選`:AI.on===false?'沒有連上 Claude API，使用本地規則與關鍵字搜尋':'';});}
async function askAI(text,mode,budget,withHistory,imgs){
 const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),mode==='ad'?60000:45000);
 try{
  const r=await fetch('api/guide',{method:'POST',headers:{'Content-Type':'application/json'},signal:ctl.signal,
   body:JSON.stringify({text,mode,...(imgs&&imgs.length?{images:imgs.map(d=>d.split(',')[1])}:{}),budget_cents:budget||0,history:withHistory?AI.hist.slice(-3):[],cart:Object.keys(cart).map(k=>G[k].id||k)})});
  const j=await r.json().catch(()=>({ok:false,error:'bad_response'}));
  if(!j.ok){if(j.error==='no_api_key')AI.on=false;throw new Error(j.error||'http_'+r.status);}
  AI.on=true;
  j.items=j.items.map(it=>({...it,key:BYID[it.id],alternates:(it.alternates||[]).map(a=>BYID[a]).filter(a=>a&&G[a])})).filter(it=>it.key&&G[it.key]);
  return j;
 }finally{clearTimeout(t);}
}
let seq=0;
async function guideAI(text,via,mode='guide',imgs=[]){
 const my=++seq;S.out='thinking';S.aiq=text;S.aimgs=imgs;S.set=null;S.aiNote='';showOut(true);
 const ad=mode==='ad';
 if(ad&&AI.on===false)return adLocal(text,via,imgs);
 track('ai_request',{mode,entry:via});
 const b=ad?0:SP.parse(text).budget||0;
 try{
  const j=await askAI(text,mode,b,via==='followup',imgs);if(my!==seq)return;
  if(!j.items.length&&j.intent!=='answer')throw new Error('empty');
  if(ad)adImgs=[];S.ai={...j,ad,imgs,q:text,budget:ad?0:j.budget_cents||b,open:-1,added:false,items:j.items.map(it=>({...it,on:true}))};S.out='ai';
  AI.hist.push({q:text||'（上傳圖片找商品）',a:`${j.title}：${j.items.map(i=>short(i.key)).join('、')}`.slice(0,280)});AI.hist=AI.hist.slice(-4);
  track('ai_result',{mode,intent:j.intent,item_count:j.items.length,value_cents:aiTotal(),model:j.model});
  if(j.items.length)track('set_view',{engine:'ai',value_cents:aiTotal(),entry:via});
  showOut(false);
 }catch(e){
  if(my!==seq)return;
  track('ai_fallback',{mode,reason:String(e&&e.message||e).slice(0,40)});
  if(ad)return adLocal(text,via,imgs);
  S.ai=null;fromText(text);S.aiNote=AI.on===false?'':'小幫手暫時沒有回應，先用本地規則從這波特價幫你配。';askNow(via);
 }
}
/* 沒有 AI 的一組：分享連結、貼廣告的本地比對，用同一個畫面 */
const grams=t=>{const x=Q.norm(t).replace(/[\s\d.]+/g,''),o=new Set();for(let i=0;i<x.length-1;i++)o.add(x.slice(i,i+2));return o;};
const shared=(a,b)=>{let n=0;for(const g of a)if(b.has(g))n++;return n;};
function similar(k){
 const g=grams(short(k)),cs=new Set(G[k].cats);
 return ALL.filter(x=>x!==k&&G[x].cats.some(c=>cs.has(c))).map(x=>[x,shared(g,grams(short(x)))]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]||Math.abs(G[a[0]].price-G[k].price)-Math.abs(G[b[0]].price-G[k].price)).slice(0,4).map(x=>x[0]);
}
function openSet(items,o){
 seq++;S.set=null;S.aiNote='';
 S.ai={ad:!!o.ad,title:o.title,reply:o.reply,by:o.by,q:'',budget:o.budget||0,open:-1,added:false,intent:'set',suggestions:[],items:items.map(i=>({key:i.key,qty:i.qty,role:G[i.key].special?'這波':'商品',reason:'',alternates:similar(i.key),on:true}))};
 S.out='ai';AI.hist=[{q:o.title,a:items.map(i=>`${short(i.key)}×${i.qty}`).join('、').slice(0,280)}];
}
function adLocal(text,via,imgs=[]){
 const ks=[];
 for(const line of text.split(/[\n,，、;；]+/)){
  const t=line.replace(/(NZ)?\$\s*[\d.]+|[\d.]+\s*元/gi,' ').trim(),g=grams(t);if(g.size<2)continue;
  const hit=ITEMS.filter(i=>G[i.key].cats.length).map(i=>{const n=grams(i.name.replace(/[(（][^)）]*[)）]|【[^】]*】/g,''));return [i.key,shared(g,n)/Math.max(1,Math.min(g.size,n.size)),shared(g,n)];}).filter(x=>x[2]>=2&&x[1]>=.6).sort((a,b)=>b[2]-a[2]||b[1]-a[1])[0];
  if(hit&&!ks.includes(hit[0]))ks.push(hit[0]);
 }
 if(ks.length)openSet(ks.slice(0,20).map(key=>({key,qty:1})),{title:`廣告裡的商品，找到 ${Math.min(20,ks.length)} 款`,reply:'依品名比對，請確認是不是你要的那一款。',by:'依廣告文字的品名比對',ad:true});
 else{S.out='adnone';S.ai=null;S.adimg=imgs.length>0;}
 track('group_ad_match',{engine:'rules',item_count:ks.length,entry:via});showOut(true);
}
const aiOn=()=>S.ai.items.filter(i=>i.on),aiTotal=()=>S.ai?aiOn().reduce((n,i)=>n+G[i.key].price*i.qty,0):0;
const pics=l=>l&&l.length?`<div class="adpics">${l.map((u,i)=>`<img src="${u}" alt="上傳的圖片 ${i+1}">`).join('')}</div>`:'';
function thinkingHTML(){return `<div class="res think" role="status" id="res" tabindex="-1"><div class="rhead"><div><h3>${S.aimgs.length?'小幫手正在看圖片⋯':'小幫手正在挑⋯'}</h3><p>${S.aimgs.length?`${S.aimgs.length} 張圖片`:`「${esc(S.aiq.length>50?S.aiq.slice(0,50)+'⋯':S.aiq)}」`}・從 ${N} 款商品裡找，大約 ${S.aimgs.length?'10–20':'5–10'} 秒</p></div></div>${pics(S.aimgs)}<ul class="slots">${'<li class="slot sk"><i></i><b></b><b></b></li>'.repeat(4)}</ul></div>`;}
function aiTray(i,alts){
 const cur=S.ai.items[i],c=G[cur.key].price*cur.qty;
 return `<div class="tray" role="group" aria-label="可以換的商品">${alts.map(k=>{const t=G[k].price*cur.qty,df=t-c;return `<button data-aito="${k}" data-slot="${i}"><img src="${G[k].img}" alt=""><span>${esc(short(k))}<small>${df?`${df>0?'多':'少'} ${W.money(Math.abs(df))}`:'同價'}${G[k].special?'・特價':''}</small></span>${price({price:G[k].price})}</button>`;}).join('')}</div>`;
}
function aiHTML(){
 const a=S.ai,on=aiOn(),tot=aiTotal(),d=W.delivery(S.region),b=a.budget,sv=on.reduce((n,i)=>n+SP.saved(G[i.key])*i.qty,0);
 const fl=on.flatMap(i=>SP.flags(G[i.key].name)),lim=[...new Set(fl)].filter(f=>f!=='不計入免運').map(f=>`<li>${fl.filter(x=>x===f).length} 款${f}</li>`).join('');
 const tiles=a.items.map((it,i)=>{
  const p=G[it.key];
  if(!it.on)return `<li class="slot off"><b>已移除：${esc(short(it.key))}</b><span class="from">${price({price:p.price*it.qty})}</span><button class="out" data-aion="${i}">加回來</button></li>`;
  const alts=it.alternates.filter(k=>!a.items.some(x=>x.key===k));
  return `<li class="slot ${a.open===i?'on':''}"><img src="${p.img}" alt="${esc(p.name)}" data-p="${it.key}"><div class="sname">${esc(it.role||'推薦')}${p.special?'・特價':''}</div><p>${esc(short(it.key))}${it.qty>1?` <small class="q">× ${it.qty}</small>`:''}</p>${price({price:p.price*it.qty,was:p.was?p.was*it.qty:0})}<small class="rs">${esc(it.reason)}</small>${a.ad?`<div class="qty adqty" data-qty="${it.key}">${qty(it.key)}</div>`:''}<div class="act">${alts.length?`<button class="out" data-aiopen="${i}" aria-expanded="${a.open===i}">${a.open===i?'收起':'換一款'}</button>`:''}<button class="linkbtn" data-aioff="${i}">移除</button></div></li>${a.open===i?`<li class="traybox">${aiTray(i,alts)}</li>`:''}`;
 }).join('');
 const follow=`<div class="follow">${a.suggestions.map(s=>`<button class="chip" data-follow="${esc(s)}">${esc(s)}</button>`).join('')}<form data-followf><input aria-label="還想怎麼調整" placeholder="還想怎麼調整？例如：換成不辣的、預算改 80 元"><button class="black">送出</button></form></div>`;
 if(!a.items.length)return `<div class="res" id="res" tabindex="-1"><div class="aihead"><img src="${A}shiba.png" alt=""><div><h3 role="status">${esc(a.title)}</h3><p>${esc(a.reply)}</p></div></div>${pics(a.imgs)}${follow}</div>`;
 return `<div class="res" id="res" tabindex="-1" data-new="6 結果可以換、看得到總價"><div class="rhead"><div><h3 role="status">${esc(a.title)}</h3><p>${esc(a.reply)}</p></div>${a.ad?'':`<button class="out" data-follow="換一組不一樣的">${fa('f021')} 換一組</button>`}</div>${pics(a.imgs)}
 <div class="rbody"><ul class="slots">${tiles}</ul>
 <aside class="tot"><div class="price" id="set-total">${W.money(tot)}</div><p>${on.length} 樣${on.length!==a.items.length?`（移除 ${a.items.length-on.length} 樣）`:''}</p>${b?`<div class="meter ${tot>b?'over':''}" role="img" aria-label="預算 ${W.money(b)}，已用 ${W.money(tot)}"><i style="transform:scaleX(${Math.min(1,tot/b)})"></i></div><p>${tot>b?`<b class="warnt">超出預算 ${W.money(tot-b)}</b>，可以移除一樣`:`預算 ${W.money(b)}，還剩 ${W.money(b-tot)}`}</p>`:''}${sv?`<p class="sv">比原價省 ${W.money(sv)}</p>`:''}
 ${a.added?`<p class="done">${fa('f00c')} 已加入購物車</p><button class="pill" data-go="cart">查看購物車</button>`:`<button class="pill" data-aiadd ${on.length?'':'disabled'}>${a.ad?'全部加入購物車':'整組加入購物車'}</button>`}
 ${on.length?`<button class="out sharebtn" data-new="7 分享到群組" data-share="ai">${fa('f1e0')} 分享這一組</button>`:''}
 <ul class="lim"><li>運費另計，特價品不計入免運額度</li>${lim}<li>${d.date}，${d.cutoff}</li></ul></aside></div>
 ${follow}<p class="by">${a.by?esc(a.by):`由 Claude 從旺群 ${N} 款商品挑選`}；價格依官網 ${UPDATED}，總價由系統計算。飲食限制依品名判斷，成分請看包裝。</p></div>`;
}

/* 2 幫我挑：打字給小幫手；下拉用本地規則從特價配 */
const USESET=SP.USES.filter(u=>u.slots),nz=c=>W.money(c),round=c=>Math.ceil(c/100)*100,nd=c=>'NZ$'+(c%100?(c/100).toFixed(2):c/100);
const sentence=a=>[SP.use(a.use).name,a.budget?`${a.budget/100} 元內`:'',a.avoid?SP.AVOID[a.avoid]:''].filter(Boolean).join('，');
const opt=(v,t,c)=>`<option value="${v}" ${String(c)===String(v)?'selected':''}>${t}</option>`;
const EX=['三個人吃火鍋，80 元內，不吃牛','辦公室下午茶零食，50 元','想做台式早餐','送長輩的伴手禮','不辣的泡麵推薦','全素的晚餐一組'];
function budgets(){const b=[3000,5000,8000,12000];if(S.ask.budget&&!b.includes(S.ask.budget))b.push(S.ask.budget);return b.sort((x,y)=>x-y).map(c=>opt(c,nd(c)+' 以內',S.ask.budget)).join('')+opt(0,'不限',S.ask.budget);}
function guide(){
 const a=S.ask;
 return `<section id="guide" aria-labelledby="guide-h"><div class="gbox" data-new="5 幫我挑：打一句話就配好"><div class="ghead"><img src="${A}shiba.png" alt=""><div><h2 id="guide-h">想吃什麼？小幫手幫你配一組</h2><p>直接打一句話，從旺群 ${N} 款商品裡幫你挑；或用下面的選單，從這波特價配。每一樣都能換。</p></div><span data-aibadge class="aib"></span></div>
 <form class="gform" data-guide><div class="gline"><input id="ask-text" aria-label="想吃什麼、預算多少" autocomplete="off" enterkeyhint="go" placeholder="例如：三個人吃火鍋，80 元內，不吃牛" value="${esc(a.text)}"><button class="black">幫我挑</button></div>
 <div class="ex" aria-label="試試這些說法">${EX.map(t=>`<button type="button" data-ex="${esc(t)}">${esc(t)}</button>`).join('')}</div>
 <div class="gsel"><label>想準備<select id="ask-use">${USESET.map(u=>opt(u.key,u.name,a.use)).join('')}</select></label><label>預算<select id="ask-budget">${budgets()}</select></label><label>飲食<select id="ask-avoid">${opt('','都可以',a.avoid)}${Object.entries(SP.AVOID).map(([k,t])=>opt(k,t,a.avoid)).join('')}</select></label></div></form></div>
 <div id="guide-out">${outHTML()}</div></section>`;
}
function fromText(t){const p=SP.parse(t),a=S.ask;a.text=t;a.people=p.people;if(p.use)a.use=p.use;if(p.budget)a.budget=p.budget;else if(p.free)a.budget=0;a.avoid=p.avoid||(t.trim()?'':a.avoid);syncSelects();return p;}
function syncSelects(){const u=$('#ask-use');if(!u)return;u.value=S.ask.use;$('#ask-budget').innerHTML=budgets();$('#ask-avoid').value=S.ask.avoid;}
function syncText(){S.ask.people=0;S.ask.text=sentence(S.ask);const i=$('#ask-text');if(i)i.value=S.ask.text;}
const redoOut=()=>{const e=$('#guide-out');if(e){e.innerHTML=outHTML();refresh();}};

/* 3 結果 */
const picksOn=()=>S.set.picks.filter(Boolean),setTotal=()=>SP.total(S.set.picks,G);
const trio=p=>`<span class="trio">${p.filter(Boolean).slice(0,3).map(k=>`<img src="${G[k].img}" alt="">`).join('')}</span>`;
const ready=list=>`<div class="ready">${list.map(([u,p,b])=>`<button data-ready="${u.key}" data-budget="${b}">${trio(p)}<span><b>${u.name}</b>${p.filter(Boolean).length} 樣${price({price:SP.total(p,G)})}</span></button>`).join('')}</div>`;
function outHTML(){
 const note=S.aiNote?`<p class="ainote">${esc(S.aiNote)}</p>`:'';
 if(S.out==='thinking')return thinkingHTML();
 if(S.out==='ai'&&S.ai)return aiHTML();
 if(S.out==='adnone')return `<div class="res note" id="res" tabindex="-1" role="status"><h3>${S.adimg?'圖片暫時看不了':'廣告裡的商品沒有對到'}</h3><p>${S.adimg?'小幫手沒有回應。圖片還留著，可以再試一次，或直接搜尋商品名稱。':'可以只貼商品名稱，一行一個，或直接看這波特價。'}</p><div class="acts">${S.adimg?'<button class="black" data-cam>再試一次</button>':''}<a class="out" href="#cat/sale">看本週特價</a></div></div>`;
 const a=S.ask;
 if(S.out==='rest')return `<p class="glabel">這波特價可以這樣配</p>${ready(USESET.map(u=>[u,SP.build(u.key,5000,G),5000]))}`;
 if(S.out==='unknown'){const r=find(a.text);return note+`<div class="res note" role="status" tabindex="-1" id="res"><h3>${r.keys.length?`「${esc(a.text)}」有 ${r.keys.length} 款商品`:`還不確定「${esc(a.text)}」要怎麼配`}</h3><p>${r.keys.length?'這不是一種用途，所以先不幫你湊組合。':'目前會配這五種，選一個就好。'}</p><div class="acts">${r.keys.length?`<button class="black" data-say="${esc(a.text)}">看這 ${r.keys.length} 款</button>`:''}${USESET.map(u=>`<button class="out" data-useonly="${u.key}">${u.name}</button>`).join('')}</div></div>`;}
 if(S.out==='low'){
  const u=SP.use(a.use),min=SP.minimum(a.use,G,a.avoid),ok=min<Infinity,others=USESET.filter(x=>x!==u).map(x=>[x,SP.build(x.key,a.budget,G,a.avoid),a.budget]).filter(x=>x[1].length);
  return note+`<div class="res note" role="status" tabindex="-1" id="res"><h3>${ok?`${nd(a.budget)} 配不齊一組${u.name}`:`這波特價沒有「${SP.AVOID[a.avoid]}」的${u.name}組合`}</h3><p>${ok?`這波特價裡，${u.name}${a.avoid?`（${SP.AVOID[a.avoid]}）`:''}一組最少 ${nz(min)}。`:'不硬湊。可以改條件，或看別的用途。'}</p><div class="acts">${ok?`<button class="black" data-rebudget="${round(min)}">預算改成 ${nd(round(min))}</button>`:`<button class="black" data-noavoid>改成都可以吃</button>`}<button class="out" data-totab="${u.key}">只看${u.name}特價</button></div>${others.length?`<p class="glabel">${a.budget?nd(a.budget)+' 以內':''}${a.avoid?' '+SP.AVOID[a.avoid]:''}，可以配這些</p>${ready(others)}`:''}</div>`;
 }
 return note+setHTML();
}
function setHTML(){
 const st=S.set,u=SP.use(st.use),on=picksOn(),tot=setTotal(),d=W.delivery(S.region),sv=on.reduce((n,k)=>n+SP.saved(G[k]),0),left=st.budget-tot;
 const fl=on.flatMap(k=>SP.flags(G[k].name)),lim=[...new Set(fl)].filter(f=>f!=='不計入免運').map(f=>`<li>${fl.filter(x=>x===f).length} 款${f}</li>`).join('');
 const why=[`${on.length} 樣都是這波特價`,u.note,st.avoid?(st.avoid==='vegan'?'只挑品名標全素的':`已避開${SP.AVOID[st.avoid].slice(2)}肉商品`):''].filter(Boolean).join('；');
 const tiles=u.slots.map((s,i)=>{
  const k=st.picks[i],ids=SP.options(st.use,i,st.avoid,G).filter(id=>!st.picks.some((p,j)=>j!==i&&p===id));
  if(!ids.length&&!k)return '';
  if(!k){const low=Math.min(...ids.map(id=>G[id].price)),need=st.budget&&tot+low>st.budget?round(tot+low):0,name=s.name.replace(/^再加/,'');return `<li class="slot off"><b>${s.extra?'還可以加'+name:'已移除'+name}</b><span class="from">${price({price:low})} 起</span>${need?`<button class="out" data-add="${i}" data-need="${need}">預算加到 ${nd(need)}</button>`:`<button class="out" data-add="${i}">加入${name}</button>`}</li>`;}
  const p=G[k];return `<li class="slot ${st.open===i?'on':''}"><img src="${p.img}" alt="${esc(p.name)}" data-p="${k}"><div class="sname">${s.name.replace(/^再加/,'加購：')}</div><p>${esc(short(k))}</p>${price(p)}<div class="act">${ids.length>1?`<button class="out" data-open="${i}" aria-expanded="${st.open===i}" aria-label="${st.open===i?'收起':'換一款'}${s.name}">${st.open===i?'收起':'換一款'}</button>`:''}<button class="linkbtn" data-drop="${i}" aria-label="移除${s.name}">移除</button></div></li>${st.open===i?`<li class="traybox">${tray(i,ids)}</li>`:''}`;}).join('');
 return `<div class="res" id="res" tabindex="-1" data-new="6 結果可以換、看得到總價"><div class="rhead"><div><h3 role="status">${u.name}，${on.length} 樣共 ${nz(tot)}</h3><p>${why}。</p></div>${SP.another(st.use,st.budget,G,st.avoid,st.picks,[])?`<button class="out" data-another>${fa('f021')} 換一組</button>`:''}</div>
 <div class="rbody"><ul class="slots">${tiles}</ul>
 <aside class="tot"><div class="price" id="set-total">${nz(tot)}</div>${st.budget?`<div class="meter" role="img" aria-label="預算 ${nd(st.budget)}，已用 ${nz(tot)}"><i style="transform:scaleX(${Math.min(1,tot/st.budget)})"></i></div><p>預算 ${nd(st.budget)}，還剩 ${nz(left)}</p>`:''}${sv?`<p class="sv">比原價省 ${nz(sv)}</p>`:''}
 ${st.added?`<p class="done">${fa('f00c')} 已加入購物車</p><button class="pill" data-go="cart">查看購物車</button>`:`<button class="pill" data-addset ${on.length?'':'disabled'}>整組加入購物車</button>`}
 ${on.length?`<button class="out sharebtn" data-new="7 分享到群組" data-share="set">${fa('f1e0')} 分享這一組</button>`:''}
 <ul class="lim"><li>運費另計，特價品不計入免運額度</li>${lim}<li>${d.date}，${d.cutoff}</li></ul></aside></div>
 ${st.avoid&&st.avoid!=='vegan'?`<p class="fine">依品名和品類避開。鍋底、醬料等加工品的完整成分請看包裝。</p>`:''}${st.people?`<p class="fine">你提到 ${st.people} 人：本地規則還不會按人數算份量。打一句話給小幫手，會依人數配量。</p>`:''}</div>`;
}
function tray(i,ids){
 const st=S.set,cur=st.picks[i],rest=setTotal()-G[cur].price;
 return `<div class="tray" role="group" aria-label="可以換的商品">${ids.map(id=>{const t=rest+G[id].price,over=st.budget&&t>st.budget,df=G[id].price-G[cur].price;return `<button data-to="${id}" data-slot="${i}" ${id===cur?'aria-pressed="true"':''} ${over?'disabled':''}><img src="${G[id].img}" alt=""><span>${esc(short(id))}<small>${id===cur?'目前這款':over?`超出預算 ${nz(t-st.budget)}`:df?`${df>0?'多':'少'} ${nz(Math.abs(df))}`:'同價'}</small></span>${price({price:G[id].price})}</button>`;}).join('')}</div>`;
}
function go(via){
 const a=S.ask,picks=SP.build(a.use,a.budget,G,a.avoid);S.ai=null;
 if(picks.length){S.out='set';S.set={use:a.use,budget:a.budget,avoid:a.avoid,people:a.people,picks,seen:[picks],open:-1,added:false};track('set_view',{engine:'rules',use:a.use,budget_cents:a.budget||null,value_cents:setTotal(),entry:via});}
 else{S.out='low';S.set=null;const m=SP.minimum(a.use,G,a.avoid);track('guide_no_set',{use:a.use,budget_cents:a.budget||null,avoid:a.avoid||null,minimum_cents:m<Infinity?m:null});}
 showOut(via!=='select');
}
function showOut(move){
 if(route()!=='home')location.hash='home';else redoOut();
 if(move)setTimeout(()=>{const g=$('#guide'),e=$('#res');if(g){const y=g.getBoundingClientRect().top+scrollY-12;scrollTo({top:y,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});}if(e)e.focus({preventScroll:true});},90);
}
function askNow(via){
 const a=S.ask,p=SP.parse(a.text),bare=a.text.replace(/[\s\d，,。.元塊块內内以預算预算nzd$不限吃要牛豬猪羊全素食個个人位]/gi,'');
 if(a.text.trim()&&!p.use&&bare){track('intent_submit',{use:null,entry:via,understood:false});S.out='unknown';S.set=null;S.ai=null;return showOut(true);}
 track('intent_submit',{use:a.use,budget_cents:a.budget||null,avoid:a.avoid||null,entry:via,understood:true,engine:'rules'});go(via);
}
const change=(type,i)=>{S.set.added=false;track('set_customize',{engine:'rules',use:S.set.use,change_type:type,slot:i===undefined?null:SP.use(S.set.use).slots[i].name,value_cents:setTotal()});redoOut();};
const aiChange=type=>{S.ai.added=false;track('set_customize',{engine:'ai',change_type:type,value_cents:aiTotal()});redoOut();};
const focusOn=s=>{const e=$(s);if(e)e.focus({preventScroll:true});};
function submitGuide(){
 const t=S.ask.text.trim();
 if(t&&t!==sentence(S.ask)&&AI.on!==false){fromText(t);track('intent_submit',{entry:'text',engine:'ai'});return guideAI(t,'text');}
 S.aiNote='';askNow(t&&t!==sentence(S.ask)?'text':'select');
}

/* 分享這一組：連結只帶商品編號、數量、預算，不帶文字 */
const CH={wechat:'微信群',line:'LINE 群',facebook:'Facebook'};let SH=null;
function shareSet(what){
 let items,title,budget=0;
 if(what==='ai'){items=aiOn().map(i=>[i.key,i.qty]);title=S.ai.title;budget=S.ai.budget;}
 else if(what==='set'){items=picksOn().map(k=>[k,1]);title=SP.use(S.set.use).name+'一組';budget=S.set.budget;}
 else{items=SP.build(what,5000,G).filter(Boolean).map(k=>[k,1]);title='特價'+SP.use(what).name+'一組';}
 if(!items.length)return;
 SH={items,title,budget,ch:SH?SH.ch:'wechat'};shareBox();$('#sharebox').showModal();
}
const shareURL=()=>`${location.origin}${location.pathname}?s=${SH.items.map(([k,q])=>G[k].id+(q>1?'.'+q:'')).join('_')}${SH.budget?'&b='+SH.budget:''}&source=${SH.ch}`;
const shareText=()=>`${SH.title}\n${SH.items.map(([k,q])=>`・${short(k)}${q>1?` × ${q}`:''}`).join('\n')}\n共 ${SH.items.length} 樣 ${W.money(SH.items.reduce((n,[k,q])=>n+G[k].price*q,0))}（價格以網站為準）\n點開就是這一組，可以換、可以直接加入購物車：\n${shareURL()}`;
function shareBox(){
 let b=$('#sharebox');if(!b){b=document.createElement('dialog');b.id='sharebox';b.setAttribute('aria-labelledby','share-h');document.body.append(b);b.addEventListener('click',e=>{if(e.target===b)b.close();});}
 b.innerHTML=`<div class="shin"><h3 id="share-h">分享這一組</h3><p>要發到哪裡？選好後複製，貼到群裡就可以。</p><div class="chips">${Object.entries(CH).map(([k,t])=>`<button class="chip ${SH.ch===k?'on':''}" data-shch="${k}" aria-pressed="${SH.ch===k}">${t}</button>`).join('')}</div>
 <div class="trio big">${SH.items.slice(0,6).map(([k])=>`<img src="${G[k].img}" alt="">`).join('')}</div><textarea id="sharetext" rows="9" aria-label="要貼到群裡的文字">${esc(shareText())}</textarea>
 <div class="acts"><button class="black" data-shcopy="text">複製文字和連結</button><button class="out" data-shcopy="url">只複製連結</button><a class="out" href="${esc(shareURL())}">先打開看看</a><button class="linkbtn" data-shclose>關閉</button></div><p class="fine">連結只帶商品編號和數量，沒有個人資料。這裡不會自動發送訊息。</p></div>`;
}
async function shareCopy(what){
 const t=what==='url'?shareURL():$('#sharetext').value;let ok=true;
 try{await navigator.clipboard.writeText(t);}catch{const x=$('#sharetext'),v=x.value;x.value=t;x.select();try{ok=document.execCommand('copy');}catch{ok=false;}x.value=v;}
 track('share_set',{channel:SH.ch,content:what,item_count:SH.items.length,copied:ok});
 const b=$(`[data-shcopy="${what}"]`);if(b){const o=b.textContent;b.textContent=ok?'已複製，可以貼到群裡':'請長按文字手動複製';setTimeout(()=>{b.textContent=o;},2200);}
}
/* 秒殺團購頁上方：本週團購組合；以圖找商品（搜尋框的照相機） */
/* 上傳海報：在瀏覽器縮小成 JPEG 再送出 */
let adImgs=[],adMsg='';
function adPrev(){return `${adImgs.map((u,i)=>`<span class="adthumb"><img src="${u}" alt="要找的圖片 ${i+1}"><button type="button" data-adrm="${i}" aria-label="移除第 ${i+1} 張">✕</button></span>`).join('')}${adMsg?`<p class="fine" role="status">${esc(adMsg)}</p>`:''}`;}
const adPaint=()=>{const e=$('#adprev');if(e)e.innerHTML=adPrev();const g=$('[data-camgo]');if(g)g.hidden=!adImgs.length;};
async function shrink(file){
 const url=URL.createObjectURL(file);
 try{
  const im=new Image();im.src=url;await im.decode();
  for(const [max,q] of [[2000,.85],[1600,.8],[1200,.7]]){
   const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');
   c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));
   const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
   const d=c.toDataURL('image/jpeg',q);if(d.length<1350000)return d;
  }
  throw new Error('big');
 }finally{URL.revokeObjectURL(url);}
}
function camBox(){
 let b=$('#cambox');if(!b){b=document.createElement('dialog');b.id='cambox';b.setAttribute('aria-labelledby','cam-h');document.body.append(b);b.addEventListener('click',e=>{if(e.target===b)b.close();});}
 const touch=matchMedia('(pointer:coarse)').matches;adMsg='';
 b.innerHTML=`<div class="shin"><h3 id="cam-h">用圖片找商品</h3><p>團購海報、廣告截圖、商品照片都可以，選好就開始找。</p><div class="camacts"><label class="pill upbtn">${fa('f03e')} 選圖片<input type="file" data-camfile accept="image/*" multiple></label>${touch?`<label class="out upbtn">${fa('f030')} 拍照<input type="file" data-camfile accept="image/*" capture="environment"></label>`:''}</div><div id="adprev">${adPrev()}</div><p class="fine">最多 3 張${touch?'':'，也可以直接貼上或拖進來'}。圖片會送給 Claude 辨識，本站不保存；請不要上傳有個人資料的截圖。</p><div class="acts"><button class="black" data-camgo ${adImgs.length?'':'hidden'}>找出商品</button><button class="linkbtn" data-camclose>取消</button></div></div>`;
 if(!b.open)b.showModal();
}
function camGo(){if(!adImgs.length)return;$('#cambox').close();menu(false);track('image_search',{images:adImgs.length});guideAI('','image','ad',[...adImgs]);}
async function addAds(files,go){
 const l=[...files];if(!l.length)return;
 let bad=0,over=0;adMsg='處理圖片中⋯';adPaint();
 for(const f of l){if(adImgs.length>=3){over++;continue;}try{adImgs.push(await shrink(f));}catch{bad++;}}
 adMsg=bad?`有 ${bad} 個檔案打不開，請改用 JPG 或 PNG 圖片，或直接截圖上傳。`:over?'一次最多 3 張。':'';adPaint();
 if(go&&adImgs.length&&!bad&&!over&&$('#cambox').open)camGo();
}
function groupHTML(){
 return `<section class="grp" data-new="4 本週團購組合"><div class="ybar">${fa('f06b')} 本週團購組合<small class="right">整組配好，可以換、可以直接買（示意）</small></div><div class="gcards">${USESET.map(u=>{const p=SP.build(u.key,5000,G).filter(Boolean);return p.length?`<article class="gcard"><b class="y">特價${u.name}一組</b><div class="gi">${p.slice(0,4).map(k=>`<img src="${G[k].img}" alt="" loading="lazy">`).join('')}</div><p>${p.map(k=>esc(short(k))).join('＋')}</p>${price({price:SP.total(p,G)})}<button class="pill" data-ready="${u.key}" data-budget="5000">打開這一組</button><button class="linkbtn" data-share="${u.key}">分享到群</button></article>`:'';}).join('')}</div></section>`;
}

/* 特價活動 */
function saleHTML(){
 const us=SP.USES,u=S.tab!=='all'&&SP.use(S.tab),list=u?u.ids.filter(k=>G[k]):D.products.filter(p=>p.sale).map(p=>p.key).slice(0,10);
 const tab=(k,n,c)=>`<button data-use="${k}" class="${S.tab===k?'on':''}" aria-pressed="${S.tab===k}">${n}<small>${c}</small></button>`;
 return `<section class="section" id="sale"><div class="ybar">${fa('f017')} 特價活動<small class="right">${SPECIALS.length} 款，官網 ${UPDATED}</small></div><div class="uses" role="group" aria-label="這波特價按用途看">${tab('all','精選特價',10)}${us.map(u=>tab(u.key,u.name,u.ids.length)).join('')}</div>${u&&u.slots?`<div class="tip"><span>不想一款一款挑？</span><button class="linkbtn" data-ready="${u.key}" data-budget="5000">把${u.name}特價配成一組</button></div>`:''}
 ${grid(list)}<div class="center"><a class="pill" href="#cat/sale">${fa('f078')} 看全部 ${SPECIALS.length} 款特價</a></div></section>`;
}
const redo=()=>{const e=$('#sale');if(e){e.outerHTML=saleHTML();refresh();}};

/* 4 依你的喜好，這波推薦 */
function personal(){
 const p=WHO[who];
 return `<section class="section" id="personal" data-new="8 依喜好推薦特價"><div class="ybar">${fa('f164')} 依你的喜好，這波推薦<div class="who"><small>示例喜好</small>${Object.entries(WHO).map(([k,x])=>`<button data-who="${k}" class="${k===who?'on':''}" aria-pressed="${k===who}">${x.label}</button>`).join('')}</div></div>
 <div class="reason"><p>${p.reason}</p><label><input type="checkbox" id="remember" ${remember?'checked':''}> 記住我的喜好</label><button class="linkbtn" id="forget">清除</button></div>
 <div class="grid">${p.items.slice(0,5).map(([k,w])=>card(k,{why:w})).join('')}</div><p class="fine">示例喜好，不是真實會員，也沒有使用歷史訂單。全素依品名標示，請以包裝為準。</p></section>`;
}
const BLINK=['#page/shipping','#search/薌園','#cat/83','#page/shipping','#cat/104','#page/join','#page/shipping','#page/shipping'];
const slider=()=>`<div class="slider" data-slider>${D.banners.map((b,i)=>`<a href="${BLINK[i]||'#home'}" data-slide="${i}" ${i===S.slide?'':'hidden'}><img class="d" src="${A+b.d}" alt="${esc(b.alt)}"><img class="m" src="${A+b.m}" alt="${esc(b.alt)}"></a>`).join('')}<button class="nav prev" data-step="-1" aria-label="上一張">${fa('f104')}</button><button class="nav next" data-step="1" aria-label="下一張">${fa('f105')}</button><div class="dots">${D.banners.map((b,i)=>`<button data-dot="${i}" class="${i===S.slide?'on':''}" aria-label="海報 ${i+1}"></button>`).join('')}</div></div>`;
function showSlide(i){S.slide=(i+D.banners.length)%D.banners.length;$$('[data-slide]').forEach(x=>x.hidden=+x.dataset.slide!==S.slide);$$('[data-dot]').forEach(x=>x.classList.toggle('on',+x.dataset.dot===S.slide));}
const ICONPATH=Object.fromEntries(CAT.categories.map(c=>[c.name,c.path]));
function home(){
 const fresh=sortKeys(inCat('106'),'new').slice(0,10);
 const tiles=TOPS.map(t=>{const k=sortKeys(inCat(t.path),'rec')[0];return `<a href="#cat/${t.path}"><img src="${G[k].img}" alt="" loading="lazy">${esc(t.name)}<small>${COUNT[t.path]} 款</small></a>`;}).join('');
 $('#app').innerHTML=slider()+`<div class="wrap"><a class="grpin" data-new="4 本週團購組合" href="#cat/sale">${fa('f06b')}<span><b>本週團購組合</b><small>火鍋、烤肉、宵夜，整組配好，點開就能買</small></span><i>去看看 ›</i></a>${guide()}</div><div class="mcats"><h3>商品分類</h3><div class="g">${D.icons.map(c=>`<a href="#cat/${ICONPATH[c.t]||'all'}"><img src="${A+c.i}" alt=""><br>${c.t}</a>`).join('')}</div></div><div class="wrap">${saleHTML()}${personal()}
 <section class="section"><div class="ybar">${fa('f005')} 新品到貨<a class="right more" href="#cat/106">看全部 ${COUNT['106']} 款 ›</a></div>${grid(fresh)}</section>
 <section class="section"><div class="ybar">${fa('f00a')} 依分類逛逛<small class="right">${N} 款商品</small></div><div class="tiles">${tiles}</div></section></div>`;
 watch();
}
function watch(){
 if(viewObs)viewObs.disconnect();
 const e=$('#personal'),g=$('.gbox');if(!e)return;
 viewObs=new IntersectionObserver(x=>x.filter(i=>i.isIntersecting).forEach(i=>{const k=i.target===g?'guide':who;if(seen.has(k))return;seen.add(k);track(k==='guide'?'guide_view':'recommendation_view',k==='guide'?{}:{persona_id:who});}),{threshold:.2});
 viewObs.observe(e);viewObs.observe(g);
}
function redoPersonal(){const e=$('#personal');if(!e)return;e.outerHTML=personal();watch();refresh();}

/* 1 搜尋：一句話需求 → 小幫手；俗稱、簡體、英文 → 全站商品 */
const SETISH=/配一組|一組|準備|派對|早餐|午餐|晚餐|便當|宵夜|下午茶|送禮|伴手禮|野餐|露營|過年|中秋|聚餐|幾個人|個人|人份|想煮|想做|plan|party|for \d+ people/i;
/* 從群裡複製的廣告文字：有「團購」字樣，或列了兩個以上規格／價格 */
const isAd=t=>t.length>12&&t.split(/[、，,;；\n]+/).filter(x=>x.trim().length>1).length>1&&(/團購|团购/.test(t)||(t.match(/\$\s*\d|\d\s*(kg|g|ml|公克|公斤|入|包)(?![a-z])/gi)||[]).length>1)&&!/個人|个人|人份|元內|元以內|元内|預算|预算/.test(t);
function say(text){
 text=String(text||'').trim();if(!text)return;
 S.q=text;$$('.search input').forEach(i=>i.value=text);$$('[data-suggest]').forEach(e=>e.innerHTML='');menu(false);
 if(isAd(text)){track('group_ad_paste',{length:text.length});return guideAI(text,'group_ad','ad');}
 const p=SP.parse(text);
 if(SETISH.test(text)&&Q.isSentence(text)&&AI.on!==false){S.ask.text=text;const i=$('#ask-text');if(i)i.value=text;track('intent_submit',{entry:'search',engine:'ai'});return guideAI(text,'search');}
 if(p.use&&text.length<=12){S.ask.budget=0;fromText(text);const i=$('#ask-text');if(i)i.value=text;S.aiNote='';return askNow('search');}
 const r=find(text);S.sShow=40;S.sCat='';
 track('search_submit',{term_group:r.term,result_count:r.keys.length});
 if(r.keys.length&&r.alias)track('search_recovery',{term_group:r.term,result_count:r.keys.length});
 if(route()==='search')render();else location.hash='search';
}
function find(q){
 const r=Q.search(ITEMS,q),g=Q.groups(q),al=g.find(x=>x.terms.length>1&&x.raw!==x.terms[0]);
 return {term:g.map(x=>x.terms[0]).join('+'),label:al?al.terms[0]:'',keys:r.map(x=>x.key),alias:!!al&&r.length>0&&!Q.isSentence(q)};
}
function suggest(input){
 const box=input.closest('.search').querySelector('[data-suggest]'),q=input.value.trim(),p=SP.parse(q);
 if(!q){box.innerHTML='';return;}
 const ask=Q.isSentence(q)&&AI.on!==false?`<button type="button" class="go ai" data-say="${esc(q)}">${fa('f0eb')} 問小幫手：「${esc(q)}」</button>`:'';
 if(p.use&&q.length<=12){const u=SP.use(p.use),n=SP.build(p.use,p.budget,G,p.avoid).filter(Boolean);if(!n.length){box.innerHTML=`<div class="suggest"><p>這個條件配不齊一組${u.name}</p><button type="button" class="go" data-say="${esc(q)}">看可以怎麼調整</button>${ask}</div>`;return;}box.innerHTML=`<div class="suggest"><p>這波特價有 ${u.ids.length} 款適合${u.name}</p>${n.map(k=>`<a class="sg" href="#p/${k}"><img src="${G[k].img}" alt="">${esc(short(k))}${price(G[k])}</a>`).join('')}<button type="button" class="go" data-say="${esc(q)}">配好一組 ${W.money(SP.total(n,G))}</button>${ask}</div>`;return;}
 const r=find(q);
 if(!r.keys.length){box.innerHTML=ask?`<div class="suggest">${ask}</div>`:'';return;}
 box.innerHTML=`<div class="suggest">${ask}<p>${r.alias?`「${esc(q)}」在旺群叫<b>「${esc(r.label)}」</b>，有 ${r.keys.length} 款`:`有 ${r.keys.length} 款`}</p>${r.keys.slice(0,4).map(k=>`<a class="sg" href="#p/${k}"><img src="${G[k].img}" alt="">${esc(short(k))}${price(G[k])}</a>`).join('')}<button type="button" class="go" data-say="${esc(q)}">看全部 ${r.keys.length} 款</button></div>`;
}
function aiSearchHTML(){
 const s=S.as;if(!s||s.q!==S.q)return '';
 if(s.status==='load')return `<div class="aibox think" role="status"><div class="aihead"><img src="${A}shiba.png" alt=""><div><b>小幫手正在看「${esc(s.q)}」</b><p>從 ${N} 款商品裡找最合適的⋯</p></div></div><div class="grid">${'<div class="card sk"><i></i><b></b><b></b></div>'.repeat(5)}</div></div>`;
 if(s.status==='err')return AI.on===false?'':`<div class="aibox"><p>小幫手暫時沒有回應，先看下面的關鍵字結果。</p></div>`;
 const j=s.data;
 return `<div class="aibox"><div class="aihead"><img src="${A}shiba.png" alt=""><div><b>${esc(j.title)}</b><p>${esc(j.reply)}</p></div><span data-aibadge class="aib"></span></div>${j.items.length?`<div class="grid">${j.items.slice(0,10).map(it=>card(it.key,{why:it.reason})).join('')}</div>`:''}<div class="follow">${j.suggestions.map(x=>`<button class="chip" data-say="${esc(x)}">${esc(x)}</button>`).join('')}${j.intent==='set'?`<button class="black" data-toguide="${esc(s.q)}">在「幫我挑」配成一組</button>`:''}</div></div>`;
}
async function aiSearch(q){
 const paint=()=>{const box=$('#aisearch');if(box&&route()==='search'&&S.q===q){box.innerHTML=aiSearchHTML();refresh();}};
 if(S.as&&S.as.q===q)return;
 const c=AI.cache.get(q);if(c){S.as={q,status:'ok',data:c};return paint();}
 if(AI.on===false){S.as={q,status:'err'};return paint();}
 S.as={q,status:'load'};paint();track('ai_request',{mode:'search'});
 try{const j=await askAI(q,'search',SP.parse(q).budget||0,false);AI.cache.set(q,j);if(S.as.q!==q)return;S.as={q,status:'ok',data:j};track('ai_result',{mode:'search',intent:j.intent,item_count:j.items.length,model:j.model});}
 catch(e){if(S.as.q!==q)return;S.as={q,status:'err'};track('ai_fallback',{mode:'search',reason:String(e&&e.message||e).slice(0,40)});}
 paint();
}

/* 分類頁、商品頁 */
const idn=k=>+(G[k].id||0);
function sortKeys(ks,how){
 const c=[...ks];
 if(how==='low')return c.sort((a,b)=>G[a].price-G[b].price);
 if(how==='high')return c.sort((a,b)=>G[b].price-G[a].price);
 if(how==='save')return c.sort((a,b)=>SP.saved(G[b])-SP.saved(G[a])||(G[b].special?1:0)-(G[a].special?1:0));
 if(how==='new')return c.sort((a,b)=>idn(b)-idn(a));
 return c.sort((a,b)=>(G[b].special?1:0)-(G[a].special?1:0)||idn(b)-idn(a));
}
const sortBar=(n,shown)=>`<div class="tools"><label>排序 <select data-csort aria-label="排序">${[['rec','綜合推薦'],['new','新上架'],['low','價格低到高'],['high','價格高到低'],['save','省最多']].map(([v,t])=>opt(v,t,S.cSort)).join('')}</select></label><label><input type="checkbox" data-csale ${S.cSale?'checked':''}> 只看特價</label><span class="n">顯示 ${shown} / ${n} 款</span></div>`;
const more=(n,shown,attr)=>shown<n?`<div class="center"><button class="pill" ${attr}>${fa('f078')} 再看 ${Math.min(40,n-shown)} 款（還有 ${n-shown} 款）</button></div>`:'';
function catPage(path){
 const topP=VC[path]?null:path.split('/')[0],subs=topP?SUBS(topP):[];
 let ks=inCat(path);if(S.cSale)ks=ks.filter(k=>G[k].special);ks=sortKeys(ks,S.cSort);
 const shown=Math.min(ks.length,S.cShow);
 const side=`<aside class="side" aria-label="商品分類">${[['sale',VC.sale],['all','全部商品']].map(([p,t])=>`<a href="#cat/${p}" class="${p===path?'on':''}">${t}<small>${COUNT[p]}</small></a>`).join('')}${TOPS.map(t=>`<a href="#cat/${t.path}" class="${t.path===path?'on':''}">${esc(t.name)}<small>${COUNT[t.path]}</small></a>${t.path===topP?SUBS(t.path).map(s=>`<a class="sub ${s.path===path?'on':''}" href="#cat/${s.path}">${esc(s.name)}<small>${COUNT[s.path]}</small></a>`).join(''):''}`).join('')}</aside>`;
 const cr=topP&&path!==topP?[[CN[topP],'#cat/'+topP],[CN[path]]]:[[catName(path)]];
 document.title=`${catName(path)}｜旺群購物（示意）`;
 $('#app').innerHTML=`<div class="wrap">${crumbs(cr)}${path==='sale'?groupHTML():''}<div class="catwrap">${side}<section><div class="ybar">${esc(catName(path))}<small class="right">${ks.length} 款</small></div>
 ${subs.length?`<div class="chips"><a class="chip ${path===topP?'on':''}" href="#cat/${topP}">全部</a>${subs.map(s=>`<a class="chip ${s.path===path?'on':''}" href="#cat/${s.path}">${esc(s.name)} <small>${COUNT[s.path]}</small></a>`).join('')}</div>`:''}
 ${ks.length?sortBar(ks.length,shown)+grid(ks.slice(0,shown))+more(ks.length,shown,'data-cmore'):`<div class="empty"><p>${S.cSale?'這個分類這波沒有特價。':'這個分類目前沒有上架商品。'}</p>${S.cSale?'<button class="pill" data-csaleoff>看全部商品</button>':'<a class="pill" href="#cat/sale">看特價商品</a>'}</div>`}
 <div class="askbar"><img src="${A}shiba.png" alt=""><span>不知道選哪個？</span><button class="black" data-pair-cat="${esc(catName(path))}">問小幫手推薦${esc(catName(path))}</button></div></section></div></div>`;
}
function store(k){const n=G[k].name,c=G[k].cats;return /冷凍/.test(n)||c.includes('83')?'冷凍保存，收到請立即放入冷凍庫':/冷藏|鮮奶|豆漿|豆腐/.test(n)||c.some(x=>x.startsWith('116'))?'冷藏保存':'常溫保存，開封後請依包裝說明';}
function productPage(k){
 const p=G[k],f=SP.flags(p.name),s=SP.saved(p),d=W.delivery(S.region),cats=p.cats.filter(c=>CN[c]),sub=cats.find(c=>c.includes('/')),main=sub||cats[0];
 const rel=(main?inCat(main):SPECIALS).filter(x=>x!==k).sort((a,b)=>((G[b].special?1:0)-(G[a].special?1:0))||Math.abs(G[a].price-p.price)-Math.abs(G[b].price-p.price)).slice(0,5);
 const cr=sub?[[CN[sub.split('/')[0]],'#cat/'+sub.split('/')[0]],[CN[sub],'#cat/'+sub],[short(k)]]:main?[[CN[main],'#cat/'+main],[short(k)]]:[[short(k)]];
 document.title=`${p.name}｜旺群購物（示意）`;
 $('#app').innerHTML=`<div class="wrap">${crumbs(cr)}<div class="pd"><div class="pimg"><img src="${p.img}" alt="${esc(p.name)}">${p.disc?`<span class="off">${esc(p.disc)}</span>`:p.special?'<span class="off">特價</span>':''}</div>
 <div class="pinfo"><h1>${esc(p.name)}</h1>${price(p)}${s?`<p class="sv">比原價省 ${W.money(s)}</p>`:''}<div class="flags">${p.special?'<span class="hot">這波特價</span>':''}${f.map(x=>`<span>${x}</span>`).join('')}${(p.tags||[]).map(x=>`<span>${esc(x)}</span>`).join('')}</div>
 <dl><dt>商品編號</dt><dd>${esc(p.id||k)}</dd><dt>分類</dt><dd>${cats.length?cats.map(c=>`<a href="#cat/${c}">${esc(CN[c])}</a>`).join('、'):'—'}</dd><dt>保存</dt><dd>${store(k)}</dd><dt>出貨</dt><dd><select data-region aria-label="取貨地區">${regions()}</select><br><b>${d.date}</b>，${d.cutoff}</dd></dl>
 <div class="qty" data-qty="${k}">${qty(k)}</div><div class="acts"><button class="pill" data-buy="${k}">立即購買</button><button class="out" data-pair="${k}">${fa('f0eb')} 問小幫手：這個怎麼搭？</button></div>
 <p class="fine">品名、價格、圖片取自旺群官網 ${UPDATED}。成分、產地與保存期限請以包裝為準；正式版可由 ERP 帶入規格與庫存。</p></div></div>
 ${rel.length?`<h3 class="sub">${main?esc(CN[main]):'這波特價'}，同類還有</h3>${grid(rel)}`:''}</div>`;
}

/* 購物車、結帳（示意）、訂單 */
function cartPage(){
 const d=W.delivery(S.region),ks=Object.keys(cart),fl=ks.flatMap(k=>SP.flags(G[k].name).filter(f=>f!=='不計入免運').map(f=>[f,k])),spn=ks.filter(k=>G[k].special).length,full=ks.filter(k=>!G[k].special).reduce((n,k)=>n+G[k].price*cart[k],0),warn=(spn?`<li>特價品不計入免運額度。目前正價商品 ${W.money(full)}</li>`:'')+[...new Set(fl.map(x=>x[0]))].map(f=>`<li>${f}：${fl.filter(x=>x[0]===f).map(x=>esc(short(x[1]))).join('、')}</li>`).join('');
 const cs=new Set(ks.flatMap(k=>G[k].cats)),also=SPECIALS.filter(k=>!cart[k]&&G[k].cats.some(c=>cs.has(c))).slice(0,5);
 document.title='購物車｜旺群購物（示意）';
 $('#app').innerHTML=`<div class="wrap"><section class="section"><div class="ybar">${fa('f07a')} 購物車<small class="right">${count()} 件</small></div>${ks.length?`<div class="two"><div>${ks.map(k=>`<div class="line"><img src="${G[k].img}" alt="" data-p="${k}"><a href="#p/${k}">${esc(G[k].name)}</a><div class="qty"><button data-dec="${k}" aria-label="減少">−</button><span>${cart[k]}</span><button data-inc="${k}" aria-label="增加">+</button></div>${price({price:G[k].price*cart[k]})}</div>`).join('')}<p><button class="linkbtn" data-clearcart>清空購物車</button> <a class="linkbtn" href="#home">繼續購物</a></p></div>
 <aside class="box"><div class="sum"><span>商品金額</span>${price({price:sum()})}</div>${cartSaved()?`<p class="sv">比原價省 ${W.money(cartSaved())}</p>`:''}${warn?`<div class="warn"><b>結帳前先知道</b><ul>${warn}</ul></div>`:''}<div class="region"><label>取貨地區<select data-region>${regions()}</select></label><b>${d.date}</b>，${d.cutoff}<br><small>${d.detail}</small></div><button class="pill" data-go="checkout">前往結帳</button><p class="fine">運費、免運資格與庫存以旺群為準。設計示意，不會產生訂單。</p></aside></div>
 ${also.length?`<h3 class="sub">這波特價，也許用得到</h3>${grid(also)}`:''}`:`<div class="center empty"><p>購物車還是空的。</p><button class="pill" data-go="guide">幫我挑一組</button> <a class="pill ghost" href="#cat/sale">逛特價</a></div>`}</section></div>`;
}
function checkout(){
 const ks=Object.keys(cart),d=W.delivery(S.region);
 document.title='結帳｜旺群購物（示意）';
 if(!ks.length){$('#app').innerHTML=`<div class="wrap"><section class="section"><div class="ybar">結帳</div><div class="center empty"><p>購物車是空的，先挑幾樣吧。</p><a class="pill" href="#home">回首頁</a></div></section></div>`;return;}
 const r=(name,v,cur,t,sm)=>`<label class="radio"><input type="radio" name="${name}" value="${v}" ${cur===v?'checked':''}><span><b>${t}</b>${sm?`<small>${sm}</small>`:''}</span></label>`;
 $('#app').innerHTML=`<div class="wrap">${crumbs([['購物車','#cart'],['結帳']])}<div class="demo-warn">${fa('f05a')} 這是示意結帳：不會建立旺群訂單、不會扣款，資料只存在這個瀏覽器。請不要輸入真實個資。</div>
 <form class="co" data-checkout><div>
 <fieldset><legend>1 取貨方式</legend>${r('method','delivery',S.method,'送貨到府',d.title)}${r('method','pickup',S.method,'East Tamaki 門市自取','Unit 3, 8 Laidlaw Way')}<label>送貨地區<select data-region>${regions()}</select></label><p class="fine" data-when></p></fieldset>
 <fieldset><legend>2 收件資料（示意）</legend><label>姓名<input type="text" name="name" autocomplete="off" placeholder="示例顧客"></label><label>電話<input type="tel" name="phone" autocomplete="off" placeholder="021 000 0000"></label><label>地址<input type="text" name="addr" autocomplete="off" placeholder="1 Example Street, Auckland"></label><label>備註<textarea name="note" rows="2" placeholder="例如：放門口、請先打電話"></textarea></label></fieldset>
 <fieldset><legend>3 付款方式（示意，不會扣款）</legend>${r('pay','bank',S.pay,'銀行轉帳','下單後依旺群提供的帳號轉帳')}${r('pay','online',S.pay,'線上付款','正式版串接旺群現有金流')}${r('pay','store',S.pay,'門市付款','自取時付款')}</fieldset></div>
 <aside class="box"><b>訂單內容</b>${ks.map(k=>`<div class="mini"><img src="${G[k].img}" alt=""><span>${esc(short(k))} × ${cart[k]}</span>${price({price:G[k].price*cart[k]})}</div>`).join('')}<div class="sum"><span>商品金額</span>${price({price:sum()})}</div><div class="sum s"><span>運費</span><span>依地區由旺群確認</span></div>${cartSaved()?`<p class="sv">比原價省 ${W.money(cartSaved())}</p>`:''}<button class="pill">提交訂單（示意）</button><p class="fine">按下後只會在這個瀏覽器留下一筆示意訂單。</p></aside></form></div>`;
}
function submitOrder(form){
 const ks=Object.keys(cart);if(!ks.length)return;
 const f=new FormData(form),no='WC'+new Date().toISOString().slice(2,10).replace(/-/g,'')+'-'+Math.random().toString(36).slice(2,6).toUpperCase();
 const o={no,time:new Date().toISOString(),items:ks.map(k=>({key:k,qty:cart[k],price:G[k].price})),total:sum(),region:S.region,method:f.get('method')||S.method,pay:f.get('pay')||S.pay};
 orders.unshift(o);orders=orders.slice(0,20);try{localStorage.setItem(OK,JSON.stringify(orders));}catch{}
 track('order_submit_demo',{value_cents:o.total,item_count:count(),region:o.region,fulfilment_type:o.method,payment:o.pay,currency:'NZD'});
 for(const k of ks)delete cart[k];saveCart();location.hash='done/'+no;
}
const PAYN={bank:'銀行轉帳',online:'線上付款',store:'門市付款'};
const orderHTML=o=>`<div class="o"><div class="oh"><b>${esc(o.no)}</b><span>${new Date(o.time).toLocaleString('zh-TW',{hour12:false})}</span><span>${o.method==='pickup'?'門市自取':W.delivery(o.region).title}</span><span>${PAYN[o.pay]||''}</span><span class="tag">示意・未付款</span></div><div class="oi">${o.items.filter(i=>G[i.key]).map(i=>`<a href="#p/${i.key}"><img src="${G[i.key].img}" alt="">${esc(short(i.key))} × ${i.qty}</a>`).join('')}</div><div class="ot">合計 ${price({price:o.total})}<button class="linkbtn" data-reorder="${esc(o.no)}">再買一次</button></div></div>`;
function donePage(no){
 const o=orders.find(x=>x.no===no);document.title='訂單已送出｜旺群購物（示意）';
 $('#app').innerHTML=`<div class="wrap"><section class="section done-page">${o?`<div class="okbig">${fa('f00c')}</div><h2>訂單已送出（示意）</h2><p>單號 <b>${esc(o.no)}</b>。${o.method==='pickup'?'門市自取，取貨日由旺群確認。':`${W.delivery(o.region).date}，${W.delivery(o.region).cutoff}。`}</p><p class="fine">這是示意流程：沒有建立旺群訂單、沒有扣款。正式版會在這裡接旺群的訂單與金流。</p>${orderHTML(o)}<p><a class="pill" href="#home">繼續購物</a> <a class="pill ghost" href="#orders">我的訂單</a></p>`:`<p>找不到這筆示意訂單。</p><a class="pill" href="#orders">我的訂單</a>`}</section></div>`;
}
function ordersPage(){
 document.title='我的訂單｜旺群購物（示意）';
 $('#app').innerHTML=`<div class="wrap">${crumbs([['會員中心','#account'],['我的訂單']])}<section class="section orders"><div class="ybar">${fa('f017')} 我的訂單<small class="right">只存在這個瀏覽器</small></div>${orders.length?orders.map(orderHTML).join('')+'<p><button class="linkbtn" data-clearorders>清除示意訂單</button></p>':`<div class="center empty"><p>還沒有訂單。</p><a class="pill" href="#home">去逛逛</a></div>`}</section></div>`;
}
function account(){
 document.title='會員中心｜旺群購物（示意）';
 $('#app').innerHTML=`<div class="wrap"><section class="section"><div class="ybar">${fa('f2be')} 會員中心（示意）</div><div class="demo-warn">${fa('f05a')} 示意版不需要登入，也不會建立帳號；正式版沿用旺群現有會員系統，這裡只示範登入後看得到什麼。</div>
 <div class="member"><div><h4>示例會員</h4><p>取貨地區</p><select data-region aria-label="取貨地區">${regions()}</select><p class="fine">${W.delivery(S.region).date}，${W.delivery(S.region).cutoff}</p></div>
 <div><h4>我的訂單</h4><p class="big">${orders.length} 筆</p><a class="linkbtn" href="#orders">查看訂單</a></div>
 <div><h4>會員積分</h4><p class="big">—</p><p class="fine">積分可抵現金，依旺群公告；正式版顯示會員實際積分。</p></div>
 <div><h4>我的喜好</h4><p>${WHO[who].label}${remember?'（已記住）':''}</p><a class="linkbtn" href="#home" data-topersonal>到首頁調整</a></div>
 <div><h4>購物車</h4><p class="big">${count()} 件</p><a class="linkbtn" href="#cart">查看購物車</a></div>
 <div><h4>智能小幫手</h4><p>打一句話，從 ${N} 款商品配一組。</p><button class="linkbtn" data-go="guide">幫我挑</button></div></div></section></div>`;
}

/* 說明頁（示意文字，正式內容由旺群提供） */
function staticPage(slug){
 const t=PAGES[slug],ds=['north','central','pickup','other'].map(r=>[r,W.delivery(r)]);document.title=`${t}｜旺群購物（示意）`;
 const body={
  about:`<p>旺群購物（WonChun Trading Limited）在奧克蘭 East Tamaki，經營台灣與亞洲食品的進口、零售與批發。網店有冷凍食品、零食飲品、民生食材、新鮮手做熟食等商品，配送奧克蘭各區，也可門市自取。</p><div class="stats"><div><b>${N}</b>網店商品</div><div><b>${TOPS.length+CAT.categories.filter(c=>c.path.includes('/')&&COUNT[c.path]).length}</b>個分類</div><div><b>${SPECIALS.length}</b>款這波特價</div></div><p><a class="pill" href="#cat/all">逛全部商品</a></p>`,
  contact:`<p><b>門市與自取</b><br>Unit 3, 8 Laidlaw Way, East Tamaki, Auckland</p><p>客服電話、Email 與營業時間以旺群官網公告為準。</p><p>想找商品或配一餐，可以先問智能小幫手：</p><p><button class="pill" data-go="guide">問小幫手</button></p>`,
  group:`<ol class="steps"><li><b>小編在團購群分享特價卡</b>例如「這波特價可以湊一鍋火鍋」。</li><li><b>顧客點開就是配好的一組</b>肉片、丸子都能換，不要的可以拿掉。</li><li><b>加入購物車、依地區出貨</b>北岸／西區／東區週四、中區週五，或門市自取。</li></ol><p><a class="pill" href="#share">看團購群特價卡（示意）</a> <a class="pill ghost" href="#cat/sale">逛這波特價</a></p>`,
  brands:`<p>網店上架商品中常見的品牌，點一下看該品牌的商品：</p><div class="chips">${BRANDS.map(([b,n])=>`<button class="chip" data-say="${esc(b)}">${esc(b)} <small>${n}</small></button>`).join('')}</div>`,
  partner:`<p>餐廳、團購主、零售店想合作或批發採購，可以先看批發專區的商品，再聯繫旺群業務。</p><p><a class="pill" href="#cat/111">批發專區（${COUNT['111']} 款）</a> <a class="pill ghost" href="#page/contact">聯係方式</a></p>`,
  join:`<ul class="steps"><li><b>累積積分抵現金</b>依旺群會員積分公告。</li><li><b>查看訂單、記住取貨地區</b>下次結帳更快。</li><li><b>記住喜好（自願）</b>首頁「依你的喜好」會推薦這波特價，隨時可以清除。</li></ul><div class="demo-warn">${fa('f05a')} 示意版不建立帳號，也不收集密碼。正式版沿用旺群現有會員註冊。</div><p><a class="pill" href="#account">以示例會員瀏覽</a></p>`,
  pay:`<p>正式網店的付款方式以旺群結帳頁為準。這份示意的結帳流程示範「銀行轉帳／線上付款／門市付款」三種選項，不會扣款。</p><p><a class="pill" href="#cart">看購物車</a></p>`,
  shipping:`<table class="plain"><tr><th>地區</th><th>出貨</th><th>付款截止</th><th>說明</th></tr>${ds.map(([r,d])=>`<tr><td>${d.title}</td><td>${d.date}</td><td>${d.cutoff}</td><td>${d.detail}</td></tr>`).join('')}</table><ul class="lim"><li>特價品與團購品不計入免運額度。</li><li>冷凍與常溫商品的配送條件可能不同。</li><li>遇假日依旺群公告調整，海報「年末配送營業時間行事曆」為準。</li></ul>`,
  returns:`<p>退換貨條件以旺群官網公告為準；正式版這一頁會放旺群提供的條款。</p><p>食品類商品收到時請先檢查包裝與溫度，有問題請盡快聯繫客服並保留照片。</p><p><a class="pill ghost" href="#page/contact">聯係方式</a></p>`
 }[slug];
 $('#app').innerHTML=`<div class="wrap">${crumbs([[t]])}<section class="section page"><div class="ybar">${esc(t)}<small class="right">示意內容</small></div>${body}<p class="fine">示意文字，正式內容由旺群提供。</p></section><nav class="pagenav">${Object.entries(PAGES).map(([s,n])=>`<a class="chip ${s===slug?'on':''}" href="#page/${s}">${n}</a>`).join('')}</nav></div>`;
}

/* 搜尋結果頁 */
function searchPage(){
 const q=S.q;document.title=`搜尋「${q}」｜旺群購物（示意）`;
 if(!q){$('#app').innerHTML=`<div class="wrap"><section class="section"><div class="ybar">${fa('f002')} 搜尋</div><div class="reason"><p>打商品名稱、俗稱、英文，或一句需求都可以。</p></div>${quick()}</section></div>`;return;}
 const r=find(q),wantAI=Q.isSentence(q)||!r.keys.length;
 const tops={};for(const k of r.keys)for(const c of new Set(G[k].cats.map(c=>c.split('/')[0])))if(CN[c])tops[c]=(tops[c]||0)+1;
 const ks=S.sCat?r.keys.filter(k=>G[k].cats.some(c=>c.split('/')[0]===S.sCat)):r.keys,shown=Math.min(ks.length,S.sShow),sp=ks.filter(k=>G[k].special).length;
 $('#app').innerHTML=`<div class="wrap"><section class="section"><div class="ybar">${fa('f002')} 搜尋「${esc(q)}」<small class="right">${r.keys.length} 款</small></div>
 ${wantAI?`<div id="aisearch">${aiSearchHTML()}</div>`:''}
 ${r.keys.length?`${wantAI?`<h3 class="sub">關鍵字結果</h3>`:''}<div class="reason"><p>${r.alias?`「${esc(q)}」在旺群叫「${esc(r.label)}」。`:''}${sp?`有 ${sp} 款正在特價，排在前面。`:'這幾款這波沒有特價。'}</p>${!wantAI&&AI.on!==false?`<button class="linkbtn" data-say="${esc(q)}，推薦哪幾款？">${fa('f0eb')} 不知道選哪個？問小幫手</button>`:''}</div>
 ${Object.keys(tops).length>1?`<div class="chips"><button class="chip ${S.sCat?'':'on'}" data-scat="">全部 <small>${r.keys.length}</small></button>${Object.entries(tops).sort((a,b)=>b[1]-a[1]).map(([c,n])=>`<button class="chip ${S.sCat===c?'on':''}" data-scat="${c}">${esc(CN[c])} <small>${n}</small></button>`).join('')}</div>`:''}
 ${grid(ks.slice(0,shown))}${more(ks.length,shown,'data-smore')}`:wantAI?'':`<div class="reason"><p>沒有找到「${esc(q)}」。換個說法試試，或問小幫手。</p></div>${quick()}`}
 <p class="fine">搜尋旺群官網 ${N} 款商品（${UPDATED}）。俗稱、簡體字、英文都會對到旺群的品名。</p></section></div>`;
 if(wantAI)aiSearch(q);
}
function share(){
 const p=SP.build('hotpot',5000,G);document.title='團購群特價卡｜旺群購物（示意）';
 $('#app').innerHTML=`<div class="wrap share"><div class="phone"><div class="t">旺群團購群（示意）</div><div class="msg">小編：這波特價可以湊一鍋火鍋！</div><div class="bub"><div class="y">特價火鍋一組</div><div class="im">${p.filter(Boolean).map(k=>`<img src="${G[k].img}" alt="${esc(short(k))}">`).join('')}</div><div class="p">${p.filter(Boolean).map(short).join('＋')}<br><span class="price">${W.money(SP.total(p,G))}</span><br><small>北岸／西區／東區週四出貨，週三前付款</small><button class="pill" id="from-group">打開這一組</button></div></div></div><div><h2>群裡看到特價，點進來就配好了。</h2><p>不用再回網站一款一款找。肉片、丸子都能換，不要的可以拿掉。</p><p class="fine">圖文卡由旺群小編審核後手動分享；這裡沒有向任何群組發送訊息。</p></div></div>`;
}
function insights(){
 const n=e=>events.filter(x=>x.event===e).length;document.title='事件紀錄｜旺群購物（示意）';
 $('#app').innerHTML=`<div class="wrap"><section class="section insights"><div class="ybar">事件紀錄<small class="right">只存在這個瀏覽器</small></div><table><tr><th>事件</th><th>什麼時候記錄</th><th>看什麼</th><th>本機次數</th></tr>${DEF.map(([e,w,m])=>`<tr><td>${e}</td><td>${w}</td><td>${m}</td><td>${e==='purchase'?'待串接':n(e)}</td></tr>`).join('')}</table><p><button class="linkbtn" id="export">匯出紀錄</button> <button class="linkbtn" id="wipe">清除紀錄</button></p></section></div>`;
}
function render(){
 const {r,arg}=parse();menu(false);
 if(r==='home')document.title='旺群購物｜智能導購（示意）';
 ({home,search:()=>{if(arg&&arg!==S.q){S.q=arg;S.sShow=40;S.sCat='';}searchPage();},cart:cartPage,share,insights,checkout,account,orders:ordersPage,done:()=>donePage(arg),cat:()=>catPage(arg),p:()=>productPage(arg),page:()=>staticPage(arg)})[r]();
 if(r==='search')$('.msearch').hidden=false;refresh();
}
function save(){try{localStorage.setItem(PK,JSON.stringify({consent:true,persona:who,updated_at:new Date().toISOString()}));track('preference_save',{persona_id:who,storage_scope:'this_browser_example'});}catch{remember=false;}}
function add(k,n=1){cart[k]=Math.min(99,(cart[k]||0)+n);saveCart();}

/* 互動 */
document.addEventListener('click',e=>{
 if(!e.target.closest('.search'))$$('[data-suggest]').forEach(x=>x.innerHTML='');
 const m=$('#catmenu');if(m&&!m.hidden&&!e.target.closest('#catmenu')&&!e.target.closest('[data-cat]'))menu(false);
 if(e.target.closest('#catmenu a'))menu(false);
 const pl=e.target.closest('[data-p]');if(pl&&!e.target.closest('button')){location.hash='p/'+pl.dataset.p;return;}
 const b=e.target.closest('button,a');if(!b)return;const d=b.dataset;
 if(d.inc){add(d.inc);if(b.closest('#personal'))track('recommendation_click',{persona_id:who,item_id:d.inc});track('add_to_cart',{items:[{item_id:G[d.inc].id||d.inc,quantity:1,unit_price_cents:G[d.inc].price}],value_cents:G[d.inc].price,currency:'NZD',on_special:!!G[d.inc].special,page:route()});route()==='cart'?render():refresh();if(cart[d.inc]===1)toast(`已加入購物車：${short(d.inc)}`);}
 else if(d.dec){if(cart[d.dec]){if(!--cart[d.dec])delete cart[d.dec];saveCart();route()==='cart'?render():refresh();}}
 else if(d.go==='guide'){e.preventDefault();toGuide();}
 else if(d.go)location.hash=d.go;
 else if(d.say!==undefined)say(d.say);
 else if(d.ex){S.ask.text=d.ex;const i=$('#ask-text');if(i)i.value=d.ex;submitGuide();}
 else if(d.follow){guideAI(d.follow,'followup');}
 else if(d.share)shareSet(d.share);
 else if(d.shch){SH.ch=d.shch;shareBox();}
 else if(d.shcopy)shareCopy(d.shcopy);
 else if(d.cam!==undefined)camBox();
 else if(d.camgo!==undefined)camGo();
 else if(d.camclose!==undefined){$('#cambox').close();adImgs=[];}
 else if(d.adrm){adImgs.splice(+d.adrm,1);adMsg='';adPaint();}
 else if(d.shclose!==undefined)$('#sharebox').close();
 else if(d.toguide){S.ask.text=d.toguide;guideAI(d.toguide,'search');}
 else if(d.pair){const t=`我想買「${short(d.pair)}」，幫我搭配一餐`;S.ask.text=t;track('intent_submit',{entry:'product',engine:'ai'});guideAI(t,'product');}
 else if(d.pairCat){const t=`${d.pairCat}裡面，最推薦哪幾款？`;S.q=t;say(t);}
 else if(d.buy){if(!cart[d.buy]){add(d.buy);track('add_to_cart',{items:[{item_id:G[d.buy].id||d.buy,quantity:1,unit_price_cents:G[d.buy].price}],value_cents:G[d.buy].price,currency:'NZD',entry:'buy_now'});}location.hash='checkout';}
 else if(d.use){track('special_filter',{use:d.use});S.tab=d.use;redo();focusOn(`[data-use="${d.use}"]`);}
 else if(d.ready){S.aiNote='';S.ask={...S.ask,use:d.ready,budget:+d.budget,people:0};syncText();syncSelects();track('intent_submit',{use:d.ready,budget_cents:+d.budget||null,avoid:S.ask.avoid||null,entry:'ready_set',understood:true});go('ready_set');}
 else if(d.useonly){S.aiNote='';S.ask.use=d.useonly;syncText();syncSelects();askNow('suggestion');}
 else if(d.rebudget){S.aiNote='';S.ask.budget=+d.rebudget;syncText();syncSelects();askNow('suggestion');}
 else if(d.noavoid!==undefined){S.aiNote='';S.ask.avoid='';syncText();syncSelects();askNow('suggestion');}
 else if(d.totab){S.tab=d.totab;track('special_filter',{use:d.totab});redo();$('#sale').scrollIntoView();}
 else if(d.another!==undefined){const s=S.set;let q=SP.another(s.use,s.budget,G,s.avoid,s.picks,s.seen);if(!q){s.seen=[s.picks];q=SP.another(s.use,s.budget,G,s.avoid,s.picks,s.seen);}if(q){s.picks=q;s.seen.push(q);s.open=-1;change('another');focusOn('[data-another]');}}
 else if(d.open){const i=+d.open;S.set.open=S.set.open===i?-1:i;redoOut();focusOn(`[data-open="${i}"]`);showTray();}
 else if(d.to){const i=+d.slot;S.set.picks=S.set.picks.map((x,j)=>j===i?d.to:x);S.set.open=-1;change('swap',i);focusOn(`[data-open="${i}"]`);}
 else if(d.drop){const i=+d.drop;S.set.picks=S.set.picks.map((x,j)=>j===i?null:x);S.set.open=-1;change('remove',i);focusOn(`[data-add="${i}"]`);}
 else if(d.add){const i=+d.add,s=S.set;if(d.need){s.budget=S.ask.budget=+d.need;syncText();syncSelects();}const t=setTotal(),id=SP.options(s.use,i,s.avoid,G).find(x=>!s.picks.includes(x)&&(!s.budget||t+G[x].price<=s.budget));if(id){s.picks=s.picks.map((x,j)=>j===i?id:x);s.open=-1;change('add',i);focusOn(`[data-drop="${i}"]`);}}
 else if(d.addset!==undefined){const it=picksOn();it.forEach(k=>add(k));S.set.added=true;track('add_to_cart',{items:it.map(k=>({item_id:G[k].id||k,quantity:1,unit_price_cents:G[k].price})),value_cents:setTotal(),currency:'NZD',on_special:true,set_id:S.set.use,engine:'rules'});redoOut();focusOn('.tot [data-go]');toast(`已加入 ${it.length} 樣`);}
 else if(d.aiopen){const i=+d.aiopen;S.ai.open=S.ai.open===i?-1:i;redoOut();focusOn(`[data-aiopen="${i}"]`);showTray();}
 else if(d.aito){const i=+d.slot,it=S.ai.items[i],old=it.key;it.alternates=[old,...it.alternates.filter(k=>k!==d.aito)];it.key=d.aito;it.reason='你換的這款。';S.ai.open=-1;aiChange('swap');focusOn(`[data-aiopen="${i}"]`);}
 else if(d.aioff){S.ai.items[+d.aioff].on=false;S.ai.open=-1;aiChange('remove');}
 else if(d.aion){S.ai.items[+d.aion].on=true;aiChange('add');}
 else if(d.aiadd!==undefined){const it=S.ai.ad?aiOn().filter(i=>!cart[i.key]):aiOn();it.forEach(i=>add(i.key,i.qty));S.ai.added=true;track('add_to_cart',{items:it.map(i=>({item_id:G[i.key].id||i.key,quantity:i.qty,unit_price_cents:G[i.key].price})),value_cents:it.reduce((n,i)=>n+G[i.key].price*i.qty,0),currency:'NZD',set_id:'ai',engine:'ai'});redoOut();focusOn('.tot [data-go]');toast(`已加入 ${it.length} 樣`);}
 else if(d.help!==undefined){if(route()!=='home')location.hash='home';setTimeout(()=>{const s=$('#ask-use');if(s){$('#sale').scrollIntoView({block:'start'});s.focus({preventScroll:true});}},60);}
 else if(d.who){who=d.who;if(remember)save();redoPersonal();}
 else if(b.id==='forget'){remember=false;who='c';try{localStorage.removeItem(PK);}catch{}track('preference_clear',{storage_scope:'this_browser_example'});redoPersonal();toast('已清除');}
 else if(b.id==='from-group'){track('campaign_open',{campaign_id:'hotpot_special',origin:'share_preview'});S.aiNote='';S.ask={text:'',use:'hotpot',budget:5000,avoid:'',people:0};syncText();go('group');}
 else if(d.cmore!==undefined){S.cShow+=40;render();}
 else if(d.smore!==undefined){S.sShow+=40;render();}
 else if(d.scat!==undefined){S.sCat=d.scat;S.sShow=40;render();}
 else if(d.csaleoff!==undefined){S.cSale=false;render();}
 else if(d.clearcart!==undefined){for(const k in cart)delete cart[k];saveCart();render();toast('購物車已清空');}
 else if(d.clearorders!==undefined){orders=[];try{localStorage.removeItem(OK);}catch{}render();}
 else if(d.reorder){const o=orders.find(x=>x.no===d.reorder);if(o){o.items.filter(i=>G[i.key]).forEach(i=>add(i.key,i.qty));toast('已把這筆訂單的商品加回購物車');location.hash='cart';}}
 else if(d.topersonal!==undefined){e.preventDefault();location.hash='home';setTimeout(()=>{const p=$('#personal');if(p)p.scrollIntoView();},90);}
 else if(d.dot){showSlide(+d.dot);}
 else if(d.step){showSlide(S.slide+ +d.step);}
 else if(d.msearch!==undefined){const m=$('.msearch');m.hidden=!m.hidden;if(!m.hidden)$('#mq').focus();}
 else if(d.cat!==undefined){menu();}
 else if(d.closecat!==undefined){menu(false);}
 else if(d.en!==undefined){toast('示意版先做中文介面。小幫手已經聽得懂英文，例如：spicy instant noodles under $20');}
 else if(b.getAttribute('href')==='#guide'){e.preventDefault();menu(false);toGuide();}
 else if(b.getAttribute('href')==='#sale'){e.preventDefault();if(route()!=='home')location.hash='home';setTimeout(()=>{const s=$('#sale');if(s)s.scrollIntoView();},90);}
 else if(b.getAttribute('href')&&b.getAttribute('href').startsWith('#search/')){e.preventDefault();say(decodeURIComponent(b.getAttribute('href').slice(8)));}
 else if(b.id==='export'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(events,null,1)],{type:'application/json'}));a.download='wonchun-demo-events.json';a.click();}
 else if(b.id==='wipe'){events=[];try{localStorage.removeItem(EK);}catch{}render();}
});
document.addEventListener('paste',e=>{
 const box=e.target.closest?.('[data-search]'),open=$('#cambox')?.open,f=[...(e.clipboardData?.files||[])].filter(x=>x.type.startsWith('image/'));
 if(f.length&&(box||open)){e.preventDefault();if(!open)camBox();addAds(f);return;}
 const t=e.clipboardData?.getData('text/plain')||'';
 if(box&&/\n/.test(t.trim())){e.preventDefault();const i=e.target;i.setRangeText(t.trim().split(/\s*\n+\s*/).join('、'),i.selectionStart,i.selectionEnd,'end');i.dispatchEvent(new Event('input',{bubbles:true}));}
});
document.addEventListener('dragover',e=>{if(e.target.closest?.('#cambox'))e.preventDefault();});
document.addEventListener('drop',e=>{if(e.target.closest?.('#cambox')){e.preventDefault();addAds([...e.dataTransfer.files].filter(x=>x.type.startsWith('image/')),true);}});
document.addEventListener('change',e=>{
 if(e.target.matches('[data-camfile]')){const f=[...e.target.files];e.target.value='';addAds(f,true);return;}
 const t=e.target;
 if(t.id==='mark'){document.body.classList.toggle('mark',t.checked);if(t.checked&&!S.ai&&!S.set&&S.out!=='thinking'){const p=SP.build(S.ask.use,S.ask.budget,G,S.ask.avoid),a=p.length?S.ask:{...S.ask,use:'hotpot',budget:5000,avoid:''},q=p.length?p:SP.build('hotpot',5000,G);S.aiNote='';S.out='set';S.set={use:a.use,budget:a.budget,avoid:a.avoid,people:a.people,picks:q,seen:[q],open:-1,added:false};if(route()==='home')redoOut();}}
 else if(t.matches('[data-region]')){S.region=t.value;track('fulfilment_select',{region:S.region,fulfilment_type:S.region==='pickup'?'pickup':'delivery'});if(['cart','p','account'].includes(route()))render();else if((S.out==='set'||S.out==='ai')&&route()==='home')redoOut();else refresh();}
 else if(['ask-use','ask-budget','ask-avoid'].includes(t.id)){const k=t.id.slice(4);S.ask[k]=k==='budget'?+t.value:t.value;syncText();S.aiNote='';if(S.out!=='rest'){track('intent_submit',{use:S.ask.use,budget_cents:S.ask.budget||null,avoid:S.ask.avoid||null,entry:'select',understood:true,engine:'rules'});go('select');}}
 else if(t.id==='remember'){remember=t.checked;if(remember){save();toast('已記住，只存在這個瀏覽器');}else{try{localStorage.removeItem(PK);}catch{}track('preference_clear',{storage_scope:'this_browser_example'});}}
 else if(t.matches('[data-csort]')){S.cSort=t.value;render();}
 else if(t.matches('[data-csale]')){S.cSale=t.checked;S.cShow=40;render();}
 else if(t.name==='method'){S.method=t.value;S.region=t.value==='pickup'?'pickup':S.region==='pickup'?'north':S.region;refresh();}
 else if(t.name==='pay')S.pay=t.value;
});
document.addEventListener('input',e=>{if(e.target.closest('[data-search]'))suggest(e.target);else if(e.target.id==='ask-text'){if(!Q.isSentence(e.target.value))fromText(e.target.value);else S.ask.text=e.target.value;}});
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target;
 if(f.matches('[data-search]'))say(f.querySelector('input').value);
 else if(f.matches('[data-guide]')){S.ask.text=$('#ask-text').value;submitGuide();}
 else if(f.matches('[data-followf]')){const v=f.querySelector('input').value.trim();if(v)guideAI(v,'followup');}
 else if(f.matches('[data-checkout]'))submitOrder(f);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$$('[data-suggest]').forEach(x=>x.innerHTML='');menu(false);}});
function toGuide(){if(route()!=='home')location.hash='home';setTimeout(()=>{const g=$('#guide');if(!g)return;scrollTo(0,g.getBoundingClientRect().top+scrollY-12);$('#ask-text').focus({preventScroll:true});},90);}
window.addEventListener('hashchange',()=>{
 const {r,arg}=parse();
 if(r==='cart')track('cart_view',{value_cents:sum(),item_count:count()});
 if(r==='cat'){S.cShow=40;track('category_view',{category:arg,result_count:COUNT[arg]});}
 if(r==='p')track('product_view',{item_id:G[arg].id||arg,on_special:!!G[arg].special,price_cents:G[arg].price});
 if(r==='checkout')track('checkout_start',{value_cents:sum(),item_count:count()});
 render();scrollTo(0,0);
});
/* 海報輪播：滑鼠停在上面時暫停；設定減少動態時不自動換 */
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)timer=setInterval(()=>{const s=$('[data-slider]');if(s&&!s.matches(':hover')&&!document.hidden)showSlide(S.slide+1);},5000);

top();render();
if(qs.get('mark')==='1'){$('#mark').checked=true;document.body.classList.add('mark');S.ask.avoid='';go('ready_set');}
if(SP.use(qs.get('set'))){track('campaign_open',{campaign_id:qs.get('set')+'_special',origin:source});S.ask={text:'',use:qs.get('set'),budget:5000,avoid:'',people:0};syncText();go('group');}
/* 分享連結：?s=編號.數量_編號&b=預算&source=wechat。編號只認目錄裡有的 */
if(qs.get('s')){
 const got=new Set(),it=qs.get('s').split('_').slice(0,20).map(x=>{const [id,q]=x.split('.');return {key:BYID[id],qty:Math.max(1,Math.min(10,parseInt(q,10)||1))};}).filter(i=>i.key&&G[i.key]&&!got.has(i.key)&&got.add(i.key));
 if(it.length){
  openSet(it,{title:`分享給你的一組，${it.length} 樣`,reply:'可以換一款、移除，或整組加入購物車。也可以在下面跟小幫手說想怎麼調整。',budget:Math.max(0,Math.min(100000,parseInt(qs.get('b'),10)||0)),by:'這一組來自分享連結'});
  track('campaign_open',{campaign_id:'shared_set',origin:source,item_count:it.length});showOut(true);
 }
}
})();
