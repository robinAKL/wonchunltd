/* 全站商品搜尋：俗稱、簡體、英文都找得到。純本地，不連網。
   WonChunSearch.search(items, q) → [{key, score, hit}]，items 為 [{key,name,special,catNames}] */
(function(root){
'use strict';
// 每組第一個詞是旺群品名裡的寫法，後面是顧客可能打的說法。
const GROUPS=[
 ['水餃','餃子','饺子','水饺','餃','饺','dumpling','dumplings','jiaozi','gyoza'],
 ['泡麵','泡面','方便麵','方便面','速食麵','杯麵','碗麵','instant noodle','instant noodles','ramen','cup noodle'],
 ['乾拌麵','干拌面','拌麵','拌面','dry noodle'],
 ['麵','面','麵條','面条','noodle','noodles'],
 ['米粉','vermicelli','rice noodle'],
 ['冬粉','粉絲','粉丝','glass noodle'],
 ['粄條','粿條','河粉','flat noodle'],
 ['麵線','面线','misua'],
 ['豆漿','豆浆','豆奶','soy milk','soymilk'],
 ['奶茶','milk tea'],
 ['茶','tea','茶葉','茶包'],
 ['珍珠','粉圓','波霸','boba','bubble tea','tapioca'],
 ['咖啡','coffee'],
 ['鮮奶','牛奶','鲜奶','鮮乳','milk'],
 ['飲','飲料','饮料','飲品','drink','drinks','beverage','juice','果汁','汽水'],
 ['餅乾','饼干','cookie','cookies','biscuit','cracker'],
 ['洋芋片','薯片','chips','crisps'],
 ['零食','零嘴','snack','snacks','點心','点心'],
 ['糖','糖果','candy','sweets'],
 ['牛軋糖','牛轧糖','nougat'],
 ['鳳梨酥','凤梨酥','pineapple cake'],
 ['蛋捲','蛋卷','egg roll'],
 ['果凍','果冻','jelly','布丁','pudding'],
 ['辣','spicy','麻辣','辣味','辣椒','hot chili','chili'],
 ['素','vegan','vegetarian','素食','全素','蛋奶素','奶蛋素','植物'],
 ['豬','猪','pork','豬肉','猪肉'],
 ['雞','鸡','chicken','雞肉','鸡肉'],
 ['牛','beef','牛肉'],
 ['羊','lamb','mutton','羊肉'],
 ['鴨','鸭','duck'],
 ['魚','鱼','fish'],
 ['蝦','虾','shrimp','prawn'],
 ['魷','鱿','squid'],
 ['丸','丸子','貢丸','贡丸','魚丸','鱼丸','fish ball','meatball'],
 ['火鍋','火锅','hotpot','hot pot','鍋底','锅底','涮'],
 ['醬油','酱油','soy sauce','豉油'],
 ['醬','酱','sauce','醬料','沾醬'],
 ['醋','vinegar'],
 ['油','oil','麻油','香油'],
 ['米','rice','白米'],
 ['豆腐','tofu'],
 ['豆干','豆乾','dried tofu'],
 ['香腸','香肠','sausage','臘腸','腊肠'],
 ['包子','bun','baozi'],
 ['饅頭','馒头','mantou','steamed bun'],
 ['粽','zongzi','肉粽'],
 ['湯圓','汤圆','tangyuan','元宵'],
 ['肉鬆','肉松','肉酥','pork floss','floss'],
 ['滷','卤','滷味','braised'],
 ['調味','调味','seasoning','香料','spice'],
 ['鹽','盐','salt'],
 ['糖漿','syrup'],
 ['酒','料酒','米酒','wine','cooking wine'],
 ['蛋','egg','eggs'],
 ['菜','蔬菜','vegetable','vegetables','青菜'],
 ['水果','fruit','果乾','果干'],
 ['冷凍','冷冻','frozen'],
 ['預購','预购','pre-order','preorder'],
 ['臨期','临期','即期','clearance','bbd'],
 ['禮盒','礼盒','送禮','送礼','gift','伴手禮','伴手礼'],
 ['早餐','breakfast','吐司','toast','麥片','麦片','cereal'],
 ['蛋糕','cake','甜點','甜点','dessert'],
 ['麻糬','麻薯','mochi'],
 ['花生','peanut'],
 ['芝麻','sesame'],
 ['紅豆','红豆','red bean'],
 ['綠豆','绿豆','mung bean'],
 ['芋','芋頭','芋头','taro'],
 ['烏龍','乌龙','oolong'],
 ['日本','japan','japanese'],
 ['清真','halal'],
 ['洗','清潔','清洁','detergent','cleaning','洗衣','洗碗'],
];
// 常見簡體字 → 繁體（只處理單字，夠用就好）
const S2T={'面':'麵','鸡':'雞','猪':'豬','饺':'餃','汤':'湯','鱼':'魚','虾':'蝦','酱':'醬','浆':'漿','鲜':'鮮','冻':'凍','点':'點','饼':'餅','卤':'滷','鸭':'鴨','头':'頭','条':'條','凤':'鳳','礼':'禮','馒':'饅','葱':'蔥','姜':'薑','盐':'鹽','咸':'鹹','热':'熱','东':'東','买':'買','价':'價','团':'團','锅':'鍋','枣':'棗','红':'紅','绿':'綠','乌':'烏','龙':'龍','鲁':'魯','湾':'灣','尔':'爾','干':'乾','肠':'腸','腊':'臘','鱿':'魷','贡':'貢','软':'軟','奶':'奶','味':'味','麦':'麥','豆':'豆','芋':'芋','糕':'糕','粮':'糧','杂':'雜','发':'發','饭':'飯','炖':'燉','烧':'燒','烤':'烤','冰':'冰','须':'須','药':'藥','养':'養','壶':'壺','叶':'葉','罐':'罐','种':'種','选':'選','爱':'愛','欢':'歡','妈':'媽','节':'節','岁':'歲','贝':'貝','玛':'瑪','丽':'麗','韩':'韓','国':'國'};
const t2=s=>s.replace(/[\u4e00-\u9fff]/g,c=>S2T[c]||c);
const norm=s=>t2(String(s||'').toLowerCase().normalize('NFKC')).replace(/[\s【】\[\]()（）「」,，。.、/／|｜:：;；!！?？~～'"’]+/g,' ').trim();
const IDX=[];for(const g of GROUPS){const terms=[...new Set(g.map(norm))];for(const a of terms)IDX.push([a,terms]);}
IDX.sort((a,b)=>b[0].length-a[0].length);
// 「我想要」「有沒有」這類不是商品的字
const STOP=/(我想|想要|想買|想吃|有沒有|有没有|請問|请问|推薦|推荐|一些|一點|一下|的|嗎|吗|呢|吧|要|買|买|找|i want|looking for|do you have|some|any|please)/g;

function groups(q){
 let s=norm(q).replace(STOP,' ');const out=[];
 for(const [a,terms] of IDX){if(a.length<1)continue;const i=s.indexOf(a);if(i<0)continue;
  // 英文要整字比對，避免 tea 命中 steak
  if(/^[a-z]/.test(a)&&!new RegExp('(^|[^a-z])'+a.replace(/[.*+?^${}()|[\]\\-]/g,'\\$&')+'([^a-z]|$)').test(s))continue;
  out.push({raw:a,terms});s=s.slice(0,i)+' '+s.slice(i+a.length);}
 for(const w of s.split(' ').filter(w=>w.length>=1)){if(/^\d+$/.test(w))continue;if(/^[\u4e00-\u9fff]$/.test(w)&&out.length)continue;out.push({raw:w,terms:[w]});}
 return out;
}
function search(items,q,opt={}){
 const gs=groups(q),full=norm(q);if(!gs.length)return [];
 const res=[];
 for(const it of items){
  const name=norm(it.name),cat=norm(it.catNames||'');let score=0,hits=0;
  if(full.length>1&&name.includes(full))score+=30;
  for(const g of gs){let best=0,pos=99;for(const t of g.terms){const i=name.indexOf(t);if(i>=0){best=Math.max(best,t===g.raw?12:9);pos=Math.min(pos,i);}else if(cat.includes(t))best=Math.max(best,5);}if(best){hits++;score+=best+(pos<99?Math.max(0,6-Math.floor(pos/3)):0);}}
  if(!hits)continue;
  if(hits<gs.length)score-=8*(gs.length-hits);
  if(score<=0)continue;
  if(it.special)score+=3;
  res.push({key:it.key,score,hit:hits===gs.length});
 }
 res.sort((a,b)=>b.score-a.score||(a.key<b.key?-1:1));
 const strict=res.filter(r=>r.hit);
 return (strict.length?strict:res).slice(0,opt.limit||200);
}
// 打的是一句話（有需求、預算、人數），交給 AI 比較好
function isSentence(q){const s=String(q||'').trim();return s.length>=8||/[，,。]|預算|预算|元內|元内|塊|块|人份|幾個人|几个人|想煮|想做|準備|准备|適合|适合|推薦|推荐|怎麼|怎么|what|which|recommend|for \d|budget/i.test(s);}
const api={search,groups,norm,isSentence,t2};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WonChunSearch=api;
})(typeof window==='undefined'?globalThis:window);
