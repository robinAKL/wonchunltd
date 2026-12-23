const assert=require('assert'),fs=require('fs');
const S=(f=>{const m={exports:{}};new Function('module','window',fs.readFileSync(__dirname+'/../public/'+f,'utf8'))(m,{});return m.exports;})('specials.js');
const window={};new Function('window',fs.readFileSync(__dirname+'/../public/data.js','utf8'))(window);
const list=window.WonChunData.specials,items=Object.fromEntries(list.map(p=>[p.id,p]));
let n=0;const t=(a,b,m)=>{assert.deepStrictEqual(a,b,m);n++;};
t(list.length,53,'53 款特價');
t(list.filter(p=>S.saved(p)).map(p=>[p.id,S.saved(p)]).sort(),[['4981',100],['5505',1800],['884',300]],'只有 3 款有原價');
const tagged=new Set(S.USES.flatMap(u=>u.ids));
t(list.filter(p=>!tagged.has(p.id)).map(p=>p.id),[],'每款都有用途');
t([...tagged].filter(i=>!items[i]),[],'用途裡沒有不存在的商品');
for(const u of S.USES.filter(u=>u.slots))for(const s of u.slots)for(const i of s.ids){
 assert(items[i],u.key+i);assert(!S.flags(items[i].name).includes('預購'),'預購品不進組合');n++;}
t(S.total(S.build('hotpot',0,items),items),4997,'火鍋 17.99+17.99+13.99');
for(const u of S.USES.filter(u=>u.slots))for(const b of [3000,5000,8000,12000]){
 const p=S.build(u.key,b,items);assert(S.total(p,items)<=b,u.key+b+' '+S.total(p,items));
 assert.strictEqual(new Set(p.filter(Boolean)).size,p.filter(Boolean).length,'不重複');n++;}
t(S.build('hotpot',8000,items).filter(Boolean).length,4,'80 元可多一盤肉');
// 預算不夠就不配，不超支、不拆成半組
t(S.build('hotpot',1000,items),[],'10 元配不出火鍋');t(S.build('hotpot',3000,items),[],'30 元配不齊火鍋');
t(['hotpot','bbq','noodle','snack','gift'].map(k=>S.minimum(k,items)),[4997,4097,2788,2498,3098],'每種用途最低金額');
for(const u of S.USES.filter(u=>u.slots)){const m=S.minimum(u.key,items);t(S.total(S.build(u.key,m,items),items),m,'剛好夠');t(S.build(u.key,m-1,items),[],'差一分就不配');}
// 換一組：都在預算內、都不重複，換完會停
for(const u of S.USES.filter(u=>u.slots)){let p=S.build(u.key,5000,items),seen=[p],q;while(q=S.another(u.key,5000,items,'',p,seen)){assert(S.total(q,items)<=5000);seen.push(q);p=q;n++;}assert(seen.length>1,u.key);assert.strictEqual(new Set(seen.map(String)).size,seen.length);}
// 不吃什麼
for(const [av,bad] of [['beef',/牛(?!排醬)/],['pork',/豬|香腸|貢丸|排骨|肉羹|烤肉片/],['lamb',/羊/]])for(const u of S.USES.filter(u=>u.slots))for(const c of S.combos(u.key,0,items,av))for(const i of c.filter(Boolean)){assert(!bad.test(items[i].name),av+items[i].name);}
n++;t(S.minimum('bbq',items,'pork'),Infinity,'沒有避開豬肉的烤肉');
t(S.build('noodle',5000,items,'vegan').filter(Boolean).every(i=>/全素/.test(items[i].name)),true,'全素');
// 一句話
const say=(s,o)=>t(S.parse(s),{use:null,budget:0,free:false,avoid:'',people:0,...o},s);
say('火鍋，預算 50',{use:'hotpot',budget:5000});say('想烤肉 八十元以內',{use:'bbq',budget:8000});say('餃子',{});
say('火鍋，預算10',{use:'hotpot',budget:1000});say('想煮火鍋，60 元內，不吃牛',{use:'hotpot',budget:6000,avoid:'beef'});
say('10 個人吃火鍋',{use:'hotpot',people:10});say('兩個人煮麵 一百二',{use:'noodle',budget:12000,people:2});
say('6人烤肉 $100',{use:'bbq',budget:10000,people:6});say('宵夜 25.5 元',{use:'noodle',budget:2550});say('煮面 吃素',{use:'noodle',avoid:'vegan'});say('火锅 五十块',{use:'hotpot',budget:5000});
say('送禮 不限預算',{use:'gift',free:true});
t(S.flags(items['5505'].name),['不計入免運']);
console.log(n+' checks passed: 53 specials, savings, uses, complete sets within budget, minimums, alternatives, avoid rules, sentence parsing, flags.');
