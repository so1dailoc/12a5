"use strict";
const canEdit=()=>["admin","editor"].includes(me?.role),canFund=()=>["admin","treasurer"].includes(me?.role);
const money=n=>Number(n).toLocaleString("vi-VN")+" ₫";
const dateVN=d=>d?new Date(d.length===10?d+"T00:00:00+07:00":d).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"";
const todayVN=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Ho_Chi_Minh",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const vis=[["private","Riêng tư: quản trị/biên tập"],["members","Nội bộ"],["public","Công khai"]];
const field=(name,label,type="text",options={})=>({name,label,type,...options});
const textField=(name,label,required=false,maxLength=150)=>field(name,label,"text",{required,maxLength});
const selectField=(name,label,choices,required=true)=>field(name,label,"select",{choices,required});
const textarea=(name,label,required=false,maxLength=3000)=>field(name,label,"textarea",{required,maxLength});
const boolField=(name,label)=>selectField(name,label,[["false","Không"],["true","Có"]]);
const dateField=(name,label)=>field(name,label,"date",{required:true});
const numberField=(name,label,min=0,max=1e12)=>field(name,label,"number",{required:true,min,max,step:1});
const uuid=()=>crypto.randomUUID();
let modalBusy=false,modalEpoch=0,publicEpoch=0,viewerItems=[],viewerIndex=0,viewerEpoch=0;
const niceError=e=>e?.code==="42501"?"Không có quyền thực hiện.":e?.code==="23505"?"Dữ liệu bị trùng hoặc đã ghi nhận.":e?.code==="23514"?"Thông tin không đáp ứng ràng buộc dữ liệu.":e?.message?String(e.message).slice(0,180):"Không thực hiện được. Vui lòng kiểm tra và thử lại.";
function button(label,fn,cls="quiet"){const b=node("button",cls,label);b.type="button";b.addEventListener("click",async()=>{if(b.disabled)return;b.disabled=true;try{await fn();}catch(e){say(niceError(e));}finally{b.disabled=false;}});return b;}
function link(url,label){const a=node("a","quiet inline-link",label);try{const u=new URL(url);if(u.protocol!=="https:"||u.username||u.password)return null;a.href=u.href;a.target="_blank";a.rel="noopener noreferrer";return a;}catch{return null;}}
function rowText(title,description){const el=node("div","list-row");const t=node("div");t.append(node("strong","",title),node("small","",description||""));el.append(t);return el;}
function actionRow(...children){const r=node("div","action-row");r.append(...children.filter(Boolean));return r;}
function setBusy(status){modalBusy=status;$("editDialog").querySelectorAll("button").forEach(b=>b.disabled=status);}
function createInput(f,v){
 const l=node("label","",f.label);let el;
 if(f.type==="select"){el=node("select");for(const [value,label] of f.choices){const o=node("option","",label);o.value=value;el.append(o);}el.value=v===undefined||v===null?String(f.choices[0]?.[0]??""):String(v);}
 else if(f.type==="textarea"){el=node("textarea");el.rows=3;el.value=v??"";}
 else{el=node("input");el.type=f.type; if(f.type==="file"){el.accept="image/jpeg,image/png,image/webp";}else if(f.type==="datetime-local"&&v){const d=new Date(v);el.value=new Date(d.getTime()+7*3600000).toISOString().slice(0,16);}else el.value=v??"";}
 el.name=f.name;if(f.type==="search")el.autocomplete="off";el.required=!!f.required;if(f.maxLength)el.maxLength=f.maxLength;if(f.min!==undefined)el.min=f.min;if(f.max!==undefined)el.max=f.max;if(f.step!==undefined)el.step=f.step;l.append(el);return l;
}
function modal(title,fields,values,onSave){
 if(!me||modalBusy)return;const epoch=++modalEpoch,g=generation;const d=$("editDialog"),form=$("editForm");if(d.open)d.close();
 $("dialogTitle").textContent=title;$("dialogStatus").textContent="";
 form.replaceChildren(...fields.map(f=>createInput(f,values?.[f.name])));
 const b=node("button","primary","Lưu");b.type="submit";form.append(b);
 form.onsubmit=async e=>{e.preventDefault();if(modalBusy||g!==generation||epoch!==modalEpoch)return;setBusy(true);$("dialogStatus").textContent="Đang lưu…";
 try{const obj={};for(const f of fields){const el=form.elements[f.name];const v=f.type==="file"?el.files[0]:el.value.trim();obj[f.name]=f.type==="number"?Number(v):f.type==="datetime-local"?(v?new Date(v+":00+07:00").toISOString():null):v===""?null:v;}
 await onSave(obj);if(g===generation&&epoch===modalEpoch){d.close();say("Đã lưu thành công.");}}
 catch(err){if(g===generation&&epoch===modalEpoch)$("dialogStatus").textContent=niceError(err);}
 finally{setBusy(false);}};
 d.showModal();
}
function requireResult(r){if(r.error)throw r.error;return r.data;}
async function fetchRows(table,cols="*",modify=q=>q){const result=await modify(db.from(table).select(cols));return requireResult(result)||[];}
async function saveRow(table,payload,id){const q=id?db.from(table).update(payload).eq("id",id):db.from(table).insert(payload);return requireResult(await q.select("id").single());}
function sortNames(rows,key="display_name"){return rows.slice().sort((a,b)=>AP_LOCALE.byGivenName(a[key],b[key]));}
async function memberChoices(){const rows=await fetchRows("ap_members","id,display_name",q=>q.limit(1000));return [["","Không chọn"],...sortNames(rows).map(x=>[x.id,x.display_name])];}
async function uploadImage(file,avatar=false){
 if(!file)return null;
 const types={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};if(!types[file.type]||file.size>5242880)throw Error("Chỉ nhận JPG, PNG, WebP tối đa 5 MB.");
 const path=(avatar?"avatars/"+me.member_id+"/":"media/")+uuid()+"."+types[file.type];
 const r=await db.storage.from("ap-memory-media").upload(path,file,{upsert:false,contentType:file.type,cacheControl:"60"});requireResult(r);return "storage:"+path;
}
async function mediaFrame(path,caption,cls="media-frame"){
 const frame=node("div",cls);if(!path?.startsWith("storage:")){frame.append(node("span","muted","Chưa chuyển ảnh lên Storage"));return frame;}
 try{const url=await v1Preload(path);const img=node("img");img.alt=caption||"Ảnh kỷ niệm";img.src=url;img.addEventListener("error",()=>{frame.replaceChildren(node("span","muted","Ảnh không tải được. Làm mới để thử lại."));});frame.append(img);}
 catch{frame.append(node("span","muted","Không tải được ảnh"));}return frame;
}
const editors={
 members:{title:"Thành viên",table:"ap_members",fields:[textField("display_name","Họ và tên",true),textField("class_label","Lớp",true,50),textField("location_text","Nơi ở (chỉ nhập khi được đồng ý)",false,200),boolField("listed","Hiển thị danh bạ nội bộ")],initial:{class_label:"12A5",listed:false}},
 teachers:{title:"Thầy cô",table:"ap_teachers",fields:[textField("name","Họ và tên",true),textField("role_label","Vai trò"),textField("years_text","Niên khóa"),selectField("visibility","Hiển thị",vis),field("file","Ảnh thầy cô (tuỳ chọn)","file")],initial:{visibility:"private"}},
 events:{title:"Sự kiện",table:"ap_events",fields:[textField("title","Tên sự kiện",true),field("starts_at","Bắt đầu (giờ Việt Nam)","datetime-local",{required:true}),field("ends_at","Kết thúc (giờ Việt Nam)","datetime-local"),textarea("description","Nội dung"),selectField("status","Trạng thái",[["draft","Bản nháp"],["open","Đang mở"],["closed","Đã đóng"],["archived","Lưu trữ"]]),selectField("visibility","Hiển thị",vis)],initial:{status:"draft",visibility:"private"}},
 albums:{title:"Album",table:"ap_albums",fields:[textField("title","Tên album",true),field("external_url","Liên kết Google Photos (HTTPS)","url"),selectField("visibility","Hiển thị",vis)],initial:{visibility:"private"}}
};
function allowedEdit(page){return page==="members"?me?.role==="admin":canEdit();}
function editResource(page,r){
 const cfg=editors[page];if(!cfg||!allowedEdit(page))return;
 modal((r?"Chỉnh sửa ":"Thêm ")+cfg.title,cfg.fields,r||cfg.initial,async obj=>{
  const file=obj.file;delete obj.file;
  if(page==="members"){obj.listed=obj.listed==="true";if(obj.listed&&!r?.listed&&!confirm("Hiển thị tên và nơi ở trong danh bạ nội bộ cho thành viên đã duyệt?"))throw Error("Đã hủy.");}
  if(page==="events"&&obj.ends_at&&obj.ends_at<obj.starts_at)throw Error("Thời gian kết thúc phải sau bắt đầu.");
  if(page==="albums"&&obj.external_url&&!link(obj.external_url,""))throw Error("Chỉ dùng liên kết HTTPS.");
  if(obj.visibility==="public"&&!confirm("Xác nhận công khai nội dung này lên Internet?"))throw Error("Đã hủy công khai.");
  if(file)obj.image_path=await uploadImage(file);
  await saveRow(cfg.table,obj,r?.id);await loadDirectory(++pageRequest,page);
 });
}
function setupDirectoryActions(page){
 const actions=$("directoryActions");actions.replaceChildren();if(allowedEdit(page)&&editors[page])actions.append(button("+ Thêm "+editors[page].title,()=>editResource(page,null),"primary"));
 if(canEdit()&&page==="albums")actions.append(button("Chuyển ảnh từ thư mục cũ",()=>openLegacyImport()));
}
function directoryCard(page,cfg,r){
 const card=listRow(cfg,r);card.classList.add("directory-card");const a=actionRow();
 if(page==="events")a.append(button("Chương trình / RSVP",()=>eventDetail(r)));
 if(page==="albums")a.append(button("Mở album",()=>albumDetail(r)));
 if(allowedEdit(page)&&editors[page])a.append(button("Chỉnh sửa",()=>editResource(page,r)));
 if(page==="teachers"){card.classList.add("faculty-row");card.querySelector(".list-avatar")?.remove();const g=generation;teacherPortrait(r).then(pic=>{if(g===generation&&card.isConnected)card.prepend(pic);});}
 card.append(a);return card;
}
async function loadAvatar(g=generation){
 const area=$("avatarArea");if(!me?.member_id)return;
 let r;try{r=await db.from("ap_profiles").select("avatar_path").eq("member_id",me.member_id).maybeSingle();}catch{return;}
 if(g!==generation)return;area.replaceChildren();
 const frame=r.data?.avatar_path?await mediaFrame(r.data.avatar_path,me.display_name,"avatar-frame"):node("div","avatar-frame avatar-letter",(me.display_name||"A5").split(" ").at(-1).slice(0,2).toUpperCase());if(g!==generation)return;area.append(frame,button("Đổi ảnh đại diện",()=>modal("Đổi ảnh đại diện",[field("file","Ảnh JPG/PNG/WebP tối đa 5 MB","file",{required:true})],{},async o=>{const memberId=me.member_id,path=await uploadImage(o.file,true);const query=profileExists?db.from("ap_profiles").update({avatar_path:path}).eq("member_id",memberId):db.from("ap_profiles").insert({member_id:memberId,avatar_path:path});requireResult(await query.select("member_id").single());profileExists=true;await loadAvatar(g);}),"quiet"));
}
async function eventDetail(event,publicOnly=false,container=$("directoryDetail")){
 const g=generation,id=pageRequest;container.replaceChildren(node("h2","",event.title),node("p","muted",resources.events.detail(event)));if(!publicOnly)container.scrollIntoView({block:"start",behavior:"smooth"});
 const program=await fetchRows("ap_event_program","id,event_id,sort_order,time_label,title,description,archived",q=>(publicOnly?q.eq("archived",false):q).eq("event_id",event.id).order("sort_order"));
 if(g!==generation||(!publicOnly&&id!==pageRequest))return;
 const list=node("div","list");container.append(node("h2","","Chương trình"),list);
 for(const r of program){const item=rowText((r.archived?"[Đã ẩn] ":"")+(r.time_label?r.time_label+" · ":"")+r.title,r.description);if(!publicOnly&&canEdit())item.append(actionRow(button("Sửa",()=>editProgram(event,r)),button(r.archived?"Hiện lại":"Ẩn",async()=>{await saveRow("ap_event_program",{archived:!r.archived},r.id);await eventDetail(event);})));list.append(item);}
 if(!program.length)placeholder(list,"Chưa có chương trình.");
 if(!publicOnly&&canEdit())container.append(button("+ Thêm mục chương trình",()=>editProgram(event,null),"primary"));
 if(!publicOnly&&me?.member_id&&event.status==="open"&&new Date(event.starts_at)>new Date()){
  const existing=requireResult(await db.from("ap_rsvps").select("status,guests,note").eq("event_id",event.id).eq("member_id",me.member_id).maybeSingle());if(g!==generation||id!==pageRequest)return;
  container.append(button(existing?"Đổi xác nhận tham dự":"Xác nhận tham dự",()=>modal("Xác nhận tham dự",[selectField("status","Tham dự",[["yes","Có"],["maybe","Có thể"],["no","Không"]]),numberField("guests","Số khách đi cùng",0,6),textarea("note","Ghi chú",false,1000)],existing||{status:"yes",guests:0},async o=>{if(o.status==="no")o.guests=0;const q=existing?db.from("ap_rsvps").update(o).eq("event_id",event.id).eq("member_id",me.member_id):db.from("ap_rsvps").insert({...o,event_id:event.id,member_id:me.member_id});requireResult(await q.select("event_id").single());await eventDetail(event);}),"primary"));
  if(existing)container.append(node("p","muted","Xác nhận hiện tại: "+({yes:"Có",maybe:"Có thể",no:"Không"})[existing.status]));
 }
 if(!publicOnly&&canEdit()){
  const [rs,m]=await Promise.all([fetchRows("ap_rsvps","member_id,status,guests,note",q=>q.eq("event_id",event.id).limit(1000)),fetchRows("ap_members","id,display_name",q=>q.limit(1000))]);if(g!==generation||id!==pageRequest)return;
  const names=new Map(m.map(x=>[x.id,x.display_name]));container.append(node("h2","","Danh sách xác nhận ("+rs.length+")"));
  const rl=node("div","list");for(const r of rs)rl.append(rowText(names.get(r.member_id)||r.member_id,({yes:"Có",no:"Không",maybe:"Có thể"})[r.status]+" · "+r.guests+" khách · "+(r.note||"")));container.append(rl);
 }
}
function editProgram(event,r){modal(r?"Sửa chương trình":"Thêm chương trình",[numberField("sort_order","Thứ tự",0,10000),textField("time_label","Giờ"),textField("title","Tiêu đề",true),textarea("description","Nội dung")],r||{sort_order:1},async o=>{await saveRow("ap_event_program",{...o,event_id:event.id},r?.id);await eventDetail(event);});}
async function albumDetail(album,publicOnly=false,container=$("directoryDetail"),options={}){
 const g=generation,id=pageRequest;const alive=()=>g===generation&&(!options.alive||options.alive())&&(publicOnly||id===pageRequest);container.replaceChildren();if(options.showTitle!==false)container.append(node("h2","",album.title));if(!publicOnly)container.scrollIntoView({block:"start",behavior:"smooth"});const external=album.external_url&&link(album.external_url,"Mở Google Photos ↗");if(external)container.append(external);
 const photos=await fetchRows("ap_photos","id,album_id,legacy_path,caption,date_label,tag,archived",q=>(publicOnly?q.eq("archived",false):q).eq("album_id",album.id).order("id").limit(1000));if(!alive())return;
 if(!publicOnly&&canEdit())container.append(button("+ Thêm ảnh",()=>editPhoto(album,null),"primary"));
 const gallerySearch=createInput(field("search","Tìm ảnh theo chú thích / nhãn","search"),"");const search=gallerySearch.querySelector("input");search.placeholder="Nhập chú thích hoặc tên…";search.autocomplete="off";search.spellcheck=false;
 const tags=[...new Set(photos.map(p=>p.tag).filter(Boolean))],tagSelect=createInput(selectField("tag","Nhãn",[["","Tất cả"],...tags.map(t=>[t,t])],false),""),tag=tagSelect.querySelector("select");
 const grid=node("div","photo-grid"),filters=actionRow(gallerySearch,tagSelect),count=node("p","v102-gallery-count"),pager=node("div","v102-gallery-pager");filters.classList.add("v102-gallery-filters");container.append(filters,count,grid,pager);
 let page=0,renderEpoch=0;const size=24;
 const render=()=>{
  if(!alive())return;const epoch=++renderEpoch,matched=photos.filter(p=>AP_LOCALE.matches([p.caption,p.date_label,p.tag].filter(Boolean).join(" "),search.value)&&(!tag.value||p.tag===tag.value));
  const total=Math.max(1,Math.ceil(matched.length/size));page=Math.min(page,total-1);const shown=matched.slice(page*size,(page+1)*size),playable=matched.filter(p=>p.legacy_path?.startsWith("storage:"));
  grid.replaceChildren();pager.replaceChildren();count.textContent=matched.length?"Hiển thị "+(page*size+1)+"–"+(page*size+shown.length)+" / "+matched.length+" ảnh":"Không tìm thấy ảnh.";
  if(!shown.length)placeholder(grid,photos.length?"Không tìm thấy ảnh phù hợp.":"Album chưa có ảnh.");
  const holders=[];
  for(const photo of shown){const item=node("article","photo-card"),holder=node("div","media-frame v102-photo-loading");holder.append(node("span","muted","Đang tải…"));holders.push(holder);
   if(photo.legacy_path?.startsWith("storage:")){const b=node("button","photo-open");b.type="button";b.setAttribute("aria-label","Xem lớn "+(photo.caption||"ảnh kỷ niệm"));b.append(holder);b.addEventListener("click",()=>showViewer(playable,playable.findIndex(p=>p.id===photo.id)));item.append(b);}else item.append(holder);
   item.append(node("strong","",(photo.archived?"[Đã ẩn] ":"")+(photo.caption||"Ảnh kỷ niệm")),node("small","muted",[photo.date_label,photo.tag].filter(Boolean).join(" · ")));
   if(!publicOnly&&canEdit())item.append(actionRow(button("Sửa / tải ảnh",()=>editPhoto(album,photo)),button(photo.archived?"Hiện lại":"Ẩn",async()=>{await saveRow("ap_photos",{archived:!photo.archived},photo.id);await albumDetail(album);})));grid.append(item);
  }
  if(total>1){const prev=button("‹ Trước",()=>{page--;render();}),more=button("Sau ›",()=>{page++;render();});prev.disabled=page===0;more.disabled=page===total-1;pager.append(prev,node("span","","Trang "+(page+1)+"/"+total),more);}
  let next=0;const current=()=>alive()&&epoch===renderEpoch;
  void Promise.all(Array.from({length:Math.min(4,shown.length)},async()=>{while(next<shown.length&&current()){const i=next++,holder=holders[i];try{const frame=await mediaFrame(shown[i].legacy_path,shown[i].caption);if(current()&&holder.isConnected)holder.replaceWith(frame);}catch{if(current()&&holder.isConnected)holder.textContent="Không tải được ảnh";}}}));
 };
 search.addEventListener("input",()=>{page=0;render();});tag.addEventListener("change",()=>{page=0;render();});render();
}
function editPhoto(album,r){modal(r?"Chỉnh sửa ảnh":"Thêm ảnh",[textField("caption","Chú thích",false,300),textField("date_label","Thời gian"),textField("tag","Nhãn"),field("file","Tệp ảnh","file",{required:!r})],r||{},async o=>{const file=o.file;delete o.file;if(file)o.legacy_path=await uploadImage(file);if(!r&&!o.legacy_path)throw Error("Chọn ảnh trước.");await saveRow("ap_photos",{...o,album_id:album.id},r?.id);await albumDetail(album);});}
async function showViewer(items,index){if(!items.length)return;viewerItems=items;viewerIndex=index;const d=$("viewer");if(!d.open)d.showModal();await renderViewer();}
async function renderViewer(){const epoch=++viewerEpoch;const p=viewerItems[viewerIndex];if(!p)return;$("viewerTitle").textContent=p.caption||"Ảnh kỷ niệm";$("photoPosition").textContent=(viewerIndex+1)+"/"+viewerItems.length;$("photoPrev").disabled=viewerIndex===0;$("photoNext").disabled=viewerIndex===viewerItems.length-1;placeholder($("viewerContent"),"Đang tải ảnh…");const f=await mediaFrame(p.legacy_path,p.caption,"viewer-frame");if(epoch===viewerEpoch&&$("viewer").open)$("viewerContent").replaceChildren(f);}
function openLegacyImport(){
 if(!canEdit())return;
 const d=$("editDialog");$("dialogTitle").textContent="Chuyển ảnh cũ lên Storage";$("dialogStatus").textContent="Chọn thư mục 12a5-main. Chỉ ảnh khớp đường dẫn metadata mới được tải. Mỗi ảnh tối đa 5 MB.";
 const form=$("editForm");const input=node("input");input.type="file";input.webkitdirectory=true;input.multiple=true;input.required=true;
 const b=node("button","primary","Kiểm tra và chuyển ảnh");b.type="submit";form.replaceChildren(input,b);d.showModal();const g=generation;
 form.onsubmit=async e=>{e.preventDefault();if(modalBusy||g!==generation)return;setBusy(true);
 try{const [photos,teachers]=await Promise.all([fetchRows("ap_photos","id,legacy_path",q=>q.limit(1000)),fetchRows("ap_teachers","id,image_path",q=>q.limit(1000))]);const files=Array.from(input.files);const jobs=[];
 const norm=p=>String(p||"").replace(/\\/g,"/").replace(/^\.\//,"").toLowerCase();
 for(const [table,column,rows] of [["ap_photos","legacy_path",photos],["ap_teachers","image_path",teachers]])for(const r of rows){const wanted=norm(r[column]);if(!wanted||wanted.startsWith("storage:")||/^https?:/.test(wanted))continue;const exact=files.filter(f=>norm(f.webkitRelativePath).split("/").slice(1).join("/")===wanted);const candidates=exact.length?exact:files.filter(f=>norm(f.name)===wanted.split("/").at(-1));if(candidates.length===1)jobs.push({table,column,r,file:candidates[0]});}
 if(!jobs.length)throw Error("Không tìm thấy ảnh khớp metadata chưa chuyển.");if(!confirm("Tìm thấy "+jobs.length+" ảnh. Tải lên private Storage và cập nhật metadata?"))return;
 let pass=0,failed=0;for(const j of jobs){if(g!==generation)break;try{const path=await uploadImage(j.file);const result=await db.from(j.table).update({[j.column]:path}).eq("id",j.r.id).eq(j.column,j.r[j.column]).select("id").single();requireResult(result);pass++;}catch{failed++;}$("dialogStatus").textContent="Đã chuyển "+pass+" · Lỗi/bỏ qua "+failed+" · Tổng "+jobs.length;}
 $("dialogStatus").textContent="Hoàn tất: "+pass+" ảnh; "+failed+" ảnh lỗi (quá 5 MB, định dạng hoặc quyền). Ảnh không khớp không được tải.";
 }catch(e){$("dialogStatus").textContent=niceError(e);}finally{setBusy(false);}};
}
const settingsDefaults={title:V1_DEFAULT.film_title,intro:V1_DEFAULT.intro,contact:"Liên hệ ban liên lạc lớp để được hỗ trợ tài khoản và thông tin hội khóa.",faq:""};
let ybPhotos=[],ybShown=[],ybLimit=6,ybEra="all",ybViewer=[],ybIndex=0,ybImageEpoch=0,homeTargetPage=null;
const ybFeatured={id:"featured",caption:"Tổng kết năm học 2006",date_label:"Tháng 5 · 2006",url:"assets/class-2006.jpg"};
const ybValid=(g,ep)=>g===generation&&ep===publicEpoch&&!$("publicHome").hidden;
const ybYear=p=>Number(String(p.date_label||"").match(/\b(?:19|20)\d{2}\b/)?.[0]||0);
function ybReset(){
 ybPhotos=[ybFeatured];ybEra="all";ybLimit=6;ybRenderGallery();
 $("yb-teacher-grid").replaceChildren(node("p","yb-empty","Nội dung chưa được công khai."));
 $("yb-program-list").replaceChildren(node("p","yb-empty","Chương trình chưa được công khai."));
 $("yb-program-extra").replaceChildren();$("yb-program-more").hidden=true;
 const a=$("yb-album-link");a.removeAttribute("target");a.removeAttribute("rel");a.href="?view=media";a.textContent="Xem album nội bộ";a.onclick=null;
 $("yb-contact-text").textContent=settingsDefaults.contact;$("yb-faq-text").textContent="Chưa có câu hỏi công khai.";
}
function ybGo(page){homeTargetPage=page;goPortal();}
function ybRenderGallery(){
 const filtered=ybPhotos.filter(p=>ybEra==="all"||(ybYear(p)>0&&(ybEra==="school"?ybYear(p)<=2006:ybYear(p)>2006)));
 ybShown=filtered.slice(0,ybLimit);const grid=$("yb-photo-grid");grid.replaceChildren();
 for(const [i,p] of ybShown.entries()){
  const fig=node("figure"),a=node("a"),cap=node("figcaption","",p.caption||"Ảnh kỷ niệm");a.href=p.url||"#yb-gallery2";
  if(p.url){const im=node("img");im.src=p.url;im.alt=p.caption;im.loading="lazy";a.append(im);}
  else if(p.legacy_path?.startsWith("storage:")){a.append(node("span","yb-photo-missing","Đang tải ảnh…"));mediaFrame(p.legacy_path,p.caption).then(f=>{if(!a.isConnected)return;const img=f.querySelector("img");a.replaceChildren(img||node("span","yb-photo-missing","Không tải được ảnh"));});}
  else a.append(node("span","yb-photo-missing","Ảnh chưa được chuyển lên Storage"));
  if(p.url||p.legacy_path?.startsWith("storage:"))a.addEventListener("click",e=>{e.preventDefault();const playable=ybShown.filter(x=>x.url||x.legacy_path?.startsWith("storage:"));ybOpenViewer(playable,playable.indexOf(p));});
  else {a.removeAttribute("href");a.setAttribute("aria-disabled","true");}
  if(p.date_label)cap.append(node("small","",p.date_label));fig.append(a,cap);grid.append(fig);
 }
 if(!ybShown.length)grid.append(node("p","yb-empty","Chưa có ảnh công khai trong giai đoạn này."));
 $("yb-gallery-filters").hidden=false;$("yb-show-all").hidden=ybShown.length>=filtered.length;
 $("yb-photo-status").textContent="Đang hiển thị "+ybShown.length+" trên "+filtered.length+" ảnh.";
 for(const b of $("yb-gallery-filters").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.era===ybEra));
}
function ybOpenViewer(items,i){if(i<0||!items.length)return;ybViewer=items;ybIndex=i;if(!$("yb-photo-viewer").open)$("yb-photo-viewer").showModal();ybUpdateViewer();}
async function ybUpdateViewer(){
 const p=ybViewer[ybIndex],epoch=++ybImageEpoch;if(!p)return;const img=$("yb-viewer-image");img.alt=p.caption||"Ảnh kỷ niệm";
 $("yb-viewer-caption").textContent=[p.caption,p.date_label,(ybIndex+1)+"/"+ybViewer.length].filter(Boolean).join(" · ");
 $("yb-photo-prev").disabled=$("yb-photo-next").disabled=ybViewer.length<2;
 if(p.url){img.src=p.url;return;}
 const frame=await mediaFrame(p.legacy_path,p.caption);if(epoch!==ybImageEpoch||!$("yb-photo-viewer").open)return;const source=frame.querySelector("img");if(source)img.src=source.src;else $("yb-viewer-caption").textContent+=" · Không tải được ảnh.";
}
async function renderOriginalYearbook(teachers,events,albums,values,g,ep){
 if(!ybValid(g,ep))return;
 $("yb-contact-text").textContent=values.contact;$("yb-faq-text").textContent=values.faq||"Chưa có câu hỏi công khai.";
 const a=$("yb-album-link"),external=albums.map(r=>r.external_url&&link(r.external_url,"Mở album Google Photos")).find(Boolean);
 if(external){a.href=external.href;a.target="_blank";a.rel="noopener noreferrer";a.textContent=external.textContent;a.onclick=null;}
 const grid=$("yb-teacher-grid");if(teachers.length)grid.replaceChildren();
 for(const t of teachers){
  const card=node("article","teacher-card"),initial=node("span","yb-initial",String(t.name||"").split(" ").at(-1).slice(0,1)),info=node("div");
  info.append(node("h3","",t.name),node("small","", [t.role_label,t.years_text].filter(Boolean).join(" · ")));card.append(initial,info);grid.append(card);
  if(t.image_path?.startsWith("storage:"))mediaFrame(t.image_path,t.name).then(f=>{const img=f.querySelector("img");if(img&&ybValid(g,ep)&&card.isConnected)initial.replaceWith(img);});
 }
 const tasks=[];
 if(albums.length)tasks.push((async()=>{
  const rows=await fetchRows("ap_photos","id,album_id,legacy_path,caption,date_label,tag,archived",q=>q.in("album_id",albums.map(a=>a.id)).eq("archived",false).order("id").limit(1000));
  if(!ybValid(g,ep))return;ybPhotos=[ybFeatured,...rows.filter(p=>!String(p.legacy_path||"").toLowerCase().endsWith("/cuoinam12.jpg")&&p.legacy_path!=="cuoinam12.jpg")];ybRenderGallery();
 })());
 if(events.length)tasks.push((async()=>{
  const event=events.find(x=>String(x.starts_at||"").startsWith("2026-07-12"))||events[0];
  const rows=await fetchRows("ap_event_program","time_label,title,description",q=>q.eq("event_id",event.id).eq("archived",false).order("sort_order"));
  if(!ybValid(g,ep)||!rows.length)return;
  const make=r=>{const li=node("li"),d=node("div");d.append(node("strong","",r.title));if(r.description)d.append(node("p","",r.description));li.append(node("span","",r.time_label||"–"),d);return li;};
  $("yb-program-list").replaceChildren(...rows.slice(0,4).map(make));$("yb-program-extra").replaceChildren(...rows.slice(4).map(make));$("yb-program-more").hidden=rows.length<=4;
 })());
 await Promise.allSettled(tasks);
}
function initYearbook(){
 $("yb-film").addEventListener("click",()=>setHomeStyle("film"));
 $("yb-enter").addEventListener("click",()=>ybGo(null));
 for(const a of $("yearbookHome").querySelectorAll("[data-yb-page]"))a.addEventListener("click",e=>{e.preventDefault();ybGo(a.dataset.ybPage);});
 for(const id of ["contact","faq"])$("yb-"+id).querySelector("a").addEventListener("click",()=>{$("yb-"+id+"-info").open=true;});
 $("yb-gallery-filters").addEventListener("click",e=>{const b=e.target.closest("[data-era]");if(b){ybEra=b.dataset.era;ybLimit=6;ybRenderGallery();}});
 $("yb-show-all").addEventListener("click",()=>{ybLimit+=6;ybRenderGallery();});
 $("yearbookHome").querySelector("[data-featured]").addEventListener("click",e=>{e.preventDefault();ybOpenViewer([ybFeatured],0);});
 const d=$("yb-photo-viewer");d.querySelector(".viewer-close").addEventListener("click",()=>d.close());
 d.addEventListener("close",()=>{ybImageEpoch++;$("yb-viewer-image").removeAttribute("src");ybViewer=[];});
 d.addEventListener("click",e=>{if(e.target===d)d.close();});
 const step=n=>{if(ybViewer.length){ybIndex=(ybIndex+n+ybViewer.length)%ybViewer.length;ybUpdateViewer();}};
 $("yb-photo-prev").addEventListener("click",()=>step(-1));$("yb-photo-next").addEventListener("click",()=>step(1));
 d.addEventListener("keydown",e=>{if(e.key==="ArrowLeft")step(-1);if(e.key==="ArrowRight")step(1);});
}

