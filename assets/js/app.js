(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const state = { output: "", skinUrl: "", activeTool: "username", toast: null };

  const outputText = $("#outputText");
  const resultContent = $("#resultContent");
  const resultView = $("#resultView");
  const emptyPreview = $("#emptyPreview");
  const copyButton = $("#copyOutput");
  const outputHint = $("#outputHint");

  function toast(message) {
    $("#toastMessage").textContent = message;
    if (window.bootstrap?.Toast) {
      state.toast ||= new bootstrap.Toast($("#appToast"), { delay: 2400 });
      state.toast.show();
    } else {
      alert(message);
    }
  }

  function setOutput(value, category, html, hint = "Generated successfully") {
    state.output = String(value ?? "");
    outputText.textContent = state.output || "No output generated.";
    copyButton.disabled = !state.output;
    outputHint.innerHTML = `<i class="bi bi-check-circle me-1"></i>${escapeHtml(hint)}`;
    $("#resultCategory").textContent = category.toUpperCase();
    resultContent.innerHTML = html;
    emptyPreview.classList.add("d-none");
    resultView.classList.remove("d-none");
  }

  function clearOutput() {
    state.output = "";
    state.skinUrl = "";
    outputText.textContent = "Your generated result will appear here...";
    copyButton.disabled = true;
    $("#downloadSkin").disabled = true;
    outputHint.innerHTML = '<i class="bi bi-lightning-charge me-1"></i>Ready when you are';
    resultView.classList.add("d-none");
    emptyPreview.classList.remove("d-none");
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    })[char]);
  }

  function validUsername(name) {
    return /^[A-Za-z0-9_]{3,16}$/.test(name);
  }

  function uuidV4() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
  }

  function switchTool(tool) {
    state.activeTool = tool;
    document.querySelectorAll(".tool-tab").forEach(btn => btn.classList.toggle("active", btn.dataset.tool === tool));
    document.querySelectorAll(".tool-view").forEach(view => view.classList.toggle("active", view.id === `view-${tool}`));
    clearOutput();
  }

  document.querySelectorAll(".tool-tab").forEach(btn => btn.addEventListener("click", () => switchTool(btn.dataset.tool)));

  // Username generator
  const nameSets = {
    balanced: ["Pixel","Block","Craft","Mine","Nova","Frost","Shadow","Stone","Cloud","Echo","Lunar","Cubic"],
    gamer: ["xX","Pro","Vex","Clutch","PvP","Rush","Nite","Aim","GG","Zer","Toxic","Void"],
    clean: ["Aero","Milo","Nori","Kiro","Luma","Riven","Auri","Nexo","Koda","Sora","Viro"],
    fantasy: ["Dragon","Mystic","Rune","Elder","Mythic","Fable","Ember","Warden","Aether","Dusk"]
  };
  const endings = ["","X","YT","MC","HD","Play","Craft","Zen","Fox","GG","Nova","Dev","One","Byte"];
  function generateName() {
    const style = $("#usernameStyle").value;
    const max = Number($("#usernameLength").value);
    const first = nameSets[style];
    let candidate = "";
    for (let i = 0; i < 40; i++) {
      const a = first[Math.floor(Math.random() * first.length)];
      const b = endings[Math.floor(Math.random() * endings.length)];
      candidate = (Math.random() > .35 ? a + b : b + a).replace(/[^A-Za-z0-9_]/g, "");
      if (candidate.length >= 3 && candidate.length <= max) break;
    }
    if (candidate.length < 3 || candidate.length > max) {
      candidate = (first[Math.floor(Math.random() * first.length)] + "MC").slice(0, max);
    }
    candidate = candidate.slice(0, max);
    setOutput(candidate, "Username generated",
      `<div class="result-main"><div class="empty-icon mx-auto"><i class="bi bi-person-fill"></i></div><h3>${escapeHtml(candidate)}</h3><div class="subline">Random Minecraft-style username</div><div class="result-value">${escapeHtml(candidate)}</div></div>`,
      "Username generated");
  }
  $("#generateUsername").addEventListener("click", generateName);
  $("#usernameLength").addEventListener("input", e => $("#lengthValue").textContent = e.target.value);

  // UUID random / lookup
  document.querySelectorAll("[data-uuid-mode]").forEach(btn => btn.addEventListener("click", () => {
    document.querySelectorAll("[data-uuid-mode]").forEach(b => b.classList.toggle("active", b === btn));
    $("#uuidRandomBox").classList.toggle("d-none", btn.dataset.uuidMode !== "random");
    $("#uuidLookupBox").classList.toggle("d-none", btn.dataset.uuidMode !== "lookup");
    clearOutput();
  }));
  $("#generateUuid").addEventListener("click", () => {
    const id = uuidV4();
    setOutput(id, "Random UUID v4",
      `<div class="result-main"><div class="empty-icon mx-auto"><i class="bi bi-fingerprint"></i></div><h3>UUID v4</h3><div class="subline">Random identifier · Not an account UUID</div><div class="result-value">${id}</div></div>`,
      "Random UUID generated");
  });

  async function lookupPlayer(name) {
    if (!validUsername(name)) throw new Error("Username must contain 3–16 letters, numbers, or underscores.");
    const response = await fetch(`https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(name)}`);
    if (response.status === 204 || response.status === 404) throw new Error("Player profile was not found.");
    if (!response.ok) throw new Error("Mojang profile service is unavailable. Please try again.");
    const data = await response.json();
    if (!data.id || !data.name) throw new Error("No valid player profile was returned.");
    return { id: data.id, name: data.name, uuid: formatUuid(data.id) };
  }
  function formatUuid(id) {
    const hex = String(id).replace(/-/g, "");
    if (!/^[a-f0-9]{32}$/i.test(hex)) return id;
    return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
  }
  async function withLoading(button, task) {
    const original = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Loading...';
    try { await task(); }
    catch (error) { toast(error.message || "Something went wrong."); }
    finally { button.disabled = false; button.innerHTML = original; }
  }
  $("#lookupUuid").addEventListener("click", () => withLoading($("#lookupUuid"), async () => {
    const player = await lookupPlayer($("#uuidLookupName").value.trim());
    setOutput(player.uuid, "Player UUID lookup",
      `<div class="result-main"><img class="result-avatar" src="https://mc-heads.net/avatar/${encodeURIComponent(player.id)}/100" alt="Player avatar"><h3>${escapeHtml(player.name)}</h3><div class="subline">Minecraft Java profile</div><div class="result-value">${player.uuid}</div></div>`,
      "Player UUID found");
  }));

  // Skin viewer
  $("#loadSkin").addEventListener("click", () => withLoading($("#loadSkin"), async () => {
    const value = $("#skinPlayer").value.trim();
    if (!value) throw new Error("Enter a username or UUID first.");
    let id = value;
    let name = value;
    if (/^[A-Za-z0-9_]{3,16}$/.test(value)) {
      const player = await lookupPlayer(value);
      id = player.id; name = player.name;
    } else {
      const compact = value.replace(/-/g, "");
      if (!/^[a-f0-9]{32}$/i.test(compact)) throw new Error("Enter a valid Minecraft username or UUID.");
      id = compact;
    }
    const skin = `https://mc-heads.net/skin/${encodeURIComponent(id)}`;
    const avatar = `https://mc-heads.net/body/${encodeURIComponent(id)}/150`;
    await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = resolve;
      img.onerror = () => reject(new Error("Skin could not be loaded. The player may not have a public skin."));
      img.src = skin;
    });
    state.skinUrl = skin;
    $("#downloadSkin").disabled = false;
    setOutput(skin, "Minecraft skin preview",
      `<div class="result-main"><img class="result-avatar large" src="${avatar}" alt="Minecraft skin preview"><h3>${escapeHtml(name)}</h3><div class="subline">Player skin · Java Edition profile</div><div class="result-value">${escapeHtml(id)}</div></div>`,
      "Skin loaded");
  }));
  $("#downloadSkin").addEventListener("click", async () => {
    if (!state.skinUrl) return;
    try {
      const response = await fetch(state.skinUrl);
      if (!response.ok) throw new Error("Download failed.");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "minecraft-skin.png"; a.click();
      URL.revokeObjectURL(url);
      toast("Skin download started.");
    } catch {
      window.open(state.skinUrl, "_blank", "noopener");
      toast("Opened skin image in a new tab.");
    }
  });

  // Head command generator
  $("#generateHead").addEventListener("click", () => {
    const name = $("#headPlayer").value.trim();
    if (!validUsername(name)) return toast("Enter a valid Minecraft username (3–16 characters).");
    const version = $("#headVersion").value;
    const command = version === "modern"
      ? `/give @p minecraft:player_head[minecraft:profile={name:"${name}"}] 1`
      : `/give @p minecraft:player_head{SkullOwner:"${name}"} 1`;
    setOutput(command, "Java player head command",
      `<div class="result-main"><div class="empty-icon mx-auto"><i class="bi bi-terminal"></i></div><h3>${escapeHtml(name)}'s Head</h3><div class="subline">${version === "modern" ? "Java 1.20.5+" : "Java 1.13–1.20.4"}</div><div class="result-value">${escapeHtml(command)}</div></div>`,
      "Command generated");
  });

  // Profile lookup
  $("#lookupProfile").addEventListener("click", () => withLoading($("#lookupProfile"), async () => {
    const player = await lookupPlayer($("#profilePlayer").value.trim());
    const avatar = `https://mc-heads.net/avatar/${encodeURIComponent(player.id)}/100`;
    const body = `https://mc-heads.net/body/${encodeURIComponent(player.id)}/150`;
    setOutput(`Username: ${player.name}\nUUID: ${player.uuid}\nRaw UUID: ${player.id}`,
      "Minecraft player profile",
      `<div class="profile-grid"><img class="result-avatar" src="${body}" alt="Player skin"><div class="profile-meta"><div class="meta-item"><span>USERNAME</span><strong>${escapeHtml(player.name)}</strong></div><div class="meta-item"><span>UUID</span><strong>${player.uuid}</strong></div><div class="meta-item"><span>RAW UUID</span><strong>${escapeHtml(player.id)}</strong></div></div></div><div class="result-value mt-3">Public Java Edition profile</div>`,
      "Profile found");
  }));

  // Output actions
  copyButton.addEventListener("click", async () => {
    if (!state.output) return;
    try {
      await navigator.clipboard.writeText(state.output);
      toast("Result copied to clipboard.");
    } catch {
      const area = document.createElement("textarea");
      area.value = state.output; document.body.appendChild(area); area.select();
      document.execCommand("copy"); area.remove();
      toast("Result copied to clipboard.");
    }
  });
  $("#clearOutput").addEventListener("click", clearOutput);
  $("#year").textContent = new Date().getFullYear();

  // Friendly initial state
  generateName();
})();