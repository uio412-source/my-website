// Shared true OHLC drawing for Market View and watchlist charts.
(function (root) {
  const keys = ["o", "h", "l", "oc"];
  function bar(R, i) {
    const [o, h, l, c] = keys.map(k => R[k]?.[i]);
    return [o,h,l,c].every(x => Number.isFinite(x) && x > 0) &&
      l <= Math.min(o,c) && h >= Math.max(o,c) ? {o,h,l,c} : null;
  }
  function bucket(d, interval) {
    if (interval === "m") return d.slice(0, 7);
    const dt = new Date(d + "T00:00:00Z");
    dt.setUTCDate(dt.getUTCDate() - ((dt.getUTCDay()+6)%7));
    return dt.toISOString().slice(0, 10);
  }
  function aggregate(R, interval) {
    if (!R?.d?.length || interval === "d") return R;
    const out = {}, fields = Object.keys(R).filter(k => Array.isArray(R[k]));
    fields.forEach(k => out[k] = []);
    let previous, group = [];
    function flush() {
      if (!group.length) return;
      const first = group[0], last = group[group.length-1], bars = group.map(i => bar(R,i));
      // 한 거래일이라도 OHLC가 없으면 집계 봉을 그리지 않는다.
      const b = bars.every(Boolean) ? {o:bars[0].o,h:Math.max(...bars.map(x=>x.h)),l:Math.min(...bars.map(x=>x.l)),oc:bars.at(-1).c} : {};
      fields.forEach(k => out[k].push(keys.includes(k) ? b[k] ?? null : k === "z" ? Math.max(...group.map(i=>R[k][i]||0)) : R[k][last]));
    }
    for (let i=0;i<R.d.length;i++) {
      const next = bucket(R.d[i],interval);
      if (next !== previous) { flush(); group=[]; previous=next; }
      group.push(i);
    }
    flush(); return out;
  }
  function count(R,start) { let n=0; for(let i=start;i<R.d.length;i++) if(bar(R,i)) n++; return n; }
  function draw(ctx,R,start,xAt,yP,up,down,flat) {
    const width=Math.min(12,Math.max(.7,(xAt(start+1)-xAt(start))*.68));
    ctx.save(); ctx.lineWidth=1; ctx.setLineDash([]);
    for(let i=start;i<R.d.length;i++) {
      const b=bar(R,i); if(!b) continue;
      const x=xAt(i), o=yP(b.o), c=yP(b.c);
      ctx.strokeStyle=ctx.fillStyle=b.c>b.o?up:b.c<b.o?down:flat;
      ctx.beginPath(); ctx.moveTo(x,yP(b.h)); ctx.lineTo(x,yP(b.l)); ctx.stroke();
      ctx.fillRect(x-width/2,Math.min(o,c),width,Math.max(1,Math.abs(o-c)));
    }
    ctx.restore();
  }
  root.MSOHLC = {bar,aggregate,count,draw,keys};
  if(typeof module !== "undefined") module.exports = root.MSOHLC;
})(typeof window !== "undefined" ? window : globalThis);
