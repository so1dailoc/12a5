"use strict";
// Minimal OOXML reader: ZIP central directory, store/deflate, shared and inline strings.
// No network transfer; only normalized, user-reviewed rows are submitted.
async function f11ReadExcel(file){
 if(file.size>20*1024*1024)throw Error("Excel tối đa 20 MB.");
 const a=new Uint8Array(await file.arrayBuffer()),v=new DataView(a.buffer),u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
 let end=a.length-22;while(end>=Math.max(0,a.length-65557)&&u32(end)!==0x06054b50)end--;
 if(end<0||u32(end)!==0x06054b50)throw Error("Không phải XLSX hợp lệ.");
 let pos=u32(end+16);const entries=new Map(),dec=new TextDecoder();
 for(let n=0;n<u16(end+10);n++){
  if(u32(pos)!==0x02014b50)throw Error("ZIP lỗi.");
  const name=dec.decode(a.slice(pos+46,pos+46+u16(pos+28)));
  entries.set(name,{method:u16(pos+10),size:u32(pos+20),raw:u32(pos+24),local:u32(pos+42)});
  pos+=46+u16(pos+28)+u16(pos+30)+u16(pos+32);
 }
 async function xml(name){
  const e=entries.get(name);if(!e||e.raw>30e6)throw Error("Thiếu hoặc quá lớn: "+name);
  const start=e.local+30+u16(e.local+26)+u16(e.local+28);
  let bytes=a.slice(start,start+e.size);
  if(e.method===8){const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();let total=0,parts=[];while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>30e6||total>e.raw){await reader.cancel();throw Error("XLSX vượt kích thước giải nén.");}parts.push(value);}bytes=new Uint8Array(await new Blob(parts).arrayBuffer());}
  else if(e.method!==0)throw Error("Định dạng nén không hỗ trợ.");
  if(bytes.length!==e.raw)throw Error("Kích thước ZIP không khớp.");
  const raw=dec.decode(bytes);if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error("XML không hợp lệ.");
  const doc=new DOMParser().parseFromString(raw,"application/xml");if(doc.querySelector("parsererror"))throw Error("XML lỗi.");return doc;
 }
 const tags=(el,t)=>Array.from(el.getElementsByTagNameNS("*",t)),str=(el,t)=>tags(el,t).map(x=>x.textContent).join("");
 const wb=await xml("xl/workbook.xml"),rels=await xml("xl/_rels/workbook.xml.rels");
 if(tags(wb,"workbookPr")[0]?.getAttribute("date1904")==="1")throw Error("Excel dùng lịch 1904; lưu lại dạng lịch 1900.");
 const paths=new Map(tags(rels,"Relationship").map(x=>[x.getAttribute("Id"),x.getAttribute("Target")]));
 const shared=entries.has("xl/sharedStrings.xml")?tags(await xml("xl/sharedStrings.xml"),"si").map(x=>str(x,"t")):[];
 const result={};
 for(const s of tags(wb,"sheet")){
  const name=s.getAttribute("name");if(!["Members","Fund_In","Fund_Out"].includes(name))continue;
  let target=paths.get(s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id"));if(!target)throw Error("Không tìm thấy sheet "+name);
  target=target.startsWith("/")?target.slice(1):"xl/"+target;
  const rows=tags(await xml(target),"row").map(row=>{
   const cells={};for(const c of tags(row,"c")){
    const col=c.getAttribute("r").replace(/\d/g,""),t=c.getAttribute("t"),val=str(c,"v");
    cells[col]=t==="s"?shared[Number(val)]??"":t==="inlineStr"?str(c,"t"):val;
   }return cells;
  });
  const header=rows.shift()||{};result[name]=rows.map(row=>Object.fromEntries(Object.entries(header).map(([k,h])=>[h,row[k]??""])));
 }
 for(const k of ["Members","Fund_In","Fund_Out"])if(!result[k])throw Error("Thiếu sheet "+k);
 return result;
}
function f11ExcelDate(value){
 const s=String(value||"").trim();
 if(/^\d+(\.\d+)?$/.test(s)){const n=Number(s);if(n<61||n>100000)throw Error("Ngày Excel không hợp lệ");return new Date(Date.UTC(1899,11,30)+Math.floor(n)*86400000).toISOString().slice(0,10);}
 if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(0,10);
 throw Error("Ngày không hợp lệ: "+s);
}
function f11NormalizeImport(data){
 const names=new Map(),seen=new Set(),rows=[],ignored=[]; 
 for(const m of data.Members){if(!m.member_id)continue;if(names.has(m.member_id)||!m.full_name)throw Error("Mã thành viên trùng hoặc thiếu tên "+m.member_id);names.set(m.member_id,m.full_name);}
 for(const [sheet,idkey] of [["Fund_In","trans_id"],["Fund_Out","expense_id"]]){
  for(const r of data[sheet]){
   const id=String(r[idkey]||"").trim();if(!id){if(r.amount&&Number(r.amount)!==0)throw Error("Dòng thiếu mã giao dịch");continue;}
   if(seen.has(id))throw Error("Trùng mã "+id);seen.add(id);
   if(r.status!=="active"){if(["cancelled","canceled","inactive","void"].includes(r.status)) {ignored.push(id);continue;}throw Error("Trạng thái không rõ "+id+": "+r.status);}
   const amount=Number(r.amount),isIn=sheet==="Fund_In",code=String(r.member_id||"").trim(),month=Number(r.for_month),year=Number(r.for_year);
   if(!Number.isSafeInteger(amount)||amount<1)throw Error("Số tiền lỗi "+id);
   if(isIn&&code&&!names.has(code))throw Error("Không tìm được mã thành viên "+code);
   let kind=isIn?(r.type==="fund"?"monthly":r.type==="donate"?"donation":null):"expense";
   if(!kind|| (kind==="monthly"&&(!code||!Number.isInteger(month)||month<1||month>12||!Number.isInteger(year)||amount>50000)))throw Error("Khoản thu không hợp lệ "+id);
   rows.push({source_ref:"12A5_DATA:"+id,code,name:names.get(code)||"",exception:isIn&&kind==="donation"&&(month!==0||!code),kind,amount,date:f11ExcelDate(isIn?r.payment_date:r.expense_date),year:kind==="monthly"?year:null,month:kind==="monthly"?month:null,description:String(isIn?(r.note||(kind==="monthly"?"Quỹ "+month+"/"+year:"Ủng hộ")):(r.title+(r.note?" · "+r.note:""))).slice(0,500),original_creator:r.created_by||null,original_member_code:code||null,original_period:isIn?String(r.for_month)+"/"+String(r.for_year):null});
  }
 }
 if(!rows.length||rows.length>2000)throw Error("Yêu cầu 1–2000 giao dịch hợp lệ.");
 return {rows,ignored,names};
}
if(typeof module!=="undefined")module.exports={f11ExcelDate,f11NormalizeImport};