const COMMUNITY_TITLES={teachers:"Góc tri ân thầy cô",memories:"Bức tường ký ức",timeline:"Dòng thời gian thanh xuân",birthdays:"Sinh nhật bạn bè",letters:"Hộp thư thời gian 2036",profile:"Hồ sơ kỷ yếu",members:"Danh sách bạn bè",funds:"Quỹ lớp",messages:"Sổ lưu bút",contact:"Liên hệ ban liên lạc",events:"Thông tin hội khóa",faq:"Câu hỏi thường gặp",media:"Ảnh và phim hội khóa"};
const communityKey=()=>{const k=new URLSearchParams(location.search).get("view");return Object.hasOwn(COMMUNITY_TITLES,k)?k:null;};
let portalIntent=false,communityEpoch=0;
function communityButton(label,fn){return button(label,fn,"community-button");}
function communityControls(){const root=node("div","community-actions");return root;}
async function openCommunity(key){
 publicEpoch++;const ep=++communityEpoch,g=generation;show("login",false);show("portal",false);show("blocked",false);show("publicHome",true);
 v1Chrome(true);
 v1AuthChrome();
 $("communityTitle").textContent=COMMUNITY_TITLES[key];classSEO(key);
 const root=$("communityContent");root.classList.remove("v102-media-page");root.replaceChildren(node("p","community-muted","Đang tải…"));
 if(!db){root.replaceChildren(node("p","community-muted","Chưa kết nối Supabase. Hãy cấu hình và chạy migration 09."));return;}
 try{
 await v1LoadHome();if(ep!==communityEpoch||g!==generation)return;
 if(await v1Community(key,root,ep,g))return;
 const result=requireResult(await db.rpc("ap_web_section",{p_key:key}));
 if(ep!==communityEpoch||g!==generation||$("communityHome").hidden||$("publicHome").hidden)return;
 root.replaceChildren();
 if(result.status==="hidden"){root.append(node("p","community-muted","Chuyên mục chưa được mở."));return;}
 if(result.status==="login"){root.append(node("p","community-muted","Chuyên mục dành cho thành viên lớp 12A5."),communityButton("Vào lớp để xem",()=>goPortal()));return;}
 if(result.status!=="ok")throw Error("Chuyên mục không khả dụng");
 const data=result.data;
 if(key==="members"){
  const search=node("input","community-search");search.type="search";search.autocomplete="off";search.placeholder="Tìm tên có dấu hoặc không dấu";search.setAttribute("aria-label","Tìm tên bạn bè");
  const count=node("p","community-muted"),grid=node("div","community-grid");
  const rows=data.slice().sort((a,b)=>AP_LOCALE.byGivenName(a.name,b.name));const render=()=>{const filtered=rows.filter(r=>AP_LOCALE.matches(r.name,search.value));count.textContent=filtered.length+" thành viên";grid.replaceChildren();for(const r of filtered){const c=node("article","community-card");c.append(node("h3","",r.name),node("small","",r.class));grid.append(c);}if(!filtered.length)grid.append(node("p","community-muted","Chưa có tên phù hợp được phép hiển thị."));};
  search.addEventListener("input",render);root.append(search,count,grid);render();
 }else if(key==="funds"){
  if(me?.status==="active"){await f11Funds(root,()=>ep===communityEpoch&&g===generation&&!$("communityHome").hidden&&!$("publicHome").hidden,false);return;}
  root.append(node("p","community-muted","Sổ quỹ tổng hợp từ các giao dịch đã ghi nhận. Không công bố tên người đóng, khoản đóng cá nhân hoặc nội dung giao dịch."));
  const grid=node("div","community-grid");root.append(grid);for(const f of data){const c=node("article","community-card");c.append(node("h2","",f.name));for(const [label,k] of [["Đầu kỳ","opening"],["Tổng thu","total_in"],["Tổng chi","total_out"],["Số dư","closing"]]){const line=node("p");line.append(node("small","",label+" · "),node("strong","",money(f[k])));c.append(line);}grid.append(c);}if(!data.length)grid.append(node("p","community-muted","Chưa có quỹ hoạt động."));
 }else if(key==="messages"){
  if(me?.member_id){root.append(communityButton("Viết lời nhắn",()=>modal("Viết lưu bút",[textarea("body","Lời nhắn",true,2000)],{},async o=>{requireResult(await db.from("ap_messages").insert({member_id:me.member_id,body:o.body}).select("id").single());await openCommunity(key);say("Lời nhắn đã gửi, chờ ban quản trị duyệt.");})));}
  const grid=node("div","community-grid");root.append(grid);for(const r of data){const c=node("article","community-card");c.append(node("small","",dateVN(r.created_at)),node("p","",r.body));grid.append(c);}if(!data.length)grid.append(node("p","community-muted","Chưa có lời nhắn được phép hiển thị."));
 }else if(key==="events"){
  const grid=node("div","community-grid");root.append(grid);
  for(const e of data){const card=node("article","community-card");card.append(node("h2","",e.title),node("small","",dateVN(e.starts_at)),node("p","",e.description||""));const program=node("div");card.append(communityButton("Xem chương trình",async()=>{const rows=await fetchRows("ap_event_program","time_label,title,description",q=>q.eq("event_id",e.id).eq("archived",false).order("sort_order"));program.replaceChildren(...rows.map(r=>{const d=node("p");d.append(node("small","",r.time_label||""),node("strong","",r.title),node("p","",r.description||""));return d;}));if(!rows.length)program.append(node("p","community-muted","Chưa có chương trình."));}),program);
  if(e.status==="open"&&new Date(e.starts_at)>new Date()){if(me?.member_id)card.append(communityButton("Đăng ký / cập nhật tham dự",()=>modal("Xác nhận tham dự",[selectField("status","Tham dự",[["yes","Có"],["maybe","Có thể"],["no","Không"]]),numberField("guests","Số khách",0,6),textarea("note","Ghi chú",false,1000)],{status:"yes",guests:0},async o=>{if(o.status==="no")o.guests=0;const old=requireResult(await db.from("ap_rsvps").select("status").eq("event_id",e.id).eq("member_id",me.member_id).maybeSingle());const q=old?db.from("ap_rsvps").update(o).eq("event_id",e.id).eq("member_id",me.member_id):db.from("ap_rsvps").insert({...o,event_id:e.id,member_id:me.member_id});requireResult(await q.select("event_id").single());say("Đã lưu xác nhận tham dự.");})));else card.append(communityButton("Vào lớp để đăng ký",()=>goPortal()));}else card.append(node("p","community-muted","Sự kiện đã kết thúc hoặc chưa mở đăng ký."));grid.append(card);}
  if(!data.length)grid.append(node("p","community-muted","Chưa có sự kiện được phép hiển thị."));
 }else if(key==="media"){
  const panel=node("article","community-media"),img=node("img");img.src="assets/class-2006.jpg";img.alt="Ảnh tập thể lớp 12A5 năm 2006";const content=node("div");content.append(node("h2","","Hành trình 20 năm"),node("p","community-content-text",data.content||"Một nơi lưu giữ những khoảnh khắc của lớp 12A5."));
  const links=communityControls();for(const [url,label] of [[data.recap_url,"▶ Xem phim recap"],[data.external_url,"Mở album Google Photos"]]){const a=link(url,label);if(a){a.className="community-button";links.append(a);}}
  if(!links.children.length)links.append(node("p","community-muted","Ban quản trị chưa thêm đường dẫn phim và album."));content.append(links);panel.append(img,content);root.append(panel);
 }else root.append(node("p","community-content-text",data.content||"Ban quản trị chưa cập nhật nội dung."));
 }catch(e){if(ep===communityEpoch&&g===generation)root.replaceChildren(node("p","community-muted","Chưa tải được nội dung. Kiểm tra kết nối và migration 11."));}
}
async function renderWebAdmin(root,id){
 if(me?.role!=="admin")return;
 const sections=await fetchRows("ap_web_sections","key,visibility,content,external_url,recap_url",q=>q.order("key"));if(!current(id))return;
 root.append(node("h2","","Quyền hiển thị website"),node("p","muted","Công khai: mọi người. Nội bộ: tài khoản lớp. Ẩn: không hiển thị trên chuyên mục. Tên và lưu bút phải được cho phép riêng."));
 for(const s of sections){const c=node("section","subpanel");c.append(node("strong","",COMMUNITY_TITLES[s.key]),node("p","muted",({public:"Công khai",members:"Nội bộ",private:"Ẩn"})[s.visibility]),button("Cài đặt",()=>modal(COMMUNITY_TITLES[s.key],[selectField("visibility","Hiển thị",[["public","Công khai"],["members","Nội bộ"],["private","Ẩn"]]),...(["contact","faq","media"].includes(s.key)?[textarea("content","Nội dung",false,6000)]:[]),...(s.key==="media"?[field("external_url","Link album Google Photos","url"),field("recap_url","Link phim Google Drive (để trống sẽ dùng phim gốc 12A5)","url")]:[])],s.key==="media"?{...s,recap_url:s.recap_url||CLASS_RECAP}:s,async o=>{if(o.visibility==="public"&&!confirm("Công khai chuyên mục này? Chỉ công bố nội dung đã được đồng ý."))throw Error("Đã hủy.");for(const k of ["external_url","recap_url"])if(o[k]&&!link(o[k],""))throw Error("Chỉ chấp nhận URL HTTPS.");if(o.recap_url&&new URL(o.recap_url).hostname==="drive.google.com"&&!drivePreview(o.recap_url))throw Error("Hãy dán liên kết của một tệp video Google Drive, không dùng thư mục.");if("content"in o)o.content=o.content||"";requireResult(await db.from("ap_web_sections").update(o).eq("key",s.key).select("key").single());await renderModule("settings");})));root.append(c);}
 const members=await fetchRows("ap_members","id,display_name,web_public",q=>q.limit(1000));if(!current(id))return;
 const section=node("section","subpanel");section.append(node("h2","","Tên được phép công khai trên Google"),node("p","muted","Chỉ bật sau khi có sự đồng ý của từng người. Không công khai số điện thoại, ngày sinh, địa chỉ hoặc email."));
 const search=node("input");search.type="search";search.autocomplete="off";search.placeholder="Tìm thành viên";const list=node("div","list");const render=()=>{list.replaceChildren();for(const m of sortNames(members).filter(m=>AP_LOCALE.matches(m.display_name,search.value))){const row=rowText(m.display_name,m.web_public?"Đã cho phép công khai":"Chưa cho phép");row.append(button(m.web_public?"Thu hồi":"Cho phép",async()=>{if(!m.web_public&&!confirm("Đã được thành viên đồng ý công khai họ tên và lớp?"))return;requireResult(await db.from("ap_members").update({web_public:!m.web_public}).eq("id",m.id).select("id").single());m.web_public=!m.web_public;render();}));list.append(row);}};search.addEventListener("input",render);section.append(search,list);render();root.append(section);
}

