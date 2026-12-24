"use strict";
const fmt13=n=>Number(n||0).toLocaleString("vi-VN");
window.traffic13=(()=>{
 let day="",token="",last="",chain=Promise.resolve();
 const vietnamDay=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,10);
 function browserId(){
  const d=vietnamDay();
  if(day!==d){
   day=d;token=crypto.randomUUID?.()||"10000000-1000-4000-8000-100000000000".replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
   try{
    const key="12a5.day",old=JSON.parse(localStorage.getItem(key));
    if(old?.day===day&&/^[0-9a-f-]{36}$/.test(old.token))token=old.token;
    else localStorage.setItem(key,JSON.stringify({day,token}));
   }catch{}
  }
  return token;
 }
 function source(){
  try{
   const h=new URL(document.referrer).hostname;
   if(h===location.hostname)return "direct";
   if(/(^|\.)google\./.test(h))return "Google";
   if(/(^|\.)(facebook\.com|fb\.com)$/.test(h))return "Facebook";
   if(/(^|\.)zalo\.(me|vn)$/.test(h))return "Zalo";
   return "other";
  }catch{return "direct"}
 }
 function footer(data){
  for(const el of document.querySelectorAll(".site-footer,.memory-footer")){
   let line=el.querySelector(".counter13");
   if(!data){line?.remove();continue}
   if(!line){line=node("small","counter13");el.append(line)}
   line.textContent=fmt13(data.online)+" đang ghé thăm · "+fmt13(data.total)+" lượt xem";
  }
 }
 function event(kind,album=null){
  if(!db||document.hidden||navigator.globalPrivacyControl||navigator.doNotTrack==="1")return;
  const page=communityKey()||"home";
  const ua=navigator.userAgent;
  const device=/iPad|Tablet/i.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)||(/Android/.test(ua)&&!/Mobile/.test(ua))?"tablet":/Mobile|iPhone|Android/i.test(ua)?"mobile":"desktop";
  chain=chain.then(async()=>{
   const res=await db.rpc("ap13_visit",{p_token:browserId(),p_kind:kind,p_page:page,p_device:device,p_source:source(),p_album:album});
   if(!res.error)footer(res.data);
   else if(kind==="page")last="";
   await new Promise(resolve=>setTimeout(resolve,300));
  }).catch(()=>{last="";footer(null)});
 }
 function route(){
  if(!db||document.hidden||$("publicHome").hidden||navigator.globalPrivacyControl||navigator.doNotTrack==="1")return;
  const key=vietnamDay()+location.pathname+(communityKey()||"home")+location.search.split("&").filter(s=>/^id=/.test(s)).join("");
  if(key!==last){last=key;event("page")}
 }
 const start=()=>{
  new MutationObserver(route).observe($("publicHome"),{attributes:true,attributeFilter:["hidden"]});
  route();
  document.addEventListener("visibilitychange",route);
  setInterval(()=>{if(!document.hidden&&db&&last){if(day!==vietnamDay())route();else event("pulse")}},60000);
 };
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
 return {event,route,footer};
})();

