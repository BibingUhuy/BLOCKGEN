(() => {
  "use strict";
  const API = "https://mc-api.io";
  const $ = s => document.querySelector(s);
  const state = { output: "", renderUrl: "", toast: null };
  const outputText = $("#outputText"), resultContent = $("#resultContent");
  const resultView = $("#resultView"), emptyPreview = $("#emptyPreview"), copyButton = $("#copyOutput");

  function escapeHtml(v) {
    return String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));
  }
  function toast(message) {
    $("#toastMessage").textContent = message;
    if (window.bootstrap?.Toast) {
      state.toast ||= new bootstrap.Toast($("#appToast"), {delay:2600});
      state.toast.show();
    } else alert(message);
  }
  function setOutput(value, category, markup, hint="Generated successfully") {
    state.output = String(value ?? "");
    outputText.textContent = state.output || "No output generated.";
    copyButton.disabled = !state.output;
    $("#outputHint").innerHTML = `<i class="bi bi-check-circle me-1"></i>${escapeHtml(hint)}`;
    $("#resultCategory").textContent = category.toUpperCase();
    resultContent.innerHTML = markup;
    emptyPreview.classList.add("d-none");
    resultView.classList.remove("d-none");
  }
  function clearOutput() {
    state.output = ""; state.renderUrl = "";
    outputText.textContent = "Your generated result will appear here...";
    copyButton.disabled = true; $("#downloadSkin").disabled = true;
    $("#outputHint").innerHTML = '<i class="bi bi-lightning-charge me-1"></i>Ready when you are';
    resultView.classList.add("d-none"); emptyPreview.classList.remove("d-none");
  }
  function switchTool(tool) {
    document.querySelectorAll(".tool-tab").forEach(b => b.classList.toggle("active", b.dataset.tool === tool));
    document.querySelectorAll(".tool-view").forEach(v => v.classList.toggle("active", v.id === `view-${tool}`));
    clearOutput();
  }
  document.querySelectorAll(".tool-tab").forEach(b => b.addEventListener("click", () => switchTool(b.dataset.tool)));

  const validName = n => /^[A-Za-z0-9_]{3,16}$/.test(n);
  const validUuid = s => /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i.test(s);
  function uuidV4() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6]=(b[6]&15)|64; b[8]=(b[8]&63)|128;
    const h=[...b].map(x=>x.toString(16).padStart(2,"0")).join("");
    return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
  }
  async function apiJson(path) {
    let response;
    try { response = await fetch(`${API}${path}`, {headers:{Accept:"application/json"}}); }
    catch { throw new Error("Cannot connect to mc-api.io. Check your internet connection."); }
    if (!response.ok) {
      let msg="";
      try { const body=await response.json(); msg=body.message || body.cause || ""; } catch {}
      if(response.status===404) throw new Error("Player profile was not found.");
      if(response.status===429) throw new Error("API rate limit reached. Wait a moment and retry.");
      if(response.status===400) throw new Error(msg || "Invalid player name, UUID, or edition.");
      if(response.status===502 || response.status===503) throw new Error("Minecraft profile service is temporarily unavailable.");
      throw new Error(msg || `API request failed (HTTP ${response.status}).`);
    }
    return response.json();
  }
  function renderUrl(identifier, edition="JAVA", type="FULL", size=256) {
    const id=encodeURIComponent(identifier);
    return `${API}${validUuid(identifier) ? `/render/${type}/${id}` : `/render/${type}/${id}/${edition}`}?size=${size}`;
  }
  async function withLoading(button, task) {
    const old=button.innerHTML; button.disabled=true;
    button.innerHTML='<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Loading...';
    try { await task(); } catch(e) { toast(e.message || "Something went wrong."); }
    finally { button.disabled=false; button.innerHTML=old; }
  }

  // Local username idea generator; it does not check account availability.
  const words={
    balanced:["Pixel","Block","Craft","Mine","Nova","Frost","Shadow","Stone","Cloud","Echo","Lunar","Cubic"],
    gamer:["Vex","Clutch","Rush","Nite","Aim","Zer","Void","Blaze","Drift","Quest"],
    clean:["Aero","Milo","Nori","Kiro","Luma","Riven","Auri","Nexo","Koda","Sora","Viro"],
    fantasy:["Dragon","Mystic","Rune","Elder","Mythic","Fable","Ember","Warden","Aether","Dusk"]
  };
  const endings=["","X","YT","MC","HD","Play","Craft","Zen","Fox","GG","Nova","Dev","One","Byte"];
  function generateName() {
    const list=words[$("#usernameStyle").value], max=Number($("#usernameLength").value);
    let name="";
    for(let i=0;i<50;i++){
      const a=list[Math.floor(Math.random()*list.length)], b=endings[Math.floor(Math.random()*endings.length)];
      name=(Math.random()>.35?a+b:b+a).replace(/[^A-Za-z0-9_]/g,"");
      if(name.length>=3 && name.length<=max) break;
    }
    if(name.length<3 || name.length>max) name=(list[Math.floor(Math.random()*list.length)]+"MC").slice(0,max);
    name=name.slice(0,max);
    setOutput(name,"Username generated",`<div class="result-main"><div class="empty-icon mx-auto"><i class="bi bi-person-fill"></i></div><h3>${escapeHtml(name)}</h3><div class="subline">Random Minecraft-style username · availability not checked</div><div class="result-value">${escapeHtml(name)}</div></div>`,"Username generated");
  }
  $("#generateUsername").addEventListener("click",generateName);
  $("#usernameLength").addEventListener("input",e=>$("#lengthValue").textContent=e.target.value);

  document.querySelectorAll("[data-uuid-mode]").forEach(btn=>btn.addEventListener("click",()=>{
    document.querySelectorAll("[data-uuid-mode]").forEach(b=>b.classList.toggle("active",b===btn));
    $("#uuidRandomBox").classList.toggle("d-none",btn.dataset.uuidMode!=="random");
    $("#uuidLookupBox").classList.toggle("d-none",btn.dataset.uuidMode!=="lookup");
    clearOutput();
  }));
  $("#generateUuid").addEventListener("click",()=>{
    const id=uuidV4();
    setOutput(id,"Random UUID v4",`<div class="result-main"><div class="empty-icon mx-auto"><i class="bi bi-fingerprint"></i></div><h3>UUID v4</h3><div class="subline">Random identifier · Not an account UUID</div><div class="result-value">${id}</div></div>`,"Random UUID generated");
  });
  $("#lookupUuid").addEventListener("click",()=>withLoading($("#lookupUuid"),async()=>{
    const name=$("#uuidLookupName").value.trim(), edition=$("#uuidLookupEdition").value;
    if(!validName(name)) throw new Error("Enter a valid player name (3–16 letters, numbers, or underscores).");
    const data=await apiJson(`/uuid/${encodeURIComponent(name)}/${edition}`);
    if(!data.uuid) throw new Error("API did not return a UUID.");
    const output=[`Username: ${name}`,`Edition: ${edition}`,`UUID: ${data.uuid}`,...(data.xuid?[`XUID: ${data.xuid}`]:[])].join("\n");
    setOutput(output,`${edition} player UUID`, `<div class="result-main"><div class="empty-icon mx-auto"><i class="bi bi-fingerprint"></i></div><h3>${escapeHtml(name)}</h3><div class="subline">${edition} player account</div><div class="result-value">${escapeHtml(data.uuid)}</div>${data.xuid?`<div class="result-value">XUID: ${escapeHtml(data.xuid)}</div>`:""}</div>`,"Player UUID found via mc-api.io");
  }));

  // Skin renderer supports name + edition, or UUID directly.
  $("#loadSkin").addEventListener("click",()=>withLoading($("#loadSkin"),async()=>{
    const value=$("#skinPlayer").value.trim(), edition=$("#skinEdition").value;
    if(!value) throw new Error("Enter a player username, gamertag, or UUID.");
    if(!validUuid(value) && !validName(value)) throw new Error("Enter a valid username (3–16 characters) or UUID.");
    const url=renderUrl(value,edition,"FULL",256);
    await new Promise((resolve,reject)=>{
      const img=new Image(); img.onload=resolve;
      img.onerror=()=>reject(new Error("Player render could not be loaded. Check the name and edition."));
      img.src=url;
    });
    state.renderUrl=url; $("#downloadSkin").disabled=false;
    setOutput(url,"Minecraft skin render",`<div class="result-main"><img class="result-avatar large" src="${url}" alt="Minecraft ${edition} player render"><h3>${escapeHtml(value)}</h3><div class="subline">${edition} · Full-body render · PNG</div><div class="result-value">${escapeHtml(url)}</div></div>`,"Skin render loaded via mc-api.io");
  }));
  $("#downloadSkin").addEventListener("click",async()=>{
    if(!state.renderUrl)return;
    try{
      const response=await fetch(state.renderUrl); if(!response.ok)throw new Error();
      const blob=await response.blob(), url=URL.createObjectURL(blob), a=document.createElement("a");
      a.href=url;a.download="minecraft-player-render.png";a.click();URL.revokeObjectURL(url);
      toast("Player render download started.");
    }catch{window.open(state.renderUrl,"_blank","noopener");toast("Opened render image in a new tab.");}
  });

  // Player head command is a Java Edition command, not an API lookup.
  $("#generateHead").addEventListener("click",()=>{
    const name=$("#headPlayer").value.trim();
    if(!validName(name))return toast("Enter a valid Java username (3–16 characters).");
    const modern=$("#headVersion").value==="modern";
    const command=modern
      ? `/give @p minecraft:player_head[minecraft:profile={name:"${name}"}] 1`
      : `/give @p minecraft:player_head{SkullOwner:"${name}"} 1`;
    setOutput(command,"Java player head command",`<div class="result-main"><div class="empty-icon mx-auto"><i class="bi bi-terminal"></i></div><h3>${escapeHtml(name)}'s Head</h3><div class="subline">${modern?"Java 1.20.5+":"Java 1.13–1.20.4"}</div><div class="result-value">${escapeHtml(command)}</div></div>`,"Java command generated");
  });

  // Full player profile, Java or Bedrock.
  $("#lookupProfile").addEventListener("click",()=>withLoading($("#lookupProfile"),async()=>{
    const name=$("#profilePlayer").value.trim(), edition=$("#profileEdition").value;
    if(!validName(name)) throw new Error("Enter a valid player name (3–16 letters, numbers, or underscores).");
    const profile=await apiJson(`/profile/${encodeURIComponent(name)}/${edition}`);
    if(!profile.uuid || !profile.name) throw new Error("API returned an incomplete player profile.");
    const render=renderUrl(profile.uuid,edition,"FULL",256);
    const skin=profile.decodedTexture?.textures?.SKIN?.url || "";
    const cape=profile.decodedTexture?.textures?.CAPE?.url || "";
    const knownNames=profile.names && typeof profile.names==="object" ? Object.keys(profile.names).join(", ") : "";
    const cached=profile.cachedAt ? new Date(profile.cachedAt).toLocaleString() : "Not provided";
    const output=[`Name: ${profile.name}`,`Edition: ${edition}`,`UUID: ${profile.uuid}`,...(profile.xuid?[`XUID: ${profile.xuid}`]:[]),...(skin?[`Skin texture: ${skin}`]:[]),...(cape?[`Cape texture: ${cape}`]:[]),...(knownNames?[`Known names: ${knownNames}`]:[]),`Cached at: ${cached}`].join("\n");
    const markup=`<div class="profile-grid"><img class="result-avatar" src="${render}" alt="${escapeHtml(profile.name)} player render"><div class="profile-meta">
      <div class="meta-item"><span>USERNAME</span><strong>${escapeHtml(profile.name)}</strong></div>
      <div class="meta-item"><span>EDITION</span><strong>${edition}</strong></div>
      <div class="meta-item"><span>UUID</span><strong>${escapeHtml(profile.uuid)}</strong></div>
      ${profile.xuid?`<div class="meta-item"><span>XUID</span><strong>${escapeHtml(profile.xuid)}</strong></div>`:""}
      </div></div>
      ${skin?`<div class="result-value mt-3">Skin texture: ${escapeHtml(skin)}</div>`:""}
      ${cape?`<div class="result-value mt-2">Cape texture: ${escapeHtml(cape)}</div>`:""}
      ${knownNames?`<div class="result-value mt-2">Known names: ${escapeHtml(knownNames)}</div>`:""}
      <div class="form-hint mt-2">API cache timestamp: ${escapeHtml(cached)}</div>`;
    setOutput(output,"Minecraft player profile",markup,"Profile loaded via mc-api.io");
  }));

  copyButton.addEventListener("click",async()=>{
    if(!state.output)return;
    try{await navigator.clipboard.writeText(state.output);toast("Result copied to clipboard.");}
    catch{
      const area=document.createElement("textarea");area.value=state.output;document.body.appendChild(area);
      area.select();document.execCommand("copy");area.remove();toast("Result copied to clipboard.");
    }
  });
  $("#clearOutput").addEventListener("click",clearOutput);
  $("#year").textContent=new Date().getFullYear();
  generateName();
})();
