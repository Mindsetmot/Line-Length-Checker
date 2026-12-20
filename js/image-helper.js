(()=>{
  const ID="__aniPeekObserver";
  document.getElementById(ID)?.__destroy?.();
  document.getElementById(ID+"-style")?.remove();
  document.getElementById(ID+"-toggle")?.remove();

  const style=document.createElement("style");
  style.id=ID+"-style";
  style.textContent=`
    #${ID}{position:fixed;z-index:2147483646;right:12px;top:62px;width:min(260px,calc(100vw - 24px));background:#171923;color:#f8fafc;border:1px solid #475569;border-radius:12px;box-shadow:0 8px 28px #0009;font:12px/1.4 system-ui,sans-serif}
    #${ID} *{box-sizing:border-box}#${ID} .ap-head{display:flex;align-items:center;justify-content:space-between;padding:9px 10px;border-bottom:1px solid #334155}
    #${ID} .ap-title{font-weight:700;font-size:13px}#${ID} button{border:1px solid #64748b;background:#273244;color:#fff;border-radius:7px;padding:4px 8px;font:inherit;cursor:pointer}
    #${ID} .ap-actions{display:flex;gap:5px}#${ID} .ap-body{padding:9px 10px;display:grid;gap:7px}
    #${ID} .ap-line{display:flex;justify-content:space-between;gap:8px;color:#cbd5e1}
    #${ID} .ap-result{font-size:12px;font-weight:600;overflow-wrap:anywhere}
    #${ID} .ap-muted{color:#94a3b8;font-size:11px}
    #${ID} .ap-good{color:#86efac}#${ID} .ap-warn{color:#fbbf24}#${ID} .ap-error{color:#fca5a5}
    #${ID}-toggle{position:fixed;z-index:2147483647;right:12px;top:12px;width:38px;height:38px;display:grid;place-items:center;padding:0;border:1px solid #64748b;border-radius:10px;background:#171923;color:#fff;box-shadow:0 4px 18px #0008;cursor:pointer}
  `;
  const toggle=document.createElement("button");
  toggle.id=ID+"-toggle";toggle.type="button";toggle.title="Buka/tutup pencocokan poster";
  toggle.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>';
  const panel=document.createElement("section");panel.id=ID;
  panel.innerHTML='<div class="ap-head"><div class="ap-title">Poster Match <span data-field="status" class="ap-muted">● Aktif</span></div><div class="ap-actions"><button data-action="pause">Pause</button><button data-action="close">×</button></div></div><div class="ap-body"><div class="ap-line"><span data-field="progress">Soal -</span><span data-field="time">-</span></div><div data-field="result" class="ap-result">Menunggu soal…</div><div data-field="detail" class="ap-muted">Pencarian XYZ API</div></div>';
  document.head.append(style);document.body.append(toggle,panel);
  let active=true,opened=true,lastSignature="",timer=0,lookupToken=0;
  const $=s=>panel.querySelector(s);
  const put=(k,v)=>{$('[data-field="'+k+'"]').textContent=v;};
  function read(){
    const img=document.querySelector("#anipeek-poster");
    const options=[...document.querySelectorAll("#anipeek-options button")].map(b=>(b.innerText||b.textContent||"").trim()).filter(Boolean);
    const s={poster:img?.currentSrc||img?.src||"",options,progress:document.querySelector("#anipeek-progress")?.innerText?.trim()||"-",time:document.querySelector("#anipeek-time")?.innerText?.trim()||"-"};
    s.signature=[s.poster,options.join("|"),s.progress].join("::");return s;
  }
  async function lookup(s,token){
    put("result","Mencari poster…");put("detail","Menghubungi XYZ API");
    const results=await Promise.all(s.options.map(async title=>{
      try{
        const url="http://127.0.0.1:8765/compare?title="+encodeURIComponent(title)+"&target="+encodeURIComponent(s.poster);
        const response=await fetch(url,{headers:{Accept:"application/json"},cache:"no-store"});
        if(!response.ok)throw new Error("HTTP "+response.status);
        const json=await response.json();
        return {title,matches:Array.isArray(json?.matches)?json.matches:[]};
      }catch(error){return {title,error:String(error)}}
    }));
    if(token!==lookupToken||!panel.isConnected)return;
    const candidates=results.flatMap(r=>r.matches.map(m=>({...m,query:r.title})));
    const exact=candidates.filter(m=>m.exact===true);
    candidates.sort((a,b)=>b.similarity-a.similarity);
    const best=candidates[0];
    const errors=results.filter(r=>r.error);
    const result=$('[data-field="result"]');
    if(exact.length===1){
      const match=exact[0];
      put("result","✓ "+match.title);
      result.className="ap-result ap-good";
      put("detail","Poster identik · ID "+match.id+" · "+results.length+" pencarian");
    }else if(exact.length>1){
      put("result","Ada beberapa poster identik");
      result.className="ap-result ap-warn";
      put("detail",exact.map(m=>m.title+" (ID "+m.id+")").join(" · "));
    }else if(errors.length===results.length){
      put("result","Proxy tidak terjangkau");
      result.className="ap-result ap-error";
      put("detail",errors[0]?.error||"Periksa proxy Termux");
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
  function pause(value){active=!value;put("status",value?"● Dijeda":"● Aktif");$('[data-action="pause"]').textContent=value?"Play":"Pause";if(!value)render()}
  toggle.addEventListener("click",()=>{opened=!opened;panel.hidden=!opened});
  panel.addEventListener("click",e=>{const action=e.target.closest("button")?.dataset.action;if(action==="pause")pause(active);if(action==="close")destroy()});
  function destroy(){lookupToken++;clearInterval(timer);panel.remove();toggle.remove();style.remove()}
  panel.__destroy=destroy;toggle.__destroy=destroy;timer=setInterval(render,500);render();
})();