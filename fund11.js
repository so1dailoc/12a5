"use strict";
const f11Kinds={monthly:"Quỹ tháng",donation:"Ủng hộ",other:"Thu khác",expense:"Chi"};
const f11Call=async(name,args={})=>requireResult(await db.rpc("ap_v11_"+name,args));
const f11Sum=(rows,fn)=>rows.reduce((s,r)=>s+(fn(r)?Number(r.amount):0),0);
function f11Period(rows,member,year,month){return f11Sum(rows,r=>!r.reversed&&!r.reversal_of&&r.kind==="monthly"&&r.member_id===member&&r.period_year===year&&r.period_month===month);}
function f11Export(rows,name){const url=URL.createObjectURL(v1Workbook(rows)),a=node("a");a.href=url;a.download=name+".xlsx";a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);}
function f11Select(label,choices,val){return createInput(selectField("f11",label,choices),val);}
function f11Value(el){return el.querySelector("input,select").value;}
function f11Info(root,title,val){const el=node("div","f11-stat");el.append(node("small","",title),node("strong","",val));root.append(el);}
let f11Fund=null,f11Year=new Date().getFullYear(),f11Tab="overview";
async function f11Funds(root,alive,adminContext=false){
 const funds=await fetchRows("ap_funds","id,name,code,opening_date,opening_balance,active",q=>q.order("name"));if(!alive())return;
 root.replaceChildren();const header=node("section","f11-head");header.append(node("h2","","Sổ quỹ 12A5"),node("p","","Minh bạch thu chi · 50.000 ₫/tháng"));root.append(header);
 if(!adminContext&&canFund())header.append(button("Quản lý quỹ và nhập Excel",()=>ybGo("funds"),"primary"));
 if(adminContext&&canFund())header.append(button("+ Tạo quỹ",()=>modal("Tạo quỹ",[textField("code","Mã quỹ",true,40),textField("name","Tên quỹ",true),numberField("opening_balance","Số dư đầu kỳ",0,1e12),dateField("opening_date","Ngày đầu kỳ"),boolField("active","Hoạt động")],{opening_date:"2023-09-01",opening_balance:0,active:true},async o=>{await saveRow("ap_funds",{...o,active:o.active==="true"});await f11Funds(root,alive,adminContext);}),"primary"));
 if(!funds.length){root.append(node("p","","Chưa tạo quỹ. Thủ quỹ cần tạo quỹ trước khi ghi sổ."));return;}
 if(!funds.some(x=>x.id===f11Fund))f11Fund=funds[0].id;
 const fund=funds.find(x=>x.id===f11Fund),selector=f11Select("Quỹ",funds.map(x=>[x.id,x.name+(x.active?"":" · đóng")]),fund.id);
 header.append(selector);selector.querySelector("select").onchange=()=>{f11Fund=f11Value(selector);f11Funds(root,alive,adminContext).catch(e=>say(niceError(e)));};
 const loading=node("p","muted","Đang tải sổ quỹ…");root.append(loading);
 const [rows,members,summaryRaw,payment]=await Promise.all([f11Call("ledger",{p_fund:fund.id,p_from:fund.opening_date,p_to:todayVN()}),f11Call("members"),db.rpc("ap_fund_report",{p_fund_id:fund.id,p_from:fund.opening_date,p_to:todayVN()}).then(requireResult),f11Call("payment_info",{p_fund:fund.id})]);if(!alive()||f11Fund!==fund.id)return;loading.remove();
 const summary=summaryRaw[0]||{},valid=rows.filter(r=>!r.reversal_of&&!r.reversed),reload=()=>f11Funds(root,alive,adminContext);
 const grid=node("div","f11-stats");for(const [label,val] of [["Tổng thu",summary.total_in],["Tổng chi",summary.total_out],["Số dư",summary.closing],["Quỹ tháng còn hiệu lực",f11Sum(valid,r=>r.kind==="monthly")],["Ủng hộ còn hiệu lực",f11Sum(valid,r=>r.kind==="donation")]])f11Info(grid,label,money(val||0));root.append(grid);
 const tabs=node("div","f11-tabs"),body=node("section","f11-body");root.append(tabs,body);
 const choices=[["overview","Tổng quan"],["mine","Quỹ của tôi"],["matrix","Ma trận"],["in","Sổ thu"],["out","Sổ chi"],["donation","Ủng hộ"],["report","Báo cáo"]];
 if(adminContext&&canFund())choices.push(["manage","Nhập liệu"],["import","Nhập Excel"],["settings","Cài đặt"]);
 if(!choices.some(x=>x[0]===f11Tab))f11Tab="overview";
 function showTab(key){f11Tab=key;for(const b of tabs.children)b.classList.toggle("active",b.dataset.key===key);body.replaceChildren();
 if(key==="overview"){body.append(node("h3","","Thông tin đóng quỹ"),node("p","","Mức đóng: 50.000 ₫ mỗi tháng. Kỳ được đóng khác ngày thực nhận."));
  if(payment.bank_account){body.append(node("p","",payment.bank_name+" · "+payment.bank_account+" · "+payment.bank_holder),node("p","",payment.payment_note||""),button("Sao chép nội dung chuyển khoản",async()=>{await navigator.clipboard.writeText(payment.bank_account+" · 12A5 "+(me.display_name||"")+" THANG ");say("Đã sao chép.");}));}
  if(payment.qr_path){const img=node("img","f11-qr");img.alt="QR chuyển khoản do thủ quỹ cung cấp";body.append(img);db.storage.from("ap-v11-receipts").createSignedUrl(payment.qr_path,120).then(r=>{if(!r.error&&img.isConnected)img.src=r.data.signedUrl;});}body.append(node("h3","","Giao dịch mới nhất"),f11Rows(rows.slice(0,8),false,fund,reload));}
 else if(key==="mine"){const mine=valid.filter(r=>r.member_id===me.member_id&&r.direction==="in"),g=node("div","f11-stats");f11Info(g,"Đã đóng góp",money(f11Sum(mine,()=>true)));f11Info(g,"Quỹ định kỳ",money(f11Sum(mine,r=>r.kind==="monthly")));f11Info(g,"Ủng hộ",money(f11Sum(mine,r=>r.kind==="donation")));const periods=new Set(mine.filter(r=>r.kind==="monthly").map(r=>r.period_year+"/"+r.period_month));const full=[...periods].filter(p=>{const [y,m]=p.split("/").map(Number);return f11Period(mine,me.member_id,y,m)>=50000;});f11Info(g,"Số kỳ đóng đủ",full.length);body.append(g);f11Matrix(body,rows,members.filter(m=>m.id===me.member_id),false);const notice=node("section","f11-notify");body.append(notice,node("h3","","Lịch sử của tôi"),f11Rows(rows.filter(r=>r.member_id===me.member_id),false,fund,reload));f11Call("notifications",{p_ack:false}).then(items=>{if(!notice.isConnected)return;notice.append(node("h3","","Thông báo đóng góp ("+items.length+(items.length===100?"+":"")+")"));for(const item of items.slice(0,10))notice.append(rowText(item.name+" · "+money(item.amount),item.description+" · "+dateVN(item.occurred_on)));if(items.length)notice.append(button("Đánh dấu đã đọc tất cả",async()=>{await f11Call("notifications",{p_ack:true});notice.replaceChildren(node("p","","Đã đọc thông báo."));}));}).catch(()=>{});}
 else if(key==="matrix")f11Matrix(body,rows,members,true);
 else if(["in","out","donation"].includes(key)){const list=rows.filter(r=>key==="donation"?r.kind==="donation":r.direction===key);f11FilterRows(body,list,adminContext&&canFund(),fund,reload);}
 else if(key==="report")f11Report(body,rows,members,fund,summary);
 else if(key==="manage"){body.append(node("h3","","Nhập giao dịch"),actionRow(button("+ Quỹ tháng",()=>f11Monthly(area,fund,members,rows,reload),"primary"),button("+ Ủng hộ",()=>f11Manual(fund,members,"donation",reload),"primary"),button("+ Thu khác",()=>f11Manual(fund,members,"other",reload)),button("− Khoản chi",()=>f11Manual(fund,members,"expense",reload))));const area=node("div");body.append(area);f11Monthly(area,fund,members,rows,reload);}
 else if(key==="import")f11ImportUI(body,fund,members,rows,reload);
 else if(key==="settings"){body.append(button("Tên và trạng thái quỹ",()=>modal("Cài đặt",[textField("name","Tên",true),boolField("active","Hoạt động")],fund,async o=>{await saveRow("ap_funds",{name:o.name,active:o.active==="true"},fund.id);await reload();})),button("Thông tin chuyển khoản",()=>modal("Thông tin chuyển khoản",[textField("bank","Ngân hàng"),textField("account","Số tài khoản"),textField("holder","Chủ tài khoản"),textarea("note","Hướng dẫn",false,500)],{bank:payment.bank_name,account:payment.bank_account,holder:payment.bank_holder,note:payment.payment_note},async o=>{await f11Call("payment_set",{p_fund:fund.id,p_bank:o.bank,p_account:o.account,p_holder:o.holder,p_note:o.note});await reload();})),button("QR ngân hàng",()=>{const upload=node("input");upload.type="file";upload.accept="image/png,image/jpeg,image/webp";upload.onchange=async()=>{try{const f=upload.files[0],ext={"image/png":"png","image/jpeg":"jpg","image/webp":"webp"}[f?.type];if(!ext||f.size>5242880)throw Error("Chỉ ảnh dưới 5 MB.");const path="qr/"+uuid()+"."+ext;requireResult(await db.storage.from("ap-v11-receipts").upload(path,f,{upsert:false}));await f11Call("qr_set",{p_fund:fund.id,p_path:path});await reload();}catch(e){say(niceError(e));}};body.append(upload);upload.click();}),button("Bỏ QR",async()=>{await f11Call("qr_set",{p_fund:fund.id,p_path:null});await reload();}));}
 }
 for(const [key,label] of choices){const b=button(label,()=>showTab(key));b.dataset.key=key;tabs.append(b);}showTab(f11Tab);
}
function f11Rows(rows,manage,fund,reload){
 const container=node("div","f11-list");if(!rows.length)container.append(node("p","muted","Chưa ghi nhận giao dịch."));
 for(const r of rows){const card=node("article","f11-entry");const top=node("div","f11-entry-top");top.append(node("strong","",r.description),node("b",r.direction==="in"?"f11-in":"f11-out",(r.direction==="in"?"+":"−")+money(r.amount)));card.append(top,node("p","", [r.display_name||r.payer||"Không gán thành viên",dateVN(r.occurred_on),f11Kinds[r.kind]||"Giao dịch cũ",r.period_month?r.period_month+"/"+r.period_year:"",r.reversal_of?"Bút toán đảo":r.reversed?"Đã đảo":""].filter(Boolean).join(" · ")));
 const details=[r.category&&"Danh mục: "+r.category,r.payer&&"Người thực hiện: "+r.payer,r.recipient&&"Người nhận: "+r.recipient,r.original_creator&&"Người nhập cũ: "+r.original_creator,r.recorded_by&&"Người ghi sổ: "+r.recorded_by,r.payment_method&&"Thanh toán: "+r.payment_method,r.source_ref&&"Mã: "+r.source_ref].filter(Boolean);if(details.length)card.append(node("small","",details.join(" · ")));
 if(r.direction==="in"&&!r.reversal_of&&!r.reversed)card.append(button("Biên nhận Excel",()=>f11Export([["BIÊN NHẬN 12A5",fund.name],["Mã",r.source_ref||r.id],["Ngày",r.occurred_on],["Thành viên",r.display_name||r.payer||""],["Số tiền",Number(r.amount)],["Nội dung",r.description]],"12A5-bien-nhan-"+r.id)));
 if(manage&&r.receipt_path)card.append(button("Mở chứng từ",async()=>{const result=requireResult(await db.storage.from("ap-v11-receipts").createSignedUrl(r.receipt_path,60));window.open(result.signedUrl,"_blank","noopener,noreferrer");}));
 if(manage&&fund.active&&!r.reversal_of&&!r.reversed)card.append(button("Đảo giao dịch",()=>{const req=uuid();modal("Đảo giao dịch",[dateField("date","Ngày đảo"),textarea("reason","Lý do",true,500)],{date:todayVN()},async o=>{if(!confirm("Đảo giao dịch "+money(r.amount)+"?"))throw Error("Đã hủy.");requireResult(await db.rpc("ap_post_transaction",{p_request_id:req,p_fund_id:fund.id,p_member_id:r.member_id,p_direction:r.direction==="in"?"out":"in",p_amount:Number(r.amount),p_occurred_on:o.date,p_description:o.reason,p_reversal_of:r.id}));await reload();});}));container.append(card);}
 return container;
}
function f11FilterRows(root,rows,manage,fund,reload){const input=createInput(field("query","Tìm tên / nội dung","search"),""),from=createInput(field("from","Từ ngày","date"),""),to=createInput(field("to","Đến ngày","date"),""),area=node("div"),bar=node("div","f11-controls");bar.append(input,from,to);root.append(bar,area);const draw=()=>area.replaceChildren(f11Rows(rows.filter(r=>AP_LOCALE.matches([r.description,r.display_name,r.payer,r.recipient,r.category].join(" "),f11Value(input))&&(!f11Value(from)||r.occurred_on>=f11Value(from))&&(!f11Value(to)||r.occurred_on<=f11Value(to))),manage,fund,reload));bar.oninput=draw;draw();}
function f11Matrix(root,rows,members,exportable){const year=createInput(numberField("year","Năm",1900,2200),f11Year),search=createInput(field("search","Tìm thành viên","search"),""),area=node("div","f11-matrix");root.append(actionRow(year,search),area);const generate=()=>{const y=Number(f11Value(year));f11Year=y;const list=sortNames(members).filter(m=>AP_LOCALE.matches(m.display_name,f11Value(search)));const table=node("table"),head=node("tr");["Thành viên",...Array.from({length:12},(_,i)=>"T"+(i+1)),"Đã đóng đủ"].forEach(x=>head.append(node("th","",x)));table.append(head);for(const m of list){const tr=node("tr");tr.append(node("th","",m.display_name));let full=0;for(let i=1;i<=12;i++){const a=f11Period(rows,m.id,y,i);if(a>=50000)full++;const td=node("td",a>=50000?"paid":a?"partial":"unpaid",a>=50000?"✓":a?money(a):"—");td.title=money(a);tr.append(td);}tr.append(node("td","",full+"/12"));table.append(tr);}const mobile=node("div","f11-mobile-matrix");for(const member of list){const c=node("article","f11-entry"),g=node("div","f11-mobile-months");c.append(node("strong","",member.display_name));for(let i=1;i<=12;i++){const amt=f11Period(rows,member.id,y,i);g.append(node("div",amt>=50000?"paid":amt?"partial":"unpaid","T"+i+" · "+(amt>=50000?"✓":amt?money(amt):"—")));}c.append(g);mobile.append(c);}area.replaceChildren(table,mobile);};year.oninput=search.oninput=generate;generate();if(exportable)root.append(button("Xuất ma trận Excel",()=>f11Export([["Thành viên",...Array.from({length:12},(_,i)=>"T"+(i+1))],...sortNames(members).map(m=>[m.display_name,...Array.from({length:12},(_,i)=>f11Period(rows,m.id,Number(f11Value(year)),i+1))])],"12A5-ma-tran-"+f11Value(year))));root.append(node("small","muted","✓ đủ 50.000 ₫; số tiền = đóng một phần; — chưa ghi nhận, không mặc định là nợ."));}
function f11Report(root,rows,members,fund,summary){const start=createInput(dateField("start","Từ",true),fund.opening_date),end=createInput(dateField("end","Đến",true),todayVN());root.append(actionRow(start,end));const selected=()=>rows.filter(r=>r.occurred_on>=f11Value(start)&&r.occurred_on<=f11Value(end));const reconciliation=node("div","f11-stats");const compute=()=>{reconciliation.replaceChildren();const parent=new Map(rows.map(r=>[r.id,r]));const sumMethod=kind=>selected().reduce((sum,r)=>{const method=r.payment_method||(r.reversal_of&&parent.get(r.reversal_of)?.payment_method)||"unknown";return sum+(method===kind?Number(r.amount)*(r.direction==="in"?1:-1):0)},0);for(const [label,type] of [["Ròng chuyển khoản","transfer"],["Ròng tiền mặt","cash"],["Ròng phương thức khác","other"],["Ròng chưa xác định","unknown"]])f11Info(reconciliation,label,money(sumMethod(type)));};root.append(node("h3","","Đối chiếu dòng tiền theo phương thức"),node("small","muted","Không phải số dư ngân hàng thực tế; cần đối chiếu sao kê và tiền mặt."),reconciliation);start.oninput=end.oninput=compute;compute();const out=(list,name)=>f11Export([["Mã","Ngày","Chiều","Loại","Thành viên","Tiền","Năm","Tháng","Nội dung","Người thực hiện","Người nhận","Người nhập cũ","Đảo của"],...list.map(r=>[r.source_ref||r.id,r.occurred_on,r.direction,f11Kinds[r.kind]||"Cũ",r.display_name||"",Number(r.amount),r.period_year||"",r.period_month||"",r.description,r.payer||"",r.recipient||"",r.original_creator||"",r.reversal_of||""])],name);root.append(actionRow(button("Sổ tổng hợp",()=>out(selected(),"12A5-so-quy")),button("Sổ thu",()=>out(selected().filter(r=>r.direction==="in"),"12A5-thu")),button("Sổ chi",()=>out(selected().filter(r=>r.direction==="out"),"12A5-chi")),button("Ủng hộ",()=>out(selected().filter(r=>r.kind==="donation"),"12A5-ung-ho")),button("Tổng theo thành viên",()=>f11Export([["Tên","Thu còn hiệu lực"],...members.map(m=>[m.display_name,f11Sum(selected(),r=>r.member_id===m.id&&r.direction==="in"&&!r.reversed&&!r.reversal_of)])],"12A5-thanh-vien")),button("Đối chiếu số dư",async()=>{const s=requireResult(await db.rpc("ap_fund_report",{p_fund_id:fund.id,p_from:f11Value(start),p_to:f11Value(end)}))[0];f11Export([["Đầu kỳ","Thu","Chi","Cuối kỳ"],[+s.opening,+s.total_in,+s.total_out,+s.closing]],"12A5-so-du");}))); }
function f11Monthly(root,fund,members,rows,reload){
 const box=node("form","f11-form"),sel=node("select");sel.multiple=true;sel.size=5;for(const m of sortNames(members)){const opt=node("option","",m.display_name);opt.value=m.id;sel.append(opt);}const label=node("label","","Chọn một hoặc nhiều thành viên (PC: Ctrl để chọn nhiều)");label.append(sel);const year=createInput(numberField("year","Năm",1900,2200),f11Year),date=createInput(dateField("date","Ngày thực nhận"),todayVN()),method=f11Select("Thanh toán",[["transfer","Chuyển khoản"],["cash","Tiền mặt"]],"transfer"),amount=createInput(numberField("amount","Số tiền mỗi tháng (đóng bổ sung nếu cần)",1,50000),50000),months=node("div","f11-months"),total=node("strong","","0 ₫");for(let m=1;m<=12;m++){const lab=node("label",""),c=node("input");c.type="checkbox";c.value=m;lab.append(c,node("span","","T"+m));months.append(lab);}
 const calc=()=>total.textContent=money(sel.selectedOptions.length*months.querySelectorAll("input:checked").length*Number(f11Value(amount)));box.oninput=calc;const submit=node("button","primary","Xác nhận ghi quỹ");submit.type="submit";box.append(label,year,date,method,amount,months,actionRow(button("Chọn cả năm",()=>{months.querySelectorAll("input").forEach(c=>c.checked=true);calc();}),total),submit);root.replaceChildren(box);const req=idempotentRunner();box.onsubmit=async e=>{e.preventDefault();if(submit.disabled)return;try{const list=[];for(const o of sel.selectedOptions)for(const c of months.querySelectorAll("input:checked")){const m=+c.value,y=+f11Value(year),amt=+f11Value(amount);if(f11Period(rows,o.value,y,m)+amt>50000)throw Error(o.text+" đã đóng đủ hoặc vượt mức ở T"+m+"/"+y);list.push({member_id:o.value,kind:"monthly",amount:amt,year:y,month:m,date:f11Value(date),description:"Quỹ tháng "+m+"/"+y,payment_method:f11Value(method)});}if(!list.length)throw Error("Chọn thành viên và tháng.");if(!confirm("Ghi "+list.length+" kỳ, tổng "+total.textContent+"?"))return;submit.disabled=true;const token=req(list);for(let i=0;i<list.length;i++)list[i].request_id=f11DerivedUUID(token,i);await f11Call("post",{p_fund:fund.id,p_rows:list});await reload();}catch(err){say(niceError(err));}finally{submit.disabled=false;}};
}
function f11DerivedUUID(token,i){return token.slice(0,-8)+(parseInt(token.slice(-8),16)+i>>>0).toString(16).padStart(8,"0");}
function f11Manual(fund,members,kind,reload){const req=idempotentRunner();modal("Ghi "+f11Kinds[kind],[selectField("member_id","Thành viên",[["","Không gán"],...sortNames(members).map(m=>[m.id,m.display_name])],false),numberField("amount","Số tiền",1,1e12),dateField("date","Ngày thực tế"),textField("payer",kind==="expense"?"Người thực hiện chi":"Người nộp (nếu ngoài lớp)"),textField("recipient","Người nhận / đơn vị"),textField("category","Danh mục (tự nhập)"),selectField("payment_method","Thanh toán",[["transfer","Chuyển khoản"],["cash","Tiền mặt"],["other","Khác"]]),textarea("description","Nội dung",true,500),field("receipt","Chứng từ ảnh/PDF (tùy chọn)","file")],{date:todayVN()},async o=>{const file=o.receipt;delete o.receipt;let path=null;const request=req({...o,kind,file:file?.name||""});if(!confirm("Ghi "+money(o.amount)+"?"))throw Error("Đã hủy.");if(file){const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","application/pdf":"pdf"}[file.type];if(!ext||file.size>5242880)throw Error("Chứng từ phải là ảnh/PDF dưới 5 MB.");path="receipts/"+request+"."+ext;const up=await db.storage.from("ap-v11-receipts").upload(path,file,{upsert:false});if(up.error&&!/already exists|duplicate/i.test(up.error.message))throw up.error;}await f11Call("post",{p_fund:fund.id,p_rows:[{...o,kind,request_id:request,receipt_path:path}]});await reload();});const input=$("editForm").elements.receipt;if(input)input.accept="image/jpeg,image/png,image/webp,application/pdf";}
function f11ImportUI(root,fund,members,ledger,reload){
 const file=node("input");file.type="file";file.accept=".xlsx";const area=node("div","f11-import");root.append(node("h3","","Nhập Excel · Members, Fund_In, Fund_Out"),node("p","","File được đọc tại trình duyệt. Kiểm tra và xác nhận trước khi gửi. Không nhập nếu sổ đã có khoản tương ứng từ nguồn khác."),file,area);
 file.onchange=async()=>{area.replaceChildren(node("p","","Đang đọc Excel…"));try{
  const data=f11NormalizeImport(await f11ReadExcel(file.files[0]));area.replaceChildren();
  const matched=new Map(),used=new Set(),source=new Map(ledger.filter(r=>r.source_ref).map(r=>[r.source_ref,r])),mapping=node("div","f11-map"),preview=node("div"),confirmBox=node("div");
  const totalIn=f11Sum(data.rows,r=>r.kind!=="expense"),totalOut=f11Sum(data.rows,r=>r.kind==="expense");
  const stats=node("div","f11-stats");f11Info(stats,"Tổng thu nguồn",money(totalIn));f11Info(stats,"Tổng chi nguồn",money(totalOut));f11Info(stats,"Số dòng",data.rows.length);f11Info(stats,"Mã đã có",data.rows.filter(r=>source.has(r.source_ref)).length);area.append(stats,node("p","","Dòng hủy / không hoạt động bỏ qua: "+data.ignored.length),node("h4","","Đối chiếu thành viên"),mapping,preview,confirmBox);
  for(const code of new Set(data.rows.map(r=>r.code).filter(Boolean))){
   const name=data.names.get(code),hits=members.filter(m=>AP_LOCALE.fold(m.display_name)===AP_LOCALE.fold(name)),sel=f11Select(code+" · "+name,[["","— Chưa khớp —"],...sortNames(members).map(m=>[m.id,m.display_name])],hits.length===1?hits[0].id:"");mapping.append(sel);matched.set(code,sel);
  }
  const exception=new Map();for(const r of data.rows.filter(r=>r.exception)){
   const s=f11Select("Kiểm tra "+r.source_ref+" · "+r.description+" · "+money(r.amount),[["","— Xác nhận loại —"],["donation","Ủng hộ"],["other","Thu khác"]],"");exception.set(r.source_ref,s);preview.append(s);
  }
  const details=node("details");details.append(node("summary","","Xem toàn bộ "+data.rows.length+" dòng nguồn"));const list=node("div","f11-list");for(const r of data.rows)list.append(rowText(r.source_ref+" · "+money(r.amount),[r.name||"Không gán",r.date,f11Kinds[r.kind],r.original_period,r.description,source.has(r.source_ref)?"Mã đã có":"Mới"].filter(Boolean).join(" · ")));details.append(list);preview.append(details);
  const check=node("input");check.type="checkbox";const lab=node("label",""," Tôi đã đối chiếu tên, số dư đầu kỳ, khoản chi và khoản thu từng dòng; không có giao dịch cũ cùng nội dung từ nguồn khác.");check.style.cssText="width:auto;display:inline-block;margin-right:8px";lab.style.display="block";lab.prepend(check);confirmBox.append(lab);
  const note=node("p");
  note.setAttribute("role","status");
  note.style.fontWeight="600";
  confirmBox.append(note);
  function review(focus=false){
   let first=null;
   used.clear();
   function issue(el,msg){
    const field=el===check?check:el.querySelector("select");
    field.setAttribute("aria-invalid",String(!!msg));
    field.style.outline=msg&&field!==check?"2px solid #c47928":"";
    if(msg&&!first)first={field,msg};
   }
   for(const [code,s] of matched){
    const id=f11Value(s);
    issue(s,!id?"Chưa chọn thành viên cho "+code:used.has(id)?"Hồ sơ đã được gán hai lần. Kiểm tra "+code:"");
    if(id)used.add(id);
   }
   for(const [ref,s] of exception)issue(s,f11Value(s)?"":"Chọn loại cho "+ref+" trước khi ghi sổ (Ủng hộ hoặc Thu khác).");
   issue(check,check.checked?"":"Hãy tích xác nhận sau khi đối chiếu.");
   note.textContent=first?.msg||"Đã điền đủ thông tin. Hãy kiểm tra lần cuối trước khi ghi.";
   if(first&&focus){first.field.focus();first.field.scrollIntoView({block:"center"});}
   return !first;
  }
  for(const el of [mapping,preview,check])el.addEventListener("change",()=>review());
  review();
  const request=uuid();
  let posted=false;
  const submit=button("Xác nhận ghi sổ / bỏ qua mã giống hệt",async()=>{
   if(posted||!review(true))return;
   try{
   if(!check.checked)throw Error("Cần xác nhận đối chiếu.");used.clear();for(const [code,s] of matched){const id=f11Value(s);if(!id||used.has(id))throw Error("Chưa khớp hoặc trùng hồ sơ: "+code);used.add(id);}
   const list=data.rows.map((r,i)=>{const {code,name,exception:ex,...payload}=r;const kind=ex?f11Value(exception.get(r.source_ref)):r.kind;if(!kind)throw Error("Chưa xác nhận "+r.source_ref);return {...payload,kind,member_id:code?f11Value(matched.get(code)):null,request_id:f11DerivedUUID(request,i)};});
   if(list.some(r=>r.date<fund.opening_date))throw Error("Ngày đầu kỳ quỹ muộn hơn lịch sử Excel. Hãy chọn quỹ phù hợp.");
   if(!confirm("Ghi "+list.length+" dòng vào "+fund.name+"? Tổng nguồn thu "+money(totalIn)+", chi "+money(totalOut)+". Giao dịch trùng giống hệt sẽ bỏ qua."))return;
   note.textContent="Đang ghi sổ…";
   const result=await f11Call("post",{p_fund:fund.id,p_rows:list});
   posted=true;
   submit.hidden=true;
   note.textContent="Đã ghi "+result.posted+" dòng, bỏ qua "+result.skipped+" mã đã có.";
   alert(note.textContent);await reload();
   }catch(err){
    note.textContent=(posted?"Đã ghi sổ. Lỗi tải lại: ":"Chưa xác nhận được kết quả ghi sổ. Kiểm tra sổ trước khi thử lại. ")+niceError(err);
    note.scrollIntoView({block:"center"});
   }
  },"primary");
  confirmBox.append(submit);
 }catch(e){area.replaceChildren(node("p","",niceError(e)));}};
}
function f11AuthInit(){
 const b=$("googleLogin");b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{const redirect=new URL(location.pathname,location.origin);redirect.searchParams.set("oauth","google");const r=await db.auth.signInWithOAuth({provider:"google",options:{redirectTo:redirect.href}});if(r.error)throw r.error;}catch(e){say(niceError(e));b.disabled=false;}};
 $("linkRequestForm").onsubmit=e=>{e.preventDefault();run(e.currentTarget,async()=>{await f11Call("request_link",{p_name:e.currentTarget.elements.requested_name.value.trim()});say("Đã gửi tên để Admin duyệt. Vui lòng chờ.");});};
}
