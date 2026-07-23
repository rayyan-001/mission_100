<?php
require_once __DIR__ . '/config.php';
$dbError = null;
try {
    $pdo = get_pdo();
} catch (Throwable $e) {
    $dbError = $e->getMessage();
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Mission 100 — 100 Days · 10 Hours · 1000 Hours</title>
<link rel="icon" href="icons/rocket.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
</head>
<body>

<?php if ($dbError): ?>
<div style="position:fixed;inset:0;z-index:2000;display:flex;align-items:center;justify-content:center;background:#05050b;color:#f1f0f7;font-family:Inter,sans-serif;padding:20px;">
  <div style="max-width:520px;border:1px solid rgba(248,113,113,.4);background:rgba(248,113,113,.08);border-radius:16px;padding:28px;">
    <h2 style="margin-top:0;color:#fca5a5;">⚠ Database connection failed</h2>
    <p>Mission 100 could not connect to MySQL. Please check:</p>
    <ol>
      <li>MySQL is running (e.g. via XAMPP Control Panel)</li>
      <li>The <code>mission100</code> database has been imported from <code>database/schema.sql</code> via phpMyAdmin</li>
      <li>Your credentials in <code>config.php</code> match your MySQL setup</li>
    </ol>
    <p style="color:#9491ab;font-size:.85rem;">Details: <?php echo htmlspecialchars($dbError); ?></p>
  </div>
</div>
<?php else: ?>



<!-- ================= FLOATING BACKGROUND ================= -->
<div class="bg-orbit" aria-hidden="true">
  <div class="orbit-glow orbit-glow--a"></div>
  <div class="orbit-glow orbit-glow--b"></div>
  <div class="orbit-glow orbit-glow--c"></div>
  <div class="stars"></div>
</div>

<!-- ================= CONFETTI CANVAS ================= -->
<canvas id="confettiCanvas" class="confetti-canvas" aria-hidden="true"></canvas>

<!-- ================= TOAST ================= -->
<div id="toast" class="toast"></div>

<div class="app">

  <!-- ================= SIDEBAR ================= -->
  <aside class="sidebar" id="sidebar">
    <div class="brand">
      <div class="brand-mark">
        <svg viewBox="0 0 48 48" class="rocket-icon"><path d="M24 2c6 5 9 13 9 21 0 3-.5 6-1.5 9l-3.5 3-4-2-4 2-3.5-3C15.5 29 15 26 15 23c0-8 3-16 9-21z" fill="url(#g1)"/><circle cx="24" cy="18" r="3.4" fill="#0a0a12"/><path d="M15 23c-4 1-7 4-8 9 4 0 8-2 10-5" fill="url(#g2)"/><path d="M33 23c4 1 7 4 8 9-4 0-8-2-10-5" fill="url(#g2)"/><path d="M20 33l-2 8 6-4 6 4-2-8" fill="url(#g3)"/><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#3b82f6"/></linearGradient><linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c084fc"/><stop offset="1" stop-color="#60a5fa"/></linearGradient><linearGradient id="g3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbbf24"/><stop offset="1" stop-color="#f97316"/></linearGradient></defs></svg>
      </div>
      <div class="brand-text">
        <span class="brand-title">MISSION 100</span>
        <span class="brand-sub">100d · 10h · 1000h</span>
      </div>
    </div>

    <nav class="nav" id="nav">
      <button class="nav-item active" data-view="dashboard"><span class="nav-ico">◆</span>Dashboard</button>
      <button class="nav-item" data-view="timer"><span class="nav-ico">◷</span>Study Timer</button>
      <button class="nav-item" data-view="subjects"><span class="nav-ico">▤</span>Subjects</button>
      <button class="nav-item" data-view="targets"><span class="nav-ico">☑</span>Daily Targets</button>
      <button class="nav-item" data-view="cat"><span class="nav-ico">▲</span>CAT Dashboard</button>
      <button class="nav-item" data-view="calendar"><span class="nav-ico">▦</span>Mission Calendar</button>
      <button class="nav-item" data-view="history"><span class="nav-ico">≡</span>Session History</button>
      <button class="nav-item" data-view="analytics"><span class="nav-ico">📈</span>Analytics</button>
      <button class="nav-item" data-view="heatmap"><span class="nav-ico">▧</span>Heatmap</button>
      <button class="nav-item" data-view="journal"><span class="nav-ico">✎</span>Journal</button>
      <button class="nav-item" data-view="achievements"><span class="nav-ico">★</span>Achievements</button>
      <button class="nav-item" data-view="motivation"><span class="nav-ico">✦</span>Motivation</button>
      <button class="nav-item" data-view="profile"><span class="nav-ico">◍</span>Profile</button>
      <button class="nav-item" data-view="settings"><span class="nav-ico">⚙</span>Settings</button>
    </nav>

    <div class="sidebar-footer">
      <div class="mini-level" id="miniLevel">
        <div class="mini-level-ring"><span id="miniLevelBadge">B</span></div>
        <div>
          <div class="mini-level-name" id="miniLevelName">Bronze</div>
          <div class="mini-level-xp" id="miniLevelXp">0 XP</div>
        </div>
      </div>
    </div>
  </aside>

  <button class="hamburger" id="hamburger" aria-label="Toggle menu">☰</button>

  <!-- ================= MAIN ================= -->
  <main class="main">

    <!-- TOP BAR -->
    <header class="topbar">
      <div class="clock-block">
        <div class="clock-time" id="clockTime">00:00:00</div>
        <div class="clock-date" id="clockDate">Loading date…</div>
      </div>
      <div class="greeting" id="greeting">Good day, Commander</div>
      <div class="topbar-right">
        <div class="streak-chip"><span id="topStreak">0</span> 🔥 streak</div>
        <div class="day-chip">Day <span id="topDay">1</span>/100</div>
      </div>
    </header>

    <!-- ================= DASHBOARD ================= -->
    <section class="view active" id="view-dashboard">
      <div class="view-head">
        <h1>Mission Control</h1>
        <p class="muted">Quote of the day: <em id="dashQuote">Discipline is choosing between what you want now and what you want most.</em></p>
      </div>

      <div class="grid grid-4">
        <div class="stat-card glow-purple">
          <div class="stat-label">Today's Hours</div>
          <div class="stat-value"><span id="statTodayHours" class="counter">0.0</span>h</div>
          <div class="stat-sub">Goal: 10h · <span id="statHoursRemaining">10.0</span>h remaining</div>
        </div>
        <div class="stat-card glow-blue">
          <div class="stat-label">Current Streak</div>
          <div class="stat-value"><span id="statStreak" class="counter">0</span></div>
          <div class="stat-sub">consecutive days</div>
        </div>
        <div class="stat-card glow-gold">
          <div class="stat-label">Level &amp; XP</div>
          <div class="stat-value"><span id="statLevel">Bronze</span></div>
          <div class="stat-sub"><span id="statXp">0</span> XP · Rank <span id="statRank">Cadet</span></div>
        </div>
        <div class="stat-card glow-purple">
          <div class="stat-label">Total Hours Logged</div>
          <div class="stat-value"><span id="statTotalHours" class="counter">0</span>h</div>
          <div class="stat-sub">of 1000h mission</div>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="panel orbit-panel">
          <h3>1000-Hour Orbit</h3>
          <div class="orbit-wrap">
            <svg viewBox="0 0 220 220" class="orbit-svg">
              <circle cx="110" cy="110" r="95" class="orbit-track"/>
              <circle cx="110" cy="110" r="95" class="orbit-progress" id="orbitProgress" stroke-dasharray="597" stroke-dashoffset="597"/>
              <circle cx="110" cy="110" r="6" fill="url(#cometGrad)" id="orbitComet"/>
              <defs>
                <linearGradient id="cometGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stop-color="#fff"/>
                  <stop offset="1" stop-color="#a855f7"/>
                </linearGradient>
              </defs>
            </svg>
            <div class="orbit-center">
              <div class="orbit-hours" id="orbitHours">0</div>
              <div class="orbit-label">/ 1000 hrs</div>
            </div>
          </div>
        </div>
        <div class="panel">
          <h3>100-Day Progress</h3>
          <div class="progress-row">
            <div class="progress-bar-track"><div class="progress-bar-fill" id="dayProgressBar"></div></div>
            <span id="dayProgressText">Day 1/100</span>
          </div>
          <h3 style="margin-top:22px;">Daily Targets Completion</h3>
          <div class="progress-row">
            <div class="progress-bar-track"><div class="progress-bar-fill fill-blue" id="targetProgressBar"></div></div>
            <span id="targetProgressText">0%</span>
          </div>
          <h3 style="margin-top:22px;">Today's Hours vs Goal</h3>
          <div class="progress-row">
            <div class="progress-bar-track"><div class="progress-bar-fill fill-gold" id="todayGoalBar"></div></div>
            <span id="todayGoalText">0 / 10h</span>
          </div>
        </div>
      </div>

      <div class="panel">
        <h3>Recent Sessions</h3>
        <div id="recentSessions" class="recent-list"><p class="muted">No sessions logged yet. Start your first study session!</p></div>
      </div>
    </section>

    <!-- ================= TIMER ================= -->
    <section class="view" id="view-timer">
      <div class="view-head"><h1>Study Timer</h1><p class="muted">Launch a focused study session and log it when you're done.</p></div>
      <div class="panel timer-panel">
        <div class="timer-display" id="timerDisplay">00:00:00</div>
        <div class="timer-controls">
          <button class="btn btn-primary" id="btnStart">▶ Start</button>
          <button class="btn btn-secondary" id="btnPause" disabled>⏸ Pause</button>
          <button class="btn btn-secondary" id="btnResume" disabled>↻ Resume</button>
          <button class="btn btn-ghost" id="btnReset" disabled>⟲ Reset</button>
          <button class="btn btn-finish" id="btnFinish" disabled>✔ Finish Session</button>
        </div>
      </div>

      <div class="panel">
        <h3>Manual Log Entry</h3>
        <p class="muted">Forgot to run the timer? Add a session manually.</p>
        <form id="manualLogForm" class="form-grid">
          <label>Subject
            <select id="manualSubject" required></select>
          </label>
          <label>Topic
            <input type="text" id="manualTopic" placeholder="e.g. Time Speed Distance" required>
          </label>
          <label>Hours
            <input type="number" id="manualHours" min="0.1" max="18" step="0.1" placeholder="2.5" required>
          </label>
          <label>Date
            <input type="date" id="manualDate" required>
          </label>
          <label class="span-2">Notes
            <textarea id="manualNotes" rows="2" placeholder="What did you cover?"></textarea>
          </label>
          <button type="submit" class="btn btn-primary span-2">＋ Add Session</button>
        </form>
      </div>
    </section>

    <!-- ================= SUBJECTS ================= -->
    <section class="view" id="view-subjects">
      <div class="view-head"><h1>Subject Tracker</h1><p class="muted">Hours by subject — today, this week, all-time.</p></div>
      <div class="grid grid-3" id="subjectCards"></div>
    </section>

    <!-- ================= TARGETS ================= -->
    <section class="view" id="view-targets">
      <div class="view-head"><h1>Daily Targets</h1><p class="muted">Your checklist resets each day. Completing all targets earns bonus XP.</p></div>
      <div class="panel">
        <div class="progress-row" style="margin-bottom:18px;">
          <div class="progress-bar-track"><div class="progress-bar-fill fill-blue" id="targetsPageBar"></div></div>
          <span id="targetsPageText">0%</span>
        </div>
        <ul class="target-list" id="targetList"></ul>
        <form id="addTargetForm" class="add-target-form">
          <input type="text" id="newTargetInput" placeholder="Add a new task…" required>
          <button type="submit" class="btn btn-primary">＋ Add</button>
        </form>
      </div>
    </section>

    <!-- ================= CAT DASHBOARD ================= -->
    <section class="view" id="view-cat">
      <div class="view-head"><h1>CAT Preparation Dashboard</h1><p class="muted">Track question-level progress across every CAT section.</p></div>

      <div class="panel">
        <h3>Quant</h3>
        <div class="grid grid-5 cat-sub-grid" id="catQuantGrid"></div>
      </div>
      <div class="grid grid-2">
        <div class="panel">
          <h3>LRDI</h3>
          <div class="cat-stat-row"><label>Sets Solved</label><input type="number" min="0" id="lrdiSets"></div>
          <div class="cat-stat-row"><label>Accuracy (%)</label><input type="number" min="0" max="100" id="lrdiAccuracy"></div>
          <div class="cat-stat-row"><label>Hours</label><input type="number" min="0" step="0.1" id="lrdiHours" readonly></div>
        </div>
        <div class="panel">
          <h3>VARC</h3>
          <div class="cat-stat-row"><label>Articles Read</label><input type="number" min="0" id="varcArticles"></div>
          <div class="cat-stat-row"><label>Reading Time (min)</label><input type="number" min="0" id="varcReadingTime"></div>
          <div class="cat-stat-row"><label>Vocabulary Words</label><input type="number" min="0" id="varcVocab"></div>
          <div class="cat-stat-row"><label>Mocks Attempted</label><input type="number" min="0" id="varcMocks"></div>
        </div>
      </div>
    </section>

    <!-- ================= CALENDAR ================= -->
    <section class="view" id="view-calendar">
      <div class="view-head"><h1>Mission Calendar</h1><p class="muted">100 days. Green = goal hit, Yellow = partial, Red = missed, Grey = upcoming.</p></div>
      <div class="panel">
        <div class="calendar-legend">
          <span><i class="dot dot-green"></i>Completed (≥10h)</span>
          <span><i class="dot dot-yellow"></i>Partial</span>
          <span><i class="dot dot-red"></i>Missed</span>
          <span><i class="dot dot-grey"></i>Upcoming</span>
        </div>
        <div class="calendar-grid" id="calendarGrid"></div>
      </div>
      <div class="panel" id="dayDetailPanel" style="display:none;">
        <h3 id="dayDetailTitle">Day details</h3>
        <div id="dayDetailContent"></div>
      </div>
    </section>

    <!-- ================= HISTORY ================= -->
    <section class="view" id="view-history">
      <div class="view-head"><h1>Study Session History</h1><p class="muted">Every logged session, searchable and editable.</p></div>
      <div class="panel">
        <input type="search" id="historySearch" class="search-input" placeholder="Search by subject, topic, or notes…">
        <div class="table-wrap">
          <table class="history-table">
            <thead><tr><th>Date</th><th>Subject</th><th>Topic</th><th>Hours</th><th>Notes</th><th></th></tr></thead>
            <tbody id="historyBody"></tbody>
          </table>
        </div>
        <p class="muted" id="historyEmpty">No sessions yet.</p>
      </div>
    </section>

    <!-- ================= ANALYTICS ================= -->
    <section class="view" id="view-analytics">
      <div class="view-head"><h1>Analytics</h1><p class="muted">Your study patterns, visualized.</p></div>
      <div class="grid grid-2">
        <div class="panel"><h3>Daily Hours (Last 14 Days)</h3><canvas id="chartDaily" class="chart-canvas"></canvas></div>
        <div class="panel"><h3>Weekly Hours (Last 10 Weeks)</h3><canvas id="chartWeekly" class="chart-canvas"></canvas></div>
        <div class="panel"><h3>Monthly Hours</h3><canvas id="chartMonthly" class="chart-canvas"></canvas></div>
        <div class="panel"><h3>Subject Distribution</h3><canvas id="chartSubject" class="chart-canvas"></canvas></div>
        <div class="panel"><h3>Study Trend (Cumulative Hours)</h3><canvas id="chartTrend" class="chart-canvas"></canvas></div>
        <div class="panel"><h3>Consistency (Last 30 Days)</h3><canvas id="chartConsistency" class="chart-canvas"></canvas></div>
      </div>
    </section>

    <!-- ================= HEATMAP ================= -->
    <section class="view" id="view-heatmap">
      <div class="view-head"><h1>Study Heatmap</h1><p class="muted">A full year of effort, one square per day.</p></div>
      <div class="panel">
        <div class="heatmap-scroll"><div class="heatmap-grid" id="heatmapGrid"></div></div>
        <div class="heatmap-legend">
          <span>Less</span>
          <i class="hm-swatch hm-0"></i><i class="hm-swatch hm-1"></i><i class="hm-swatch hm-2"></i><i class="hm-swatch hm-3"></i><i class="hm-swatch hm-4"></i>
          <span>More</span>
        </div>
      </div>
    </section>

    <!-- ================= JOURNAL ================= -->
    <section class="view" id="view-journal">
      <div class="view-head"><h1>Journal</h1><p class="muted">Reflect daily to lock in what you learned.</p></div>
      <div class="panel">
        <form id="journalForm" class="form-grid">
          <label>Date <input type="date" id="journalDate" required></label>
          <label>Mood
            <select id="journalMood">
              <option value="🔥">🔥 On fire</option>
              <option value="🙂">🙂 Good</option>
              <option value="😐">😐 Neutral</option>
              <option value="😓">😓 Tired</option>
              <option value="😞">😞 Rough day</option>
            </select>
          </label>
          <label class="span-2">Today's Reflection <textarea id="journalReflection" rows="2"></textarea></label>
          <label class="span-2">Mistakes <textarea id="journalMistakes" rows="2"></textarea></label>
          <label class="span-2">Wins <textarea id="journalWins" rows="2"></textarea></label>
          <label class="span-2">Tomorrow's Goals <textarea id="journalTomorrow" rows="2"></textarea></label>
          <button type="submit" class="btn btn-primary span-2">💾 Save Entry</button>
        </form>
      </div>
      <div class="panel">
        <h3>Past Entries</h3>
        <div id="journalEntries" class="journal-entries"><p class="muted">No entries yet.</p></div>
      </div>
    </section>

    <!-- ================= ACHIEVEMENTS ================= -->
    <section class="view" id="view-achievements">
      <div class="view-head"><h1>Achievements</h1><p class="muted">Unlocked automatically as you progress.</p></div>
      <div class="grid grid-4" id="achievementGrid"></div>
    </section>

    <!-- ================= MOTIVATION ================= -->
    <section class="view" id="view-motivation">
      <div class="view-head"><h1>Motivation</h1><p class="muted">Keep your eyes on the mission.</p></div>
      <div class="grid grid-2">
        <div class="panel countdown-panel">
          <h3>Mission Countdown</h3>
          <div class="countdown-numbers">
            <div><span id="countDays">100</span><small>Days Left</small></div>
            <div><span id="countHours">1000</span><small>Hours Left</small></div>
          </div>
          <div class="progress-row" style="margin-top:16px;">
            <div class="progress-bar-track"><div class="progress-bar-fill" id="motivationBar"></div></div>
          </div>
        </div>
        <div class="panel">
          <h3>Quote Generator</h3>
          <p class="big-quote" id="motivationQuote">Push yourself, because no one else is going to do it for you.</p>
          <button class="btn btn-secondary" id="newQuoteBtn">🔄 New Quote</button>
        </div>
      </div>
      <div class="panel">
        <h3>Success Messages</h3>
        <div id="successMessages" class="success-list"></div>
      </div>
    </section>

    <!-- ================= PROFILE ================= -->
    <section class="view" id="view-profile">
      <div class="view-head"><h1>Profile</h1><p class="muted">Your mission identity.</p></div>
      <div class="panel">
        <form id="profileForm" class="form-grid">
          <label>Name <input type="text" id="profileName" placeholder="Commander name"></label>
          <label>Target Exam <input type="text" id="profileExam" placeholder="CAT 2026"></label>
          <label class="span-2">Goal <input type="text" id="profileGoal" placeholder="99+ percentile"></label>
          <button type="submit" class="btn btn-primary span-2">💾 Save Profile</button>
        </form>
      </div>
      <div class="grid grid-4">
        <div class="stat-card"><div class="stat-label">Level</div><div class="stat-value" id="profileLevel">Bronze</div></div>
        <div class="stat-card"><div class="stat-label">XP</div><div class="stat-value" id="profileXp">0</div></div>
        <div class="stat-card"><div class="stat-label">Total Hours</div><div class="stat-value" id="profileTotalHours">0</div></div>
        <div class="stat-card"><div class="stat-label">Longest Session</div><div class="stat-value" id="profileLongest">0h</div></div>
      </div>
    </section>

    <!-- ================= SETTINGS ================= -->
    <section class="view" id="view-settings">
      <div class="view-head"><h1>Settings</h1><p class="muted">Control your mission environment.</p></div>
      <div class="panel">
        <h3>Theme</h3>
        <div class="theme-toggle">
          <button class="btn btn-secondary active" id="btnDarkTheme">🌑 Dark Theme</button>
          <button class="btn btn-secondary" id="btnLightTheme">☀️ Light Theme</button>
        </div>
      </div>
      <div class="panel">
        <h3>Sound</h3>
        <label class="switch-row"><input type="checkbox" id="soundToggle" checked> Notification &amp; goal-completed sounds</label>
      </div>
      <div class="panel">
        <h3>Data Management</h3>
        <div class="data-actions">
          <button class="btn btn-secondary" id="btnExport">⬇ Export Data</button>
          <label class="btn btn-secondary" for="importFile" style="cursor:pointer;">⬆ Import Data</label>
          <input type="file" id="importFile" accept="application/json" hidden>
          <button class="btn btn-danger" id="btnReset">⚠ Reset All Data</button>
        </div>
        <p class="muted" id="dataMsg"></p>
      </div>
    </section>

  </main>
</div>

<audio id="sndComplete" preload="auto"></audio>
<audio id="sndNotify" preload="auto"></audio>

<script src="script.js"></script>
<?php endif; ?>
</body>
</html>
