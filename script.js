/* ==========================================================================
   MISSION 100 — Frontend Logic (talks to api.php / MySQL backend)
   ========================================================================== */

(function () {
  "use strict";

  const API = "api.php";

  /* ------------------------------------------------------------------
     STATE (hydrated from the server on load, refreshed after mutations)
  ------------------------------------------------------------------ */
  let STATE = null; // full snapshot returned by ?action=get_all

  async function apiGet(action) {
    const res = await fetch(`${API}?action=${action}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`API error (${res.status})`);
    return res.json();
  }
  async function apiPost(action, body) {
    const res = await fetch(`${API}?action=${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {})
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) throw new Error(data.error || `API error (${res.status})`);
    return data;
  }

  async function refreshState() {
    STATE = await apiGet("get_all");
    return STATE;
  }

  /* ------------------------------------------------------------------
     DATE HELPERS (local time)
  ------------------------------------------------------------------ */
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function fmtDate(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  function todayStr() { return fmtDate(new Date()); }
  function addDays(dateStr, n) {
    const d = new Date(dateStr + "T00:00:00");
    d.setDate(d.getDate() + n);
    return d;
  }
  function niceDate(dateStr) {
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString(undefined, { weekday: "short", year: "numeric", month: "short", day: "numeric" });
  }

  const QUOTES = [
    "Discipline is choosing between what you want now and what you want most.",
    "Push yourself, because no one else is going to do it for you.",
    "The pain of discipline weighs ounces; the pain of regret weighs tons.",
    "Small daily improvements lead to staggering long-term results.",
    "You don't have to be great to start, but you have to start to be great.",
    "Success is the sum of small efforts repeated day in and day out.",
    "The expert in anything was once a beginner.",
    "Dreams don't work unless you do.",
    "1000 hours is not a sprint — it's a mission. Stay the course.",
    "Every hour logged today is a percentile earned tomorrow.",
    "Consistency beats intensity. Show up again today.",
    "Your future self is watching you right now through memories.",
    "Hard days build the strongest results.",
    "Focus on progress, not perfection.",
    "Motivation gets you started. Habit keeps you going."
  ];
  const SUCCESS_MESSAGES = [
    "Every session you log brings the 1000-hour mission closer.",
    "Streaks compound — don't break the chain today.",
    "Small wins today become big percentile jumps tomorrow.",
    "You are building a version of yourself that doesn't quit.",
    "100 days is short. Regret lasts much longer. Keep going."
  ];

  /* ------------------------------------------------------------------
     TOASTS / CONFETTI / SOUND
  ------------------------------------------------------------------ */
  let toastTimer = null;
  function showToast(msg) {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
  }

  let audioCtx = null;
  function playBeep(freq, dur) {
    if (!STATE || !STATE.appState.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.2, audioCtx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur + 0.02);
    } catch (e) { /* audio unavailable */ }
  }

  const confettiCanvas = document.getElementById("confettiCanvas");
  const cctx = confettiCanvas.getContext("2d");
  let confettiParticles = [];
  let confettiRAF = null;
  function resizeConfetti() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resizeConfetti);
  resizeConfetti();
  function launchConfetti() {
    const colors = ["#a855f7", "#c084fc", "#3b82f6", "#60a5fa", "#fbbf24"];
    for (let i = 0; i < 120; i++) {
      confettiParticles.push({
        x: Math.random() * confettiCanvas.width,
        y: -20 - Math.random() * 200,
        vx: (Math.random() - 0.5) * 4,
        vy: 2 + Math.random() * 4,
        size: 4 + Math.random() * 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.3,
        life: 0
      });
    }
    if (!confettiRAF) confettiRAF = requestAnimationFrame(animateConfetti);
  }
  function animateConfetti() {
    cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    confettiParticles.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.rot += p.vrot; p.life++;
      cctx.save();
      cctx.translate(p.x, p.y);
      cctx.rotate(p.rot);
      cctx.fillStyle = p.color;
      cctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      cctx.restore();
    });
    confettiParticles = confettiParticles.filter(p => p.y < confettiCanvas.height + 30 && p.life < 400);
    if (confettiParticles.length > 0) {
      confettiRAF = requestAnimationFrame(animateConfetti);
    } else {
      confettiRAF = null;
      cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }

  function handleServerEvents(result) {
    if (!result) return;
    if (result.celebrated) {
      showToast("🎉 Daily 10-hour goal complete! Incredible work.");
      launchConfetti();
      playBeep(880, 0.18);
    }
    if (result.newAchievements && result.newAchievements.length) {
      result.newAchievements.forEach(a => showToast(`🏅 Achievement unlocked: ${a.name}!`));
      launchConfetti();
    }
  }

  function escapeHtml(str) {
    return (str || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* ------------------------------------------------------------------
     CLOCK
  ------------------------------------------------------------------ */
  function tickClock() {
    const now = new Date();
    const h = now.getHours();
    document.getElementById("clockTime").textContent =
      `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    document.getElementById("clockDate").textContent = now.toLocaleDateString(undefined, {
      weekday: "long", year: "numeric", month: "long", day: "numeric"
    });
    let greet = "Good evening, Commander";
    if (h < 12) greet = "Good morning, Commander";
    else if (h < 17) greet = "Good afternoon, Commander";
    document.getElementById("greeting").textContent = greet;
  }

  /* ------------------------------------------------------------------
     NAVIGATION
  ------------------------------------------------------------------ */
  function switchView(view) {
    document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.view === view));
    document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
    const target = document.getElementById("view-" + view);
    if (target) target.classList.add("active");
    document.getElementById("sidebar").classList.remove("open");
    renderView(view);
  }

  function renderView(view) {
    switch (view) {
      case "dashboard": renderDashboard(); break;
      case "subjects": renderSubjects(); break;
      case "targets": renderTargets(); break;
      case "cat": renderCat(); break;
      case "calendar": renderCalendar(); break;
      case "history": renderHistory(); break;
      case "analytics": renderAnalytics(); break;
      case "heatmap": renderHeatmap(); break;
      case "journal": renderJournal(); break;
      case "achievements": renderAchievements(); break;
      case "motivation": renderMotivation(); break;
      case "profile": renderProfile(); break;
      default: break;
    }
  }

  /* ------------------------------------------------------------------
     GLOBAL HEADER
  ------------------------------------------------------------------ */
  function renderHeader() {
    document.getElementById("topStreak").textContent = STATE.stats.streak;
    document.getElementById("topDay").textContent = STATE.stats.dayNumber;
    document.getElementById("miniLevelBadge").textContent = STATE.level.badge;
    document.getElementById("miniLevelName").textContent = STATE.level.name;
    document.getElementById("miniLevelXp").textContent = `${STATE.appState.xp} XP`;
  }

  /* ------------------------------------------------------------------
     LOCAL DERIVED HELPERS (computed from the session list already loaded)
  ------------------------------------------------------------------ */
  function hoursOnDate(dateStr) {
    return STATE.sessions.filter(s => s.date === dateStr).reduce((sum, s) => sum + s.hours, 0);
  }
  function hoursForSubject(subject) {
    return STATE.sessions.filter(s => s.subject === subject).reduce((sum, s) => sum + s.hours, 0);
  }

  /* ------------------------------------------------------------------
     DASHBOARD
  ------------------------------------------------------------------ */
  function renderDashboard() {
    const stats = STATE.stats;
    const lvl = STATE.level;
    document.getElementById("dashQuote").textContent = QUOTES[new Date().getDate() % QUOTES.length];

    animateCounter("statTodayHours", stats.todayHours, 1);
    document.getElementById("statHoursRemaining").textContent = Math.max(0, STATE.dailyGoal - stats.todayHours).toFixed(1);
    animateCounter("statStreak", stats.streak, 0);
    document.getElementById("statLevel").textContent = lvl.name;
    document.getElementById("statXp").textContent = STATE.appState.xp;
    document.getElementById("statRank").textContent = lvl.rank;
    animateCounter("statTotalHours", stats.totalHours, 0);

    const circumference = 2 * Math.PI * 95;
    const pct = Math.min(1, stats.totalHours / STATE.missionHours);
    const offset = circumference * (1 - pct);
    const ring = document.getElementById("orbitProgress");
    ring.setAttribute("stroke-dasharray", circumference.toFixed(1));
    ring.setAttribute("stroke-dashoffset", offset.toFixed(1));
    const angle = pct * 360 - 90;
    const cx = 110 + 95 * Math.cos((angle * Math.PI) / 180);
    const cy = 110 + 95 * Math.sin((angle * Math.PI) / 180);
    document.getElementById("orbitComet").setAttribute("cx", cx.toFixed(1));
    document.getElementById("orbitComet").setAttribute("cy", cy.toFixed(1));
    document.getElementById("orbitHours").textContent = Math.round(stats.totalHours);

    document.getElementById("dayProgressBar").style.width = (stats.dayNumber / STATE.missionDays * 100) + "%";
    document.getElementById("dayProgressText").textContent = `Day ${stats.dayNumber}/${STATE.missionDays}`;

    const doneCount = STATE.targets.filter(t => t.done).length;
    const targetPct = STATE.targets.length ? Math.round((doneCount / STATE.targets.length) * 100) : 0;
    document.getElementById("targetProgressBar").style.width = targetPct + "%";
    document.getElementById("targetProgressText").textContent = targetPct + "%";

    const goalPct = Math.min(100, (stats.todayHours / STATE.dailyGoal) * 100);
    document.getElementById("todayGoalBar").style.width = goalPct + "%";
    document.getElementById("todayGoalText").textContent = `${stats.todayHours.toFixed(1)} / ${STATE.dailyGoal}h`;

    const recentWrap = document.getElementById("recentSessions");
    const recent = [...STATE.sessions].sort((a, b) => b.ts - a.ts).slice(0, 6);
    if (!recent.length) {
      recentWrap.innerHTML = `<p class="muted">No sessions logged yet. Start your first study session!</p>`;
    } else {
      recentWrap.innerHTML = recent.map(s => `
        <div class="recent-item">
          <div><b>${escapeHtml(s.topic)}</b><br><span class="muted">${niceDate(s.date)}</span></div>
          <div><span class="tag">${escapeHtml(s.subject)}</span> &nbsp; ${s.hours.toFixed(1)}h</div>
        </div>`).join("");
    }
  }

  const counterCache = {};
  function animateCounter(elId, target, decimals) {
    const el = document.getElementById(elId);
    const from = counterCache[elId] !== undefined ? counterCache[elId] : 0;
    counterCache[elId] = target;
    const dur = 700;
    const start = performance.now();
    function step(now) {
      const p = Math.min(1, (now - start) / dur);
      const val = from + (target - from) * (1 - Math.pow(1 - p, 3));
      el.textContent = decimals ? val.toFixed(decimals) : Math.round(val);
      if (p < 1) requestAnimationFrame(step); else el.textContent = decimals ? target.toFixed(decimals) : Math.round(target);
    }
    requestAnimationFrame(step);
  }

  /* ------------------------------------------------------------------
     SUBJECTS
  ------------------------------------------------------------------ */
  const SUBJECT_ICONS = { Quant: "🧮", LRDI: "🧩", VARC: "📖", Programming: "💻", Aptitude: "🧠", "Interview Prep": "🎯", Others: "📌" };
  function renderSubjects() {
    const total = STATE.sessions.reduce((a, b) => a + b.hours, 0) || 1;
    const wrap = document.getElementById("subjectCards");
    const today = todayStr();
    const weekStart = addDays(today, -6);
    wrap.innerHTML = STATE.subjects.map(key => {
      const todayH = STATE.sessions.filter(x => x.subject === key && x.date === today).reduce((a, b) => a + b.hours, 0);
      const weekH = STATE.sessions.filter(x => x.subject === key && new Date(x.date) >= weekStart).reduce((a, b) => a + b.hours, 0);
      const totalH = hoursForSubject(key);
      const pct = Math.round((totalH / total) * 100);
      return `
      <div class="subject-card">
        <h4><span class="subject-icon">${SUBJECT_ICONS[key] || "📌"}</span> ${key}</h4>
        <div class="subject-stats">
          <div>Today<b>${todayH.toFixed(1)}h</b></div>
          <div>This Week<b>${weekH.toFixed(1)}h</b></div>
          <div>Total<b>${totalH.toFixed(1)}h</b></div>
        </div>
        <div class="progress-bar-track"><div class="progress-bar-fill fill-blue" style="width:${pct}%"></div></div>
      </div>`;
    }).join("");
  }

  /* ------------------------------------------------------------------
     TARGETS
  ------------------------------------------------------------------ */
  function renderTargets() {
    const list = document.getElementById("targetList");
    list.innerHTML = STATE.targets.map(t => `
      <li class="target-item ${t.done ? "done" : ""}" data-id="${t.id}">
        <input type="checkbox" ${t.done ? "checked" : ""} data-action="toggle">
        <span>${escapeHtml(t.text)}</span>
        <button data-action="delete" title="Delete task">✕</button>
      </li>`).join("");
    const doneCount = STATE.targets.filter(t => t.done).length;
    const pct = STATE.targets.length ? Math.round((doneCount / STATE.targets.length) * 100) : 0;
    document.getElementById("targetsPageBar").style.width = pct + "%";
    document.getElementById("targetsPageText").textContent = pct + "%";
  }

  document.getElementById("targetList").addEventListener("click", async e => {
    const li = e.target.closest(".target-item");
    if (!li) return;
    const id = Number(li.dataset.id);
    const t = STATE.targets.find(x => x.id === id);
    if (!t) return;
    if (e.target.dataset.action === "toggle") {
      const done = e.target.checked;
      try {
        const result = await apiPost("toggle_target", { id, done });
        await refreshState();
        renderTargets();
        renderDashboard();
        renderHeader();
        handleServerEvents(result);
      } catch (err) { showToast("⚠ " + err.message); }
    } else if (e.target.dataset.action === "delete") {
      try {
        await apiPost("delete_target", { id });
        await refreshState();
        renderTargets();
      } catch (err) { showToast("⚠ " + err.message); }
    }
  });

  document.getElementById("addTargetForm").addEventListener("submit", async e => {
    e.preventDefault();
    const input = document.getElementById("newTargetInput");
    const val = input.value.trim();
    if (!val) return;
    try {
      await apiPost("add_target", { text: val });
      input.value = "";
      await refreshState();
      renderTargets();
    } catch (err) { showToast("⚠ " + err.message); }
  });

  /* ------------------------------------------------------------------
     CAT DASHBOARD
  ------------------------------------------------------------------ */
  function renderCat() {
    const grid = document.getElementById("catQuantGrid");
    grid.innerHTML = STATE.quantAreas.map(area => {
      const d = STATE.catQuant[area] || { solved: 0, accuracy: 0 };
      return `
      <div class="cat-sub-card" data-area="${area}">
        <h5>${area}</h5>
        <label>Solved</label>
        <input type="number" min="0" class="cat-solved" value="${d.solved}">
        <label>Accuracy %</label>
        <input type="number" min="0" max="100" class="cat-accuracy" value="${d.accuracy}">
      </div>`;
    }).join("");
    grid.querySelectorAll(".cat-sub-card").forEach(card => {
      const area = card.dataset.area;
      card.querySelector(".cat-solved").addEventListener("change", async e => {
        try { await apiPost("save_cat_quant", { area, solved: Number(e.target.value) || 0, accuracy: STATE.catQuant[area].accuracy }); await refreshState(); }
        catch (err) { showToast("⚠ " + err.message); }
      });
      card.querySelector(".cat-accuracy").addEventListener("change", async e => {
        try { await apiPost("save_cat_quant", { area, solved: STATE.catQuant[area].solved, accuracy: Number(e.target.value) || 0 }); await refreshState(); }
        catch (err) { showToast("⚠ " + err.message); }
      });
    });

    document.getElementById("lrdiSets").value = STATE.catOther.lrdi_sets;
    document.getElementById("lrdiAccuracy").value = STATE.catOther.lrdi_accuracy;
    document.getElementById("lrdiHours").value = hoursForSubject("LRDI").toFixed(1);
    document.getElementById("varcArticles").value = STATE.catOther.varc_articles;
    document.getElementById("varcReadingTime").value = STATE.catOther.varc_reading_time;
    document.getElementById("varcVocab").value = STATE.catOther.varc_vocab;
    document.getElementById("varcMocks").value = STATE.catOther.varc_mocks;
  }
  function bindCatOther(id, key) {
    document.getElementById(id).addEventListener("change", async e => {
      try { await apiPost("save_cat_other", { key, value: Number(e.target.value) || 0 }); await refreshState(); }
      catch (err) { showToast("⚠ " + err.message); }
    });
  }
  bindCatOther("lrdiSets", "lrdi_sets");
  bindCatOther("lrdiAccuracy", "lrdi_accuracy");
  bindCatOther("varcArticles", "varc_articles");
  bindCatOther("varcReadingTime", "varc_reading_time");
  bindCatOther("varcVocab", "varc_vocab");
  bindCatOther("varcMocks", "varc_mocks");

  /* ------------------------------------------------------------------
     CALENDAR
  ------------------------------------------------------------------ */
  function renderCalendar() {
    const grid = document.getElementById("calendarGrid");
    const today = todayStr();
    let html = "";
    for (let i = 0; i < STATE.missionDays; i++) {
      const d = fmtDate(addDays(STATE.appState.startDate, i));
      const h = hoursOnDate(d);
      let cls = "grey";
      if (d < today || d === today) {
        if (h >= STATE.dailyGoal) cls = "completed";
        else if (h > 0) cls = "partial";
        else if (d < today) cls = "missed";
        else cls = "grey";
      }
      const isToday = d === today ? "today" : "";
      html += `<div class="cal-day ${cls} ${isToday}" data-date="${d}" title="${d}">${i + 1}</div>`;
    }
    grid.innerHTML = html;
    grid.querySelectorAll(".cal-day").forEach(cell => {
      cell.addEventListener("click", () => showDayDetail(cell.dataset.date));
    });
  }

  function showDayDetail(dateStr) {
    const panel = document.getElementById("dayDetailPanel");
    panel.style.display = "block";
    document.getElementById("dayDetailTitle").textContent = `${niceDate(dateStr)} — ${hoursOnDate(dateStr).toFixed(1)}h logged`;
    const sessions = STATE.sessions.filter(s => s.date === dateStr);
    const content = document.getElementById("dayDetailContent");
    content.innerHTML = sessions.length
      ? sessions.map(s => `<div class="recent-item"><div><b>${escapeHtml(s.topic)}</b><br><span class="muted">${escapeHtml(s.notes || "—")}</span></div><div><span class="tag">${escapeHtml(s.subject)}</span> &nbsp; ${s.hours.toFixed(1)}h</div></div>`).join("")
      : `<p class="muted">No sessions logged on this day.</p>`;
    panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  /* ------------------------------------------------------------------
     HISTORY
  ------------------------------------------------------------------ */
  function renderHistory(filter) {
    const body = document.getElementById("historyBody");
    const empty = document.getElementById("historyEmpty");
    let sessions = [...STATE.sessions].sort((a, b) => b.ts - a.ts);
    if (filter) {
      const f = filter.toLowerCase();
      sessions = sessions.filter(s =>
        s.subject.toLowerCase().includes(f) || s.topic.toLowerCase().includes(f) || (s.notes || "").toLowerCase().includes(f));
    }
    empty.style.display = sessions.length ? "none" : "block";
    body.innerHTML = sessions.map(s => `
      <tr data-id="${s.id}">
        <td>${s.date}</td>
        <td><span class="tag">${escapeHtml(s.subject)}</span></td>
        <td>${escapeHtml(s.topic)}</td>
        <td>${s.hours.toFixed(1)}h</td>
        <td>${escapeHtml(s.notes || "—")}</td>
        <td>
          <button class="icon-btn" data-action="edit" title="Edit">✎</button>
          <button class="icon-btn" data-action="delete" title="Delete">🗑</button>
        </td>
      </tr>`).join("");
  }
  document.getElementById("historySearch").addEventListener("input", e => renderHistory(e.target.value));
  document.getElementById("historyBody").addEventListener("click", async e => {
    const tr = e.target.closest("tr");
    if (!tr) return;
    const id = Number(tr.dataset.id);
    const session = STATE.sessions.find(s => s.id === id);
    if (!session) return;
    if (e.target.dataset.action === "delete") {
      if (confirm("Delete this session? This cannot be undone.")) {
        try {
          await apiPost("delete_session", { id });
          await refreshState();
          renderHistory(document.getElementById("historySearch").value);
          refreshEverything();
        } catch (err) { showToast("⚠ " + err.message); }
      }
    } else if (e.target.dataset.action === "edit") {
      openSessionModal(session);
    }
  });

  /* ------------------------------------------------------------------
     ANALYTICS (canvas charts, no libraries)
  ------------------------------------------------------------------ */
  function prepCanvas(canvas) {
    const ratio = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 400;
    const h = canvas.clientHeight || 220;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }

  function drawBars(canvas, labels, values, color) {
    const { ctx, w, h } = prepCanvas(canvas);
    const pad = 26, bottom = h - 24;
    const max = Math.max(1, ...values);
    const barW = (w - pad * 2) / values.length * 0.62;
    const gap = (w - pad * 2) / values.length;
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath(); ctx.moveTo(pad, bottom); ctx.lineTo(w - 8, bottom); ctx.stroke();
    values.forEach((v, i) => {
      const barH = (v / max) * (bottom - 14);
      const x = pad + i * gap + (gap - barW) / 2;
      const y = bottom - barH;
      const grad = ctx.createLinearGradient(0, y, 0, bottom);
      grad.addColorStop(0, color[1]); grad.addColorStop(1, color[0]);
      ctx.fillStyle = grad;
      roundRect(ctx, x, y, barW, barH, 4);
      ctx.fill();
      ctx.fillStyle = "rgba(230,228,240,0.55)";
      ctx.font = "10px Inter, sans-serif";
      ctx.textAlign = "center";
      if (labels[i]) ctx.fillText(labels[i], x + barW / 2, bottom + 14);
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    if (h <= 0) h = 0.001;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawLine(canvas, values, color) {
    const { ctx, w, h } = prepCanvas(canvas);
    const pad = 26, bottom = h - 20, top = 12;
    const max = Math.max(1, ...values);
    const stepX = (w - pad - 10) / Math.max(1, values.length - 1);
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath(); ctx.moveTo(pad, bottom); ctx.lineTo(w - 8, bottom); ctx.stroke();
    ctx.beginPath();
    values.forEach((v, i) => {
      const x = pad + i * stepX;
      const y = bottom - (v / max) * (bottom - top);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    const grad = ctx.createLinearGradient(0, top, 0, bottom);
    grad.addColorStop(0, color[1]); grad.addColorStop(1, color[0]);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.lineTo(pad + (values.length - 1) * stepX, bottom);
    ctx.lineTo(pad, bottom);
    ctx.closePath();
    const fillGrad = ctx.createLinearGradient(0, top, 0, bottom);
    fillGrad.addColorStop(0, "rgba(168,85,247,0.28)");
    fillGrad.addColorStop(1, "rgba(168,85,247,0)");
    ctx.fillStyle = fillGrad;
    ctx.fill();
  }

  function drawPie(canvas, labels, values, palette) {
    const { ctx, w, h } = prepCanvas(canvas);
    const total = values.reduce((a, b) => a + b, 0) || 1;
    const cx = w * 0.32, cy = h / 2, r = Math.min(w * 0.28, h / 2 - 10);
    let start = -Math.PI / 2;
    values.forEach((v, i) => {
      const angle = (v / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, start + angle);
      ctx.closePath();
      ctx.fillStyle = palette[i % palette.length];
      ctx.fill();
      start += angle;
    });
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2); ctx.fillStyle = "#0a0a16"; ctx.fill();
    ctx.textAlign = "left";
    ctx.font = "11px Inter, sans-serif";
    let ly = 14;
    labels.forEach((l, i) => {
      if (values[i] <= 0) return;
      ctx.fillStyle = palette[i % palette.length];
      ctx.fillRect(w * 0.62, ly - 8, 9, 9);
      ctx.fillStyle = "rgba(230,228,240,0.85)";
      ctx.fillText(`${l} (${values[i].toFixed(1)}h)`, w * 0.62 + 14, ly);
      ly += 18;
    });
  }

  function renderAnalytics() {
    const days = [], dayVals = [];
    for (let i = 13; i >= 0; i--) {
      const d = addDays(todayStr(), -i);
      const ds = fmtDate(d);
      days.push(d.getDate());
      dayVals.push(hoursOnDate(ds));
    }
    drawBars(document.getElementById("chartDaily"), days, dayVals, ["#3b82f6", "#60a5fa"]);

    const weekLabels = [], weekVals = [];
    for (let w = 9; w >= 0; w--) {
      let sum = 0;
      for (let d = 0; d < 7; d++) {
        const ds = fmtDate(addDays(todayStr(), -(w * 7 + d)));
        sum += hoursOnDate(ds);
      }
      weekLabels.push("W" + (10 - w));
      weekVals.push(sum);
    }
    drawBars(document.getElementById("chartWeekly"), weekLabels, weekVals, ["#a855f7", "#c084fc"]);

    const monthLabels = [], monthVals = [];
    const now = new Date();
    for (let m = 5; m >= 0; m--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const label = dt.toLocaleDateString(undefined, { month: "short" });
      const y = dt.getFullYear(), mo = dt.getMonth();
      const sum = STATE.sessions.filter(s => {
        const sd = new Date(s.date + "T00:00:00");
        return sd.getFullYear() === y && sd.getMonth() === mo;
      }).reduce((a, b) => a + b.hours, 0);
      monthLabels.push(label);
      monthVals.push(sum);
    }
    drawBars(document.getElementById("chartMonthly"), monthLabels, monthVals, ["#f59e0b", "#fbbf24"]);

    const subLabels = STATE.subjects;
    const subVals = STATE.subjects.map(key => hoursForSubject(key));
    drawPie(document.getElementById("chartSubject"), subLabels, subVals,
      ["#a855f7", "#3b82f6", "#fbbf24", "#34d399", "#f87171", "#c084fc", "#60a5fa"]);

    const totalDays = Math.min(60, Math.max(1, Math.round((new Date(todayStr()) - new Date(STATE.appState.startDate)) / 86400000) + 1));
    let cum = 0;
    const trendVals = [];
    for (let i = 0; i < totalDays; i++) {
      const ds = fmtDate(addDays(STATE.appState.startDate, i));
      cum += hoursOnDate(ds);
      trendVals.push(cum);
    }
    drawLine(document.getElementById("chartTrend"), trendVals.length ? trendVals : [0], ["#a855f7", "#c084fc"]);

    const consLabels = [], consVals = [];
    for (let i = 29; i >= 0; i--) {
      const ds = fmtDate(addDays(todayStr(), -i));
      consLabels.push("");
      consVals.push(hoursOnDate(ds));
    }
    drawBars(document.getElementById("chartConsistency"), consLabels, consVals, ["#34d399", "#6ee7b7"]);
  }

  /* ------------------------------------------------------------------
     HEATMAP
  ------------------------------------------------------------------ */
  function renderHeatmap() {
    const grid = document.getElementById("heatmapGrid");
    const cells = [];
    const start = addDays(todayStr(), -364);
    const startDow = start.getDay();
    for (let i = 0; i < startDow; i++) cells.push(null);
    for (let i = 0; i < 365; i++) {
      cells.push(fmtDate(addDays(fmtDate(start), i)));
    }
    grid.innerHTML = cells.map(ds => {
      if (!ds) return `<div class="hm-cell hm-0" style="visibility:hidden;"></div>`;
      const h = hoursOnDate(ds);
      let level = 0;
      if (h >= 9) level = 4; else if (h >= 6) level = 3; else if (h >= 3) level = 2; else if (h > 0) level = 1;
      return `<div class="hm-cell hm-${level}" title="${ds}: ${h.toFixed(1)}h"></div>`;
    }).join("");
  }

  /* ------------------------------------------------------------------
     JOURNAL
  ------------------------------------------------------------------ */
  function renderJournal() {
    document.getElementById("journalDate").value = todayStr();
    const wrap = document.getElementById("journalEntries");
    const entries = [...STATE.journal].sort((a, b) => (a.date < b.date ? 1 : -1));
    wrap.innerHTML = entries.length ? entries.map(j => `
      <div class="journal-entry">
        <div class="journal-entry-head"><span>${niceDate(j.date)}</span><span>${j.mood || ""}</span></div>
        ${j.reflection ? `<p><b>Reflection:</b> ${escapeHtml(j.reflection)}</p>` : ""}
        ${j.wins ? `<p><b>Wins:</b> ${escapeHtml(j.wins)}</p>` : ""}
        ${j.mistakes ? `<p><b>Mistakes:</b> ${escapeHtml(j.mistakes)}</p>` : ""}
        ${j.tomorrow ? `<p><b>Tomorrow:</b> ${escapeHtml(j.tomorrow)}</p>` : ""}
      </div>`).join("") : `<p class="muted">No entries yet.</p>`;
  }

  document.getElementById("journalForm").addEventListener("submit", async e => {
    e.preventDefault();
    const date = document.getElementById("journalDate").value || todayStr();
    const entry = {
      date,
      mood: document.getElementById("journalMood").value,
      reflection: document.getElementById("journalReflection").value.trim(),
      mistakes: document.getElementById("journalMistakes").value.trim(),
      wins: document.getElementById("journalWins").value.trim(),
      tomorrow: document.getElementById("journalTomorrow").value.trim()
    };
    try {
      await apiPost("save_journal", entry);
      await refreshState();
      showToast("📓 Journal entry saved.");
      e.target.reset();
      renderJournal();
    } catch (err) { showToast("⚠ " + err.message); }
  });

  /* ------------------------------------------------------------------
     ACHIEVEMENTS VIEW
  ------------------------------------------------------------------ */
  function renderAchievements() {
    const grid = document.getElementById("achievementGrid");
    grid.innerHTML = STATE.achievements.map(a => `
      <div class="badge-card ${STATE.achievementsUnlocked.includes(a.id) ? "unlocked" : ""}">
        <div class="badge-icon">${a.icon}</div>
        <div class="badge-name">${a.name}</div>
        <div class="badge-desc">${a.desc}</div>
      </div>`).join("");
  }

  /* ------------------------------------------------------------------
     MOTIVATION
  ------------------------------------------------------------------ */
  function renderMotivation() {
    const stats = STATE.stats;
    document.getElementById("countDays").textContent = Math.max(0, STATE.missionDays - stats.dayNumber);
    document.getElementById("countHours").textContent = Math.max(0, Math.round(STATE.missionHours - stats.totalHours));
    const pct = Math.min(100, (stats.totalHours / STATE.missionHours) * 100);
    document.getElementById("motivationBar").style.width = pct + "%";
    document.getElementById("motivationQuote").textContent = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    document.getElementById("successMessages").innerHTML = SUCCESS_MESSAGES.map(m => `<div class="success-item">${m}</div>`).join("");
  }
  document.getElementById("newQuoteBtn").addEventListener("click", () => {
    document.getElementById("motivationQuote").textContent = QUOTES[Math.floor(Math.random() * QUOTES.length)];
  });

  /* ------------------------------------------------------------------
     PROFILE
  ------------------------------------------------------------------ */
  function renderProfile() {
    document.getElementById("profileName").value = STATE.profile.name || "";
    document.getElementById("profileExam").value = STATE.profile.exam || "";
    document.getElementById("profileGoal").value = STATE.profile.goal || "";
    document.getElementById("profileLevel").textContent = STATE.level.name;
    document.getElementById("profileXp").textContent = STATE.appState.xp;
    document.getElementById("profileTotalHours").textContent = STATE.stats.totalHours.toFixed(1);
    const longest = STATE.sessions.reduce((m, s) => Math.max(m, s.hours), 0);
    document.getElementById("profileLongest").textContent = longest.toFixed(1) + "h";
  }
  document.getElementById("profileForm").addEventListener("submit", async e => {
    e.preventDefault();
    const profile = {
      name: document.getElementById("profileName").value.trim(),
      exam: document.getElementById("profileExam").value.trim(),
      goal: document.getElementById("profileGoal").value.trim()
    };
    try {
      await apiPost("save_profile", profile);
      await refreshState();
      showToast("👤 Profile saved.");
    } catch (err) { showToast("⚠ " + err.message); }
  });

  /* ------------------------------------------------------------------
     SETTINGS
  ------------------------------------------------------------------ */
  function applyTheme() {
    const isLight = STATE.appState.theme === "light";
    document.body.classList.toggle("light-theme", isLight);
    document.getElementById("btnDarkTheme").classList.toggle("active", !isLight);
    document.getElementById("btnLightTheme").classList.toggle("active", isLight);
  }
  document.getElementById("btnDarkTheme").addEventListener("click", async () => {
    try { await apiPost("save_settings", { theme: "dark" }); await refreshState(); applyTheme(); } catch (err) { showToast("⚠ " + err.message); }
  });
  document.getElementById("btnLightTheme").addEventListener("click", async () => {
    try { await apiPost("save_settings", { theme: "light" }); await refreshState(); applyTheme(); } catch (err) { showToast("⚠ " + err.message); }
  });
  document.getElementById("soundToggle").addEventListener("change", async e => {
    try { await apiPost("save_settings", { sound: e.target.checked }); await refreshState(); } catch (err) { showToast("⚠ " + err.message); }
  });

  document.getElementById("btnExport").addEventListener("click", async () => {
    try {
      const data = await apiGet("get_all");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `mission100-backup-${todayStr()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      document.getElementById("dataMsg").textContent = "Backup downloaded.";
    } catch (err) { showToast("⚠ " + err.message); }
  });

  document.getElementById("importFile").addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || !Array.isArray(parsed.sessions)) throw new Error("Invalid file");
        await apiPost("import", parsed);
        document.getElementById("dataMsg").textContent = "Data imported successfully.";
        await refreshState();
        refreshEverything();
        showToast("📥 Data imported.");
      } catch (err) {
        document.getElementById("dataMsg").textContent = "Import failed: " + err.message;
      }
    };
    reader.readAsText(file);
  });

  document.getElementById("btnReset").addEventListener("click", async () => {
    if (confirm("This will permanently erase all Mission 100 data in the database. Continue?")) {
      try {
        await apiPost("reset_all", {});
        await refreshState();
        refreshEverything();
        showToast("🗑 All data has been reset.");
      } catch (err) { showToast("⚠ " + err.message); }
    }
  });

  /* ------------------------------------------------------------------
     STUDY TIMER
  ------------------------------------------------------------------ */
  let timerSeconds = 0, timerInterval = null, timerRunning = false;
  const timerDisplay = document.getElementById("timerDisplay");
  function fmtTimer(s) {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return `${pad(h)}:${pad(m)}:${pad(sec)}`;
  }
  function updateTimerButtons() {
    document.getElementById("btnStart").disabled = timerRunning || timerSeconds > 0;
    document.getElementById("btnPause").disabled = !timerRunning;
    document.getElementById("btnResume").disabled = timerRunning || timerSeconds === 0;
    document.getElementById("btnReset").disabled = timerSeconds === 0 && !timerRunning;
    document.getElementById("btnFinish").disabled = timerSeconds === 0;
  }
  document.getElementById("btnStart").addEventListener("click", () => {
    timerRunning = true;
    timerInterval = setInterval(() => { timerSeconds++; timerDisplay.textContent = fmtTimer(timerSeconds); }, 1000);
    updateTimerButtons();
  });
  document.getElementById("btnPause").addEventListener("click", () => {
    timerRunning = false;
    clearInterval(timerInterval);
    updateTimerButtons();
  });
  document.getElementById("btnResume").addEventListener("click", () => {
    timerRunning = true;
    timerInterval = setInterval(() => { timerSeconds++; timerDisplay.textContent = fmtTimer(timerSeconds); }, 1000);
    updateTimerButtons();
  });
  document.getElementById("btnReset").addEventListener("click", () => {
    if (timerSeconds > 0 && !confirm("Reset timer without saving this session?")) return;
    clearInterval(timerInterval);
    timerRunning = false;
    timerSeconds = 0;
    timerDisplay.textContent = "00:00:00";
    updateTimerButtons();
  });
  document.getElementById("btnFinish").addEventListener("click", () => {
    clearInterval(timerInterval);
    timerRunning = false;
    const hours = Math.max(0.01, Math.round((timerSeconds / 3600) * 100) / 100);
    openSessionModal(null, hours);
  });

  /* ------------------------------------------------------------------
     SESSION MODAL (finish timer / edit history)
  ------------------------------------------------------------------ */
  function openSessionModal(existingSession, prefillHours) {
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    const subjectOptions = STATE.subjects.map(key => `<option value="${key}" ${existingSession && existingSession.subject === key ? "selected" : ""}>${key}</option>`).join("");
    overlay.innerHTML = `
      <div class="modal-box">
        <h3>${existingSession ? "Edit Session" : "Finish Study Session"}</h3>
        <div class="form-grid">
          <label>Subject <select id="modalSubject">${subjectOptions}</select></label>
          <label>Topic <input type="text" id="modalTopic" value="${existingSession ? escapeHtml(existingSession.topic) : ""}" placeholder="e.g. Percentages" required></label>
          <label>Hours <input type="number" min="0.1" step="0.1" id="modalHours" value="${existingSession ? existingSession.hours : prefillHours}" required></label>
          <label>Date <input type="date" id="modalDate" value="${existingSession ? existingSession.date : todayStr()}" required></label>
          <label>Notes <textarea id="modalNotes" rows="3" placeholder="What did you cover?">${existingSession ? escapeHtml(existingSession.notes || "") : ""}</textarea></label>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost" id="modalCancel">Cancel</button>
          <button class="btn btn-primary" id="modalSave">💾 Save Session</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    overlay.querySelector("#modalCancel").addEventListener("click", () => {
      overlay.remove();
      timerSeconds = 0; timerDisplay.textContent = "00:00:00"; updateTimerButtons();
    });
    overlay.addEventListener("click", e => { if (e.target === overlay) overlay.querySelector("#modalCancel").click(); });

    overlay.querySelector("#modalSave").addEventListener("click", async () => {
      const subject = overlay.querySelector("#modalSubject").value;
      const topic = overlay.querySelector("#modalTopic").value.trim();
      const hours = Number(overlay.querySelector("#modalHours").value);
      const date = overlay.querySelector("#modalDate").value;
      const notes = overlay.querySelector("#modalNotes").value.trim();
      if (!topic || !hours || hours <= 0 || !date) { showToast("Please fill in all required fields."); return; }

      try {
        let result;
        if (existingSession) {
          result = await apiPost("update_session", { id: existingSession.id, subject, topic, hours, date, notes });
        } else {
          result = await apiPost("add_session", { subject, topic, hours, date, notes });
        }
        await refreshState();
        overlay.remove();
        timerSeconds = 0; timerDisplay.textContent = "00:00:00"; updateTimerButtons();
        showToast(existingSession ? "✏️ Session updated." : "✅ Session logged!");
        refreshEverything();
        handleServerEvents(result);
      } catch (err) { showToast("⚠ " + err.message); }
    });
  }

  /* ------------------------------------------------------------------
     MANUAL LOG FORM
  ------------------------------------------------------------------ */
  function populateManualSubjectSelect() {
    const sel = document.getElementById("manualSubject");
    sel.innerHTML = STATE.subjects.map(key => `<option value="${key}">${key}</option>`).join("");
  }
  document.getElementById("manualLogForm").addEventListener("submit", async e => {
    e.preventDefault();
    const subject = document.getElementById("manualSubject").value;
    const topic = document.getElementById("manualTopic").value.trim();
    const hours = Number(document.getElementById("manualHours").value);
    const date = document.getElementById("manualDate").value;
    const notes = document.getElementById("manualNotes").value.trim();
    if (!topic || !hours || hours <= 0 || !date) return;
    try {
      const result = await apiPost("add_session", { subject, topic, hours, date, notes });
      await refreshState();
      e.target.reset();
      document.getElementById("manualDate").value = todayStr();
      showToast("✅ Session logged!");
      refreshEverything();
      handleServerEvents(result);
    } catch (err) { showToast("⚠ " + err.message); }
  });

  /* ------------------------------------------------------------------
     NAV WIRING
  ------------------------------------------------------------------ */
  document.getElementById("nav").addEventListener("click", e => {
    const btn = e.target.closest(".nav-item");
    if (btn) switchView(btn.dataset.view);
  });
  document.getElementById("hamburger").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
  });

  /* ------------------------------------------------------------------
     GLOBAL REFRESH
  ------------------------------------------------------------------ */
  function refreshEverything() {
    renderHeader();
    const activeBtn = document.querySelector(".nav-item.active");
    renderView(activeBtn ? activeBtn.dataset.view : "dashboard");
  }

  /* ------------------------------------------------------------------
     INIT
  ------------------------------------------------------------------ */
  async function init() {
    try {
      await refreshState();
    } catch (err) {
      showToast("⚠ Could not reach the server: " + err.message);
      return;
    }
    applyTheme();
    document.getElementById("soundToggle").checked = STATE.appState.sound;
    document.getElementById("manualDate").value = todayStr();
    populateManualSubjectSelect();
    updateTimerButtons();
    tickClock();
    setInterval(tickClock, 1000);
    renderHeader();
    renderDashboard();
    // periodic light refresh so streak/day-number/target-reset stay correct across midnight
    setInterval(async () => {
      try { await refreshState(); renderHeader(); } catch (e) { /* ignore transient network errors */ }
    }, 60000);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
