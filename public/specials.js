/* 特價導購的規則：用途分類、配一組、預算、限制標示。不含畫面，可用 node 測試。
   分類與搭配是示意，上架前由旺群審核。商品與價格來自官網特價頁（2026-12-16，53 款）。 */
(function(root){
'use strict';
const USES=[
 {key:'hotpot',name:'火鍋',thumb:'2575',ids:['2575','2574','3899','4465','3900','3901','4509','3902','1507','1506','3564','3095'],note:'鍋底包裝標示 2–3 人',
  slots:[{name:'鍋底',ids:['2575','2574']},{name:'肉片',ids:['3899','4465','3900','3901','4509']},{name:'丸子',ids:['1507','1506','3564']},{name:'再加一盤肉',ids:['3901','4509','3900','4465','3899'],extra:true}]},
 {key:'bbq',name:'烤肉',thumb:'3745',ids:['3745','3744','3743','3902','1502','1503','1504','2521','5266','5458'],note:'肉片、配菜、沾醬各一樣',
  slots:[{name:'烤肉片',ids:['3745','3744','3743','3902']},{name:'配菜',ids:['2521']},{name:'沾醬',ids:['5266','5458']},{name:'再加香腸',ids:['1502','1503','1504'],extra:true}]},
 {key:'noodle',name:'煮麵消夜',thumb:'5293',ids:['5293','5292','5294','2273','884','1507','3096','3095','919','920','921','2650','2656'],note:'雞絲麵一包 4 入',
  slots:[{name:'麵',ids:['5293','5292','5294','2273']},{name:'配料',ids:['1507','3096','3095']},{name:'小菜',ids:['919','920','921']}]},
 {key:'snack',name:'台式小吃',thumb:'2798',ids:['2798','2521','3873','3095','3096','1502','1503','1504','5272'],note:'主菜、點心各一樣',
  slots:[{name:'主菜',ids:['2798','3095','3096']},{name:'點心',ids:['2521','3873']},{name:'再加沾醬',ids:['1613','3220'],extra:true}]},
 {key:'gift',name:'零嘴送禮',thumb:'5505',ids:['5505','3660','2787','2213','2418','5136','5137','2148','2900'],note:'甜的、鹹的各一樣',
  slots:[{name:'甜的',ids:['3660','5137','5136']},{name:'鹹的',ids:['2787','2213','2418']},{name:'再加禮盒',ids:['5505'],extra:true}]},
 {key:'pantry',name:'廚房常備',thumb:'5335',ids:['5335','1613','5458','5266','3220','4524','1567','4981','2650','2656','4995','2289','2290'],note:'',slots:null}
];
/* 官網把限制寫在品名裡，這裡整理成標示 */
function flags(name){
 const f=[];
 if(/預購/.test(name))f.push('預購');
 if(/不計入免運/.test(name))f.push('不計入免運');
 if(/不計入積分/.test(name))f.push('不計入積分');
 return f;
}
/* 只有官網標了原價，才算得出省多少 */
const saved=p=>p.was>p.price?p.was-p.price:0;
const use=k=>USES.find(u=>u.key===k);
const total=(picks,items)=>picks.reduce((n,id)=>n+(id?items[id].price:0),0);
/* 不吃什麼：依品名與品類整理。看不出是哪種肉的（烤肉片、肉燥）算豬肉，寧可少推薦 */
const MEAT={beef:['3899','4465','1506','2418'],pork:['3901','1507','3745','3744','3743','3902','1502','1503','1504','5293','3096','2798','2787','2213'],lamb:['3900']};
const AVOID={beef:'不吃牛',pork:'不吃豬',lamb:'不吃羊',vegan:'只要全素'};
const fits=(id,avoid,items)=>!avoid||(avoid==='vegan'?/全素/.test(items[id].name):!(MEAT[avoid]||[]).includes(id));
const options=(key,i,avoid,items)=>use(key).slots[i].ids.filter(id=>fits(id,avoid,items));
/* 所有配得齊的組合：每格一樣、不重複、不超過預算。沒有可選商品的格子略過，但第一格一定要有，而且至少兩樣 */
function combos(key,budget,items,avoid){
 const s=use(key).slots;let out=[[]];
 s.forEach((x,i)=>{
  const ids=x.extra?[]:options(key,i,avoid,items);
  if(i===0&&!ids.length){out=[];return;}
  out=out.flatMap(c=>ids.length?ids.filter(id=>!c.includes(id)).map(id=>[...c,id]):[[...c,null]]);
 });
 return out.filter(c=>c.filter(Boolean).length>1&&(!budget||total(c,items)<=budget));
}
const minimum=(key,items,avoid)=>Math.min(...combos(key,0,items,avoid).map(c=>total(c,items)));
/* 有餘額才加購 */
function extras(key,p,budget,items,avoid){
 const q=[...p];if(budget)use(key).slots.forEach((x,i)=>{if(!x.extra)return;const id=options(key,i,avoid,items).find(d=>!q.includes(d)&&total(q,items)+items[d].price<=budget);if(id)q[i]=id;});
 return q;
}
/* 配一組：越靠前的商品越優先；配不齊就回空陣列，不硬湊、不超支 */
function build(key,budget,items,avoid){
 const all=combos(key,budget,items,avoid),s=use(key).slots;if(!all.length)return [];
 const rank=c=>c.reduce((n,id,i)=>n+(id?s[i].ids.indexOf(id):0),0);
 return extras(key,all.reduce((a,b)=>rank(b)<rank(a)?b:a),budget,items,avoid);
}
/* 換一組：挑還沒看過、和目前差最多的 */
const sign=p=>p.map(x=>x||'-').join();
function another(key,budget,items,avoid,picks,seen){
 const s=use(key).slots,base=p=>sign(p.map((x,i)=>s[i].extra?null:x));
 const left=combos(key,budget,items,avoid).filter(c=>base(c)!==base(picks)&&!seen.some(x=>base(x)===base(c)));
 if(!left.length)return null;
 const diff=c=>c.filter((x,i)=>!s[i].extra&&x!==picks[i]).length;
 return extras(key,left.reduce((a,b)=>diff(b)>diff(a)?b:a),budget,items,avoid);
}
/* 一句話 → 用途、預算、不吃什麼、人數 */
const WORDS=[['hotpot',/火鍋|火锅|打邊爐|涮|hot ?pot/i],['bbq',/烤肉|燒烤|烧烤|bbq/i],['noodle',/煮麵|煮面|吃麵|吃面|消夜|宵夜|夜宵/],['snack',/小吃|炸物/],['gift',/送禮|送礼|零嘴|零食|伴手禮|伴手礼/]];
const NO=[['vegan',/全素|吃素|素食|vegan/i],['beef',/(不吃|不要|不能吃|避開|别要|沒有)[^，,。]{0,3}牛/],['pork',/(不吃|不要|不能吃|避開|别要|沒有)[^，,。]{0,3}[豬猪]/],['lamb',/(不吃|不要|不能吃|避開|别要|沒有)[^，,。]{0,3}羊/]];
const CN={一:1,二:2,兩:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};
/* 國字數字先換成阿拉伯數字：五十 → 50、一百二 → 120 */
const digits=t=>t.replace(/([一二兩两三四五六七八九])百(?:零?([一二三四五六七八九])(十)?([一二三四五六七八九])?)?/g,(m,h,x,ten,y)=>CN[h]*100+(x?CN[x]*10:0)+(y?CN[y]:0)).replace(/([一二三四五六七八九])?十([一二三四五六七八九])?/g,(m,x,y)=>(x?CN[x]:1)*10+(y?CN[y]:0)).replace(/([一二兩两三四五六七八九])(?=\s*(?:個|个|位)?\s*(?:人|大人))/g,(m,x)=>CN[x]);
function parse(text){
 const t=digits(String(text)),hit=WORDS.find(([,r])=>r.test(t)),no=NO.find(([,r])=>r.test(t)),who=t.match(/(\d{1,2})\s*(?:個|个|位)?\s*(?:大)?人/);
 const rest=t.replace(/\d+\s*(?:個|个|位|人|大人|份|包|盒|樣|样|點|点|號|号|月|歲|岁|g|kg|ml|入)/gi,' ');
 const m=rest.match(/(?:預算|预算|nz\$|\$)\s*[^\d，,。]{0,4}(\d+(?:\.\d{1,2})?)/i)||rest.match(/(\d+(?:\.\d{1,2})?)\s*(?:元|塊|块|刀|紐幣|纽币|nzd|以內|以内|內|内|左右)/i)||rest.match(/(\d{2,4})(?!\d)/);
 const free=/不限(預算|预算)?|沒有預算|没有预算/.test(t);
 return {use:hit?hit[0]:null,budget:m?Math.round(+m[1]*100):0,free,avoid:no?no[0]:'',people:who?+who[1]:0};
}
const api={USES,AVOID,use,flags,saved,total,options,combos,minimum,build,another,parse};
if(typeof module!=='undefined')module.exports=api;
root.WonChunSpecials=api;
})(typeof window!=='undefined'?window:globalThis);
