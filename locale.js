(function(root){
 const fold=s=>String(s??"").toLocaleLowerCase("vi").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").trim().replace(/\s+/g," ");
 const collator=new Intl.Collator("vi",{sensitivity:"base",numeric:true});
 const byGivenName=(a,b)=>{const x=String(a??"").trim().split(/\s+/),y=String(b??"").trim().split(/\s+/);return collator.compare(x.at(-1),y.at(-1))||collator.compare(x.slice(0,-1).reverse().join(" "),y.slice(0,-1).reverse().join(" "))||collator.compare(a,b);};
 const matches=(text,query)=>fold(query).split(" ").every(t=>fold(text).includes(t));
 const api={fold,byGivenName,matches};
 if(typeof module!=="undefined")module.exports=api;else root.AP_LOCALE=api;
})(typeof window==="undefined"?globalThis:window);