async function renderTraffic13(root,id){
 if(me?.role!=="admin")return;
 const active=()=>current(id)&&me?.role==="admin"&&currentPage==="traffic";
 const shell=node("div","traffic13");root.replaceChildren(shell);
 const top=node("div","tr-head"),body=node("div","tr-body"),status=node("small","muted");
 let busy=false,range="week",data;
 const refresh=button("Làm mới",()=>read());
 const toggle=button("",()=>read(!data.visible));
 toggle.hidden=true;top.append(status,refresh,toggle);shell.append(top,body);
 async function read(value=null){
  if(busy||!active())return;
  busy=true;status.textContent="Đang cập nhật…";
  try{
   const r=await db.rpc("ap13_report",{p_public:value});
   if(!active())return;
   if(r.error||!r.data)throw Error();
   data=r.data;
   toggle.hidden=false;toggle.textContent=data.visible?"Ẩn bộ đếm cuối trang":"Hiện bộ đếm cuối trang";
   toggle.setAttribute("aria-pressed",String(data.visible));
   window.traffic13.footer(data.visible?data:null);
   status.textContent="Giờ Việt Nam · "+new Date().toLocaleTimeString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});
   draw();
  }catch{body.replaceChildren();toggle.hidden=true;status.textContent="Chưa tải được báo cáo. Hãy thử làm mới."}
  finally{busy=false}
 }
 function draw(){
  const d=data.today,month=d.slice(0,7),rows=data.rows||[],accounts=data.accounts||[];
  const count=(kind,prefix)=>rows.reduce((sum,[date,k,,n])=>sum+(k===kind&&date.startsWith(prefix)?n:0),0);
  const stats=node("div","tr-stats");
  for(const [title,n] of [["Đang ghé thăm",data.online],["Lượt xem hôm nay",count("page",d)],["Trình duyệt hôm nay",count("unique",d)],["Vào lớp hôm nay",accounts.filter(([,t])=>t?.startsWith(d)).length],["Lượt xem tháng này",count("page",month)],["Tổng lượt xem",data.total]]){
   const tile=node("div","tr-card");tile.append(node("span","",title),node("strong","",fmt13(n)));stats.append(tile);
  }
  const chart=node("section","tr-card"),bar=node("div","tr-head");
  bar.append(node("h3","","Lượt xem"));
  for(const [k,label] of [["week","7 ngày"],["month","Theo tháng"],["year","Theo năm"]]){
   const b=button(label,()=>{range=k;draw()},range===k?"primary":"quiet");b.setAttribute("aria-pressed",String(range===k));bar.append(b)
  }
  const plot=node("div","tr-plot");
  const dates=range==="week"?Array.from({length:7},(_,i)=>new Date(Date.parse(d)-(6-i)*86400000).toISOString().slice(0,10)):range==="month"?Array.from({length:12},(_,i)=>new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7)-12+i,1)).toISOString().slice(0,7)):Object.keys(data.years||{[d.slice(0,4)]:0}).sort();
  const nums=dates.map(key=>range==="year"?data.years?.[key]||0:count("page",key)),max=Math.max(1,...nums);
  dates.forEach((key,i)=>{
   const col=node("div","tr-col"),fill=node("div","tr-fill");fill.style.height=(nums[i]/max*115)+"px";
   col.title=key+" · "+fmt13(nums[i]);col.append(node("b","",fmt13(nums[i])),fill,node("small","",key.split("-").reverse().join("/").slice(0,range==="week"?5:7)));plot.append(col);
  });
  chart.append(bar,plot);
  const grid=node("div","tr-grid");
  const names={...COMMUNITY_TITLES,home:"Trang chủ",mobile:"Điện thoại",tablet:"Máy tính bảng",desktop:"Máy tính",other:"Nguồn khác",direct:"Trực tiếp / không rõ",recap:"Mở phim recap"};
  for(const [kind,title] of [["page","Chuyên mục"],["device","Thiết bị"],["source","Nguồn truy cập"],["album","Lượt mở album và phim"]]){
   const box=node("section","tr-card"),items=new Map();
   for(const [date,k,l,n] of rows)if(date.startsWith(month)&&(k===kind||kind==="album"&&k==="film")){
    const label=k==="album"?l:Object.hasOwn(names,l)?names[l]:l;
    items.set(label,(items.get(label)||0)+n);
   }
   box.append(node("h3","",title));
   if(!items.size)box.append(node("span","muted","Chưa có lượt ghi nhận"));
   for(const [label,n] of [...items].sort((a,b)=>b[1]-a[1])){
    const row=node("div","tr-row");row.append(node("span","",label),node("b","",fmt13(n)));box.append(row)
   }
   grid.append(box);
  }
  const details=node("details","tr-card");
  details.append(node("summary","","Lần vào lớp gần nhất · "+accounts.length+" tài khoản đang hoạt động"));
  for(const [name,t] of accounts){const row=node("div","tr-row");row.append(node("strong","",name),node("span","",t?t.slice(0,10).split("-").reverse().join("/")+" · "+t.slice(11):"Chưa có dữ liệu"));details.append(row)}
  body.replaceChildren(stats,node("small","muted","Đang ghé thăm tính trong 2 phút gần nhất. Một người dùng nhiều trình duyệt có thể được tính nhiều lần."),chart,node("h3","","Chi tiết tháng "+month.split("-").reverse().join("/")),grid,node("small","muted","Lượt mở phim tính khi mở trình phát. Album đầu tiên được tính khi tải thành công. Nguồn truy cập phụ thuộc thông tin trình duyệt cung cấp."),details);
 }
 await read();
}
