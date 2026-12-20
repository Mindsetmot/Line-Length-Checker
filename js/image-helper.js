(()=> {
  const ID = "__aniPeekObserver";
  const existing = document.getElementById(ID);
  if (existing) { existing.__destroy?.(); return; }

  const style = document.createElement("style");
  style.id = ID + "-style";
  style.textContent =
    "#" + ID + "{position:fixed;z-index:2147483646;right:12px;top:64px;width:min(330px,calc(100vw - 24px));max-height:calc(100vh - 90px);overflow:auto;background:#171923;color:#f8fafc;border:1px solid #475569;border-radius:14px;box-shadow:0 12px 36px #0009;font:13px/1.45 system-ui,sans-serif}" +
    "#" + ID + " *{box-sizing:border-box}#" + ID + " .ap-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-bottom:1px solid #334155}" +
    "#" + ID + " .ap-title{font-weight:700;font-size:14px}#" + ID + " button{border:1px solid #64748b;background:#273244;color:#fff;border-radius:8px;padding:6px 9px;font:inherit;cursor:pointer}" +
    "#" + ID + " .ap-actions{display:flex;gap:6px}#" + ID + " .ap-body{padding:10px 12px;display:grid;gap:9px}#" + ID + " .ap-meta{display:flex;flex-wrap:wrap;gap:6px}" +
    "#" + ID + " .ap-chip{background:#293548;border-radius:7px;padding:4px 7px;color:#dbeafe}#" + ID + " .ap-poster{width:100%;max-height:180px;object-fit:contain;background:#0f172a;border-radius:9px}" +
    "#" + ID + " .ap-options{display:grid;gap:5px}#" + ID + " .ap-option{padding:7px 9px;background:#202a3a;border:1px solid #334155;border-radius:8px;overflow-wrap:anywhere}" +
    "#" + ID + " .ap-muted{color:#94a3b8;font-size:11px;overflow-wrap:anywhere}#" + ID + " .ap-status{color:#86efac}" +
    "#" + ID + "-toggle{position:fixed;z-index:2147483647;right:12px;top:12px;width:42px;height:42px;display:grid;place-items:center;padding:0;border:1px solid #64748b;border-radius:12px;background:#171923;color:#fff;box-shadow:0 4px 18px #0008;cursor:pointer}";
  const toggle = document.createElement("button");
  toggle.id = ID + "-toggle";
  toggle.type = "button";
  toggle.title = "Buka/tutup AniPeek Observer";
  toggle.setAttribute("aria-label", toggle.title);
  toggle.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/><path d="M11 8v6m-3-3h6"/></svg>';

  const panel = document.createElement("section");
  panel.id = ID;
  panel.innerHTML =
    '<div class="ap-head"><div class="ap-title">AniPeek Observer <span class="ap-status">● Aktif</span></div>' +
    '<div class="ap-actions"><button type="button" data-action="pause">Pause</button><button type="button" data-action="close" aria-label="Tutup">×</button></div></div>' +
    '<div class="ap-body"><div class="ap-meta"><span class="ap-chip" data-field="progress">Soal: -</span><span class="ap-chip" data-field="time">Waktu: -</span><span class="ap-chip" data-field="score">Skor: -</span></div>' +
    '<img class="ap-poster" data-field="poster" alt="Poster soal" hidden><div class="ap-muted" data-field="poster-url">Poster belum tersedia</div>' +
    '<div><strong>Pilihan judul</strong><div class="ap-options" data-field="options"><div class="ap-option">Menunggu soal…</div></div></div>' +
    '<div class="ap-muted" data-field="message">Observer hanya membaca informasi halaman.</div></div>';
  document.head.append(style);
  document.body.append(toggle, panel);

  let active = true, opened = true, lastSignature = "", interval = 0;
  const $ = selector => panel.querySelector(selector);
  const setText = (field, value) => { $('[data-field="' + field + '"]').textContent = value; };

  function readState() {
    const poster = document.querySelector("#anipeek-poster");
    const options = [...document.querySelectorAll("#anipeek-options button")].map(button => ({
      title: (button.innerText || button.textContent || "").trim()
    })).filter(item => item.title);
    const state = {
      poster: poster?.currentSrc || poster?.src || "",
      options,
      progress: document.querySelector("#anipeek-progress")?.innerText?.trim() || "-",
      time: document.querySelector("#anipeek-time")?.innerText?.trim() || "-",
      score: document.querySelector("#anipeek-score")?.innerText?.trim() || "-",
      peek: document.querySelector("#anipeek-peek")?.innerText?.trim() || "-",
      message: document.querySelector("#anipeek-message")?.innerText?.trim() || ""
    };
    state.signature = [state.poster, state.options.map(x => x.title).join("|"), state.progress, state.peek].join("::");
    return state;
  }

  function render() {
    if (!active) return;
    const state = readState();
    setText("progress", "Soal: " + state.progress);
    setText("time", "Waktu: " + state.time);
    setText("score", "Skor: " + state.score);
    const image = $('[data-field="poster"]');
    if (state.poster) { image.src = state.poster; image.hidden = false; setText("poster-url", state.poster); }
    else { image.hidden = true; setText("poster-url", "Poster belum tersedia"); }

    const list = $('[data-field="options"]');
    list.replaceChildren();
    if (state.options.length) {
      state.options.forEach((option, index) => {
        const item = document.createElement("div");
        item.className = "ap-option";
        item.textContent = (index + 1) + ". " + option.title;
        list.append(item);
      });
    } else {
      const empty = document.createElement("div");
      empty.className = "ap-option";
      empty.textContent = "Menunggu soal…";
      list.append(empty);
    }
    if (state.signature !== lastSignature && state.options.length) {
      setText("message", "Soal terdeteksi. Pilih jawaban langsung di halaman game.");
      lastSignature = state.signature;
    } else if (state.message) setText("message", state.message);
  }

  function setPaused(paused) {
    active = !paused;
    $('[data-action="pause"]').textContent = paused ? "Play" : "Pause";
    $(".ap-status").textContent = paused ? "● Dijeda" : "● Aktif";
    if (!paused) render();
  }
  toggle.addEventListener("click", () => { opened = !opened; panel.hidden = !opened; });
  panel.addEventListener("click", event => {
    const action = event.target.closest("button")?.dataset.action;
    if (action === "pause") setPaused(active);
    if (action === "close") destroy();
  });
  function destroy() { clearInterval(interval); panel.remove(); toggle.remove(); style.remove(); }
  panel.__destroy = destroy;
  toggle.__destroy = destroy;
  interval = setInterval(render, 350);
  render();
})();