(()=>{
  const ID="__aniPeekObserver";
  document.getElementById(ID)?.__destroy?.();
  document.getElementById(ID+"-style")?.remove();
  document.getElementById(ID+"-toggle")?.remove();

  const style=document.createElement("style");
  style.id=ID+"-style";
  style.textContent=`
    #${ID}{position:fixed;z-index:2147483646;right:12px;top:64px;width:min(350px,calc(100vw - 24px));max-height:calc(100vh - 90px);overflow:auto;background:#171923;color:#f8fafc;border:1px solid #475569;border-radius:14px;box-shadow:0 12px 36px #0009;font:13px/1.45 system-ui,sans-serif}
    #${ID} *{box-sizing:border-box}#${ID} .ap-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-bottom:1px solid #334155}
    #${ID} .ap-title{font-weight:700;font-size:14px}#${ID} button{border:1px solid #64748b;background:#273244;color:#fff;border-radius:8px;padding:6px 9px;font:inherit;cursor:pointer}
    #${ID} .ap-actions{display:flex;gap:6px}#${ID} .ap-body{padding:10px 12px;display:grid;gap:9px}#${ID} .ap-meta{display:flex;flex-wrap:wrap;gap:6px}
    #${ID} .ap-chip{background:#293548;border-radius:7px;padding:4px 7px;color:#dbeafe}#${ID} .ap-poster{width:100%;max-height:180px;object-fit:contain;background:#0f172a;border-radius:9px}
    #${ID} .ap-options{display:grid;gap:5px}#${ID} .ap-option{padding:7px 9px;background:#202a3a;border:1px solid #334155;border-radius:8px;overflow-wrap:anywhere}
    #${ID} .ap-muted{color:#94a3b8;font-size:11px;overflow-wrap:anywhere}#${ID} .ap-match{color:#86efac;font-weight:700}#${ID} .ap-no-match{color:#fbbf24}
    #${ID}-toggle{position:fixed;z-index:2147483647;right:12px;top:12px;width:42px;height:42px;display:grid;place-items:center;padding:0;border:1px solid #64748b;border-radius:12px;background:#171923;color:#fff;box-shadow:0 4px 18px #0008;cursor:pointer}
  `;
  const toggle=document.createElement("button");
  toggle.id=ID+"-toggle";toggle.type="button";toggle.title="Buka/tutup AniPeek Observer";
  toggle.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>';
  const panel=document.createElement("section");panel.id=ID;
  panel.innerHTML='<div class="ap-head"><div class="ap-title">AniPeek Observer <span data-field="status">● Aktif</span></div><div class="ap-actions"><button data-action="pause">Pause</button><button data-action="close">×</button></div></div><div class="ap-body"><div class="ap-meta"><span class="ap-chip" data-field="progress">Soal: -</span><span class="ap-chip" data-field="time">Waktu: -</span><span class="ap-chip" data-field="score">Skor: -</span></div><img class="ap-poster" data-field="poster" alt="Poster soal" hidden><div class="ap-muted" data-field="poster-url">Poster belum tersedia</div><div><strong>Pencocokan poster XYZ API</strong><div class="ap-options" data-field="matches"><div class="ap-option">Menunggu soal…</div></div></div><div><strong>Pilihan judul</strong><div class="ap-options" data-field="options"></div></div><div class="ap-muted" data-field="message">Membaca informasi soal saja. Tidak mengirim jawaban.</div></div>';
  document.head.append(style);document.body.append(toggle,panel);
  let active=true,opened=true,lastSignature="",timer=0,lookupToken=0;
  const $=s=>panel.querySelector(s);
  const put=(k,v)=>{$('[data-field="'+k+'"]').textContent=v;};
  const hash=url=>{try{return new URL(url,location.href).pathname.split("/").filter(Boolean).pop().toLowerCase()}catch(_){return String(url||"").split("/").pop().toLowerCase()}};
  function read(){
    const img=document.querySelector("#anipeek-poster");
    const options=[...document.querySelectorAll("#anipeek-options button")].map(b=>(b.innerText||b.textContent||"").trim()).filter(Boolean);
    const s={poster:img?.currentSrc||img?.src||"",options,progress:document.querySelector("#anipeek-progress")?.innerText?.trim()||"-",time:document.querySelector("#anipeek-time")?.innerText?.trim()||"-",score:document.querySelector("#anipeek-score")?.innerText?.trim()||"-"};
    s.signature=[s.poster,options.join("|"),s.progress].join("::");return s;
  }
  async function lookup(s,token){
    const box=$('[data-field="matches"]');box.replaceChildren();
    const pending=document.createElement("div");pending.className="ap-option";pending.textContent="Mencari metadata melalui XYZ API…";box.append(pending);
    const target=hash(s.poster);
    const results=await Promise.all(s.options.map(async title=>{
      try{
        const url="http://127.0.0.1:8765/compare?title="+encodeURIComponent(title)+"&target="+encodeURIComponent(s.poster);
        const response=await fetch(url,{headers:{Accept:"application/json"},cache:"no-store"});
        if(!response.ok)throw new Error("Proxy HTTP "+response.status);
        const json=await response.json();
        const matches=Array.isArray(json?.matches)?json.matches:[];
        const exact=matches.find(m=>m.exact);
        return {title,matches,exact};
      }catch(error){return {title,error:String(error)}}
    }));
    if(token!==lookupToken||!panel.isConnected)return;
    box.replaceChildren();
    const exactMatches=results.flatMap(r=>(r.matches||[]).filter(m=>m.exact).map(m=>({...m,query:r.title})));
    const similar=results.flatMap(r=>(r.matches||[]).filter(m=>!m.exact&&m.similarity>=65).map(m=>({...m,query:r.title})));
    exactMatches.sort((a,b)=>b.similarity-a.similarity);
    similar.sort((a,b)=>b.similarity-a.similarity);
    if(exactMatches.length||similar.length){
      exactMatches.forEach(m=>{const item=document.createElement("div");item.className="ap-option";const strong=document.createElement("div");strong.className="ap-match";strong.textContent="✓ HASH POSTER IDENTIK";const detail=document.createElement("div");detail.textContent=m.title+" · ID "+m.id;item.append(strong,detail);box.append(item)});
      similar.slice(0,5).forEach(m=>{const item=document.createElement("div");item.className="ap-option";const strong=document.createElement("div");strong.className="ap-no-match";strong.textContent="≈ KEMIRIPAN VISUAL "+m.similarity+"%";const detail=document.createElement("div");detail.textContent=m.title+" · ID "+m.id;item.append(strong,detail);box.append(item)});
      put("message",exactMatches.length?"Ditemukan poster identik. Kandidat visual hanya perkiraan, verifikasi manual.":"Kandidat diurutkan berdasarkan kemiripan visual, bukan kepastian identitas.");
    }else{
      const errors=results.filter(r=>r.error);
      const item=document.createElement("div");item.className="ap-option ap-no-match";
      item.textContent=errors.length===results.length?"Proxy atau pemrosesan gambar gagal: "+(errors[0]?.error||"koneksi gagal"):"Tidak ditemukan poster identik atau kandidat visual yang cukup mirip.";
      box.append(item);put("message",errors.length?"Pastikan proxy Termux aktif dan dapat mengunduh poster.":"Pencarian selesai. Hasil visual di bawah ambang kemiripan.");
    }
  }
  function render(){
    if(!active)return;
    const s=read();put("progress","Soal: "+s.progress);put("time","Waktu: "+s.time);put("score","Skor: "+s.score);
    const image=$('[data-field="poster"]');
    if(s.poster){image.src=s.poster;image.hidden=false;put("poster-url",s.poster)}else{image.hidden=true;put("poster-url","Poster belum tersedia")}
    const list=$('[data-field="options"]');list.replaceChildren();
    s.options.forEach((title,i)=>{const el=document.createElement("div");el.className="ap-option";el.textContent=(i+1)+". "+title;list.append(el)});
    if(s.signature!==lastSignature&&s.poster&&s.options.length){lastSignature=s.signature;lookup(s,++lookupToken)}
  }
  function pause(value){active=!value;put("status",value?"● Dijeda":"● Aktif");$('[data-action="pause"]').textContent=value?"Play":"Pause";if(!value)render()}
  toggle.addEventListener("click",()=>{opened=!opened;panel.hidden=!opened});
  panel.addEventListener("click",e=>{const action=e.target.closest("button")?.dataset.action;if(action==="pause")pause(active);if(action==="close")destroy()});
  function destroy(){lookupToken++;clearInterval(timer);panel.remove();toggle.remove();style.remove()}
  panel.__destroy=destroy;toggle.__destroy=destroy;timer=setInterval(render,350);render();
})();