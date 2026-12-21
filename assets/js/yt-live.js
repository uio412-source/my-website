/* 인사이트 '증시상황' — data/ungjup/youtube_live.json(배포 때 tools/ungjup/youtube_live.py가 갱신)의 채널 카드를 가로로 넘겨 봄.
   카드마다 최신 영상 썸네일 → 누르면 그 자리에서 재생, 날짜 칩으로 최근 4개 중 고름. 영상이 없으면 link_only 채널만 바로가기 표시. */
(() => {
  const row = document.getElementById("yt-row"), tabs = document.getElementById("yt-tabs"), sec = document.getElementById("yt-live");
  if (!row || !tabs || !sec) return;
  const SHORT = { oson: "오선", orlando: "올랜도 킴", jieun: "이지은", wepoll: "위폴", supe: "수페TV", developmong: "디벨롭몽" };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const md = (d) => (d || "").slice(5).replace("-", ".");
  const ID = /^[A-Za-z0-9_-]{11}$/;

  function show(card, items, idx, play) {
    const v = items[idx]; if (!v) return;
    const frame = card.querySelector(".yt-frame");
    if (play) {
      frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?autoplay=1&rel=0" title="${esc(v.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    } else {
      frame.innerHTML = `<button type="button" class="yt-play" aria-label="재생: ${esc(v.title)}"><img src="https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/hqdefault.jpg" alt="" loading="lazy" decoding="async"><i aria-hidden="true"></i></button>`;
      frame.querySelector(".yt-play").addEventListener("click", () => show(card, items, idx, true));
    }
    card.querySelector(".yt-title").textContent = v.title;
    if (!play || card.dataset.video !== v.id) {
      card.dataset.video = v.id;
      const box = card.querySelector('.yt-summary');
      const lines = Array.isArray(v.summary) ? v.summary.filter(s => typeof s === 'string' && s.trim()).slice(0, 4) : [];
      box.hidden = !lines.length;
      box.setAttribute('aria-label', ({ chapters: '영상 주요 주제', captions: '자막 핵심 문장', description: '채널 요약' })[v.summarySource] || '영상 요약');
      box.querySelector('p').replaceChildren(...lines.map(line => {
        const point = document.createElement('span');
        point.textContent = line;
        return point;
      }));
      box.classList.remove('expanded');
      card.querySelector('.yt-more').setAttribute('aria-expanded', 'false');
      checkOverflow(box);
    }
    card.querySelectorAll(".yt-dates button").forEach((b, i) => { b.classList.toggle("on", i === idx); b.setAttribute("aria-pressed", i === idx ? "true" : "false"); });
  }

  function checkOverflow(box) {
    const text = box.querySelector('p');
    const button = box.querySelector('.yt-more');
    const open = box.classList.contains('expanded');
    button.hidden = !open && ![...text.children].some(line => line.scrollWidth > line.clientWidth + 1);
    button.textContent = open ? '접기' : '더보기';
  }

  fetch("data/ungjup/youtube_live.json?v=" + Date.now()).then((r) => r.json()).then((d) => {
    const chans = ((d && d.channels) || []).map((c) => ({ ...c, items: (c.items || []).filter((v) => v && ID.test(v.id || "")) })).filter((c) => c.items.length || c.link_only);
    if (!chans.length) { sec.hidden = tabs.hidden = true; return; }
    row.innerHTML = chans.map((c) => `
      <article class="yt-card${c.items.length ? "" : " yt-card-link"}" data-key="${esc(c.key)}" aria-label="${esc(c.name)}">
        <div class="yt-card-head"><strong>${esc(c.name)}</strong><a href="https://www.youtube.com/${esc(c.handle || "")}" target="_blank" rel="noopener">채널 ↗</a></div>
        ${c.items.length
          ? `<div class="yt-frame"></div>
        <p class="yt-title"></p>
        <div class="yt-dates" role="group" aria-label="${esc(c.name)} 최근 영상">${c.items.map((v) => `<button type="button" aria-label="${md(v.date)} ${esc(v.title)}" title="${esc(v.title)}">${md(v.date)}</button>`).join("")}</div>
        <div class="yt-summary" role="group" hidden><p aria-live="polite" aria-atomic="true"></p><button type="button" class="yt-more" aria-expanded="false" hidden>더보기</button></div>`
          : `<a class="yt-linkcard" href="https://www.youtube.com/${esc(c.handle || "")}" target="_blank" rel="noopener"><span>${esc(c.topic || "라이브 방송")}</span><strong>채널에서 보기 ↗</strong></a>`}
      </article>`).join("");
    const cards = [...row.querySelectorAll(".yt-card")];
    cards.forEach((card, n) => {
      const items = chans[n].items;
      if (!items.length) return;
      const box = card.querySelector('.yt-summary');
      box.querySelector('.yt-more').addEventListener('click', (event) => {
        const open = box.classList.toggle('expanded');
        event.currentTarget.setAttribute('aria-expanded', String(open));
        checkOverflow(box);
      });
      if (window.ResizeObserver) new ResizeObserver(() => checkOverflow(box)).observe(box.querySelector('p'));
      card.querySelectorAll(".yt-dates button").forEach((b, i) => b.addEventListener("click", () => show(card, items, i, !!card.querySelector("iframe"))));
      show(card, items, 0, false);
    });
    // 채널 칩: 누르면 그 카드로 넘기고, 넘길 때 보이는 카드를 표시
    tabs.innerHTML = chans.map((c, n) => `<button type="button" class="${n ? "" : "on"}" aria-pressed="${n ? "false" : "true"}">${esc(SHORT[c.key] || c.name)}</button>`).join("");
    const tb = [...tabs.querySelectorAll("button")];
    if (tb.length < 2) tabs.hidden = true;
    const mark = (n) => tb.forEach((b, i) => { b.classList.toggle("on", i === n); b.setAttribute("aria-pressed", i === n ? "true" : "false"); });
    const leftFor = (card) => card.offsetLeft - row.offsetLeft - 2;
    tb.forEach((b, n) => b.addEventListener("click", () => { row.scrollTo({ left: leftFor(cards[n]), behavior: "smooth" }); mark(n); }));
    let t;
    row.addEventListener("scroll", () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const x = row.scrollLeft, max = row.scrollWidth - row.clientWidth;
        if (max > 0 && x >= max - 4) {
          // 넓은 화면에서는 끝 두 카드가 같은 위치에 멈춘다. 직접 누른 채널을 유지한다.
          const active = tb.findIndex(b => b.classList.contains("on"));
          if (active >= 0 && leftFor(cards[active]) >= max - 4) return;
          return mark(cards.length - 1);
        }
        mark(cards.reduce((best, c, i) => Math.abs(leftFor(c) - x) < Math.abs(leftFor(cards[best]) - x) ? i : best, 0));
      }, 80);
    }, { passive: true });
  }).catch(() => { sec.hidden = tabs.hidden = true; });
})();
