const {test}=require("node:test"),assert=require("node:assert/strict");
const C=require("../../assets/js/ohlc-chart.js");
const r={d:["2026-12-07","2026-12-08","2026-12-14"],c:[12,13,15],o:[10,11,14],h:[13,16,16],l:[9,10,13],oc:[12,13,15],z:[2,0,1],lv:[800,700,600]};
test("weekly candle aggregates actual prices; LV and zone preserved",()=>{
 const a=C.aggregate(r,"w");assert.deepEqual(a.o,[10,14]);assert.deepEqual(a.h,[16,16]);assert.deepEqual(a.l,[9,13]);assert.deepEqual(a.oc,[13,15]);assert.deepEqual(a.lv,[700,600]);assert.deepEqual(a.z,[2,1]);
});
test("missing daily OHLC prevents bogus aggregate; close preserved",()=>{
 const a=C.aggregate({...r,o:[10,null,14]},"w");assert.deepEqual(a.o,[null,14]);assert.deepEqual(a.c,[13,15]);assert.equal(C.count(a,0),1);
});
test("legacy closing-only data and inconsistent bars don't get candles",()=>{
 assert.equal(C.count({d:["2026-12-07"],c:[12]},0),0);
 assert.equal(C.bar({...r,h:[8,16,16]},0),null);
});
