(function(root){
 'use strict';
 const base='https://wonchunltd.co.nz/store/wonchun/';
 const assets='assets/';
 const products={
  pork:{id:'RYH001',name:'豬肉韭菜水餃',price:1049,pack:'一盒約 25–30 粒',kind:'冷凍',image:assets+'dbf94bf8346a79d2b9c8846a97eb1607.jpg',url:base+'product-details/2561/83/0/0'},
  chicken:{id:'RYH010',name:'雞肉玉米水餃',price:1049,pack:'一盒約 25–30 粒',kind:'冷凍',image:assets+'1b4b52213d50f837b5dc5a889b8e020a.jpg',url:base+'product-details/3077/83/0/0'},
  cabbage:{id:'2563',name:'豬肉白菜水餃',price:1049,pack:'一盒約 25–30 粒',kind:'冷凍',image:assets+'a5ea69341b52f72c4b9fc4c1539e9baa.jpg',url:base+'product-details/2563'},
  shrimp:{id:'2562',name:'豬肉韭菜蝦仁水餃',price:1049,pack:'一盒約 25–30 粒',kind:'冷凍',image:assets+'d6f74b460f242b6e27bd8d96c1aa9411.jpg',url:base+'product-details/2562'},
  mushroom:{id:'2564',name:'雞肉蘑菇白菜水餃',price:1049,pack:'一盒約 25–30 粒',kind:'冷凍',image:assets+'d2c64614037c94243ff448b57149b0b4.jpg',url:base+'product-details/2564'},
  soy:{id:'5462',name:'光泉鮮豆漿',price:199,pack:'200ml／份',kind:'常溫',image:assets+'2fc3748d197c4a188774db08554c8aed.jpg',url:base+'product-details/5462/69/75/0'},
  beans:{id:'REC423',name:'冷凍毛豆仁',price:499,pack:'454g／包',kind:'冷凍',image:assets+'7fb00482147eee641be460f630e1c3b2.jpg',url:base+'product-details/3634/83/0/0'},
  oil:{id:'1570',name:'金蘭油膏原味',price:749,pack:'590ml／瓶',kind:'常溫',image:assets+'d473c3939ad0bafad63c08a6bfcf1487.JPG',url:base+'product-details/1570/76/0/0'}
 };
 const money=c=>'NZ$'+(c/100).toFixed(2);
 function selection(s){return [s.flavor||'pork',...(s.soy?['soy']:[]),...(s.beans?['beans']:[]),...(s.oil?['oil']:[])].map(k=>({...products[k],key:k,quantity:k==='soy'?Number(s.people):1}));}
 function total(s){return selection(s).reduce((n,p)=>n+p.price*p.quantity,0);}
 function interpret(value){const q=value.toLowerCase();return {intent:/餃|饺|dumpling|jiaozi|晚餐|兩個|两个人|有醬|有酱/.test(q)?'dumplings':'unknown',people:/一人|1人|一個人|一个人/.test(q)?1:2,hasSauce:/有醬|有酱|不用醬|不要醬|already.*sauce/.test(q),flavor:/雞|鸡|chicken/.test(q)?'chicken':'pork'};}
 function search(value){const q=value.trim().toLowerCase();if(/餃|饺|dumpling|jiaozi/.test(q))return {term:'dumplings',label:'水餃',keys:['pork','chicken','cabbage','shrimp','mushroom']};if(/豆漿|豆浆|soy/.test(q))return {term:'soy',label:'豆漿',keys:['soy']};if(/毛豆|edamame/.test(q))return {term:'edamame',label:'毛豆',keys:['beans']};if(/油膏|醬|酱|sauce/.test(q))return {term:'sauce',label:'沾醬',keys:['oil']};return {term:'unmapped',label:'',keys:[]};}
 function delivery(region){if(region==='pickup')return {title:'East Tamaki 門市自取',date:'選定取貨日後，由旺群確認',cutoff:'營業時間與可取貨日以門市回覆為準',detail:'Unit 3, 8 Laidlaw Way, East Tamaki'};if(region==='central')return {title:'奧克蘭中區／CBD',date:'每週五出貨',cutoff:'請於週四前完成付款',detail:'出貨日不等於保證送達時間，遇假日依旺群公告。'};if(region==='other')return {title:'其他地區',date:'請客服確認可用配送方式',cutoff:'冷凍與常溫配送條件需先確認',detail:'運費、出貨日與可配送商品以旺群確認為準。'};return {title:'北岸／西區／東區',date:'每週四出貨',cutoff:'請於週三前完成付款',detail:'出貨日不等於保證送達時間，遇假日依旺群公告。'};}
 const api={products,money,selection,total,interpret,search,delivery};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WonChun=api;
})(typeof window==='undefined'?globalThis:window);
