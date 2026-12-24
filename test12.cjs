const {readFileSync}=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const {flow12,periods12}=vm.runInNewContext(readFileSync("modern.js","utf8")+";({flow12,periods12})");
const r={member_id:"a",period_month:2,period_year:2026,kind:"monthly",occurred_on:"2026-01-01",direction:"in",amount:20000};
const sample=[r,{...r,amount:30000},{...r,period_month:0,kind:"donation"},{...r,period_month:5,reversed:true},{...r,direction:"out",kind:null,reversal_of:"5"},{...r,member_id:null,kind:"other",occurred_on:"2025-01-01"},{...r,kind:"expense",direction:"out",category:"Sách",occurred_on:"2026-02-01"}];
const p=periods12(sample,2026);
assert.equal(p.size,1);assert.equal(p.get("a").size,1);assert.equal(p.get("a").get(2).length,2);assert.equal(periods12(sample,2025).size,0);
const f=flow12(sample,10000,2026,12);
assert.equal(f.start,30000);assert.equal(f.balance,80000);assert.equal(f.months[0].in,90000);assert.equal(f.months[0].out,20000);assert.equal(f.categories.length,2);assert.equal(flow12([],12,2026,1).balance,12);console.log("10 assertions passed")
