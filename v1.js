"use strict";
// V1 extension; no service keys; every remote read/write checked by database policy.
const V1_MENU={members:"Bạn bè", media:"Ảnh & phim",teachers:"Thầy cô",events:"Hội khóa",funds:"Quỹ lớp",messages:"Lưu bút",memories:"Bức tường ký ức",timeline:"Dòng thời gian",birthdays:"Sinh nhật",letters:"Hộp thư 2036",contact:"Liên hệ ban liên lạc",faq:"Câu hỏi"};
const V1_KIND={old:"Ngày ấy",now:"Bây giờ",memory:"Bức tường ký ức",timeline:"Dòng thời gian",tribute:"Tri ân thầy cô",video:"Rạp chiếu phim",highlight:"Những khoảnh khắc ngày trở về"};
const V1_DEFAULT={yearbook_title:"12A5, lớp mình.",film_title:"12A5, lớp mình.",intro:"Từ những ngày chung bàn ở Huỳnh Ngọc Huệ đến hôm nay, vẫn có một nơi để gọi nhau bằng cái tên hồi đi học.",reunion_title:"Ngày ấy – Bây giờ.",reunion_intro:"Hai mươi năm đi qua, mái trường vẫn đó.",old_label:"2006 · Ngày ấy",new_label:"2026 · Bây giờ",slide_seconds:5,slide_effect:"fade",reunion_visibility:"members",footer_text:"THPT Huỳnh Ngọc Huệ · Khóa 2003–2006",next_date:"2036-07-12",countdown_on:false,menu_keys:Object.keys(V1_MENU),accent:"classic"};
let v1Config={...V1_DEFAULT},v1SlidesTimer=[],v1GalleryEpoch=0,v1ImagesEpoch=0,v1Ready=false,v1ViewerRows=[],v1ViewerIndex=0;
function v1Link(key,label=V1_MENU[key]){const a=node("a","",label);a.href="?view="+key;a.dataset.community=key;return a;}
function v1Chrome(sub){

 const year=document.documentElement.dataset.homeStyle!=="film", active=$(year?"yearbookHome":"filmHome"),other=$(year?"filmHome":"yearbookHome"),community=$("communityHome");
 active.hidden=false;other.hidden=true;$("yb-main").hidden=$("filmMain").hidden=sub;
 if(sub){const footer=active.querySelector("footer");footer.before(community);community.hidden=false;}else{community.hidden=true;$("publicHome").append(community);}
}
function v1AuthChrome(){

const label=session&&!me?"Trạng thái tài khoản":me?(me.role==="admin"?"AdminCP":"Tài khoản"):"Vào lớp";$("yb-enter").textContent=$("publicPortalButton").textContent=label;$("ybLogout").hidden=$("filmLogout").hidden=!session;}
function v1ApplyConfig(){
 const c=v1Config;document.documentElement.dataset.accent=c.accent;
 $("yb-hero-title").textContent=c.yearbook_title;$("publicTitle").textContent=c.film_title;$("yb-intro").textContent=$("publicIntro").textContent=c.intro;
 document.querySelectorAll(".v1-footer-text").forEach(x=>x.textContent=c.footer_text);
 for(const nav of document.querySelectorAll(".v1-public-nav,.v1-footer-nav")){
  const home=node("a","","Trang chủ");home.href="./";home.dataset.communityHome="";const more=node("details","v1-more"),summary=node("summary","","Chuyên mục"),items=node("div","v1-more-list");
  const keys=c.menu_keys.filter(k=>Object.hasOwn(V1_MENU,k));for(const k of keys)items.append(v1Link(k));more.append(summary,items);
  if(nav.classList.contains("v1-footer-nav"))nav.replaceChildren(home,...keys.map(k=>v1Link(k)));
  else nav.replaceChildren(home,...keys.slice(0,3).map(k=>v1Link(k)),more);
 }
 v1Countdown(); if(typeof seasonApply==="function")seasonApply();
}
async function v1LoadHome(){
 const ep=++v1GalleryEpoch;
 if(!db){v1ApplyConfig();return;}
 try{const r=requireResult(await db.from("ap_v1_home").select("*").eq("id",1).single());if(ep!==v1GalleryEpoch)return;v1Ready=true;v1Config={...V1_DEFAULT,...SEASON_DEFAULT,...r};for(const [key,old] of Object.entries({yearbook_title:"Hai mươi năm gặp lại.",film_title:"Hai mươi năm, một trời kỷ niệm.",intro:"Nơi lưu giữ những kỷ niệm dưới mái trường Huỳnh Ngọc Huệ."})){if(String(v1Config[key]).replace(/\s+/g," ").trim()===old)v1Config[key]=V1_DEFAULT[key];}v1ApplyConfig();}
 catch{if(ep===v1GalleryEpoch){v1Ready=false;v1ApplyConfig();}}
}
function v1Countdown(){
 const days=Math.max(0,Math.ceil((new Date(v1Config.next_date+"T00:00:00+07:00")-Date.now())/86400000));
 for(const box of document.querySelectorAll(".v1-countdown")){box.hidden=!v1Config.countdown_on;box.replaceChildren(node("span","","Hẹn gặp lại · "+dateVN(v1Config.next_date)),node("strong","",days?days.toLocaleString("vi-VN")+" ngày":"Đã đến ngày hội ngộ"));}
}
async function v1Upload(file){
 if(!file)return null;if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>25*1024*1024)throw Error("Chọn ảnh JPG/PNG/WebP dưới 25 MB.");
 const bitmap=await createImageBitmap(file),scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
 let blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",.86));if(!blob||blob.type!=="image/webp")throw Error("Trình duyệt chưa hỗ trợ WebP.");
 if(blob.size>2097152)blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",.7));if(!blob||blob.size>2097152)throw Error("Ảnh vẫn quá lớn. Hãy thu nhỏ thêm.");
 const path="v1/"+session.user.id+"/"+uuid()+".webp";requireResult(await db.storage.from("ap-v1-media").upload(path,blob,{contentType:"image/webp",upsert:false,cacheControl:"60"}));return path;
}
async function v1Signed(path){
 if(!path)return null;const r=requireResult(await db.storage.from(path.startsWith("storage:")?"ap-memory-media":"ap-v1-media").createSignedUrl(path.startsWith("storage:")?path.slice(8):path,120));const url=new URL(r.signedUrl);
 if(url.protocol!=="https:"||url.hostname!==new URL(AP_CONFIG.url).hostname)throw Error("URL ảnh không hợp lệ");return url.href;
}
// Validate and preload the next image before replacing the currently visible image.
const imageTickets=new Map();
async function v1Preload(path,force=false){
 if(!path)throw Error("Thiếu đường dẫn ảnh");
 const cached=imageTickets.get(path),epoch=generation;for(const [k,v] of imageTickets)if(v.until<=Date.now()||v.epoch!==epoch)imageTickets.delete(k);
 if(!force&&cached&&cached.epoch===epoch&&cached.until>Date.now())return cached.promise;
 const promise=(async()=>{const url=await v1Signed(path);await new Promise((resolve,reject)=>{
 const probe=new Image(),timer=setTimeout(()=>reject(Error("Quá thời gian tải ảnh")),15000);
 probe.onload=()=>{clearTimeout(timer);resolve();};probe.onerror=()=>{clearTimeout(timer);reject(Error("Không đọc được tệp ảnh"));};probe.src=url;
 });return url;})();
 imageTickets.set(path,{epoch,until:Date.now()+90000,promise});
 try{return await promise;}catch(e){if(imageTickets.get(path)?.promise===promise)imageTickets.delete(path);if(!force&&epoch===generation)return v1Preload(path,true);throw e;}
}
async function v1Photo(img,item){const g=generation;img.alt="";img.classList.add("v101-wait");try{const url=await v1Preload(item.photo_path);if(g===generation&&img.isConnected){img.src=url;img.alt=item.title;img.classList.remove("v101-wait");}}catch{if(g===generation&&img.isConnected){img.classList.remove("v101-wait");img.classList.add("v101-failed");img.alt="Ảnh không khả dụng";}}}
function v1ClearProtected(){document.querySelector(".faculty-dialog")?.close();imageTickets.clear();v1GalleryEpoch++;v1StopSlides();for(const x of document.querySelectorAll(".v1-reunion,.v101-moments")){x.hidden=true;x.replaceChildren();}const c=$("communityContent");if(c)c.replaceChildren();}
function v1StopSlides(){for(const t of v1SlidesTimer)clearInterval(t);v1SlidesTimer=[];v1ImagesEpoch++;}
async function v1RenderHome(){
 v1StopSlides();const ep=v1ImagesEpoch;
 const boxes=document.querySelectorAll(".v1-reunion,.v101-moments");for(const box of boxes){box.hidden=true;box.replaceChildren();}
 if(!db||!v1Ready||communityKey())return;
 const wrapper=$(document.documentElement.dataset.homeStyle==="film"?"filmHome":"yearbookHome");
 const box=wrapper.querySelector(".v1-reunion"),moments=wrapper.querySelector(".v101-moments");
 try{
 const [old,now,high,media]=await Promise.all(["old","now","highlight"].map(p_kind=>db.rpc("ap_v1_items_read",{p_kind}).then(requireResult)).concat(db.rpc("ap_web_section",{p_key:"media"}).then(requireResult)));
 if(ep!==v1ImagesEpoch||communityKey()||$("publicHome").hidden)return;
 const groups=[[old||[],v1Config.old_label,"old"],[now||[],v1Config.new_label,"now"]].map(([rows,label,kind])=>[rows.filter(r=>r.photo_path),label,kind]).filter(([rows])=>rows.length);
 if(groups.length){const head=node("header","reunion-heading"),intro=node("div");intro.append(node("p","reunion-kicker","Kỷ niệm 20 năm · 12.07.2026"),node("h2","",v1Config.reunion_title));head.append(intro,node("p","",v1Config.reunion_intro));const grid=node("div","reunion-compare");box.append(head,grid);box.hidden=false;for(const [rows,label,kind] of groups)grid.append(v1Slide(rows,label,kind));}
 if(media?.status==="ok"&&moments){const rows=(high.length?high:v1Config.moments_auto===false?[]:now).filter(r=>r.photo_path);const chosen=high.length?rows.slice(0,4):rows.length>4?rows.filter((_,i)=>i!==1).slice(0,4):rows.slice(0,4);if(chosen.length){const head=node("div","reunion-divider");head.append(node("h3","","Những khoảnh khắc ngày trở về"),node("span","","Chạm vào ảnh để xem lớn"));const grid=node("div","reunion-grid");chosen.forEach((r,i)=>{const fig=node("figure","reunion-card"),b=node("button","reunion-image"),img=node("img");b.type="button";b.append(img);b.onclick=()=>v1OpenImage(chosen,i);const caption=node("figcaption"),t=node("span");t.append(node("strong","",r.title),node("small","",r.body||""));caption.append(t);fig.append(b,caption);grid.append(fig);queueMicrotask(()=>v1Photo(img,r));});const footer=node("div","reunion-end");footer.append(v1Link("media","Xem album đầy đủ & phim hội khóa →"));moments.append(head,grid,footer);moments.hidden=false;}
 const movie=recapPanel(media.data?.recap_url);
 if(movie){moments.append(movie);moments.hidden=false;}
 }
 }catch(e){if(ep===v1ImagesEpoch&&!communityKey()) {box.hidden=false;box.append(node("p","reunion-load-status","Chưa tải được ảnh kỷ niệm."),button("Thử lại",v1RenderHome));}}
}
function v1Slide(rows,label,kind){
 const card=node("figure","reunion-card"),frame=node("button","reunion-image v101-frame"),img=node("img"),status=node("span","v101-image-status","Đang tải ảnh…"),caption=node("figcaption"),year=node("span","reunion-year",label.match(/\d{4}/)?.[0]||label),txt=node("span"),title=node("strong"),description=node("small"),controls=node("div","v1-slide-controls"),counter=node("span"),pause=node("button","","Dừng"),dots=node("div","v101-dots");
 let idx=0,shown=-1,paused=v1Config[kind+"_autoplay"]===false,seq=0,startX=null,busy=false;const epoch=v1ImagesEpoch;frame.type="button";frame.setAttribute("aria-label","Mở ảnh lớn");img.alt="";img.hidden=true;frame.append(img,status);caption.append(year,txt);txt.append(title,description);card.append(frame,caption);
 const render=async(target)=>{if(busy)return;busy=true;const n=++seq,item=rows[target];status.hidden=false;status.textContent="Đang tải ảnh…";
 try{const url=await v1Preload(item.photo_path);if(epoch!==v1ImagesEpoch||n!==seq||!card.isConnected)return;img.src=url;img.alt=item.title;img.hidden=false;shown=idx=target;title.textContent=item.title;description.textContent=item.body||label;counter.textContent=(idx+1)+" / "+rows.length;status.hidden=true;dots.querySelectorAll("button").forEach((b,i)=>b.setAttribute("aria-current",String(i===idx)));const effect=v1Config[kind+"_effect"];if(effect!=="none"&&!matchMedia("(prefers-reduced-motion: reduce)").matches)img.animate(effect==="slide"?[{transform:"translateX(2%)",opacity:.45},{transform:"translateX(0)",opacity:1}]:[{opacity:.35},{opacity:1}],{duration:350});}
 catch{if(epoch===v1ImagesEpoch&&n===seq){idx=target;status.textContent="Ảnh không tải được · chạm để thử lại";}}finally{busy=false;}
 };
 const step=n=>render((idx+n+rows.length)%rows.length);
 frame.onclick=()=>{if(!status.hidden&&!busy)render(idx);else if(shown>=0)v1OpenImage(rows,shown);};
 frame.addEventListener("touchstart",e=>{startX=e.changedTouches[0].clientX;},{passive:true});frame.addEventListener("touchend",e=>{if(startX!==null&&Math.abs(e.changedTouches[0].clientX-startX)>45)step(e.changedTouches[0].clientX<startX?1:-1);startX=null;},{passive:true});
 if(rows.length>1){pause.type="button";pause.textContent=paused?"Chạy":"Dừng";pause.onclick=()=>{paused=!paused;pause.textContent=paused?"Chạy":"Dừng";};counter.textContent="1 / "+rows.length;controls.append(button("‹",()=>step(-1)),counter,pause,button("›",()=>step(1)));if(v1Config.slide_controls!==false)card.append(controls);if(v1Config.slide_dots!==false){rows.forEach((_,i)=>{const b=button("•",()=>render(i));b.setAttribute("aria-label","Ảnh "+(i+1));dots.append(b);});card.append(dots);}const t=setInterval(()=>{if(card.isConnected&&!card.closest("[hidden]")&&!document.hidden&&!paused&&!busy&&!card.matches(":hover,:focus-within")&&!$("reunionViewer").open&&!matchMedia("(prefers-reduced-motion: reduce)").matches)step(1);},(v1Config[kind+"_seconds"]||v1Config.slide_seconds)*1000);v1SlidesTimer.push(t);}
 queueMicrotask(()=>render(0));return card;
}
let v1ViewerToken=0;
async function v1OpenImage(rows,index){v1ViewerRows=rows;v1ViewerIndex=index;if(!$("reunionViewer").open)$("reunionViewer").showModal();await v1ViewerRender();}
async function v1ViewerRender(){const item=v1ViewerRows[v1ViewerIndex];if(!item)return;const token=++v1ViewerToken;const img=$("reunionViewerImage");$("reunionCaption").textContent="Đang tải ảnh…";$("reunionPosition").textContent=(v1ViewerIndex+1)+" / "+v1ViewerRows.length;$("reunionPrev").hidden=$("reunionNext").hidden=v1ViewerRows.length<2;try{const url=await v1Preload(item.photo_path);if(token===v1ViewerToken&&$("reunionViewer").open){img.src=url;img.alt=item.title;$("reunionCaption").textContent=item.title;}}catch{if(token===v1ViewerToken)$("reunionCaption").textContent="Ảnh không khả dụng. Thử lại hoặc chuyển ảnh.";}}
function initV1(){
 v1ApplyConfig();const dialog=$("reunionViewer");const step=n=>{if(v1ViewerRows.length){v1ViewerIndex=(v1ViewerIndex+n+v1ViewerRows.length)%v1ViewerRows.length;v1ViewerRender();}};
 $("reunionPrev").onclick=()=>step(-1);$("reunionNext").onclick=()=>step(1);$("reunionClose").onclick=()=>dialog.close();dialog.addEventListener("keydown",e=>{if(e.key==="ArrowLeft")step(-1);if(e.key==="ArrowRight")step(1);});dialog.addEventListener("close",()=>{v1ViewerToken++;v1ViewerRows=[];$("reunionViewerImage").removeAttribute("src");});
 const menu=node("dialog","mobile-sections"),head=node("div","sections-heading"),close=node("button","","Đóng ×"),links=node("nav","sections-links");
 menu.setAttribute("aria-label","Chuyên mục");
 close.type="button";
 head.append(node("strong","","Chuyên mục"),close);
 menu.append(head,links);
 document.body.append(menu);
 menu.addEventListener("click",e=>{
  if(e.target===menu||e.target===close||e.target.closest("a"))menu.close();
 });
 window.addEventListener("popstate",()=>{if(menu.open)menu.close();});
 document.addEventListener("click",e=>{
  const trigger=e.target.closest(".v1-more summary");
  for(const d of document.querySelectorAll(".v1-more"))if(!d.contains(trigger))d.open=false;
  if(trigger&&matchMedia("(max-width: 900px)").matches){
   e.preventDefault();
   links.replaceChildren(...Array.from(trigger.parentElement.querySelectorAll("a"),a=>a.cloneNode(true)));
   menu.showModal();
   links.scrollTop=0;
  }
 });
 document.addEventListener("keydown",e=>{
  if(e.key==="Escape")for(const d of document.querySelectorAll(".v1-more[open]")){d.open=false;d.querySelector("summary").focus();}
 });
}
function v1Status(id,kind){return id===communityEpoch&&kind===generation&&!$("communityHome").hidden&&!$("publicHome").hidden;}
async function v1Rpc(name,args={}){return requireResult(await db.rpc(name,args));}
function v1Comments(targetKind,targetId){
 const div=node("div","v1-comments"),list=node("div");div.append(button("Xem bình luận",async()=>{const rows=await v1Rpc("ap_v1_comments_read",{p_kind:targetKind,p_id:targetId});list.replaceChildren(...rows.map(r=>node("p","",r.body)));if(!rows.length)list.append(node("p","community-muted","Chưa có bình luận được duyệt."));}),list);
 if(me?.member_id)div.append(button("Viết bình luận",()=>modal("Bình luận (chờ duyệt)",[textarea("body","Nội dung",true,1000)],{},async o=>{requireResult(await db.from("ap_v1_comments").insert({target_kind:targetKind,target_id:targetId,body:o.body}));say("Đã gửi, chờ duyệt.");})));return div;
}
function v1ItemCard(item,comments=false){
 const card=node("article","community-card v1-item");if(item.photo_path){const b=node("button","v1-photo-button"),img=node("img");img.alt=item.title;b.append(img);b.onclick=()=>v1OpenImage([item],0);card.append(b);queueMicrotask(()=>v1Photo(img,item));}
 card.append(node("h3","",item.title),node("small","",dateVN(item.event_date||item.created_at)),node("p","",item.body||""));
 if(item.external_url){const a=link(item.external_url,item.kind==="video"?"▶ Xem video":"Mở liên kết");if(a)card.append(a);}if(comments)card.append(v1Comments("item",item.id));return card;
}
function v1SubmitItem(kind){modal("Gửi "+V1_KIND[kind],[textField("title","Tiêu đề",true),textarea("body","Câu chuyện",true),field("file","Ảnh (tùy chọn)","file")],{},async o=>{const photo=await v1Upload(o.file);requireResult(await db.from("ap_v1_items").insert({kind,title:o.title,body:o.body,photo_path:photo,visibility:"members",status:"pending"}));say("Đã gửi bài, chờ duyệt.");});}
async function v1Community(key,root,ep,g){
 const alive=()=>v1Status(ep,g);
 if(key==="members"||key==="profile"){
 const slug=new URLSearchParams(location.search).get("id");if(key==="profile"&&!/^[0-9a-f-]{36}$/i.test(slug||"")){root.replaceChildren(node("p","","Hồ sơ không hợp lệ."));return true;}
 const rows=await v1Rpc("ap_v1_people",{p_slug:key==="profile"?slug:null});if(!alive())return true;root.replaceChildren();
 if(key==="profile"){const m=rows[0];if(!m){root.append(node("p","","Hồ sơ chưa được phép hiển thị."));return true;}classSEO("profile",m);$("communityTitle").textContent=m.name;const card=node("article","community-card");card.append(node("h2","","Lớp 12A5 · THPT Huỳnh Ngọc Huệ"),node("p","",m.class),node("p","",m.occupation||""),node("p","",m.city||""),node("p","",m.story||""));const grid=node("div","v1-slide-grid");for(const [path,title] of [[m.old_photo,"Ngày ấy"],[m.now_photo,"Bây giờ"]])if(path)grid.append(v1ItemCard({photo_path:path,title}));root.append(card,grid);return true;}
 classSEO("members",null,rows);const search=node("input","community-search");search.type="search";search.autocomplete="off";search.placeholder="Tìm kiếm tên không dấu";const grid=node("div","community-grid"),count=node("p","community-muted");
 const render=()=>{const filtered=sortNames(rows,"name").filter(m=>AP_LOCALE.matches(m.name,search.value));count.textContent=filtered.length+" thành viên";grid.replaceChildren(...filtered.map(m=>{const card=node("article","community-card v1-member"),avatar=node("div","v1-initial",m.name.split(" ").at(-1).slice(0,2).toUpperCase()),a=v1Link("profile",m.name);a.href="?view=profile&id="+encodeURIComponent(m.id);card.append(avatar,a,node("small","",m.class));if(m.now_photo){const img=node("img","v1-member-photo");img.alt=m.name;avatar.replaceWith(img);queueMicrotask(()=>v1Photo(img,{photo_path:m.now_photo}));}return card;}));};search.oninput=render;root.append(search,count,grid);render();return true;
 }
 if(key==="messages"){
 const rows=await v1Rpc("ap_v1_messages");if(!alive())return true;root.replaceChildren();if(me?.member_id)root.append(communityButton("Viết lời nhắn",()=>modal("Viết lưu bút",[textarea("body","Lời nhắn",true,2000)],{},async o=>{requireResult(await db.from("ap_messages").insert({member_id:me.member_id,body:o.body}).select("id").single());say("Đã gửi, chờ duyệt.");})));const grid=node("div","community-grid");for(const m of rows){const c=node("article","community-card");c.append(node("small","",dateVN(m.created_at)),node("p","",m.body),v1Comments("message",m.id));grid.append(c);}root.append(grid);if(!rows.length)root.append(node("p","community-muted","Chưa có lời nhắn được phép hiển thị."));return true;
 }
 if(["memories","timeline","teachers"].includes(key)){
 const kind={memories:"memory",timeline:"timeline",teachers:"tribute"}[key],rows=await v1Rpc("ap_v1_items_read",{p_kind:kind});if(!alive())return true;root.replaceChildren();
 if(key==="teachers"){const teachers=await fetchRows("ap_teachers","id,name,role_label,years_text,image_path,visibility",q=>q.in("visibility",me?.member_id?["public","members"]:["public"]).limit(100));if(!alive())return true;const grid=node("div","community-grid faculty-grid");for(const t of teachers.sort(compareSchoolYears)){const card=node("article","community-card faculty-card");card.append(await teacherPortrait(t),node("h3","",t.name),node("p","",t.role_label||""),node("small","",t.years_text||""));grid.append(card);}if(!alive())return true;root.append(grid,node("h2","","Lời tri ân"));}
 if(me?.member_id&&kind!=="timeline")root.append(communityButton("Gửi bài",()=>v1SubmitItem(kind)));const grid=node("div","community-grid");grid.append(...rows.map(r=>v1ItemCard(r,kind!=="timeline")));root.append(grid);if(!rows.length)root.append(node("p","community-muted","Chưa có bài được phép hiển thị."));return true;
 }
 if(key==="birthdays"){
 if(!me?.member_id){root.replaceChildren(communityButton("Vào lớp để xem",goPortal));return true;}
 const rows=await v1Rpc("ap_v1_birthdays");if(!alive())return true;root.replaceChildren();const today=todayVN().slice(5),next=rows.sort((a,b)=>{const k=x=>String(x.month).padStart(2,"0")+"-"+String(x.day).padStart(2,"0");return (k(a)<today?1:0)-(k(b)<today?1:0)||k(a).localeCompare(k(b));});for(const r of next)root.append(rowText(r.name,r.day+"/"+r.month));if(!rows.length)root.append(node("p","","Chưa có thành viên đồng ý chia sẻ ngày sinh."));return true;
 }
 if(key==="letters"){
 if(!me?.member_id){root.replaceChildren(communityButton("Vào lớp để viết thư",goPortal));return true;}
 const rows=await v1Rpc("ap_v1_letters_read");if(!alive())return true;root.replaceChildren(node("p","","Thư chỉ tài khoản gửi được mở từ 12/07/2036; quản trị cơ sở dữ liệu vẫn có quyền truy cập kỹ thuật. Không nhập thông tin nhạy cảm."),communityButton("Viết thư cho tương lai",()=>modal("Niêm phong thư",[textField("title","Tiêu đề",true),textarea("body","Nội dung gửi chính mình",true,5000)],{},async o=>{if(!confirm("Nội dung bị khóa đến 12/07/2036. Gửi thư?"))throw Error("Đã hủy");requireResult(await db.from("ap_v1_letters").insert(o));await openCommunity(key);})));
 for(const r of rows){const c=node("article","community-card");c.append(node("h3","",r.title),node("p","",r.body||"Đã niêm phong đến 12/07/2036"),button("Hủy thư",async()=>{if(confirm("Xóa vĩnh viễn thư này?")){await v1Rpc("ap_v1_letter_delete",{p_id:r.id});await openCommunity(key);}}));root.append(c);}return true;
 }
 if(key==="media"){
 const res=await v1Rpc("ap_web_section",{p_key:"media"});if(!alive())return true;root.replaceChildren();if(res.status!=="ok"){root.append(node("p","","Chuyên mục chưa được mở hoặc chỉ dành cho thành viên."));if(res.status==="login")root.append(communityButton("Vào lớp",goPortal));return true;}
 const [videos,albums]=await Promise.all([v1Rpc("ap_v1_items_read",{p_kind:"video"}),fetchRows("ap_albums","id,title,external_url,visibility",q=>q.in("visibility",res.visibility==="public"?["public"]:["public","members"]).limit(100))]);if(!alive())return true;
 const recap=recapPanel(res.data.recap_url);
 const actions=node("div","v102-media-actions");for(const [url,label] of [[res.data.external_url,"Mở album Google Photos ↗"],[recap?null:res.data.recap_url,"▶ Xem phim recap"]]){const a=link(url,label);if(a)actions.append(a);}
 // Dedicated sections; album contents are never nested inside a cramped grid card.
 root.replaceChildren();root.classList.add("v102-media-page");
 const intro=node("header","v102-media-intro");intro.append(node("p","",res.data.content||"Ảnh và phim ngày trở về."),actions);root.append(intro);if(recap)root.append(recap);
 const gallery=node("section","v102-media-section");gallery.append(node("h2","","Album ảnh"));
 if(albums.length){
  const controls=node("div","v102-album-controls"),label=node("label","","Chọn album"),select=node("select");select.setAttribute("aria-label","Chọn album ảnh");
  for(const album of albums){const o=node("option","",album.title);o.value=album.id;select.append(o);}label.append(select);controls.append(label);const detail=node("div","v102-album-detail");gallery.append(controls,detail);
  let selected=0;
  const open=async id=>{const a=albums.find(x=>x.id===id);if(!a||!alive())return;const request=++selected;detail.replaceChildren(node("p","community-muted","Đang tải album…"));try{await albumDetail(a,true,detail,{alive:()=>alive()&&request===selected,showTitle:false});if(alive()&&request===selected)window.traffic13?.event("album",a.id);}catch{if(alive()&&request===selected)detail.replaceChildren(node("p","community-muted","Không tải được album. Hãy chọn lại album."));}};
  select.addEventListener("change",()=>open(select.value));root.append(gallery);void open(select.value);
 }else{gallery.append(node("p","community-muted","Chưa có album ảnh."));root.append(gallery);}
 if(!alive())return true;
 const films=node("section","v102-media-section");films.append(node("h2","","Rạp chiếu phim"));if(videos.length){const grid=node("div","v102-film-grid");grid.append(...videos.map(r=>v1ItemCard(r)));films.append(grid);}else films.append(node("p","community-muted","Chưa có phim trong chuyên mục."));if(videos.length||!recap)root.append(films);return true;
 }
 return false;
}
const V1_VIS=[["members","Nội bộ"],["public","Công khai"],["private","Ẩn"]];
function v1PublicConfirm(o){if(o.visibility==="public"&&!confirm("Xác nhận đã có quyền công bố nội dung và hình ảnh trên Internet?"))throw Error("Đã hủy công khai.");}
function v1EditItem(kind,r,refresh){
 const imageKind=kind!=="video";modal(r?"Sửa nội dung":"Thêm "+V1_KIND[kind],[textField("title","Tiêu đề",true),textarea("body","Chú thích",false),field("event_date","Ngày kỷ niệm","date"),numberField("sort_order","Thứ tự",0,10000),selectField("visibility","Hiển thị",V1_VIS),selectField("status","Duyệt",[["approved","Đã duyệt"],["pending","Chờ duyệt"],["rejected","Từ chối"]]),...(imageKind?[field("file","Ảnh mới (tùy chọn)","file"),textField("media_path","Đường dẫn từ Media Library (tùy chọn)",false,200)]:[field("external_url","Liên kết video HTTPS","url",{required:true})])],r||{sort_order:0,visibility:"members",status:"approved"},async o=>{
 v1PublicConfirm(o);const file=o.file;delete o.file;o.kind=kind;o.body=o.body||"";if(o.external_url&&!link(o.external_url,""))throw Error("Chỉ chấp nhận URL HTTPS.");if(file)o.photo_path=await v1Upload(file);else if(o.media_path){if(!/^v1\/[0-9a-f-]+\/[0-9a-f-]+\.webp$/.test(o.media_path))throw Error("Đường dẫn không hợp lệ");await v1Preload(o.media_path);o.photo_path=o.media_path;}delete o.media_path;if(!r&&["old","now","highlight"].includes(kind)&&!o.photo_path)throw Error("Chọn ảnh hoặc đường dẫn Media Library.");
 await saveRow("ap_v1_items",o,r?.id);await refresh();
 });
}
async function v1ManageItems(root,kinds,id){
 const rows=await fetchRows("ap_v1_items","*",q=>q.in("kind",kinds).order("sort_order").limit(1000));if(!current(id))return;
 for(const kind of kinds){const sec=node("section","subpanel"),list=node("div","list");sec.id="manage-"+kind;sec.append(node("h2","",V1_KIND[kind]),button("+ Thêm",()=>v1EditItem(kind,null,()=>renderModule(currentPage)), "primary"));
 if(["old","now","highlight"].includes(kind)){
 const input=node("input");input.type="file";input.multiple=true;input.accept="image/jpeg,image/png,image/webp";
 const status=node("p","muted","Chọn nhiều ảnh để nhập hàng loạt (mặc định nội bộ, đã duyệt).");
 sec.append(input,button("Nhập các ảnh đã chọn",async()=>{const files=Array.from(input.files);if(!files.length)throw Error("Chọn ảnh trước.");let imported=0;try{for(const file of files){const path=await v1Upload(file);await saveRow("ap_v1_items",{kind,title:file.name.replace(/\.[^.]+$/,"").slice(0,150),photo_path:path,status:"approved",visibility:"members",sort_order:rows.filter(x=>x.kind===kind).length+imported});imported++;status.textContent="Đã nhập "+imported+"/"+files.length;}}catch(e){status.textContent="Dừng sau "+imported+" ảnh. Kiểm tra lỗi rồi chỉ nhập các ảnh còn thiếu.";throw e;}await renderModule(currentPage);}),status);
 }
 for(const r of rows.filter(x=>x.kind===kind)){const c=rowText(r.title,[r.status,r.visibility,"Thứ tự "+r.sort_order].join(" · "));if(r.photo_path){const img=node("img","v1-admin-thumb");img.alt=r.title;c.prepend(img);queueMicrotask(()=>v1Photo(img,r));}c.append(actionRow(button("Sửa",()=>v1EditItem(kind,r,()=>renderModule(currentPage))),button("Xóa mục",async()=>{if(!confirm("Xóa mục khỏi website? Tệp ảnh được giữ lại để quản trị dọn thủ công."))return;requireResult(await db.from("ap_v1_items").delete().eq("id",r.id));await renderModule(currentPage);})));list.append(c);}
 if(!list.children.length)placeholder(list,"Chưa có nội dung.");sec.append(list);root.append(sec);}
}
async function v1Admin(page,root,id){
 if(page==="v1profile"){
 if(!me.member_id){placeholder(root,"Tài khoản chưa liên kết thành viên.");return;}
 const r=requireResult(await db.from("ap_v1_profiles").select("*").eq("member_id",me.member_id).maybeSingle());if(!current(id))return;
 root.append(node("h2","","Thông tin kỷ yếu"),node("p","muted","Chỉ nội dung bạn đồng ý chia sẻ mới xuất hiện trong hồ sơ được phép xem. Họ tên công khai vẫn do quản trị duyệt."),button("Sửa hồ sơ kỷ yếu",()=>modal("Kỷ yếu cá nhân",[textField("occupation","Nghề nghiệp"),textField("city","Nơi sinh sống"),textarea("story","Câu chuyện sau ngày ra trường",false,2000),field("old_file","Ảnh ngày ấy","file"),field("now_file","Ảnh bây giờ","file"),boolField("share_profile","Đồng ý chia sẻ nghề nghiệp, nơi ở và câu chuyện"),boolField("share_birthday","Đồng ý chia sẻ ngày/tháng sinh cho lớp")],r||{share_profile:false,share_birthday:false},async o=>{const data={member_id:me.member_id,occupation:o.occupation||"",city:o.city||"",story:o.story||"",share_profile:o.share_profile==="true",share_birthday:o.share_birthday==="true"};if(o.old_file)data.old_photo=await v1Upload(o.old_file);if(o.now_file)data.now_photo=await v1Upload(o.now_file);requireResult(await db.from("ap_v1_profiles").upsert(data));await renderModule(page);})),node("p","",r?.occupation||""),node("p","",r?.city||""),node("p","",r?.story||""));return;
 }
 if(me.role!=="admin")return;
 if(page==="v1home"){
 const c=requireResult(await db.from("ap_v1_home").select("*").eq("id",1).single());if(!current(id))return;
 root.append(node("h2","","Thiết kế trang chủ"),node("p","muted","Các tiêu đề, menu, chân trang dùng chung cho Kỷ yếu và Thước phim. Ảnh mới lưu riêng trong Supabase."),button("Chỉnh bố cục & nội dung",()=>modal("Giao diện website",[textField("yearbook_title","Tiêu đề Kỷ yếu",true),textField("film_title","Tiêu đề Thước phim",true),textarea("intro","Giới thiệu",true),textField("reunion_title","Tiêu đề slideshow",true),textarea("reunion_intro","Mô tả slideshow",false,1000),textField("old_label","Nhãn Ngày ấy",true,100),textField("new_label","Nhãn Bây giờ",true,100),selectField("reunion_visibility","Quyền xem slideshow",V1_VIS),textField("footer_text","Chân trang",true,200),dateField("next_date","Ngày hội ngộ tiếp theo"),boolField("countdown_on","Hiện đếm ngược"),selectField("accent","Màu nhấn",[["classic","Kỷ yếu cổ điển"],["forest","Xanh lá"],["warm","Đỏ gạch"]])],c,async o=>{if(o.reunion_visibility==="public"&&!confirm("Cho phép hiển thị ảnh đã chọn công khai?"))throw Error("Đã hủy");o.countdown_on=o.countdown_on==="true";o.reunion_intro=o.reunion_intro||"";requireResult(await db.from("ap_v1_home").update(o).eq("id",1).select("id").single());await renderModule(page);}),"primary"));
 const menu=node("section","subpanel");menu.append(node("h2","","Menu & Footer"),node("p","muted","Nhập thứ tự các mã chuyên mục, cách nhau bằng dấu phẩy. Bỏ mã để ẩn khỏi menu; quyền dữ liệu quản lý riêng."));
 menu.append(node("p","",Object.entries(V1_MENU).map(([k,v])=>k+" = "+v).join(" · ")),button("Chỉnh menu",()=>modal("Thứ tự menu",[textarea("menu","Mã chuyên mục",true,500)],{menu:c.menu_keys.join(", ")},async o=>{const keys=[...new Set(o.menu.split(",").map(x=>x.trim()).filter(Boolean))];if(keys.some(k=>!Object.hasOwn(V1_MENU,k)))throw Error("Có mã menu không hợp lệ.");requireResult(await db.from("ap_v1_home").update({menu_keys:keys}).eq("id",1).select("id").single());await renderModule(page);})));root.append(menu);
 await seasonManager(root,c,id);if(current(id))await v1ManageItems(root,["old","now","highlight"],id);return;
 }
 if(page==="v1content"){
 await v1ManageItems(root,["memory","timeline","tribute","video"],id);if(!current(id))return;
 const rows=await fetchRows("ap_v1_comments","id,body,status,target_kind,target_id",q=>q.order("created_at",{ascending:false}).limit(200));if(!current(id))return;root.append(node("h2","","Duyệt bình luận"));
 for(const r of rows){const c=rowText(r.body,r.status+" · "+r.target_kind);c.append(actionRow(...["approved","rejected","pending"].filter(s=>s!==r.status).map(s=>button(({approved:"Duyệt",rejected:"Ẩn",pending:"Chờ duyệt"})[s],async()=>{requireResult(await db.from("ap_v1_comments").update({status:s}).eq("id",r.id).select("id").single());await renderModule(page);}))));root.append(c);}return;
 }
 if(page==="v1system"){
 root.append(node("h2","","Kiểm tra kết nối"),button("Chạy Health Check",async()=>{const [health,home]=await Promise.all([db.rpc("ap_health"),db.from("ap_v1_home").select("id").eq("id",1).single()]);root.append(node("p","",health.error||home.error?"Kiểm tra thất bại":"Database và cấu hình V1.0 phản hồi."));}),node("h2","","Sao lưu"),node("p","muted","Sao lưu đầy đủ bằng công cụ backup và lệnh trong docs/V1-BACKUP.md. Không đưa service key hoặc bản sao lưu vào source. Tệp ảnh không nằm trong SQL dump."),button("Xem nhật ký",()=>navigate("audit")));return;
 }
}
// Minimal standards-based XLSX workbook: OpenXML + ZIP (stored entries), no remote library.
const v1XML=s=>String(s??"").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
function v1Zip(files){
 const te=new TextEncoder(),parts=[],centers=[];let pos=0;
 const crc=b=>{let c=0xffffffff;for(const x of b){c^=x;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;};
 for(const [name,content] of Object.entries(files)){const n=te.encode(name),b=te.encode(content),sum=crc(b),h=new Uint8Array(30),v=new DataView(h.buffer);
 v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint32(14,sum,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);parts.push(h,n,b);
 const ch=new Uint8Array(46),cv=new DataView(ch.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint32(16,sum,true);cv.setUint32(20,b.length,true);cv.setUint32(24,b.length,true);cv.setUint16(28,n.length,true);cv.setUint32(42,pos,true);centers.push(ch,n);pos+=h.length+n.length+b.length;}
 const len=centers.reduce((s,p)=>s+p.length,0),end=new Uint8Array(22),v=new DataView(end.buffer),count=Object.keys(files).length;v.setUint32(0,0x06054b50,true);v.setUint16(8,count,true);v.setUint16(10,count,true);v.setUint32(12,len,true);v.setUint32(16,pos,true);return new Blob([...parts,...centers,end],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
function v1Workbook(rows){
 const sheet='<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((x,j)=>{const ref=String.fromCharCode(65+j)+(i+1);return typeof x==="number"&&Number.isFinite(x)?'<c r="'+ref+'"><v>'+x+'</v></c>':'<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+v1XML(x)+'</t></is></c>';}).join("")+'</row>').join("")+'</sheetData></worksheet>';
 return v1Zip({"[Content_Types].xml":'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',"_rels/.rels":'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',"xl/workbook.xml":'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Bao cao quy" sheetId="1" r:id="rId1"/></sheets></workbook>',"xl/_rels/workbook.xml.rels":'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',"xl/worksheets/sheet1.xml":sheet});
}
function v1ExportExcel(ledger,names,summary,fund,from,to){
 if(ledger.length>=1000)throw Error("Giới hạn 1000 dòng. Chọn kỳ ngắn hơn để xuất đủ.");
 const rows=[["Báo cáo quỹ",fund.name],["Từ ngày",from,"Đến ngày",to],["Đầu kỳ","Thu","Chi","Cuối kỳ"],[...["opening","total_in","total_out","closing"].map(k=>summary?Number(summary[k]):"")],[],["Ngày","Loại","Số tiền","Thành viên","Nội dung","Bút toán đảo"],...ledger.map(r=>[r.occurred_on,r.direction==="in"?"Thu":"Chi",Number(r.amount),names.get(r.member_id)||"",r.description,r.reversal_of||""])];
 const url=URL.createObjectURL(v1Workbook(rows)),a=node("a");a.href=url;a.download="12A5-quy-"+from+"-"+to+".xlsx";a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}

function compareSchoolYears(a,b){
 const start=t=>Number(String(t.years_text||"").match(/(?:19|20)\d{2}/)?.[0]||9999);
 return start(a)-start(b)||String(a.name||"").localeCompare(String(b.name||""),"vi");
}
function drivePreview(raw){
 try{
  const u=new URL(raw);
  if(u.origin!=="https://drive.google.com"||u.username||u.password)return null;
  const id=u.pathname.match(/^\/file\/(?:u\/\d+\/)?d\/([\w-]+)(?:\/|$)/)?.[1]||
   (/^\/(?:open|uc)\/?$/.test(u.pathname)&&u.searchParams.get("id"));
  if(!id||!/^[-\w]{10,200}$/.test(id))return null;
  const preview=new URL("https://drive.google.com/file/d/"+id+"/preview");
  const key=u.searchParams.get("resourcekey");
  if(key)preview.searchParams.set("resourcekey",key);
  return preview.href;
 }catch{return null}
}
const CLASS_RECAP="https://drive.google.com/file/d/1mfc9bBs8sXWJWXr6xYDL1GFKpEWKyIQB/view?usp=sharing";
function recapPanel(raw){
 raw=raw?.trim()||CLASS_RECAP;
 const src=drivePreview(raw);if(!src)return null;
 const original=src.split("?")[0]===drivePreview(CLASS_RECAP);
 const title=original?"Chỉ cần trở về…":"Phim hội khóa 12A5";
 const panel=node("section","recap12"),screen=node("div","cinema-screen"),actions=node("div","cinema-actions");
 const cover=node("button","cinema-cover"),img=node("img");
 cover.type="button";cover.setAttribute("aria-label","Phát phim recap · "+title);
 img.alt="";img.loading="lazy";img.src="assets/class-2006.jpg";
 cover.append(img,node("span","cinema-play","▶"));
 if(original)cover.append(node("span","cinema-time","07:05"));
 const viewer=node("dialog","recap-viewer"),bar=node("div","film-bar");
 viewer.setAttribute("aria-label",title);
 const close=node("button","","✕ Đóng");
 close.type="button";
 bar.append(close,link(raw,"Mở trên Drive ↗"));
 viewer.append(bar);
 cover.setAttribute("aria-haspopup","dialog");
 cover.onclick=()=>{
  if(typeof viewer.showModal!=="function"){window.open(raw,"_blank","noopener,noreferrer");return}
  const frame=node("iframe");frame.title=title;
  frame.allowFullscreen=true;frame.allow="fullscreen; picture-in-picture";frame.src=src;
  viewer.append(frame);viewer.showModal();window.traffic13?.event("film");
 };
 close.onclick=()=>viewer.close();
 viewer.onclose=()=>{viewer.querySelector("iframe")?.remove();if(cover.isConnected)cover.focus({preventScroll:true})};
 screen.append(cover);
 actions.append(link(raw,"Mở trên Google Drive ↗"));
 panel.append(node("p","cinema-label","12A5   /   PHIM HỘI KHÓA"),node("h2","",title));
 if(original)panel.append(node("p","cinema-copy","Có những năm tháng, chỉ cần nhìn lại là thấy mình trẻ hơn."));
 panel.append(screen,actions,viewer);
 return panel;
}
