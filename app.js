"use strict";
const $ = id => document.getElementById(id);
const say = msg => { $("notice").textContent = msg; };
const roles = {member:"Thành viên",editor:"Biên tập viên",treasurer:"Thủ quỹ",admin:"Quản trị viên"};
let db, me, session, generation=0, offset=0, profileExists=false, currentPage="dashboard", pageRequest=0, directoryData=[];
// Only explicitly selected views may reveal the portal chrome. Hide operations never select a view.
let viewLoadTimer;
function selectView(view){
 document.body.dataset.view=view;
 document.body.classList.toggle("public-mode",view==="publicHome"||view==="loading");
 const chrome=view==="portal"||view==="login"||view==="blocked";
 $("portalTopbar").hidden=$("portalFooter").hidden=!chrome;
 $("routeLoading").hidden=view!=="loading";
 if(view!=="loading")clearTimeout(viewLoadTimer);
}
function viewLoadFailed(message="Không thể kết nối. Vui lòng thử lại."){
 if(document.body.dataset.view==="loading"){
  $("routeLoadingText").textContent=message;$("routeRetry").hidden=false;
 }
}
function beginViewLoad(){
 clearTimeout(viewLoadTimer);selectView("loading");
 $("routeLoadingText").textContent="Đang mở trang kỷ niệm…";$("routeRetry").hidden=true;
 viewLoadTimer=setTimeout(()=>viewLoadFailed("Kết nối đang mất nhiều thời gian. Anh có thể thử tải lại."),12000);
}
const show = (id,yes) => { $(id).hidden=!yes; if(yes&&["publicHome","portal","login","blocked"].includes(id))selectView(id); };
function clear(){if(typeof v1ClearProtected==="function")v1ClearProtected();pageRequest++;me=null;profileExists=false; for(const id of ["login","blocked","portal","profile","passwordPanel","admin","dashboard","directory","profilePage","adminNav","adminLabel","publicHome","modulePage","settingsNav","reconcileNav","auditNav"]) show(id,false); $("users").replaceChildren(); $("directoryRows").replaceChildren(); $("stats").replaceChildren(); $("eventPreview").replaceChildren(); $("directoryDetail").replaceChildren(); $("modulePage").replaceChildren(); $("accountSearch").value=""; $("avatarArea").replaceChildren(); $("publicAlbums").replaceChildren(); $("publicTeachers").replaceChildren(); $("publicEvents").replaceChildren(); if($("editDialog").open)$("editDialog").close();if($("viewer").open)$("viewer").close();if($("yb-photo-viewer").open)$("yb-photo-viewer").close();if($("reunionViewer").open)$("reunionViewer").close(); directoryData=[]; $("greeting").textContent=""; $("identity").textContent=""; $("role").textContent=""; for(const id of ["profileForm","passwordForm","loginForm"]) $(id).reset();}
function errorText(e){return e?.code==="42501"?"Không có quyền thực hiện.":e?.code==="23505"?"Thành viên đã liên kết tài khoản khác.":e?.code==="22023"?"Thông tin không hợp lệ, email chưa xác minh hoặc liên kết đã cố định.":"Không thực hiện được. Kiểm tra kết nối và thiết lập, rồi thử lại.";}
async function run(form,action){const b=form.querySelector("button[type=submit],button:not([type])"); if(b?.disabled)return; if(b)b.disabled=true;try{await action();}catch(e){say(errorText(e));}finally{if(b)b.disabled=false;}}
// Auth events may repeat on tab focus, token refresh or a same-origin preview.
// Only a real identity change triggers a full route reset. Shared SDK storage avoids
// duplicated, independently rotated refresh tokens in cloned browser tabs.
let authObserved=false,loginToHome=false,authUid=null,authLatest=null,authEventEpoch=0;
function handleAuthEvent(event,s){
 const uid=s?.user?.id||null;
 if(event==="PASSWORD_RECOVERY"&&s){loginToHome=false;seasonRecovery=true;authObserved=true;authUid=uid;authLatest=s;const t=++authEventEpoch;setTimeout(()=>{if(t===authEventEpoch)showRecovery(s);},0);return;}
 if(seasonRecovery&&s)return;
 if(authObserved&&uid===authUid){authLatest=s;if(uid&&session?.user?.id===uid)session=s;return;}
 authObserved=true;authUid=uid;authLatest=s;const ticket=++authEventEpoch;
 setTimeout(()=>{if(ticket!==authEventEpoch||(seasonRecovery&&authLatest))return;
  if(authLatest&&loginToHome){
   loginToHome=false;
   portalIntent=false;
   homeTargetPage=null;
   currentPage="dashboard";
   history.replaceState(null,"","/");
   window.scrollTo(0,0);
  }
  refresh(authLatest).catch(()=>{say("Không kết nối được. Vui lòng thử lại.");viewLoadFailed();});},0);
}
async function readAccount(g){
 let result;
 for(let attempt=0;attempt<3;attempt++){
  if(g!==generation)return {stale:true};
  try{result=await db.rpc("ap_me");}catch{result={error:{code:"NETWORK_ERROR"}};}
  if(g!==generation)return {stale:true};
  if(result.data&&!result.error)return result;
  if(["PGRST202","42883","42501"].includes(result.error?.code))break;
  if(attempt<2)await new Promise(resolve=>setTimeout(resolve,450*(attempt+1)));
 }
 return result||{error:{code:"NETWORK_ERROR"}};
}
async function refresh(s){
 beginViewLoad();const g=++generation; const same=!!s&&session?.user.id===s.user.id; const wanted=homeTargetPage||(same?currentPage:"dashboard"); session=s;clear();show("logout",!!s);$("portalFooter").textContent="12A5 Alumni Portal · V1.1.2";$("portalButton").hidden=false;$("linkRequestForm").hidden=true;say("");
 if(!s){$("googleLogin").hidden=false;if(typeof seasonRecovery!=="undefined"){seasonRecovery=false;for(const id of ["loginForm","signupToggle","forgotToggle","resendToggle"])$(id).hidden=false;$("recoveryForm").hidden=true;}portalIntent=false;currentPage="dashboard";$("portalButton").textContent="Đăng nhập";await openPublic();return;}
 const {data,error,stale}=await readAccount(g);if(stale||g!==generation)return;
 if(error||!data){
  const missing=["PGRST202","42883"].includes(error?.code);
  console.warn("12A5 ap_me check failed",{code:error?.code||"NO_DATA"});
  const message=missing?"Không tìm thấy hàm ap_me. Quản trị hãy kiểm tra migration đã cài.":"Tạm thời chưa kết nối được để xác minh tài khoản. Không thay đổi quyền hay dữ liệu. Hãy kiểm tra mạng và thử lại.";
  if(!portalIntent){viewLoadFailed(message);return;}
  $("blockedTitle").textContent="Tạm thời chưa xác minh được tài khoản";show("blocked",true);say(message);return;
 }
 me=data;
 if(me.status!=="active"||!roles[me.role]){
  const status=me.status;
  me=null;
  homeTargetPage=null;
  if(!portalIntent){await openPublic();return;}
  $("portalButton").hidden=true;
  $("blockedTitle").textContent=status==="disabled"?"Tài khoản đã bị vô hiệu hóa":status==="rejected"?"Yêu cầu đã bị từ chối":"Tài khoản chờ phân quyền";$("linkRequestForm").hidden=status!=="pending";$("linkRequestForm").reset();show("blocked",true);return;}
 $("greeting").textContent="Xin chào, "+(me.display_name||"Thành viên");
 $("identity").textContent=s.user.email||"";$("role").textContent=roles[me.role];show("passwordPanel",true);
 if(portalIntent&&me.member_id){const r=await db.from("ap_profiles").select("email,phone,birthday,bio").eq("member_id",me.member_id).maybeSingle();if(g!==generation)return;
 if(r.error)say("Không tải được hồ sơ.");else{profileExists=!!r.data;for(const k of ["email","phone","birthday","bio"]) $("profileForm").elements[k].value=r.data?.[k]||"";show("profile",true);}}
 $("portalFooter").textContent+=" · "+roles[me.role];const admin=me.role==="admin";if(admin&&typeof seasonPending==="function")seasonPending(g);
 for(const k of ["v1HomeNav","v1ContentNav","v1SystemNav"])show(k,admin);show("adminNav",admin);show("adminLabel",admin||me.role==="treasurer");show("settingsNav",admin);show("reconcileNav",admin||me.role==="treasurer");show("auditNav",admin||me.role==="treasurer");$("portalButton").textContent=admin?"AdminCP":"Cổng thành viên";
 $("spaceLabel").textContent=admin?"ADMINCP":"CỔNG THÀNH VIÊN";
 homeTargetPage=null;if(!portalIntent){await openPublic();return;}offset=0; show("portal",true);if(me.member_id)loadAvatar(g); await navigate(wanted==="admin"&&!admin?"dashboard":wanted);
}
async function loadUsers(g=generation){
 if(me?.role!=="admin")return;
 const page=offset,filter=$("accountFilter").value;
 $("prev").disabled=true;$("next").disabled=true;
 const [r,m]=await Promise.all([db.rpc("ap_v101_admin_users",{p_filter:$("accountFilter").value,p_offset:page}),db.from("ap_members").select("id,display_name").order("display_name").limit(1000)]);
 if(g!==generation||page!==offset||filter!==$("accountFilter").value)return;
 if(r.error||m.error){placeholder($("users"),"Không tải được danh sách quản trị.");$("prev").disabled=page===0;say("Không tải được danh sách quản trị.");return;}
 $("users").replaceChildren();$("page").textContent="Trang "+(Math.floor(page/50)+1);$("prev").disabled=page===0;$("next").disabled=r.data.length!==50;
 const extra=await f11Call("account_info",{p_ids:r.data.map(u=>u.user_id)}).catch(()=>[]);if(g!==generation||page!==offset||filter!==$("accountFilter").value)return;
 for(const u of r.data){
 const info11=extra.find(x=>x.user_id===u.user_id);if(info11?.requested_name)u.requested_name=info11.requested_name;
  const card=document.createElement("article");card.className="user";card.dataset.search=[u.email,u.display_name,u.requested_name,roles[u.role],info11?.providers?.join(" ")].filter(Boolean).join(" ");const heading=document.createElement("strong");heading.textContent=u.email;card.append(heading);if(info11?.providers?.length)card.append(node("small","","Đăng nhập: "+info11.providers.join(", ")));
  const info=document.createElement("span");info.textContent=(u.display_name||"Chưa liên kết")+" · "+(roles[u.role]||"Chưa phân quyền")+" · "+({active:"Hoạt động",disabled:"Vô hiệu",pending:"Chờ duyệt",unverified:"Chưa xác minh",rejected:"Từ chối"}[u.state]||"Chờ duyệt")+(u.confirmed?"":" · Chưa xác minh email");card.append(info);if(u.requested_name)card.append(node("small","","Tên tự khai: "+u.requested_name));
  if(u.role!=="admin"&&u.user_id!==session.user.id){
   const f=document.createElement("form");
   function select(label,items,current){const l=document.createElement("label");l.textContent=label;const el=document.createElement("select");for(const [v,t] of items){const o=document.createElement("option");o.value=v;o.textContent=t;el.append(o);}el.value=current||"";l.append(el);f.append(l);return el;}
   const member=select("Thành viên",[["","Chọn thành viên"],...m.data.slice().sort((a,b)=>AP_LOCALE.byGivenName(a.display_name,b.display_name)).map(x=>[x.id,x.display_name])],u.member_id);member.required=true;member.disabled=!!u.member_id;
   const role=select("Vai trò",Object.entries(roles).filter(([k])=>k!=="admin"),u.role||"member");
   const active=select("Trạng thái",[["false","Vô hiệu"],["true","Hoạt động"]],String(u.active===true||u.state==="pending"||u.state==="rejected"));
   const b=document.createElement("button");b.type="submit";b.textContent=u.state==="pending"||u.state==="rejected"?"Duyệt / lưu quyền":"Lưu quyền";b.className="primary";f.append(b);
   f.addEventListener("submit",e=>{e.preventDefault();if(active.value==="true"&&!u.confirmed){say("Email chưa xác minh, không thể duyệt.");return;}if(!member.value||!confirm("Xác nhận cập nhật quyền cho "+u.email+"?"))return;run(f,async()=>{const result=await db.rpc("ap_v101_set_account",{p_user_id:u.user_id,p_member_id:member.value,p_role:role.value,p_active:active.value==="true"});if(result.error)throw result.error;if(g!==generation)return;say("Đã cập nhật tài khoản.");await loadUsers(g);await seasonPending(g);});});
   card.append(f);if(u.member_id&&!u.active)card.append(button("Đổi hồ sơ liên kết",()=>modal("Đổi liên kết (chỉ tài khoản đã khóa)",[selectField("member","Hồ sơ",m.data.map(x=>[x.id,x.display_name])),textarea("reason","Lý do",true,500)],{member:u.member_id},async o=>{await f11Call("relink",{p_user:u.user_id,p_member:o.member,p_reason:o.reason});await loadUsers(g);})));if(!u.active&&u.state!=="rejected")card.append(button("Từ chối yêu cầu",async()=>{if(!confirm("Từ chối yêu cầu này? Không xóa tài khoản."))return;await v1Rpc("ap_v101_reject",{p_user_id:u.user_id});await loadUsers(g);await seasonPending(g);}));
  }
  $("users").append(card);
 }
 filterAccounts();
}
const resources={
 members:{title:"Thành viên",table:"ap_members",cols:"id,display_name,class_label,location_text,listed",sort:"display_name",icon:"♙",name:r=>r.display_name,detail:r=>[r.class_label,r.location_text,me?.role==="admin"?(r.listed?"Danh bạ nội bộ":"Chưa hiển thị danh bạ"):null].filter(Boolean).join(" · ")},
 teachers:{title:"Thầy cô",table:"ap_teachers",cols:"id,name,role_label,years_text,image_path,visibility",sort:"name",icon:"▤",name:r=>r.name,detail:r=>[r.role_label,r.years_text,r.visibility?({private:"Riêng tư",members:"Nội bộ",public:"Công khai"})[r.visibility]:null].filter(Boolean).join(" · ")},
 events:{title:"Sự kiện",table:"ap_events",cols:"id,title,starts_at,ends_at,status,description,visibility",sort:"starts_at",icon:"▦",name:r=>r.title,detail:r=>[new Date(r.starts_at).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}),({draft:"Bản nháp",open:"Đang mở",closed:"Đã đóng",archived:"Lưu trữ"})[r.status],r.description,r.visibility?({private:"Riêng tư",members:"Nội bộ",public:"Công khai"})[r.visibility]:null].filter(Boolean).join(" · ")},
 albums:{title:"Kỷ niệm",table:"ap_albums",cols:"id,title,visibility,external_url",sort:"title",icon:"▧",name:r=>r.title,detail:r=>"Album kỷ niệm"+(r.visibility?" · "+({private:"Riêng tư",members:"Nội bộ",public:"Công khai"})[r.visibility]:"")},
 funds:{title:"Quỹ lớp",table:"ap_funds",cols:"id,name,code,active,opening_balance,opening_date",sort:"name",icon:"₫",name:r=>r.name,detail:r=>[r.code,r.active?"Đang hoạt động":"Chưa hoạt động"].filter(Boolean).join(" · ")}
};
const labels={v1home:"Quản lý trang chủ",v1content:"Quản lý ký ức",v1system:"Hệ thống",v1profile:"Kỷ yếu & riêng tư",messages:"Sổ lưu bút",settings:"Cài đặt website",reconcile:"Đối soát quỹ",audit:"Nhật ký",dashboard:"Tổng quan",admin:"Quản lý tài khoản",profilePage:"Hồ sơ & bảo mật",...Object.fromEntries(Object.entries(resources).map(([k,v])=>[k,v.title]))};
function node(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
function placeholder(target,msg){target.replaceChildren(node("p","empty",msg));}
function listRow(cfg,r){const item=node("article","list-row");item.append(node("span","list-avatar",cfg.icon));const body=node("div");body.append(node("strong","",cfg.name(r)),node("small","",cfg.detail(r)||""));item.append(body);return item;}
async function navigate(page){
 if(!me||me.status!=="active"||!Object.hasOwn(labels,page)||(page==="admin"&&me.role!=="admin"))return;
 if((["v1home","v1content","v1system"].includes(page)&&me.role!=="admin")||(page==="settings"&&me.role!=="admin")||(["reconcile","audit"].includes(page)&&!["admin","treasurer"].includes(me.role)))return;
 currentPage=page;const id=++pageRequest;show("publicHome",false);show("login",false);show("portal",true);
 $("directoryDetail").replaceChildren();$("modulePage").replaceChildren();
 for(const name of ["dashboard","directory","admin","profilePage","modulePage"])show(name,false);
 document.querySelectorAll("#nav [data-page]").forEach(b=>{if(b.dataset.page===page)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});
 $("pageHeading").textContent=labels[page];$("breadcrumb").textContent=(me.role==="admin"?"ADMINCP":"12A5")+" / "+labels[page].toUpperCase();
 $("nav").closest(".sidebar").classList.remove("menu-open");$("menuToggle").setAttribute("aria-expanded","false");
 if(page==="dashboard"){show("dashboard",true);await loadDashboard(id);}
 else if(page==="admin"){show("admin",true);await loadUsers();}
 else if(page==="profilePage"){show("profilePage",true);}
 else if(["funds","messages","settings","reconcile","audit","v1home","v1content","v1system","v1profile"].includes(page)){show("modulePage",true); await renderModule(page,id);}
 else {show("directory",true);$("directoryTitle").textContent=labels[page];$("directorySearch").value="";await loadDirectory(id,page);}
}
async function loadDashboard(id=pageRequest){
 const g=generation;const container=$("stats");container.replaceChildren();
 for(const key of ["members","teachers","events","albums"]){
  const r=resources[key];const card=node("button","stat glass");card.type="button";card.dataset.page=key;
  const top=node("span","stat-top");top.append(node("span","",r.title),node("span","stat-icon",r.icon));
  const val=node("strong","","…");card.append(top,val,node("small","","Có quyền xem"));container.append(card);
  db.from(r.table).select("id",{count:"exact",head:true}).then(res=>{if(id!==pageRequest||g!==generation)return;val.textContent=res.error||res.count===null?"—":String(res.count);if(res.error||res.count===null)card.lastChild.textContent="Không tải được";}).catch(()=>{if(id===pageRequest&&g===generation){val.textContent="—";card.lastChild.textContent="Không tải được";}});
 }
 const target=$("eventPreview");placeholder(target,"Đang tải…");
 const cfg=resources.events;
 try{const r=await db.from(cfg.table).select(cfg.cols).order(cfg.sort,{ascending:false}).limit(3);
 if(id!==pageRequest||g!==generation)return;
 if(r.error)placeholder(target,"Không tải được sự kiện.");else if(!r.data.length)placeholder(target,"Chưa có sự kiện trong phạm vi truy cập.");else target.replaceChildren(...r.data.map(x=>listRow(cfg,x)));
 }catch{if(id===pageRequest&&g===generation)placeholder(target,"Không tải được sự kiện.");}
}
function renderDirectory(){const cfg=resources[currentPage];if(!cfg)return;const q=$("directorySearch").value.trim();const rows=directoryData.filter(r=>AP_LOCALE.matches(cfg.name(r)+" "+cfg.detail(r),q));
 if(!rows.length)placeholder($("directoryRows"),q?"Không tìm thấy kết quả.":"Không có dữ liệu trong phạm vi quyền truy cập.");else $("directoryRows").replaceChildren(...rows.map(r=>directoryCard(currentPage,cfg,r)));
}
async function loadDirectory(id=pageRequest,page=currentPage){
 const cfg=resources[page];if(!cfg)return;const g=generation;
 directoryData=[];setupDirectoryActions(page);placeholder($("directoryRows"),"Đang tải…");$("directoryNote").textContent="Dữ liệu theo quyền truy cập · chỉ xem";
 try{const r=await db.from(cfg.table).select(cfg.cols).order(cfg.sort).limit(1000);
 if(id!==pageRequest||g!==generation||page!==currentPage)return;
 if(r.error){placeholder($("directoryRows"),"Không tải được dữ liệu.");return;}
 directoryData=r.data;if(page==="members"||page==="teachers")directoryData.sort((a,b)=>AP_LOCALE.byGivenName(cfg.name(a),cfg.name(b)));$("directoryNote").textContent=directoryData.length+" mục"+(directoryData.length===1000?" (tối đa 1000 mục)":"")+" · "+((page==="members"||page==="teachers")?"sắp xếp theo tên":"dữ liệu theo quyền");renderDirectory();
 }catch{if(id===pageRequest&&g===generation)placeholder($("directoryRows"),"Không tải được dữ liệu.");}
}
function applyTheme(theme){document.documentElement.dataset.theme=theme;$("theme").replaceChildren(document.createTextNode(theme==="dark"?"☀ ":"☾ "),node("span","",theme==="dark"?"Sáng":"Tối"));$("theme").setAttribute("aria-label",theme==="dark"?"Chuyển sang giao diện sáng":"Chuyển sang giao diện tối");try{localStorage.setItem("ap_theme",theme);}catch{}}
async function init(){
 beginViewLoad();$("routeRetry").addEventListener("click",()=>location.reload());
 let theme="light";try{theme=localStorage.getItem("ap_theme")==="dark"?"dark":"light";}catch{}applyTheme(theme);
 $("theme").addEventListener("click",()=>applyTheme(document.documentElement.dataset.theme==="dark"?"light":"dark"));
 $("menuToggle").addEventListener("click",()=>{const open=$("nav").closest(".sidebar").classList.toggle("menu-open");$("menuToggle").setAttribute("aria-expanded",String(open));});
 document.addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b)navigate(b.dataset.page).catch(()=>say("Không tải được trang."));});
 $("refreshDashboard").addEventListener("click",()=>refresh(session).catch(()=>say("Không kết nối được.")));
 $("reloadDirectory").addEventListener("click",()=>loadDirectory(++pageRequest));
 $("directorySearch").addEventListener("input",renderDirectory);
 initModules();
 const c=window.AP_CONFIG;
 if(!window.supabase||!c||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(c.url)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(c.key)||c.key.includes("PASTE")){const banner=$("buildStatus");
 banner.hidden=false;
 banner.textContent="12A5 V1.1.2 · Chế độ xem trước. "+(!window.supabase?"Không tải được thư viện Supabase từ cdn.jsdelivr.net. Kiểm tra mạng rồi tải lại.":"Đang chờ kết nối dữ liệu lớp.")+" Đăng nhập và quản lý đang tạm ẩn.";
 await openPublic();return;}
 db=window.supabase.createClient(c.url,c.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 seasonAuthInit();f11AuthInit();
 loginToHome=new URLSearchParams(location.search).get("oauth")==="google";
 $("loginForm").addEventListener("submit",e=>{e.preventDefault();const f=e.currentTarget;run(f,async()=>{loginToHome=true;let r;try{r=await db.auth.signInWithPassword({email:f.elements.email.value.trim(),password:f.elements.password.value});}catch(err){loginToHome=false;throw err;}finally{f.elements.password.value="";}if(r.error){loginToHome=false;say(r.error.code==="email_not_confirmed"?"Email chưa xác minh. Hãy gửi lại thư xác minh.":"Đăng nhập không thành công. Kiểm tra email, mật khẩu hoặc kết nối.");return;}});});
 $("logout").addEventListener("click",async()=>{const r=await db.auth.signOut({scope:"local"});if(r.error)say("Không đăng xuất được. Hãy đóng tab và thử lại.");});
 $("retry").addEventListener("click",async()=>{try{const r=await db.auth.getSession();if(r.error){say("Không thể lấy lại phiên, vui lòng thử lại.");return;}await refresh(r.data.session);}catch{say("Không kết nối được, vui lòng thử lại.");}});
 $("profileForm").addEventListener("submit",e=>{e.preventDefault();const f=e.currentTarget,g=generation;run(f,async()=>{const memberId=me.member_id, record={};for(const k of ["email","phone","birthday","bio"])record[k]=f.elements[k].value.trim()||null;const query=profileExists?db.from("ap_profiles").update(record).eq("member_id",memberId):db.from("ap_profiles").insert({member_id:memberId,...record});const {data,error}=await query.select("member_id").single();if(error||!data)throw error||new Error("No row saved");if(g===generation){profileExists=true;say("Đã lưu hồ sơ.");}});});
 $("passwordForm").addEventListener("submit",e=>{e.preventDefault();const f=e.currentTarget;run(f,async()=>{if(f.elements.password.value!==f.elements.confirm.value){say("Mật khẩu nhập lại chưa khớp.");return;}const {error}=await db.auth.updateUser({password:f.elements.password.value});f.reset();if(error)throw error;say("Đã đổi mật khẩu.");});});
 $("reloadUsers").addEventListener("click",()=>loadUsers());
 $("prev").addEventListener("click",()=>{offset=Math.max(0,offset-50);loadUsers();});
 $("next").addEventListener("click",()=>{offset+=50;loadUsers();});
 db.auth.onAuthStateChange(handleAuthEvent);
}

