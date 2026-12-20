(()=>{
  const ID = "__aniSortSolver";
  const existing = document.getElementById(ID);
  if (existing) {
    existing.__stop?.();
    existing.remove();
    return;
  }

  const stop = document.createElement("button");
  stop.id = ID;
  stop.type = "button";
  stop.setAttribute("aria-label", "Matikan AniSort Solver");
  stop.title = "Matikan AniSort Solver";
  stop.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>';
  stop.style.cssText = "position:fixed;z-index:2147483647;right:12px;top:12px;width:42px;height:42px;display:grid;place-items:center;padding:0;border:1px solid #64748b;border-radius:12px;background:#171923;color:#fff;box-shadow:0 4px 18px #0008;cursor:pointer";
  document.body.append(stop);

  let active = true, busy = false, lastQuestion = "", replayTriggered = false, timer = 0;
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  const normalize = value => (value || "").toLowerCase().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
  const tokens = () => [...document.querySelectorAll("#anisort-tokens .anisort-token")];
  const visible = el => !!el && el.getClientRects().length > 0 &&
    getComputedStyle(el).visibility !== "hidden" && !el.disabled;
  const imageMode = () => !!document.querySelector(".anisort-stage")?.classList.contains("image-mode");

  function signature() {
    return (imageMode() ? "I|" : "T|") + tokens().map(el => {
      const strip = el.querySelector(".anisort-strip");
      return strip ? strip.style.backgroundPosition + "|" + strip.style.backgroundImage : el.textContent.trim();
    }).join(";");
  }

  function solve(target, parts) {
    if (!target || parts.some(part => !part.n)) return null;
    const memo = new Set();
    function visit(pos, mask, path) {
      if (pos === target.length) return mask === (1 << parts.length) - 1 ? path : null;
      const key = pos + ":" + mask;
      if (memo.has(key)) return null;
      memo.add(key);
      for (let i = 0; i < parts.length; i++) {
        if (mask & (1 << i)) continue;
        const value = parts[i].n;
        if (target.startsWith(value, pos)) {
          const result = visit(pos + value.length, mask | (1 << i), [...path, i]);
          if (result) return result;
        }
      }
      return null;
    }
    return visit(0, 0, []);
  }

  function clickTitle(order, parts) {
    for (const index of order) {
      const button = tokens().find(el => el.textContent.trim() === parts[index].raw);
      if (!button) throw Error("Token judul tidak ditemukan saat penyusunan.");
      button.click();
    }
  }

  function clickTiles() {
    const positions = tokens().map(el => parseFloat(el.querySelector(".anisort-strip")?.style.backgroundPosition))
      .sort((a, b) => a - b);
    if (!positions.length || positions.some(Number.isNaN)) throw Error("Indeks tile tidak terbaca.");
    for (const position of positions) {
      const button = tokens().find(el => {
        const strip = el.querySelector(".anisort-strip");
        return strip && Math.abs(parseFloat(strip.style.backgroundPosition) - position) < 0.01;
      });
      if (!button) throw Error("Tile tidak ditemukan saat penyusunan.");
      button.click();
    }
  }

  async function solveTitle() {
    const parts = tokens().map(el => ({ raw: el.textContent.trim(), n: normalize(el.textContent) }));
    const terms = [...new Set(parts.filter(part => part.n.length >= 2).map(part => part.raw))];
    if (!terms.length) throw Error("Token judul terlalu pendek.");

    const groups = await Promise.all(terms.map(async query => {
      const params = new URLSearchParams({
        draw: "1", start: "0", length: "100",
        "search[value]": query, "search[regex]": "false"
      });
      const response = await fetch("/server/upload/datatable?" + params, {
        credentials: "same-origin",
        headers: { "X-Requested-With": "XMLHttpRequest" }
      });
      if (!response.ok) throw Error("Pencarian judul HTTP " + response.status);
      const json = await response.json();
      return json.data || [];
    }));

    const records = new Map();
    groups.flat().forEach(item => records.set(String(item.id ?? item.title), item));
    const matches = new Map();

    for (const item of records.values()) {
      const variants = [item.title, ...String(item.synonyms || "").split(",")];
      for (const variant of variants) {
        const order = solve(normalize(variant), parts);
        if (order) {
          matches.set(String(item.id ?? item.title), { title: item.title, order });
          break;
        }
      }
    }

    if (matches.size === 0) throw Error("Kandidat judul tidak ditemukan.");
    if (matches.size > 1) {
      console.warn("[AniSort Solver] Kandidat judul lebih dari satu, dibiarkan untuk pilihan manual:",
        [...matches.values()].map(match => match.title));
      return false;
    }
    const match = [...matches.values()][0];
    clickTitle(match.order, parts);
    return true;
  }

  async function tick() {
    if (!active || busy) return;

    const replay = document.querySelector("#anisort-play-again");
    if (visible(replay)) {
      if (!replayTriggered) {
        replayTriggered = true;
        replay.click();
        lastQuestion = "";
      }
      return;
    }
    if (replayTriggered) {
      replayTriggered = false;
      lastQuestion = "";
    }

    if (!tokens().length) return;
    const current = signature();
    if (current === lastQuestion) return;

    busy = true;
    try {
      const solved = imageMode() ? (clickTiles(), true) : await solveTitle();
      if (!solved) {
        lastQuestion = current;
        return;
      }

      lastQuestion = current;
      await delay(180);

      const submit = document.querySelector("#anisort-submit");
      if (visible(submit) && !submit.disabled) {
        submit.click();
      }
    } catch (error) {
      lastQuestion = "";
      console.warn("[AniSort Solver] Gagal memproses soal:", error);
    } finally {
      busy = false;
    }
  }

  stop.__stop = () => {
    active = false;
    clearInterval(timer);
  };
  stop.addEventListener("click", () => {
    stop.__stop();
    stop.remove();
  });

  timer = setInterval(tick, 500);
  tick();
})();
