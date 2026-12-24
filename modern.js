"use strict";
/* SVG icons from https://github.com/lucide-icons/lucide
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
const icons12={"layout-dashboard":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\" /> <rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\" /> </svg>","users":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <path d=\"M16 3.128a4 4 0 0 1 0 7.744\" /> <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" /> </svg>","graduation-cap":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z\" /> <path d=\"M22 10v6\" /> <path d=\"M6 12.5V16a6 3 0 0 0 12 0v-3.5\" /> </svg>","calendar-days":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M8 2v3\" /> <path d=\"M16 2v3\" /> <rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /> <path d=\"M3 9h18\" /> <path d=\"M8 13h.01\" /> <path d=\"M12 13h.01\" /> <path d=\"M16 13h.01\" /> <path d=\"M8 17h.01\" /> <path d=\"M12 17h.01\" /> <path d=\"M16 17h.01\" /> </svg>","images":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16\" /> <path d=\"M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2\" /> <circle cx=\"13\" cy=\"7\" r=\"1\" fill=\"currentColor\" /> <rect x=\"8\" y=\"2\" width=\"14\" height=\"14\" rx=\"2\" /> </svg>","wallet":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1\" /> <path d=\"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4\" /> </svg>","message-square":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z\" /> </svg>","shield-check":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" /> <path d=\"m9 12 2 2 4-4\" /> </svg>","list-checks":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M13 5h8\" /> <path d=\"M13 12h8\" /> <path d=\"M13 19h8\" /> <path d=\"m3 17 2 2 4-4\" /> <path d=\"m3 7 2 2 4-4\" /> </svg>","settings":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" /> <circle cx=\"12\" cy=\"12\" r=\"3\" /> </svg>","panels-top-left":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /> <path d=\"M3 9h18\" /> <path d=\"M9 21V9\" /> </svg>","book-open":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M12 5v16\" /> <path d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" /> </svg>","activity":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2\" /> </svg>","contact":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M16 2v2\" /> <path d=\"M7 21v-2a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2\" /> <path d=\"M8 2v2\" /> <circle cx=\"12\" cy=\"10\" r=\"3\" /> <rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /> </svg>","user-round":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <circle cx=\"12\" cy=\"8\" r=\"5\" /> <path d=\"M20 21a8 8 0 0 0-16 0\" /> </svg>","search":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"m21 21-4.34-4.34\" /> <circle cx=\"11\" cy=\"11\" r=\"8\" /> </svg>","panel-left":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /> <path d=\"M9 3v18\" /> </svg>","bell":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M10.268 21a2 2 0 0 0 3.464 0\" /> <path d=\"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326\" /> </svg>","arrow-down-left":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M17 7 7 17\" /> <path d=\"M17 17H7V7\" /> </svg>","arrow-up-right":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M7 7h10v10\" /> <path d=\"M7 17 17 7\" /> </svg>","heart":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5\" /> </svg>","coins":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M13.744 17.736a6 6 0 1 1-7.48-7.48\" /> <path d=\"M15 6h1v4\" /> <path d=\"m6.134 14.768.866-.5 2 3.464\" /> <circle cx=\"16\" cy=\"8\" r=\"6\" /> </svg>"};

function icon12(name){
 const svg=new DOMParser().parseFromString(icons12[name]||icons12.activity,"image/svg+xml").documentElement;
 svg.setAttribute("aria-hidden","true");
 return document.importNode(svg,true);
}
function setup12(){
 const portal=$("portal"),nav=$("nav"),media=matchMedia("(prefers-color-scheme: dark)");
 const names={dashboard:"layout-dashboard",members:"users",teachers:"graduation-cap",events:"calendar-days",albums:"images",funds:"wallet",messages:"message-square",admin:"shield-check",reconcile:"list-checks",settings:"settings",audit:"activity",v1home:"panels-top-left",v1content:"book-open",v1system:"settings",v1profile:"contact",profilePage:"user-round"};
 for(const b of nav.querySelectorAll("[data-page]")){
  b.title=labels[b.dataset.page]||b.textContent.trim();b.setAttribute("aria-label",b.title);
  b.querySelector(".nav-icon").replaceChildren(icon12(names[b.dataset.page]));
 }
 const section=(title,first)=>{
  const h=node("p","nav-label",title);nav.insertBefore(h,first);return h;
 };
 const get=k=>nav.querySelector('[data-page="'+k+'"]');
 get("messages").after(section("TÀI CHÍNH",get("funds")),get("funds"),get("reconcile"));
 const personal=Array.from(nav.querySelectorAll(".nav-label")).find(h=>h.textContent==="CÁ NHÂN");
 get("v1profile").before(personal);
 const tools=node("div","tools12");
 const collapse=button("",()=>{portal.classList.toggle("compact12");collapse.setAttribute("aria-expanded",String(!portal.classList.contains("compact12")));});
 collapse.title="Thu gọn / mở rộng menu";collapse.setAttribute("aria-label",collapse.title);collapse.setAttribute("aria-expanded","true");collapse.append(icon12("panel-left"));
 const search=button("Tìm nhanh",openSearch);search.prepend(icon12("search"));search.append(node("kbd","","⌘ K"));
 tools.append(collapse,search);portal.querySelector(".content-header").append(tools);
 const dlg=node("dialog","commands12"),input=node("input"),list=node("div");
 input.type="search";input.autocomplete="off";input.placeholder="Tìm chức năng…";input.setAttribute("aria-label","Tìm chức năng");
 dlg.setAttribute("aria-label","Điều hướng nhanh");
 dlg.append(input,list,button("Đóng",()=>dlg.close()));portal.append(dlg);
 function draw(){
  list.replaceChildren();
  for(const b of nav.querySelectorAll("button[data-page]:not([hidden])")){
   if(!AP_LOCALE.matches(b.title,input.value))continue;
   const a=button(b.title,()=>{dlg.close();b.click()});a.prepend(icon12(names[b.dataset.page]));list.append(a);
  }
  if(!list.childElementCount)list.append(node("p","muted","Không tìm thấy chức năng."));
 }
 function openSearch(){input.value="";draw();dlg.showModal();input.focus()}
 input.oninput=draw;
 dlg.onkeydown=e=>{
  const items=[input,...list.querySelectorAll("button")],i=items.indexOf(e.target);
  if(e.key==="Enter"&&i===0){e.preventDefault();items[1]?.click()}
  if(["ArrowDown","ArrowUp"].includes(e.key)){e.preventDefault();items[(i+items.length+(e.key==="ArrowDown"?1:-1))].focus()}
 };
 document.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"&&!portal.hidden&&!document.querySelector("dialog[open]")){e.preventDefault();openSearch()}
 });
 new MutationObserver(()=>{if(portal.hidden)dlg.close()}).observe(portal,{attributes:true,attributeFilter:["hidden"]});
 const picker=node("select","theme12");picker.setAttribute("aria-label","Giao diện quản trị");
 for(const [v,t] of [["system","Hệ thống"],["light","Sáng"],["dark","Tối"]])picker.add(new Option(t,v));
 try{picker.value=localStorage.getItem("ap_theme")||"system"}catch{}
 if(!picker.value)picker.value="system";
 const apply=()=>{document.documentElement.dataset.theme=picker.value==="system"?(media.matches?"dark":"light"):picker.value};
 picker.onchange=()=>{apply();try{localStorage.setItem("ap_theme",picker.value)}catch{}};
 media.addEventListener("change",apply);apply();$("theme").replaceWith(picker);
}
function periods12(rows,y){
 const byMember=new Map();
 for(const r of rows){
  if(!r.member_id||r.reversal_of||r.reversed||r.direction!=="in"||r.kind!=="monthly"||+r.period_year!==y||!(r.period_month>=1&&r.period_month<=12))continue;
  if(!byMember.has(r.member_id))byMember.set(r.member_id,new Map());
  const months=byMember.get(r.member_id),m=+r.period_month;
  if(!months.has(m))months.set(m,[]);
  months.get(m).push(r);
 }
 return byMember;
}
function matrix12(root,rows,members,exportable,fund){
 const years=[...new Set([f11Year,+todayVN().slice(0,4),...rows.filter(r=>r.kind==="monthly"&&r.period_year).map(r=>+r.period_year)])].sort((a,b)=>b-a);
 const year=f11Select("Năm đóng góp",years.map(y=>[y,y]),f11Year),search=createInput(field("member","Tìm thành viên","search"),"");
 const area=node("div","records12"),bar=node("div","f11-controls");
 bar.append(year);if(exportable)bar.append(search);root.append(bar,area);
 function draw(){
  f11Year=+f11Value(year);
  const index=periods12(rows,f11Year),data=[["Thành viên","Năm","Tháng","Ngày nhận","Số tiền","Nội dung","Người ghi sổ"]];
  area.replaceChildren();
  for(const m of sortNames(members)){
   if(!index.has(m.id)||!AP_LOCALE.matches(m.display_name,f11Value(search)))continue;
   const months=index.get(m.id),card=node("article","f11-entry"),head=node("div","f11-entry-top");
   head.append(node("strong","",m.display_name),node("b","",months.size+" tháng · "+money(f11Sum([...months.values()].flat(),()=>true))));
   const grid=node("div","months12"),details=node("div","detail12");details.setAttribute("aria-live","polite");
   for(const [n,items] of [...months].sort(([a],[b])=>a-b)){
    for(const r of items)data.push([m.display_name,f11Year,n,r.occurred_on,+r.amount,r.description,r.recorded_by||""]);
    const b=button("T"+n,()=>{
     const open=b.getAttribute("aria-expanded")!=="true";
     for(const c of grid.children)c.setAttribute("aria-expanded","false");
     details.replaceChildren();b.setAttribute("aria-expanded",String(open));
     if(open)details.append(f11Rows(items,false,fund,null));
    });
    b.setAttribute("aria-expanded","false");b.append(node("small","",money(f11Sum(items,()=>true))));grid.append(b);
   }
   card.append(head,grid,details);area.append(card);
  }
  if(data.length===1)area.append(node("p","muted","Không có giao dịch phù hợp."));
  else if(exportable)area.prepend(button("Xuất Excel theo bộ lọc",()=>f11Export(data,"12A5-dong-gop-"+f11Value(year))));
 }
 year.onchange=search.oninput=draw;draw();
}

function flow12(rows,opening,year,through){
 const months=Array.from({length:12},(_,i)=>({n:i+1,in:0,out:0}));
 let balance=Number(opening),categories=new Map();
 for(const r of rows){
  const y=Number(r.occurred_on.slice(0,4)),m=Number(r.occurred_on.slice(5,7)),a=Number(r.amount);
  if(y<year)balance+=r.direction==="in"?a:-a;
  if(y!==year||m>through)continue;
  months[m-1][r.direction]+=a;
  if(r.direction==="out"){
   const key=r.reversal_of?"Bút toán đảo":r.category||"Khác";
   categories.set(key,(categories.get(key)||0)+a);
  }
 }
 const start=balance;
 for(const m of months){balance+=m.in-m.out;m.balance=balance}
 return {months:months.slice(0,through),categories:[...categories].sort((a,b)=>b[1]-a[1]),start,balance};
}
function vector12(tag,attrs,parent){
 const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
 for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
 parent.append(el);return el;
}
function finance12(body,rows,fund){
 const now=todayVN(),current=+now.slice(0,4);
 const years=Array.from({length:Math.max(1,current-Number(fund.opening_date.slice(0,4))+1)},(_,i)=>current-i);
 const select=f11Select("Năm giao dịch",years.map(y=>[y,y]),current);
 const panel=node("div","finance12"),bar=node("div","bar12"),charts=node("div","charts12");
 bar.append(node("h3","","Dòng tiền theo tháng"),select);panel.append(bar,charts);body.append(panel);
 function render(){
  const year=+f11Value(select),{months,categories,start,balance}=flow12(rows,fund.opening_balance,year,year===current?+now.slice(5,7):12);
  const box=node("section","plot12"),pie=node("section","plot12"),value=node("strong","read12");
  charts.replaceChildren(box,pie);
  const sum=k=>months.reduce((s,m)=>s+m[k],0);
  const legend=node("div","legend12");
  legend.append(node("span","income12","Thu "+money(sum("in"))),node("span","spend12","Chi "+money(sum("out"))));
  box.append(legend);
  const svg=vector12("svg",{viewBox:"0 0 504 206",role:"group","aria-label":"Thu và chi từng tháng"},box);
  const max=Math.max(1,...months.flatMap(m=>[m.in,m.out]));
  for(let y of [10,50,90,130,170])vector12("path",{d:"M0 "+y+"h504",stroke:"currentColor",opacity:".15"},svg);
  const read=m=>"T"+m.n+" · Thu "+money(m.in)+" · Chi "+money(m.out)+" · Dư "+money(m.balance);
  for(const m of months){
   const x=(m.n-1)*42,g=vector12("g",{tabindex:0,role:"button","aria-label":read(m)},svg);
   vector12("rect",{x,y:0,width:42,height:206,fill:"transparent"},g);
   for(const k of ["in","out"]){
    const h=m[k]/max*160;
    vector12("rect",{x:x+(k==="in"?8:22),y:170-h,width:12,height:h,rx:3,fill:k==="in"?"#22b896":"#eaa14a"},g);
   }
   vector12("text",{x:x+21,y:195,"text-anchor":"middle",fill:"currentColor","font-size":"16"},g).textContent=m.n;
   g.onclick=g.onfocus=g.onpointerenter=()=>value.textContent=read(m);
   g.onkeydown=e=>{if(e.key==="Enter"||e.key===" ")g.onclick()};
  }
  value.textContent=read(months.at(-1));box.append(value,node("small","","Số dư đầu năm / đầu kỳ "+money(start)+" → "+money(balance)));
  const line=vector12("svg",{viewBox:"0 0 504 62",role:"img","aria-label":"Biến động số dư cuối tháng"},box);
  const points=[start,...months.map(m=>m.balance)],min=Math.min(...points),range=Math.max(...points)-min;
  vector12("polyline",{fill:"none",stroke:"currentColor","stroke-width":3,points:points.map((v,i)=>[4+i*496/months.length,range?55-48*(v-min)/range:31].join(",")).join(" ")},line);
  pie.append(node("h4","","Cơ cấu chi"));
  if(!categories.length){pie.append(node("p","","Không có khoản chi trong năm."));return}
  const ring=vector12("svg",{viewBox:"0 0 128 128","aria-hidden":true},pie);
  let offset=0;
  for(const [i,[key,a]] of categories.entries()){
   const pct=100*a/sum("out"),color=["#22b896","#7295ef","#eaa14a","#bd87ea","#de788d","#66bcc9"][i%6];
   vector12("circle",{cx:64,cy:64,r:50,fill:"none",stroke:color,"stroke-width":17,pathLength:100,"stroke-dasharray":pct+" 100","stroke-dashoffset":-offset,transform:"rotate(-90 64 64)"},ring);offset+=pct;
   const row=node("div","category12"),dot=vector12("svg",{width:12,height:12},row);
   vector12("circle",{cx:6,cy:6,r:5,fill:color},dot);row.append(node("span","",key+" · "+pct.toFixed(1)+"%"),node("b","",money(a)));pie.append(row);
  }
 }
 select.onchange=render;render();
}
function ledger12(root,rows,manage,fund,reload,key){
 const q=createInput(field("query","Tìm tên hoặc nội dung","search"),""),from=createInput(dateField("from","Từ ngày"),""),to=createInput(dateField("to","Đến ngày"),"");
 const method=f11Select("Phương thức",[["","Tất cả"],["cash","Tiền mặt"],["transfer","Chuyển khoản"],["other","Khác"]],"");
 const area=node("div"),bar=node("div","f11-controls"),tools=node("div","bar12"),storeKey=["filters12",me.member_id,fund.id,key].join("-");
 let page=0;bar.append(q,from,to,method);root.append(bar,tools,area);
 function draw(){
  const a=f11Value(from),b=f11Value(to),p=f11Value(method);
  if(a&&b&&a>b){area.replaceChildren(node("p","","Vui lòng kiểm tra khoảng ngày."));return}
  const list=rows.filter(r=>AP_LOCALE.matches([r.description,r.display_name,r.payer,r.recipient,r.category,r.source_ref].join(" "),f11Value(q))&&(!a||r.occurred_on>=a)&&(!b||r.occurred_on<=b)&&(!p||(p==="other"?!["cash","transfer"].includes(r.payment_method):r.payment_method===p)));
  const head=node("div","bar12"),prev=button("Trước",()=>{page--;draw()}),next=button("Sau",()=>{page++;draw()});
  prev.disabled=!page;next.disabled=(page+1)*20>=list.length;
  head.append(node("strong","",list.length+" giao dịch · "+money(f11Sum(list,()=>true))));
  if(list.length>20)head.append(prev,node("span","",page+1+" / "+Math.ceil(list.length/20)),next);
  area.replaceChildren(head,f11Rows(list.slice(page*20,page*20+20),manage,fund,reload));
 }
 bar.oninput=()=>{page=0;draw()};
 const status=node("small","","");
 function set(values){[from,to,method].forEach((el,i)=>el.querySelector("input,select").value=values[i]||"");q.querySelector("input").value="";bar.oninput()}
 tools.append(button("Lưu kỳ và phương thức",()=>{sessionStorage.setItem(storeKey,JSON.stringify([from,to,method].map(f11Value)));status.textContent="Đã lưu trong tab này."}),button("Áp dụng bộ lọc",()=>{const s=sessionStorage.getItem(storeKey);if(s)set(JSON.parse(s));else status.textContent="Chưa lưu bộ lọc."}),button("Đặt lại",()=>{set([]);status.textContent=""}),status);draw();
}

function allocate12(sel,year,amount,months,rows,calc){
 const cash=createInput(numberField("suggest","Tổng tiền cho một thành viên (₫)",50000,600000),600000);
 const box=node("div","bar12"),hint=node("small","","");
 hint.setAttribute("role","status");
 const boxes=[...months.querySelectorAll("input")];
 const clear=()=>{boxes.forEach(c=>c.checked=false);hint.textContent="";calc()};
 sel.addEventListener("change",clear);year.addEventListener("input",clear);cash.addEventListener("input",clear);
 box.append(cash,button("Gợi ý tháng",()=>{
  clear();
  const n=Number(f11Value(cash))/50000,y=Number(f11Value(year));
  if(sel.selectedOptions.length!==1||!Number.isInteger(n)||n<1||n>12||!year.querySelector("input").checkValidity()){
   hint.textContent="Chọn một người, năm và số tiền là bội số của 50.000 ₫.";return;
  }
  const choices=boxes.filter(c=>!f11Period(rows,sel.value,y,+c.value)).slice(0,n);
  if(choices.length!==n){hint.textContent="Không thể phân bổ trọn khoản này trong năm đã chọn. Hãy kiểm tra các kỳ ghi sổ.";return}
  amount.querySelector("input").value=50000;
  choices.forEach(c=>c.checked=true);calc();
  hint.textContent="Đã chọn "+n+" tháng. Kiểm tra lại trước khi xác nhận.";
 }),hint);return box;
}

function print12(rows,fund,from,to){
 if(!from||!to||from>to||from<fund.opening_date||to>todayVN())throw Error("Chọn khoảng ngày từ ngày mở quỹ đến hôm nay.");
 const list=rows.filter(r=>r.occurred_on>=from&&r.occurred_on<=to);
 const start=rows.reduce((s,r)=>s+(r.occurred_on<from?(r.direction==="in"?1:-1)*Number(r.amount):0),Number(fund.opening_balance));
 const income=f11Sum(list,r=>r.direction==="in"),expense=f11Sum(list,r=>r.direction==="out");
 const sheet=node("section","print12"),table=node("table"),head=node("thead"),body=node("tbody");
 sheet.append(node("h1","","12A5 · "+fund.name),node("p","",dateVN(from)+" – "+dateVN(to)),node("p","","Đầu kỳ "+money(start)+" · Thu "+money(income)+" · Chi "+money(expense)+" · Cuối kỳ "+money(start+income-expense)),table);
 table.append(head,body);
 function line(section,tag,values){
  const tr=node("tr");for(const v of values)tr.append(node(tag,"",v));section.append(tr);
 }
 line(head,"th",["Ngày","Nội dung","Thành viên / Người chi","Thu","Chi"]);
 for(const r of list)line(body,"td",[dateVN(r.occurred_on),(r.reversal_of?"Đảo · ":"")+r.description,r.payer||r.display_name||"",r.direction==="in"?money(r.amount):"",r.direction==="out"?money(r.amount):""]);
 document.body.append(sheet);
 try{window.print()}finally{sheet.remove()}
}
