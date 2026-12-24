(()=>{
  const ID="__aniPeekObserver";
  document.getElementById(ID)?.__destroy?.();
  document.getElementById(ID+"-style")?.remove();
  document.getElementById(ID+"-toggle")?.remove();

  const ICON_PAUSE='<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/></svg>';
  const ICON_PLAY='<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.8v14.4c0 .9 1 1.5 1.8 1L20 13a1.2 1.2 0 0 0 0-2L8.8 3.8C8 3.3 7 3.9 7 4.8Z"/></svg>';

  const style=document.createElement("style");
  style.id=ID+"-style";
  style.textContent=`
    #${ID}{position:fixed;z-index:2147483646;right:12px;top:12px;display:flex;align-items:center;gap:8px;max-width:calc(100vw - 24px);padding:5px 13px 5px 5px;background:rgba(17,19,28,.88);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:#f8fafc;border:1px solid rgba(148,163,184,.35);border-radius:999px;box-shadow:0 6px 20px rgba(0,0,0,.45);font:12px/1.4 system-ui,-apple-system,sans-serif}
    #${ID} *{box-sizing:border-box}
    #${ID} button{flex:none;width:30px;height:30px;display:grid;place-items:center;padding:0;border:none;border-radius:50%;background:linear-gradient(145deg,#4f46e5,#db2777);color:#fff;cursor:pointer;transition:transform .1s}
    #${ID} button:active{transform:scale(.92)}
    #${ID} .ap-text{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px}
    #${ID} .ap-loading{color:#a5b4fc;animation:ap-pulse 1s ease-in-out infinite}
    #${ID} .ap-good{color:#4ade80}
    #${ID} .ap-warn{color:#fbbf24}
    #${ID} .ap-error{color:#f87171}
    @keyframes ap-pulse{0%,100%{opacity:1}50%{opacity:.45}}
  `;
  const panel=document.createElement("section");panel.id=ID;
  panel.innerHTML='<button type="button" data-action="pause" title="Pause">'+ICON_PAUSE+'</button><span class="ap-text ap-loading" data-field="text">Loading…</span>';
  document.head.append(style);document.body.append(panel);

  let active=true,lastSignature="",timer=0,lookupToken=0,aborter=null;
  const btn=panel.querySelector("button");
  const text=panel.querySelector('[data-field="text"]');
  const norm=t=>(t||"").trim().toLowerCase().replace(/\s+/g," ");
  function show(msg,cls){text.textContent=msg;text.className="ap-text "+cls;}

  function read(){
    const img=document.querySelector("#anipeek-poster");
    const options=[...document.querySelectorAll("#anipeek-options button")].map(b=>(b.innerText||b.textContent||"").trim()).filter(Boolean);
    const s={poster:img?.currentSrc||img?.src||"",options,progress:document.querySelector("#anipeek-progress")?.innerText?.trim()||"-"};
    s.signature=[s.poster,options.join("|"),s.progress].join("::");return s;
  }

  function autoClick(query){
    const buttons=[...document.querySelectorAll("#anipeek-options button")];
    const target=buttons.find(b=>norm(b.innerText||b.textContent)===norm(query));
    if(target&&!target.disabled){target.click();return true;}
    return false;
  }

  async function lookup(s,token){
    aborter?.abort();
    aborter=new AbortController();
    const signal=aborter.signal;
    show("Loading…","ap-loading");
    let exactShown=false;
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
          autoClick(title);
          show("✓ "+exact.title,"ap-good");
        }
        return {title,matches};
      }catch(error){return {title,error:String(error)}}
    }));
    if(token!==lookupToken||!panel.isConnected||exactShown)return;
    const candidates=results.flatMap(r=>r.matches.map(m=>({...m,query:r.title})));
    candidates.sort((a,b)=>b.similarity-a.similarity);
    const best=candidates[0];
    const errors=results.filter(r=>r.error&&!String(r.error).includes("AbortError"));
    if(errors.length===results.length)show("Proxy tidak terjangkau","ap-error");
    else if(best)show("? "+best.title+" · "+best.similarity+"%","ap-warn");
    else show("Poster tidak ditemukan","ap-warn");
  }

  function render(){
    if(!active)return;
    const s=read();
    if(s.signature!==lastSignature&&s.poster&&s.options.length){lastSignature=s.signature;lookup(s,++lookupToken)}
  }
  function pause(value){
    active=!value;
    btn.innerHTML=value?ICON_PLAY:ICON_PAUSE;
    btn.title=value?"Play":"Pause";
    if(value){lookupToken++;aborter?.abort();show("Paused","ap-warn");}
    else{lastSignature="";show("Loading…","ap-loading");render();}
  }
  btn.addEventListener("click",()=>pause(active));
  function destroy(){lookupToken++;aborter?.abort();clearInterval(timer);panel.remove();style.remove()}
  panel.__destroy=destroy;timer=setInterval(render,250);render();
})();
