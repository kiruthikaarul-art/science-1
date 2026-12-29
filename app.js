(() => {
  const STORAGE_KEY = "chromalab_save_v1";

  const state = {
    mixture: [],
    heat: false,
    chill: false,
    stir: false,
    score: 0,
    discovered: [],
    recent: [],
    missionIdx: 0,
    temp: 22,
  };

  // DOM References
  const el = {
    bgBubbles: document.getElementById("bgBubbles"),
    reagentGrid: document.getElementById("reagentGrid"),
    mixtureTray: document.getElementById("mixtureTray"),
    liquidGroup: document.getElementById("liquidGroup"),
    liqTopColor: document.getElementById("liqTopColor"),
    liqBotColor: document.getElementById("liqBotColor"),
    flaskBubbles: document.getElementById("flaskBubbles"),
    swirlRings: document.getElementById("swirlRings"),
    flaskWrap: document.getElementById("flaskWrap"),
    flaskAura: document.getElementById("flaskAura"),
    pourStream: document.getElementById("pourStream"),
    burnerFlame: document.getElementById("burnerFlame"),
    steamLayer: document.getElementById("steamLayer"),
    tempDot: document.getElementById("tempDot"),
    tempDisplay: document.getElementById("tempDisplay"),
    fillDisplay: document.getElementById("fillDisplay"),
    stirDisplay: document.getElementById("stirDisplay"),
    heatBtn: document.getElementById("heatBtn"),
    chillBtn: document.getElementById("chillBtn"),
    stirBtn: document.getElementById("stirBtn"),
    reactBtn: document.getElementById("reactBtn"),
    flushBtn: document.getElementById("flushBtn"),
    heatState: document.getElementById("heatState"),
    chillState: document.getElementById("chillState"),
    stirState: document.getElementById("stirState"),
    latestResult: document.getElementById("latestResult"),
    recentList: document.getElementById("recentList"),
    scoreVal: document.getElementById("scoreVal"),
    foundCount: document.getElementById("foundCount"),
    totalCount: document.getElementById("totalCount"),
    rankName: document.getElementById("rankName"),
    xpFill: document.getElementById("xpFill"),
    missionTag: document.getElementById("missionTag"),
    missionTitle: document.getElementById("missionTitle"),
    missionHint: document.getElementById("missionHint"),
    missionReward: document.getElementById("missionReward"),
    skipMissionBtn: document.getElementById("skipMissionBtn"),
    journalBtn: document.getElementById("journalBtn"),
    closeJournalBtn: document.getElementById("closeJournalBtn"),
    journalModal: document.getElementById("journalModal"),
    journalGrid: document.getElementById("journalGrid"),
    soundBtn: document.getElementById("soundBtn"),
    soundIcon: document.getElementById("soundIcon"),
    resetProgressBtn: document.getElementById("resetProgressBtn"),
    toast: document.getElementById("toast"),
    fxCanvas: document.getElementById("fxCanvas"),
  };

  // Particle System
  const ctx = el.fxCanvas.getContext("2d");
  let particles = [];

  function resizeCanvas() {
    el.fxCanvas.width = window.innerWidth;
    el.fxCanvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function spawnBurst(color, count = 46) {
    const rect = el.flaskWrap.getBoundingClientRect();
    const ox = rect.left + rect.width / 2;
    const oy = rect.top + rect.height * 0.48;
    const palette = [color, "#ffffff", "#fde047", "#38bdf8", "#f472b6"];

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 2.5 + Math.random() * 6.8;
      particles.push({
        x: ox,
        y: oy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.2,
        r: 3 + Math.random() * 5,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 1,
        decay: 0.014 + Math.random() * 0.015,
      });
    }
  }

  function tickParticles() {
    ctx.clearRect(0, 0, el.fxCanvas.width, el.fxCanvas.height);
    particles = particles.filter((p) => p.life > 0);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.14;
      p.life -= p.decay;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(tickParticles);
  }
  tickParticles();

  // Save & Load
  function saveProgress() {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        score: state.score,
        discovered: state.discovered,
        missionIdx: state.missionIdx,
      })
    );
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (typeof data.score === "number") state.score = data.score;
      if (Array.isArray(data.discovered)) state.discovered = data.discovered;
      if (typeof data.missionIdx === "number") state.missionIdx = data.missionIdx;
    } catch {
      // Ignore corrupt save
    }
  }

  // Toast helper
  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove("show"), 2600);
  }

  // Background ambient bubbles
  function buildBgBubbles() {
    for (let i = 0; i < 16; i++) {
      const b = document.createElement("span");
      b.className = "bg-bubble";
      const size = 10 + Math.random() * 26;
      b.style.width = `${size}px`;
      b.style.height = `${size}px`;
      b.style.left = `${Math.random() * 100}%`;
      b.style.animationDuration = `${11 + Math.random() * 14}s`;
      b.style.animationDelay = `${-Math.random() * 16}s`;
      el.bgBubbles.appendChild(b);
    }
  }

  // Colour mixing helper
  function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }

  function mixColors(hexList) {
    if (hexList.length === 0) return { top: "#38bdf8", bot: "#0284c7" };
    let r = 0, g = 0, b = 0;
    hexList.forEach((h) => {
      const c = hexToRgb(h);
      r += c.r;
      g += c.g;
      b += c.b;
    });
    r = Math.round(r / hexList.length);
    g = Math.round(g / hexList.length);
    b = Math.round(b / hexList.length);
    const dr = Math.max(0, r - 45);
    const dg = Math.max(0, g - 45);
    const db = Math.max(0, b - 45);
    return {
      top: `rgb(${r}, ${g}, ${b})`,
      bot: `rgb(${dr}, ${dg}, ${db})`,
    };
  }

  // Render Reagents Shelf
  function renderReagents() {
    el.reagentGrid.innerHTML = "";
    REAGENTS.forEach((r) => {
      const btn = document.createElement("button");
      btn.className = "reagent-btn";
      if (state.mixture.includes(r.id)) btn.classList.add("used");
      btn.style.setProperty("--r-color", r.color);
      btn.innerHTML = `
        <svg class="bottle-svg" viewBox="0 0 40 50" fill="none">
          <rect x="14" y="4" width="12" height="6" rx="2" fill="rgba(255,255,255,0.6)"/>
          <path d="M15 10h10v7l9 22a6 6 0 0 1-5.5 8.5h-17A6 6 0 0 1 6 39l9-22v-7Z" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.75)" stroke-width="2"/>
          <path d="M10.5 29c4-2 7 2 10 0s6 2 9 0l3 9.5a3.5 3.5 0 0 1-3.3 4.8H10.8a3.5 3.5 0 0 1-3.3-4.8l3-9.5Z" fill="${r.color}" opacity="0.92"/>
          <circle cx="16" cy="36" r="1.8" fill="rgba(255,255,255,0.8)"/>
          <circle cx="24" cy="34" r="1.4" fill="rgba(255,255,255,0.75)"/>
        </svg>
        <span class="reagent-name">${r.name}</span>
        <span class="reagent-formula">${r.formula}</span>
      `;
      btn.addEventListener("click", () => addReagent(r));
      el.reagentGrid.appendChild(btn);
    });
  }

  function addReagent(reagent) {
    if (state.mixture.length >= 3) {
      showToast("Flask is full! Press React! or Flush first.");
      return;
    }
    if (state.mixture.includes(reagent.id)) {
      showToast(`${reagent.name} is already in the flask!`);
      return;
    }

    state.mixture.push(reagent.id);
    window.labAudio.playPour();

    // Animate pour stream
    el.pourStream.style.background = reagent.color;
    el.pourStream.style.color = reagent.color;
    el.pourStream.classList.add("active");
    setTimeout(() => el.pourStream.classList.remove("active"), 340);

    renderReagents();
    updateFlaskVisuals();
  }

  function updateFlaskVisuals() {
    const count = state.mixture.length;
    const fillPct = Math.round((count / 3) * 100);
    el.fillDisplay.textContent = `${fillPct}%`;

    // Liquid vertical position: empty=274, full=138
    const yPos = 274 - count * 46;
    el.liquidGroup.setAttribute("transform", `translate(0, ${yPos})`);

    const colors = state.mixture.map((id) => REAGENTS.find((r) => r.id === id).color);
    const mixed = mixColors(colors);
    el.liqTopColor.setAttribute("stop-color", mixed.top);
    el.liqBotColor.setAttribute("stop-color", mixed.bot);

    el.flaskAura.style.background = `radial-gradient(circle, ${mixed.top}, transparent 68%)`;
    el.flaskAura.style.opacity = count > 0 ? "0.52" : "0.18";

    // Bubbles inside flask
    el.flaskBubbles.innerHTML = "";
    if (count > 0) {
      const bubbleCount = state.heat ? 14 : 7;
      for (let i = 0; i < bubbleCount; i++) {
        const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        const bx = 56 + Math.random() * 148;
        const by = 18 + Math.random() * (count * 38);
        const br = 2 + Math.random() * 4.5;
        c.setAttribute("cx", bx);
        c.setAttribute("cy", by);
        c.setAttribute("r", br);
        c.setAttribute("fill", "rgba(255,255,255,0.55)");
        el.flaskBubbles.appendChild(c);
      }
    }

    // Swirl rings
    el.swirlRings.innerHTML = `
      <ellipse cx="130" cy="40" rx="52" ry="9" stroke="rgba(255,255,255,0.55)" stroke-width="2" fill="none" />
      <ellipse cx="130" cy="68" rx="68" ry="11" stroke="rgba(255,255,255,0.4)" stroke-width="2" fill="none" />
    `;

    // Mixture tray chips
    if (count === 0) {
      el.mixtureTray.innerHTML = `<span class="tray-empty">Flask is empty — select reagents from the shelf</span>`;
    } else {
      el.mixtureTray.innerHTML = state.mixture
        .map((id) => {
          const r = REAGENTS.find((item) => item.id === id);
          return `<span class="mix-chip"><span class="mix-swatch" style="background:${r.color}"></span>${r.name}</span>`;
        })
        .join("");
    }
  }

  function updateEquipmentUI() {
    el.heatBtn.classList.toggle("active", state.heat);
    el.chillBtn.classList.toggle("active", state.chill);
    el.stirBtn.classList.toggle("active", state.stir);
    el.burnerFlame.classList.toggle("active", state.heat);
    el.flaskWrap.classList.toggle("chilled", state.chill);
    el.flaskWrap.classList.toggle("stirring", state.stir);

    el.heatState.textContent = state.heat ? "ON" : "OFF";
    el.chillState.textContent = state.chill ? "ON" : "OFF";
    el.stirState.textContent = state.stir ? "ON" : "OFF";
    el.stirDisplay.textContent = state.stir ? "Vortex" : "Idle";

    if (state.heat) {
      state.temp = 95;
      el.tempDot.style.background = "#f97316";
      el.tempDot.style.boxShadow = "0 0 8px #f97316";
    } else if (state.chill) {
      state.temp = -15;
      el.tempDot.style.background = "#38bdf8";
      el.tempDot.style.boxShadow = "0 0 8px #38bdf8";
    } else {
      state.temp = 22;
      el.tempDot.style.background = "#34d399";
      el.tempDot.style.boxShadow = "0 0 8px #34d399";
    }
    el.tempDisplay.textContent = `${state.temp}°C`;
  }

  // Steam loop when heated
  setInterval(() => {
    if (!state.heat || state.mixture.length === 0) return;
    const puff = document.createElement("span");
    puff.className = "steam-puff";
    puff.style.left = `${30 + Math.random() * 60}%`;
    el.steamLayer.appendChild(puff);
    setTimeout(() => puff.remove(), 1800);
  }, 420);

  // Trigger Reaction
  function triggerReaction() {
    if (state.mixture.length < 2) {
      showToast("Add at least 2 reagents to create a reaction!");
      return;
    }

    el.flaskWrap.classList.remove("shake");
    void el.flaskWrap.offsetWidth;
    el.flaskWrap.classList.add("shake");

    const sortedMix = [...state.mixture].sort().join("|");
    const match = REACTIONS.find((rx) => {
      const rxKey = [...rx.ingredients].sort().join("|");
      return (
        rxKey === sortedMix &&
        rx.requireHeat === state.heat &&
        rx.requireChill === state.chill &&
        rx.requireStir === state.stir
      );
    });

    if (match) {
      const isNew = !state.discovered.includes(match.id);
      if (isNew) {
        state.discovered.push(match.id);
      }
      const gained = isNew ? match.points : Math.round(match.points * 0.35);
      state.score += gained;

      // Check active mission
      const mission = MISSIONS[state.missionIdx % MISSIONS.length];
      let bonusText = isNew ? "NEW DISCOVERY!" : "Synthesized again";
      if (mission && mission.targetId === match.id) {
        state.score += 150;
        bonusText = "MISSION COMPLETE! +150 BONUS";
        state.missionIdx = (state.missionIdx + 1) % MISSIONS.length;
        renderMission();
      }

      spawnBurst(match.color, match.rarity === "Legendary" ? 80 : 52);
      window.labAudio.playSuccess(match.rarity);
      showResultCard(match, gained, bonusText);
      addRecent(match);
      saveProgress();
      updateHUD();
      showToast(`${match.emoji} Discovered ${match.name}! (+${gained} XP)`);
    } else {
      // Check if ingredients match but equipment differs
      const closeMatch = REACTIONS.find(
        (rx) => [...rx.ingredients].sort().join("|") === sortedMix
      );
      window.labAudio.playOops();
      spawnBurst("#fb7185", 24);
      const hintMsg = closeMatch
        ? `So close! Those reagents react differently with ${describeNeeds(closeMatch)}.`
        : "Harmless fizzy foam! Try another reagent combo or toggle Heat, Cryo, or Stir.";

      el.latestResult.innerHTML = `
        <div class="result-card">
          <div class="result-top">
            <div class="result-orb" style="--orb-color:#fb7185">💨</div>
            <div>
              <span class="rarity-badge rarity-Oops">Unstable Mix</span>
              <h3>Fizzy Puff</h3>
              <span class="result-formula">Unexpected Result</span>
            </div>
          </div>
          <p class="result-fact">${hintMsg}</p>
          <div class="result-meta">
            <span>+10 Curiosity XP</span>
            <span>Try Again!</span>
          </div>
        </div>
      `;
      state.score += 10;
      updateHUD();
      saveProgress();
    }
  }

  function describeNeeds(rx) {
    const parts = [];
    if (rx.requireHeat) parts.push("Heat ON");
    if (rx.requireChill) parts.push("Cryo ON");
    if (rx.requireStir) parts.push("Stir ON");
    if (parts.length === 0) return "no extra equipment (all OFF)";
    return parts.join(" + ");
  }

  function showResultCard(rx, gained, statusLabel) {
    el.latestResult.innerHTML = `
      <div class="result-card">
        <div class="result-top">
          <div class="result-orb" style="--orb-color:${rx.color}">${rx.emoji}</div>
          <div>
            <span class="rarity-badge rarity-${rx.rarity}">${rx.rarity}</span>
            <h3>${rx.name}</h3>
            <span class="result-formula">${rx.formula}</span>
          </div>
        </div>
        <p class="result-fact">${rx.fact}</p>
        <div class="result-meta">
          <span>+${gained} XP</span>
          <span>${statusLabel}</span>
        </div>
      </div>
    `;
  }

  function addRecent(rx) {
    state.recent.unshift(rx);
    state.recent = state.recent.slice(0, 6);
    el.recentList.innerHTML = state.recent
      .map(
        (item) => `
        <li class="recent-item">
          <span style="font-size:1.3rem">${item.emoji}</span>
          <div>
            <strong>${item.name}</strong>
            <span>${item.formula} • ${item.rarity}</span>
          </div>
        </li>
      `
      )
      .join("");
  }

  function flushFlask() {
    state.mixture = [];
    window.labAudio.playFlush();
    renderReagents();
    updateFlaskVisuals();
  }

  function renderMission() {
    const mission = MISSIONS[state.missionIdx % MISSIONS.length];
    const target = REACTIONS.find((r) => r.id === mission.targetId);
    el.missionTag.textContent = `EXPERIMENT #${(state.missionIdx % MISSIONS.length) + 1}`;
    el.missionTitle.textContent = `${target.emoji} ${target.name}`;
    el.missionHint.textContent = mission.hint;
    el.missionReward.textContent = "+150 Bonus XP";
  }

  function updateHUD() {
    el.scoreVal.textContent = state.score.toLocaleString();
    el.foundCount.textContent = state.discovered.length;
    el.totalCount.textContent = REACTIONS.length;

    let currentRank = RANKS[0];
    let nextRank = RANKS[1];
    for (let i = 0; i < RANKS.length; i++) {
      if (state.score >= RANKS[i].minXp) {
        currentRank = RANKS[i];
        nextRank = RANKS[i + 1] || RANKS[i];
      }
    }
    el.rankName.textContent = currentRank.name;
    const span = Math.max(1, nextRank.minXp - currentRank.minXp);
    const pct =
      currentRank === nextRank
        ? 100
        : Math.min(100, Math.round(((state.score - currentRank.minXp) / span) * 100));
    el.xpFill.style.width = `${Math.max(8, pct)}%`;
  }

  function openJournal() {
    el.journalGrid.innerHTML = REACTIONS.map((rx) => {
      const found = state.discovered.includes(rx.id);
      if (found) {
        return `
          <div class="journal-item">
            <div class="journal-item-head">
              <span class="journal-emoji">${rx.emoji}</span>
              <div>
                <span class="rarity-badge rarity-${rx.rarity}">${rx.rarity}</span>
                <h4>${rx.name}</h4>
              </div>
            </div>
            <p><strong>${rx.formula}</strong> • ${describeNeeds(rx)}</p>
            <p>${rx.fact}</p>
          </div>
        `;
      }
      return `
        <div class="journal-item locked">
          <div class="journal-item-head">
            <span class="journal-emoji">❓</span>
            <div>
              <span class="rarity-badge rarity-${rx.rarity}">${rx.rarity}</span>
              <h4>Undiscovered</h4>
            </div>
          </div>
          <p>Hint: Combine ${rx.ingredients.length} reagents with ${describeNeeds(rx)}.</p>
        </div>
      `;
    }).join("");
    el.journalModal.classList.add("open");
    el.journalModal.setAttribute("aria-hidden", "false");
  }

  function closeJournal() {
    el.journalModal.classList.remove("open");
    el.journalModal.setAttribute("aria-hidden", "true");
  }

  // Event Listeners
  el.heatBtn.addEventListener("click", () => {
    state.heat = !state.heat;
    if (state.heat) state.chill = false;
    window.labAudio.playToggle(state.heat);
    updateEquipmentUI();
  });

  el.chillBtn.addEventListener("click", () => {
    state.chill = !state.chill;
    if (state.chill) state.heat = false;
    window.labAudio.playToggle(state.chill);
    updateEquipmentUI();
  });

  el.stirBtn.addEventListener("click", () => {
    state.stir = !state.stir;
    window.labAudio.playToggle(state.stir);
    updateEquipmentUI();
  });

  el.reactBtn.addEventListener("click", triggerReaction);
  el.flushBtn.addEventListener("click", flushFlask);

  el.skipMissionBtn.addEventListener("click", () => {
    state.missionIdx = (state.missionIdx + 1) % MISSIONS.length;
    renderMission();
    saveProgress();
  });

  el.journalBtn.addEventListener("click", openJournal);
  el.closeJournalBtn.addEventListener("click", closeJournal);
  el.journalModal.addEventListener("click", (e) => {
    if (e.target === el.journalModal) closeJournal();
  });

  el.soundBtn.addEventListener("click", () => {
    const muted = window.labAudio.toggleMute();
    el.soundIcon.textContent = muted ? "🔇" : "🔊";
    showToast(muted ? "Sound muted" : "Sound enabled");
  });

  el.resetProgressBtn.addEventListener("click", () => {
    if (!confirm("Reset your lab progress and discoveries?")) return;
    state.score = 0;
    state.discovered = [];
    state.recent = [];
    state.missionIdx = 0;
    localStorage.removeItem(STORAGE_KEY);
    el.recentList.innerHTML = `<li class="recent-empty">No compounds discovered yet.</li>`;
    updateHUD();
    renderMission();
    flushFlask();
    showToast("Lab progress reset.");
  });

  // Init
  loadProgress();
  buildBgBubbles();
  renderReagents();
  updateFlaskVisuals();
  updateEquipmentUI();
  renderMission();
  updateHUD();
})();
