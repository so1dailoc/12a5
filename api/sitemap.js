// Read only the same anonymous RPC as a signed-out visitor. No admin credentials.
const fs = require("node:fs");
const path = require("node:path");
module.exports = async function sitemap(req,res){
 res.setHeader("Content-Type","application/xml; charset=utf-8");
 res.setHeader("Cache-Control","no-store");
 const site="https://12a5hnh.id.vn/";
 try{
  const cfg=fs.readFileSync(path.join(process.cwd(),"config.js"),"utf8");
  const project=cfg.match(/url:\s*"(https:\/\/[a-z0-9]+\.supabase\.co)"/)?.[1];
  const key=cfg.match(/key:\s*"(sb_publishable_[\w-]+)"/)?.[1];
  if(!project||!key)throw Error("configuration");
  const result=await fetch(project+"/rest/v1/rpc/ap_v1_people",{
   method:"POST",headers:{apikey:key,"Content-Type":"application/json"},
   body:JSON.stringify({p_slug:null}),signal:AbortSignal.timeout(6000)
  });
  if(!result.ok)throw Error("RPC");
  const rows=await result.json();
  const ids=new Set(rows.filter(r=>r.public_index===true&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(r.id)).map(r=>r.id));
  const urls=ids.size?[site+"?view=members",...Array.from(ids,id=>site+"?view=profile&amp;id="+id)]:[site];
  res.status(200).end('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>"<url><loc>"+u+"</loc></url>").join("\n")+"\n</urlset>");
 }catch{res.status(503).end("<error>Temporarily unavailable</error>")}
};