async function openPublic(){
 const key=communityKey();if(key)return openCommunity(key);communityEpoch++;$("communityContent").replaceChildren();classSEO();$("communityHome").hidden=true;setHomeStyle(document.documentElement.dataset.themePreset||document.documentElement.dataset.homeStyle,false);v1Chrome(false);v1AuthChrome();v1LoadHome().then(()=>v1RenderHome()).catch(()=>{});
 const g=generation,ep=++publicEpoch;show("portal",false);show("login",false);show("blocked",false);show("publicHome",true);$("publicPortalButton").textContent=session&&!me?"Trạng thái tài khoản":session?(me?.role==="admin"?"AdminCP ↗":"Cổng thành viên ↗"):"Vào lớp ↗";
 ybReset();$("ybLogout").hidden=!session;$("filmLogout").hidden=!session; $("yb-enter").textContent=session&&!me?"Trạng thái tài khoản":session?(me?.role==="admin"?"AdminCP":"Cổng thành viên"):"Vào lớp";
 if(!db){for(const key of ["publicTeachers","publicEvents","publicAlbums"])placeholder($(key),"Bản xem trước · Sau khi kết nối Supabase, nội dung công khai sẽ hiển thị ở đây.");return;}
 try{
 const [settings,teachers,eventRows,albums,eventAccess]=await Promise.all([
 fetchRows("ap_settings","key,value",q=>q.eq("visibility","public").in("key",["site_title","site_intro","site_contact","site_faq"])),
 fetchRows("ap_teachers","id,name,role_label,years_text,image_path",q=>q.eq("visibility","public").order("name").limit(50)),
 fetchRows("ap_events","id,title,starts_at,status,description",q=>q.eq("visibility","public").order("starts_at",{ascending:false}).limit(20)),
 fetchRows("ap_albums","id,title,external_url",q=>q.eq("visibility","public").limit(20)), db.rpc("ap_web_section",{p_key:"events"})]);
 const events=eventAccess.data?.status==="ok"?eventRows:[];
 if(g!==generation||ep!==publicEpoch||$("publicHome").hidden)return;
 const values={...settingsDefaults};for(const r of settings)if(typeof r.value==="string")values[r.key.replace("site_","")]=r.value;
 teachers.sort(compareSchoolYears);
 renderOriginalYearbook(teachers,events,albums,values,g,ep).catch(()=>{});
 $("publicTitle").textContent=values.title;$("publicIntro").textContent=values.intro;$("publicContact").textContent=values.contact;$("publicFaq").textContent=values.faq;v1ApplyConfig();
 for(const [key,rows,kind] of [["publicTeachers",teachers,"teachers"],["publicEvents",events,"events"],["publicAlbums",albums,"albums"]]){
  const target=$(key);target.replaceChildren();if(!rows.length){const empty=node("div","memory-empty");empty.append(node("strong","",({teachers:"Những người đã dìu dắt chúng ta",events:"Gặp nhau để kể tiếp những câu chuyện",albums:"Kỷ niệm của riêng chúng ta"})[kind]),node("p","","Nội dung chưa được công khai."),button("Vào lớp để xem",goPortal,"memory-text-btn"));target.append(empty);continue;}
  for(const r of rows){const card=node("article","memory-card");card.append(node("h3","",resources[kind].name(r)),node("p","",resources[kind].detail(r)));
   if(kind==="teachers"&&r.image_path?.startsWith("storage:")){const picture=await mediaFrame(r.image_path,r.name);if(ep!==publicEpoch||g!==generation)return;card.prepend(picture);}
   if(kind==="events"||kind==="albums"){const details=node("div","public-detail");let expanded=false;card.append(button(kind==="events"?"Xem chương trình →":"Mở album →",async()=>{expanded=!expanded;details.hidden=!expanded;if(expanded){if(kind==="events")await eventDetail(r,true,details);else await albumDetail(r,true,details);}},"memory-text-btn"),details);}
   target.append(card);}
 }
 }catch(e){if(g===generation&&ep===publicEpoch)for(const key of ["publicTeachers","publicEvents","publicAlbums"])placeholder($(key),"Chưa tải được nội dung công khai.");}
}
function goPortal(){$("communityContent").querySelector(".recap12 button[aria-expanded=true]")?.click();portalIntent=!!session;if(!db){$("buildStatus").scrollIntoView({block:"center"});return;}publicEpoch++;show("publicHome",false);if(session){refresh(session).catch(()=>{say("Không kiểm tra được tài khoản.");viewLoadFailed();});}else{show("login",true);$("loginForm").elements.email.focus();}}
function filterAccounts(){const q=$("accountSearch").value;for(const el of $("users").querySelectorAll(".user"))el.hidden=!AP_LOCALE.matches(el.dataset.search,q);}
async function renderModule(page,id=pageRequest){
 const root=$("modulePage");root.replaceChildren();try{
  if(page.startsWith("v1"))await v1Admin(page,root,id);
  if(page==="funds")await f11Funds(root,()=>current(id),true);
  if(page==="messages")await renderMessages(root,id);
  if(page==="traffic")await renderTraffic13(root,id);
  if(page==="settings")await renderSettings(root,id);
  if(page==="reconcile")await renderReconcile(root,id);
  if(page==="audit")await renderAudit(root,id);
 }catch(e){if(id===pageRequest)placeholder(root,niceError(e));}
}
const current=id=>id===pageRequest&&!!me;
async function renderMessages(root,id){
 root.append(node("h2","","Sổ lưu bút"),node("p","muted","Lời nhắn chỉ hiển thị với cộng đồng sau khi được duyệt."));
 if(me.member_id)root.append(button("+ Viết lời nhắn",()=>modal("Lời nhắn của bạn",[textarea("body","Nội dung",true,2000)],{},async o=>{requireResult(await db.from("ap_messages").insert({member_id:me.member_id,body:o.body}).select("id").single());await renderModule("messages");}),"primary"));
 const [messages,members]=await Promise.all([fetchRows("ap_messages","id,member_id,body,status,created_at,web_public",q=>q.order("created_at",{ascending:false}).limit(1000)),fetchRows("ap_members","id,display_name",q=>q.limit(1000))]);if(!current(id))return;
 const names=new Map(members.map(x=>[x.id,x.display_name]));const list=node("div","list");root.append(list);if(!messages.length)placeholder(list,"Chưa có lời nhắn.");
 for(const m of messages){const card=node("article","message-card");card.append(node("strong","",names.get(m.member_id)||"Thành viên"),node("small","muted",dateVN(m.created_at)+" · "+({pending:"Chờ duyệt",approved:"Đã duyệt",rejected:"Từ chối"})[m.status]),node("p","message-body",m.body));if(canEdit())card.append(actionRow(...["approved","rejected","pending"].filter(s=>s!==m.status).map(s=>button(({approved:"Duyệt",rejected:"Ẩn / từ chối",pending:"Chờ duyệt"})[s],async()=>{requireResult(await db.from("ap_messages").update({status:s}).eq("id",m.id).select("id").single());await renderModule("messages");}))));if(me.role==="admin"&&m.status==="approved")card.append(button(m.web_public?"Thu hồi công khai":"Cho phép công khai",async()=>{if(!m.web_public&&!confirm("Đã có sự đồng ý của tác giả và đã rà soát thông tin cá nhân?"))return;requireResult(await db.rpc("ap_web_publish_message",{p_id:m.id,p_public:!m.web_public}));await renderModule("messages");}));list.append(card);}
}
async function renderSettings(root,id){
 if(me.role!=="admin")return;
 root.append(button("Quản lý giao diện, tiêu đề, menu",()=>navigate("v1home")));
 await renderWebAdmin(root,id);
}
async function renderAudit(root,id){
 if(!canFund())return;const rows=await fetchRows("ap_audit_log","id,actor_id,action,entity_id,created_at,detail",q=>q.order("created_at",{ascending:false}).limit(200));if(!current(id))return;root.append(node("h2","","Nhật ký thay đổi"),node("p","muted","Tối đa 200 bản ghi gần nhất. Nhật ký hiện ghi phân quyền, ghi sổ và đối soát."));
 const list=node("div","list");root.append(list);for(const r of rows)list.append(rowText(r.action,dateVN(r.created_at)+" · "+JSON.stringify(r.detail)));if(!rows.length)placeholder(list,"Chưa có nhật ký.");
}
let selectedFund=null,fromDate=null,toDate=null,ledgerRequest=0;
async function renderFunds(root,id){
 root.append(node("h2","","Sổ quỹ lớp"),node("p","muted","Số liệu lấy từ sổ giao dịch đã ghi nhận. Không tự tính tiền từ dấu X hoặc dữ liệu Excel chưa đối soát."));
 if(canFund())root.append(button("+ Tạo quỹ",()=>modal("Tạo quỹ",[textField("code","Mã quỹ",true,40),textField("name","Tên quỹ",true),numberField("opening_balance","Số dư đầu kỳ (VNĐ)",-1e12,1e12),dateField("opening_date","Ngày đầu kỳ"),boolField("active","Kích hoạt")],{opening_balance:0,opening_date:todayVN(),active:false},async o=>{o.active=o.active==="true";await saveRow("ap_funds",o);await renderModule("funds");}),"primary"));
 const funds=await fetchRows("ap_funds","id,code,name,opening_date,opening_balance,active",q=>q.order("name"));if(!current(id))return;
 if(!funds.length){root.append(node("p","empty","Chưa có quỹ. Quản trị viên hoặc thủ quỹ có thể tạo quỹ sau khi xác minh số dư đầu kỳ."));return;}
 if(!funds.some(f=>f.id===selectedFund))selectedFund=funds[0].id;const fund=funds.find(f=>f.id===selectedFund);
 if(!fromDate||fromDate<fund.opening_date)fromDate=fund.opening_date;
 if(!toDate||toDate<fromDate)toDate=todayVN()>=fromDate?todayVN():fromDate;
 const controls=node("div","filter-grid");const sel=createInput(selectField("fund","Chọn quỹ",funds.map(f=>[f.id,f.name+(f.active?"":" · ngừng hoạt động")])),selectedFund);const from=createInput(dateField("from","Từ ngày"),fromDate),to=createInput(dateField("to","Đến ngày"),toDate);
 sel.querySelector("select").addEventListener("change",e=>{selectedFund=e.target.value;fromDate=null;toDate=null;renderModule("funds");});
 controls.append(sel,from,to,button("Xem báo cáo",async()=>{const f=from.querySelector("input").value,t=to.querySelector("input").value;if(!f||!t||f<fund.opening_date||t<f)throw Error("Khoảng thời gian không hợp lệ.");fromDate=f;toDate=t;await renderModule("funds");},"primary"));root.append(controls);
 if(canFund())root.append(actionRow(button("Chỉnh tên / trạng thái",()=>modal("Cài đặt quỹ",[textField("name","Tên quỹ",true),boolField("active","Kích hoạt")],fund,async o=>{await saveRow("ap_funds",{name:o.name,active:o.active==="true"},fund.id);await renderModule("funds");})),button("+ Thu",()=>postTransaction(fund,"in"),"primary"),button("− Chi",()=>postTransaction(fund,"out"),"primary")));
 const request=++ledgerRequest;
 const [report,tx]=await Promise.all([db.rpc("ap_fund_report",{p_fund_id:fund.id,p_from:fromDate,p_to:toDate}),db.from("ap_transactions").select("id,member_id,direction,amount,occurred_on,description,reversal_of").eq("fund_id",fund.id).gte("occurred_on",fromDate).lte("occurred_on",toDate).order("occurred_on",{ascending:false}).limit(1000)]);if(!current(id)||request!==ledgerRequest)return;
 const summary=requireResult(report)?.[0];if(summary){const grid=node("div","money-grid");for(const [label,k] of [["Đầu kỳ","opening"],["Thu","total_in"],["Chi","total_out"],["Cuối kỳ","closing"]]){const card=node("div","subpanel");card.append(node("small","muted",label),node("strong","money",money(summary[k])));grid.append(card);}root.append(grid);const chart=node("div","subpanel v1-fund-chart"),peak=Math.max(1,Number(summary.total_in),Number(summary.total_out));for(const [label,k] of [["Thu","total_in"],["Chi","total_out"]]){const meter=node("meter");meter.min=0;meter.max=peak;meter.value=Math.max(0,Number(summary[k])||0);meter.setAttribute("aria-label",label);chart.append(node("p","",label+" · "+money(summary[k])),meter);}root.append(chart);}else root.append(node("p","muted","Không có báo cáo trong kỳ."));
 const ledger=requireResult(tx)||[];const members=canFund()?await fetchRows("ap_members","id,display_name",q=>q.limit(1000)):[];if(!current(id)||request!==ledgerRequest)return;
 const names=new Map(members.map(x=>[x.id,x.display_name]));
 root.append(node("h2","",canFund()?"Giao dịch trong kỳ":"Giao dịch cá nhân trong kỳ"));
 const list=node("div","list");root.append(actionRow(button("Xuất Excel (.xlsx)",()=>v1ExportExcel(ledger,names,summary,fund,fromDate,toDate)),button("Xuất CSV giao dịch đang xem",()=>exportLedger(ledger,names))),list);
 if(!ledger.length)placeholder(list,"Không có giao dịch trong kỳ theo quyền truy cập.");
 const reversed=new Set(ledger.filter(x=>x.reversal_of).map(x=>x.reversal_of));
 for(const r of ledger){const card=rowText((r.direction==="in"?"+ ":"− ")+money(r.amount)+" · "+r.description,[dateVN(r.occurred_on),names.get(r.member_id),r.reversal_of?"Bút toán đảo":null].filter(Boolean).join(" · "));if(canFund()&&!r.reversal_of&&!reversed.has(r.id)&&fund.active)card.append(button("Đảo giao dịch",()=>reverseTx(fund,r)));list.append(card);}
 if(ledger.length===1000)root.append(node("p","muted","Danh sách giới hạn 1000 giao dịch; lọc kỳ ngắn hơn để xuất đủ. Tổng báo cáo tính trên toàn kỳ."));
 if(canFund()){
  const monthly=node("section","subpanel");monthly.append(node("h2","","Theo dõi đóng quỹ theo tháng"),node("p","muted","Chỉ đếm khoản thu ròng có gán thành viên, không kết luận hoàn thành nghĩa vụ nếu chưa có mức đóng."));
  const monthInput=createInput(field("month","Tháng","month",{required:true}),todayVN().slice(0,7));const target=node("div","list");monthly.append(monthInput,button("Xem tháng",async()=>{
   const m=monthInput.querySelector("input").value;if(!/^\d{4}-\d{2}$/.test(m))throw Error("Chọn tháng.");const start=m+"-01";const [y,n]=m.split("-").map(Number);const end=new Date(Date.UTC(y,n,0)).toISOString().slice(0,10);
   const rs=await fetchRows("ap_transactions","member_id,direction,amount,reversal_of",q=>q.eq("fund_id",fund.id).gte("occurred_on",start).lte("occurred_on",end).limit(1000));if(!current(id))return;
   if(rs.length>=1000){placeholder(target,"Dữ liệu vượt giới hạn; không tính thiếu. Hãy lập báo cáo theo kỳ nhỏ hơn.");return;}
   // Count original receipts and their reversals in month; expense reversals excluded by lookup.
   const reversals=rs.filter(r=>r.reversal_of);const parentIds=[...new Set(reversals.map(r=>r.reversal_of))];let parents=[];for(let i=0;i<parentIds.length;i+=100)parents.push(...await fetchRows("ap_transactions","id,direction",q=>q.in("id",parentIds.slice(i,i+100))));if(!current(id))return;
   const dirs=new Map(parents.map(p=>[p.id,p.direction]));if(reversals.some(r=>!dirs.has(r.reversal_of))){placeholder(target,"Không xác minh được giao dịch gốc.");return;}
   const sum=new Map();for(const r of rs){if(!r.member_id)continue;if(r.direction==="in"&&!r.reversal_of)sum.set(r.member_id,(sum.get(r.member_id)||0)+Number(r.amount));if(r.direction==="out"&&r.reversal_of&&dirs.get(r.reversal_of)==="in")sum.set(r.member_id,(sum.get(r.member_id)||0)-Number(r.amount));}
   target.replaceChildren(...sortNames(members).map(x=>rowText(x.display_name,sum.has(x.id)?money(sum.get(x.id)):"Chưa ghi nhận khoản thu trong tháng")));
  }),target);root.append(monthly);
 }
}
function idempotentRunner(){let previous,request;return obj=>{const key=JSON.stringify(obj);if(key!==previous){request=uuid();previous=key;}return request;};}
async function postTransaction(fund,direction){
 if(!fund.active)throw Error("Quỹ chưa kích hoạt.");const choices=await memberChoices(),request=idempotentRunner();
 modal(direction==="in"?"Ghi khoản thu":"Ghi khoản chi",[selectField("member_id","Thành viên",choices,false),numberField("amount","Số tiền VNĐ",1,1e12),dateField("date","Ngày"),textarea("description","Nội dung",true,500)],{date:todayVN()},async o=>{if(!Number.isSafeInteger(o.amount)||o.amount<1||o.date<fund.opening_date||o.date>todayVN())throw Error("Số tiền hoặc ngày không hợp lệ.");
 if(!confirm("Ghi "+(direction==="in"?"thu ":"chi ")+money(o.amount)+"? Giao dịch không được xóa/sửa trực tiếp."))throw Error("Đã hủy.");
 const p={p_fund_id:fund.id,p_member_id:o.member_id,p_direction:direction,p_amount:o.amount,p_occurred_on:o.date,p_description:o.description};requireResult(await db.rpc("ap_post_transaction",{...p,p_request_id:request(p)}));await renderModule("funds");});
}
function reverseTx(fund,r){const request=idempotentRunner();modal("Đảo giao dịch",[dateField("date","Ngày đảo"),textarea("description","Lý do",true,500)],{date:todayVN()},async o=>{if(!confirm("Tạo bút toán đảo "+money(r.amount)+"? Bản ghi gốc giữ nguyên."))throw Error("Đã hủy.");const p={p_fund_id:fund.id,p_member_id:r.member_id,p_direction:r.direction==="in"?"out":"in",p_amount:Number(r.amount),p_occurred_on:o.date,p_description:o.description,p_reversal_of:r.id};requireResult(await db.rpc("ap_post_transaction",{...p,p_request_id:request(p)}));await renderModule("funds");});}
function exportLedger(rows,names){const clean=v=>{let s=String(v??"");if(/^\s*[=+\-@]/.test(s)||/^[\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};const lines=[["Ngày","Loại","Số tiền","Thành viên","Nội dung","Mã giao dịch"],...rows.map(r=>[r.occurred_on,r.direction,r.amount,names.get(r.member_id)||"",r.description,r.id])].map(r=>r.map(clean).join(",")).join("\r\n");const url=URL.createObjectURL(new Blob(["\ufeff",lines],{type:"text/csv;charset=utf-8"}));const a=node("a");a.href=url;a.download="12A5-giao-dich.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function renderReconcile(root,id){
 if(!canFund())return;root.append(node("h2","","Đối soát dữ liệu cũ"),node("p","muted","Không có giao dịch nào được ghi tự động. Đối chiếu Excel gốc, người nộp, ngày và số tiền trước khi xác nhận."));
 const rows=await fetchRows("ap_import_candidates","source_key,source_sheet,source_cell,source_member_label,member_id,period_label,raw_value,candidate_amount,kind,review_status,review_note",q=>q.order("source_key").limit(1000));if(!current(id))return;
 const list=node("div","list");const search=createInput(field("search","Tìm tên / ô / kỳ","search"),"");const status=createInput(selectField("status","Trạng thái",[["pending","Chờ đối soát"],["approved","Đã ghi sổ"],["rejected","Từ chối"],["all","Tất cả"]]),"pending");const render=()=>{const q=search.querySelector("input").value,st=status.querySelector("select").value;const shown=rows.filter(r=>(st==="all"||r.review_status===st)&&AP_LOCALE.matches([r.source_member_label,r.source_key,r.period_label,r.raw_value].join(" "),q));list.replaceChildren();if(!shown.length)placeholder(list,"Không có dữ liệu phù hợp. File 02_quarantine_review.sql có thể chưa được nhập.");for(const r of shown){const card=rowText((r.source_member_label||"Không xác định thành viên")+" · "+r.source_sheet+"!"+r.source_cell,[r.period_label,r.kind,r.raw_value,r.review_status,r.review_note].filter(Boolean).join(" · "));if(r.review_status==="pending")card.append(actionRow(button("Kiểm tra & ghi sổ",()=>reviewCandidate(r)),button("Từ chối",()=>modal("Từ chối bản ghi",[textarea("note","Lý do",true,500)],{},async o=>{requireResult(await db.rpc("ap_review_candidate",{p_source_key:r.source_key,p_action:"reject",p_note:o.note}));await renderModule("reconcile");}))));list.append(card);}};
 search.addEventListener("input",render);status.addEventListener("change",render);root.append(actionRow(search,status),node("p","muted","Tổng số bản ghi đã tải: "+rows.length),list);render();
}
async function reviewCandidate(r){
 const [funds,choices]=await Promise.all([fetchRows("ap_funds","id,name",q=>q.eq("active",true)),memberChoices()]);if(!funds.length)throw Error("Chưa có quỹ đang hoạt động.");const request=idempotentRunner();modal("Đối soát "+r.source_sheet+"!"+r.source_cell,[selectField("fund_id","Quỹ",funds.map(f=>[f.id,f.name])),selectField("member_id","Thành viên",choices,false),selectField("direction","Loại",[["in","Thu"],["out","Chi"]]),numberField("amount","Số tiền đã xác minh",1,1e12),dateField("date","Ngày thực tế"),textarea("note","Căn cứ đối soát / nội dung",true,500)],{member_id:r.member_id,direction:r.kind==="expense"?"out":"in",amount:r.candidate_amount||"",date:""},async o=>{if(o.direction==="in"&&!o.member_id)throw Error("Khoản thu cần thành viên.");if(!confirm("Đã đối chiếu chứng từ và xác nhận ghi "+money(o.amount)+" vào sổ thật?"))throw Error("Đã hủy.");const p={p_source_key:r.source_key,p_action:"post",p_note:o.note,p_fund_id:o.fund_id,p_member_id:o.member_id,p_direction:o.direction,p_amount:o.amount,p_date:o.date};requireResult(await db.rpc("ap_review_candidate",{...p,p_request_id:request(p)}));await renderModule("reconcile");});
}
function setHomeStyle(style,persist=true){
 const preset=["yearbook","film","christmas","tet"].includes(style)?style:"yearbook", value=preset==="film"?"film":"yearbook", old=document.documentElement.dataset.themePreset;
 document.documentElement.dataset.homeStyle=value;document.documentElement.dataset.themePreset=preset;
 $("yearbookHome").hidden=value!=="yearbook";$("filmHome").hidden=value!=="film";
 $("styleYearbook").setAttribute("aria-pressed",String(value==="yearbook"));$("styleFilm").setAttribute("aria-pressed",String(value==="film"));
 if(persist)try{localStorage.setItem("ap_home_style",preset);localStorage.setItem("ap_v101_theme_choice",preset);}catch{}
 if(typeof v1Chrome==="function")v1Chrome(!!communityKey());
 if(persist&&typeof seasonApply==="function"){if(v1Config.allow_theme_switch===false){seasonApply();return;}seasonApply();if(old!==preset&&!communityKey())v1RenderHome();}
}
function navigatePublicURL(url,{replace=false,historyChange=true,scroll=true}={}){
 portalIntent=false;homeTargetPage=null;pageRequest++;publicEpoch++;communityEpoch++;
 if(historyChange){if(replace)history.replaceState(null,"",url);else history.pushState(null,"",url);}
 const next=openPublic();window.traffic13?.route();if(scroll)window.scrollTo({top:0,behavior:"instant"});return next;
}
function initModules(){
 initYearbook();
 seasonInit(); initV1();
 document.addEventListener("click",e=>{
  const a=e.target.closest("a[data-community],a[data-community-home],a#yb-album-link[href='?view=media']");
  if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target||document.body.dataset.view!=="publicHome")return;
  const url=new URL(a.href,location.href);if(url.origin!==location.origin||url.pathname!==location.pathname)return;
  e.preventDefault();navigatePublicURL(url).catch(()=>say("Không tải được chuyên mục."));
 });
 window.addEventListener("popstate",()=>{if(document.body.dataset.view==="publicHome")navigatePublicURL(location.href,{historyChange:false,scroll:!location.hash}).catch(()=>say("Không tải được chuyên mục."));});
 for(const id of ["ybLogout","filmLogout"])$(id).addEventListener("click",()=>{if(db)db.auth.signOut({scope:"local"}).then(r=>{if(r.error)say("Không đăng xuất được.");});});
 let homeStyle="yearbook";try{homeStyle=localStorage.getItem("ap_home_style")||"yearbook";}catch{}setHomeStyle(homeStyle,false);
 $("styleYearbook").addEventListener("click",()=>setHomeStyle("yearbook"));$("styleFilm").addEventListener("click",()=>setHomeStyle("film"));
 $("publicPortalButton").addEventListener("click",goPortal);$("publicContactEnter").addEventListener("click",goPortal);
 $("homeButton").addEventListener("click",()=>{portalIntent=false;location.href="./";});$("portalButton").addEventListener("click",goPortal);$("publicEnter").addEventListener("click",goPortal);$("publicRefresh").addEventListener("click",()=>openPublic());
 $("accountSearch").addEventListener("input",filterAccounts);$("accountFilter").addEventListener("change",()=>{offset=0;loadUsers();});
 $("dialogClose").addEventListener("click",()=>{if(!modalBusy)$("editDialog").close();});$("editDialog").addEventListener("cancel",e=>{if(modalBusy)e.preventDefault();});
 $("viewerClose").addEventListener("click",()=>$("viewer").close());$("viewer").addEventListener("close",()=>{viewerEpoch++;viewerItems=[];$("viewerContent").replaceChildren();});
 $("photoPrev").addEventListener("click",()=>{if(viewerIndex>0){viewerIndex--;renderViewer();}});$("photoNext").addEventListener("click",()=>{if(viewerIndex<viewerItems.length-1){viewerIndex++;renderViewer();}});
}
init().catch(()=>{say("Không khởi tạo được kết nối.");viewLoadFailed();});

// Keep profile metadata in step with navigation and the existing publishing permissions.
function classSEO(key="",person=null,rows=[]){
 const home="https://12a5hnh.id.vn/",brand="12A5 · THPT Huỳnh Ngọc Huệ";
 const preview=new URLSearchParams(location.search).has("preview");
 const allowed=!preview&&person?.public_index===true;
 const list=rows.filter(r=>r.public_index===true);
 const indexable=!preview&&(!key||allowed||(key==="members"&&list.length>0));
 let title=key?COMMUNITY_TITLES[key]+" · "+brand:"Lớp 12A5 – THPT Huỳnh Ngọc Huệ | Niên khóa 2003–2006";
 let description=key?title+" · Khóa 2003–2006, Đại Lộc.":"Trang của lớp 12A5, Trường THPT Huỳnh Ngọc Huệ, Đại Lộc, niên khóa 2003–2006. Tìm bạn cùng lớp, gặp lại thầy cô và xem những bức ảnh từ ngày đi học.";
 let url=key?home+"?view="+encodeURIComponent(key):home;
 const profileURL=id=>home+"?view=profile&id="+encodeURIComponent(id);
 let data=null;
 if(key==="profile"&&person){
  url=profileURL(person.id);
  if(allowed){
   title=person.name+" · "+brand+" · 2003–2006";
   description=person.name+" là thành viên lớp 12A5, Trường THPT Huỳnh Ngọc Huệ, Đại Lộc, niên khóa 2003–2006.";
   data={"@context":"https://schema.org","@type":"ProfilePage",url,mainEntity:{"@type":"Person",name:person.name,url,memberOf:{"@id":home+"#lop"}}};
  }
 }
 if(key==="members"&&indexable){
  title="Danh sách lớp 12A5 · THPT Huỳnh Ngọc Huệ · 2003–2006";
  description="Tìm bạn học lớp 12A5, Trường THPT Huỳnh Ngọc Huệ, Đại Lộc, niên khóa 2003–2006 theo họ và tên.";
  data={"@context":"https://schema.org","@type":"ItemList",itemListElement:sortNames(list,"name").map((r,i)=>({"@type":"ListItem",position:i+1,url:profileURL(r.id),name:r.name}))};
 }
 document.title=title;
 for(const [attr,value] of Object.entries({"name=robots":indexable?"index,follow":"noindex,follow","name=description":description,"property=og:title":title,"property=og:description":description,"property=og:url":url,"property=og:type":allowed?"profile":"website"})){
  const [k,v]=attr.split("=");document.querySelector('meta['+k+'="'+v+'"]').content=value;
 }
 document.querySelector('link[rel="canonical"]')?.remove();
 if(indexable){const canonical=node("link");canonical.rel="canonical";canonical.href=url;document.head.append(canonical)}
 $("page-schema")?.remove();
 if(data){const ld=node("script");ld.id="page-schema";ld.type="application/ld+json";ld.textContent=JSON.stringify(data).replaceAll("<","\\u003c");document.head.append(ld)}
}

async function teacherPortrait(t){
 const portrait=node("button","faculty-photo");
 portrait.type="button";portrait.setAttribute("aria-label","Xem ảnh lớn · "+t.name);
 const frame=await mediaFrame(t.image_path,t.name,"faculty-source"),img=frame.querySelector("img");
 if(!img)return node("div","faculty-photo faculty-initial",t.name.trim().split(/\s+/).at(-1).slice(0,1));
 portrait.append(img,node("span","faculty-zoom","Xem lớn ↗"));
 portrait.onclick=()=>{
  const dialog=node("dialog","faculty-dialog"),copy=img.cloneNode(true);
  dialog.setAttribute("aria-label",t.name);
  const close=node("button","quiet","Đóng ×");close.type="button";close.onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  dialog.onclose=()=>dialog.remove();
  dialog.append(close,copy,node("strong","",t.name),node("small","",[t.role_label,t.years_text].filter(Boolean).join(" · ")));
  document.body.append(dialog);dialog.showModal();
 };
 return portrait;
}
