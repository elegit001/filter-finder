(async () => {
  const B = window.BASE || "", q = document.getElementById("q"), res = document.getElementById("res");
  let data;
  try { data = await (await fetch(B + "/search-index.json")).json(); } catch { return; }
  const keys = Object.keys(data.index);
  const norm = (s) => s.toUpperCase().replace(/\s+/g, "").split(".")[0];
  // 필터 이름·부품 코드 검색: 기호와 띄어쓰기를 빼고 비교한다 (SH91/51 = sh9151, 프리 카본 = 프리카본)
  const squash = (s) => (s || "").toUpperCase().replace(/[^A-Z0-9가-힣]/g, "");
  const parts = Object.entries(data.meta).map(([s, m]) => ({ s, name: [m.b, m.c, m.n].map(squash).join("|"), codes: [m.p, m.o].map(squash).filter(Boolean) }));
  const findParts = (raw) => {
    const all = squash(raw);
    if (all.length < 2) return [];
    const byCode = all.length < 4 ? [] : parts.filter((p) => p.codes.some((c) => c.startsWith(all)));
    if (byCode.length) return byCode;
    const words = raw.split(/\s+/).map(squash).filter(Boolean);
    return parts.filter((p) => words.every((w) => p.name.includes(w) || (w.length >= 4 && p.codes.some((c) => c.startsWith(w)))));
  };
  const item = (s) => { const m = data.meta[s]; return `<li><a href="${B}/filter/${s}/">${m.n}${m.p ? " (" + m.p + ")" : ""}</a></li>`; };
  const show = () => {
    const v = norm(q.value), found = findParts(q.value);
    const exact = data.index[v];
    const hits = v.length < 4 ? [] : exact ? [v] : keys.filter((k) => k.startsWith(v)).slice(0, 8);
    if (v.length < 4 && !found.length) { res.innerHTML = ""; return; }
    if (!hits.length && !found.length) {
      // 앞자리가 가장 길게 겹치는 등록 모델을 보여준다. 호환을 뜻하지 않으므로 오타 확인용으로만 안내한다.
      let near = [];
      for (let n = v.length - 1; n >= 4 && !near.length; n--) near = keys.filter((k) => k.startsWith(v.slice(0, n)));
      const tip = near.length
        ? `<p class="miss">앞자리가 비슷한 등록 모델이에요. 모델명이 <strong>글자 하나까지 똑같을 때만</strong> 같은 필터를 쓴다고 볼 수 있으니, 본체 라벨과 대조해 보세요.</p>` +
          `<ul class="near">${near.slice(0, 6).map((k) => `<li><button type="button" data-m="${k}">${k}</button></li>`).join("")}</ul>`
        : "";
      res.innerHTML = '<p class="miss">아직 등록되지 않은 모델이나 필터예요. 모델명·부품 코드를 다시 확인하거나, 제조사 공식몰 소모품 페이지에서 확인해 주세요.</p>' + tip;
      return;
    }
    const more = found.length - 8;
    res.innerHTML = hits.map((k) => `<div class="hit"><strong>${k}</strong><ul>${data.index[k].map(item).join("")}</ul></div>`).join("") +
      (found.length ? `<div class="hit"><strong>이름·부품 코드가 맞는 필터</strong><ul>${found.slice(0, 8).map((p) => item(p.s)).join("")}</ul>${more > 0 ? `<p class="miss">이 밖에 ${more}개가 더 있어요. 이름이나 코드를 더 입력하면 좁혀집니다.</p>` : ""}</div>` : "");
  };
  q.addEventListener("input", show);
  res.addEventListener("click", (e) => { const m = e.target.closest("button[data-m]"); if (m) { q.value = m.dataset.m; show(); q.focus(); } });
})();
