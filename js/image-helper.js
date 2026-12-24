(()=>{
  const ID="__aniPeekObserver";
  document.getElementById(ID)?.__destroy?.();
  document.getElementById(ID+"-style")?.remove();
  document.getElementById(ID+"-toggle")?.remove();

  const style=document.createElement("style");
  style.id=ID+"-style";
  style.textContent=`
    #${ID}{position:fixed;z-index:2147483646;right:12px;top:62px;width:min(280px,calc(100vw - 24px));background:linear-gradient(160deg,rgba(23,25,35,.96),rgba(15,23,42,.96));backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#f8fafc;border:1px solid rgba(148,163,184,.35);border-radius:16px;box-shadow:0 12px 36px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.06);font:12px/1.45 system-ui,-apple-system,sans-serif;overflow:hidden;animation:ap-in .25s ease}
    @keyframes ap-in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
    #${ID} *{box-sizing:border-box}
    #${ID} .ap-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;background:linear-gradient(90deg,rgba(99,102,241,.28),rgba(236,72,153,.18));border-bottom:1px solid rgba(148,163,184,.25)}
    #${ID} .ap-title{font-weight:800;font-size:13px;letter-spacing:.02em;display:flex;align-items:center;gap:7px}
    #${ID} .ap-dot{width:8px;height:8px;border-radius:50%;background:#4ade80;box-shadow:0 0 8px #4ade80;flex:none}
    #${ID} .ap-dot.ap-paused{background:#fbbf24;box-shadow:0 0 8px #fbbf24}
    #${ID} button{border:1px solid rgba(148,163,184,.45);background:rgba(39,50,68,.85);color:#fff;border-radius:8px;padding:4px 9px;font:inherit;font-weight:600;cursor:pointer;transition:background .15s,transform .1s}
    #${ID} button:hover{background:rgba(71,85,105,.9)}
    #${ID} button:active{transform:scale(.96)}
    #${ID} .ap-actions{display:flex;gap:5px}
    #${ID} .ap-body{padding:11px 12px;display:grid;gap:8px}
    #${ID} .ap-line{display:flex;justify-content:space-between;gap:8px}
    #${ID} .ap-chip{background:rgba(51,65,85,.65);border:1px solid rgba(148,163,184,.25);border-radius:999px;padding:2px 10px;color:#e2e8f0;font-weight:600;font-size:11px}
    #${ID} .ap-chip-time{color:#fda4af;border-color:rgba(244,114,182,.4)}
    #${ID} .ap-result{font-size:14px;font-weight:800;line-height:1.35;overflow-wrap:anywhere;min-height:19px}
    #${ID} .ap-muted{color:#94a3b8;font-size:11px;overflow-wrap:anywhere}
    #${ID} .ap-good{color:#4ade80}
    #${ID} .ap-warn{color:#fbbf24}
    #${ID} .ap-error{color:#f87171}
    #${ID} .ap-searching{color:#a5b4fc;animation:ap-pulse 1s ease-in-out infinite}
    @keyframes ap-pulse{0%,100%{opacity:1}50%{opacity:.45}}
    #${ID}-toggle{position:fixed;z-index:2147483647;right:12px;top:12px;width:40px;height:40px;display:grid;place-items:center;padding:0;border:1px solid rgba(148,163,184,.5);border-radius:12px;background:linear-gradient(145deg,#4f46e5,#db2777);color:#fff;box-shadow:0 6px 20px rgba(219,39,119,.4);cursor:pointer;transition:transform .1s}
    #${ID}-toggle:active{transform:scale(.93)}
  `;
  const toggle=document.createElement("button");
  toggle.id=ID+"-toggle";toggle.type="button";toggle.title="Buka/tutup pencocokan poster";
  toggle.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>';
  const panel=document.createElement("section");panel.id=ID;
  panel.innerHTML='<div class="ap-head"><div class="ap-title"><span class="ap-dot" data-field="dot"></span>Poster Match</div><div class="ap-actions"><button data-action="pause">Pause</button><button data-action="close">×</button></div></div><div class="ap-body"><div class="ap-line"><span class="ap-chip" data-field="progress">Soal -</span><span class="ap-chip ap-chip-time" data-field="time">-</span></div><div data-field="result" class="ap-result">Menunggu soal…</div><div data-field="detail" class="ap-muted">Pencarian XYZ API · auto-click aktif</div></div>';
  document.head.append(style);document.body.append(toggle,panel);

  let active=true,opened=true,lastSignature="",timer=0,lookupToken=0,aborter=null;
  const $=s=>panel.querySelector(s);
  const put=(k,v)=>{$('[data-field="'+k+'"]').textContent=v;};
  const norm=t=>(t||"").trim().toLowerCase().replace(/\s+/g," ");

  function read(){
    const img=document.querySelector("#anipeek-poster");
    const options=[...document.querySelectorAll("#anipeek-options button")].map(b=>(b.innerText||b.textContent||"").trim()).filter(Boolean);
    const s={poster:img?.currentSrc||img?.src||"",options,progress:document.querySelector("#anipeek-progress")?.innerText?.trim()||"-",time:document.querySelector("#anipeek-time")?.innerText?.trim()||"-"};
    s.signature=[s.poster,options.join("|"),s.progress].join("::");return s;
  }

  function showExact(match,query,clicked){
    const result=$('[data-field="result"]');
    put("result","✓ "+match.title);
    result.className="ap-result ap-good";
    put("detail","Poster identik · ID "+match.id+(clicked?" · jawaban diklik otomatis":" · tombol jawaban tidak ditemukan"));
  }

  function autoClick(query){
    const buttons=[...document.querySelectorAll("#anipeek-options button")];
    const btn=buttons.find(b=>norm(b.innerText||b.textContent)===norm(query));
    if(btn&&!btn.disabled){btn.click();return true;}
    return false;
  }

  async function lookup(s,token){
    aborter?.abort();
    aborter=new AbortController();
    const signal=aborter.signal;
    const result=$('[data-field="result"]');
    put("result","Mencari poster…");
    result.className="ap-result ap-searching";
    put("detail","Menghubungi XYZ API · "+s.options.length+" pilihan");
    let exactShown=false,clicked=false;
    const results=await Promise.all(s.options.map(async title=>{
      try{
        const url="http://127.0.0.1:8765/compare?title="+encodeURIComponent(title)+"&target="+encodeURIComponent(s.poster);
        const response=await fetch(url,{headers:{Accept:"application/json"},cache:"no-store",signal});
        if(!response.ok)throw new Error("HTTP "+response.status);
        const json=await response.json();
        const matches=Array.isArray(json?.matches)?json.matches:[];
        // Exact ketemu: tampilkan + klik sekarang, jangan tunggu pilihan lain.
        const exact=matches.find(m=>m.exact===true);
        if(exact&&token===lookupToken&&panel.isConnected&&!exactShown){
          exactShown=true;
          clicked=autoClick(title);
          showExact(exact,title,clicked);
        }
        return {title,matches};
      }catch(error){return {title,error:String(error)}}
    }));
    if(token!==lookupToken||!panel.isConnected||exactShown)return;
    const candidates=results.flatMap(r=>r.matches.map(m=>({...m,query:r.title})));
    candidates.sort((a,b)=>b.similarity-a.similarity);
    const best=candidates[0];
    const errors=results.filter(r=>r.error&&!String(r.error).includes("AbortError"));
    if(errors.length===results.length){
      put("result","Proxy tidak terjangkau");
      result.className="ap-result ap-error";
      put("detail",errors[0]?.error||"Periksa proxy");
    }else if(best){
      put("result","Belum ada kecocokan persis");
      result.className="ap-result ap-warn";
      put("detail","Petunjuk visual saja: "+best.title+" · "+best.similarity+"% · jangan dianggap jawaban");
    }else{
      put("result","Poster tidak ditemukan");
      result.className="ap-result ap-warn";
      put("detail","XYZ API tidak mengembalikan poster yang bisa dibandingkan");
    }
  }

  function render(){
    if(!active)return;
    const s=read();put("progress","Soal "+s.progress);put("time",s.time);
    if(s.signature!==lastSignature&&s.poster&&s.options.length){lastSignature=s.signature;lookup(s,++lookupToken)}
  }
  function pause(value){
    active=!value;
    $('[data-field="dot"]').classList.toggle("ap-paused",value);
    $('[data-action="pause"]').textContent=value?"Play":"Pause";
    if(!value)render();
  }
  toggle.addEventListener("click",()=>{opened=!opened;panel.hidden=!opened});
  panel.addEventListener("click",e=>{const action=e.target.closest("button")?.dataset.action;if(action==="pause")pause(active);if(action==="close")destroy()});
  function destroy(){lookupToken++;aborter?.abort();clearInterval(timer);panel.remove();toggle.remove();style.remove()}
  panel.__destroy=destroy;toggle.__destroy=destroy;timer=setInterval(render,250);render();
})();
