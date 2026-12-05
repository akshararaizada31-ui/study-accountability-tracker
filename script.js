let durationMins = 25;
let secondsLeft = 25 * 60;
let timerInterval = null;

const STORAGE_KEY = "studypulse_sessions_v1";

// Load saved sessions or seed starter demo sessions so the heatmap looks great right away
function getSessions() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) return JSON.parse(saved);

  const demo = [];
  const subjects = ["Accountancy", "Business Studies", "Psychology", "Entrepreneurship"];
  const today = new Date();
  for (let i = 110; i >= 1; i--) {
    if (Math.random() < 0.3) continue;
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const sessionsToday = Math.floor(Math.random() * 3) + 1;
    for (let s = 0; s < sessionsToday; s++) {
      demo.push({
        date: dateStr,
        topic: subjects[Math.floor(Math.random() * subjects.length)],
        mins: [25, 45, 50][Math.floor(Math.random() * 3)],
      });
    }
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(demo));
  return demo;
}

function saveSession(topic, mins) {
  const sessions = getSessions();
  const todayStr = new Date().toISOString().split("T")[0];
  sessions.push({ date: todayStr, topic, mins });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  renderAll();
}

function updateTimerDisplay() {
  const m = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const s = String(secondsLeft % 60).padStart(2, "0");
  document.getElementById("timerDisplay").textContent = `${m}:${s}`;
}

// Preset buttons
document.querySelectorAll(".preset-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    clearInterval(timerInterval);
    timerInterval = null;
    document.getElementById("startPauseBtn").textContent = "Start Focus";
    document.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    durationMins = Number(btn.dataset.mins);
    secondsLeft = durationMins * 60;
    updateTimerDisplay();
  });
});

// Start / Pause
document.getElementById("startPauseBtn").addEventListener("click", () => {
  const btn = document.getElementById("startPauseBtn");
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    btn.textContent = "Start Focus";
    return;
  }

  btn.textContent = "Pause";
  timerInterval = setInterval(() => {
    secondsLeft--;
    updateTimerDisplay();
    if (secondsLeft <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      btn.textContent = "Start Focus";
      const topic = document.getElementById("topicSelect").value;
      saveSession(topic, durationMins);
      secondsLeft = durationMins * 60;
      updateTimerDisplay();
      alert(`Session complete! Logged ${durationMins} mins for ${topic}.`);
    }
  }, 1000);
});

// Reset
document.getElementById("resetBtn").addEventListener("click", () => {
  clearInterval(timerInterval);
  timerInterval = null;
  document.getElementById("startPauseBtn").textContent = "Start Focus";
  secondsLeft = durationMins * 60;
  updateTimerDisplay();
});

// Log Immediately (great for testing & demos)
document.getElementById("logNowBtn").addEventListener("click", () => {
  const topic = document.getElementById("topicSelect").value;
  saveSession(topic, durationMins);
});

// Add Custom Subject
document.getElementById("addTopicBtn").addEventListener("click", () => {
  const input = document.getElementById("newTopicInput");
  const name = input.value.trim();
  if (!name) return;
  const select = document.getElementById("topicSelect");
  const opt = document.createElement("option");
  opt.value = name;
  opt.textContent = name;
  select.appendChild(opt);
  select.value = name;
  input.value = "";
});

// Export Weekly Report
document.getElementById("exportBtn").addEventListener("click", () => {
  const sessions = getSessions();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  const cutoffStr = cutoff.toISOString().split("T")[0];

  const weekly = sessions.filter((s) => s.date >= cutoffStr);
  const totalMins = weekly.reduce((sum, s) => sum + s.mins, 0);
  const byTopic = {};
  weekly.forEach((s) => (byTopic[s.topic] = (byTopic[s.topic] || 0) + s.mins));

  const lines = [
    "# Weekly Study Accountability Report",
    `Total Focus Time (Last 7 Days): ${(totalMins / 60).toFixed(1)} hrs (${totalMins} mins)`,
    `Sessions Completed: ${weekly.length}`,
    "",
    "## Subject Breakdown",
    ...Object.entries(byTopic).map(([t, m]) => `- ${t}: ${(m / 60).toFixed(1)} hrs (${m} mins)`),
  ];

  const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "weekly-study-report.md";
  a.click();
});

function renderAll() {
  const sessions = getSessions();

  // Total Hours Badge
  const totalMins = sessions.reduce((sum, s) => sum + s.mins, 0);
  document.getElementById("totalHours").textContent = `${(totalMins / 60).toFixed(1)} hrs logged`;

  // Group by Date for Heatmap (112 days = 16 weeks)
  const byDate = {};
  sessions.forEach((s) => (byDate[s.date] = (byDate[s.date] || 0) + s.mins));

  const grid = document.getElementById("heatmapGrid");
  grid.innerHTML = "";
  const today = new Date();

  for (let i = 111; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().split("T")[0];
    const mins = byDate[key] || 0;

    let level = "l0";
    if (mins > 0 && mins < 40) level = "l1";
    else if (mins >= 40 && mins < 75) level = "l2";
    else if (mins >= 75 && mins < 110) level = "l3";
    else if (mins >= 110) level = "l4";

    const cell = document.createElement("div");
    cell.className = `cell ${level}`;
    cell.title = `${key}: ${mins} mins`;
    cell.addEventListener("click", () => {
      document.getElementById("selectedDayInfo").textContent = `${key}: ${mins} mins (${(
        mins / 60
      ).toFixed(1)} hrs)`;
    });
    grid.appendChild(cell);
  }

  // Subject Breakdown List
  const bySubject = {};
  sessions.forEach((s) => (bySubject[s.topic] = (bySubject[s.topic] || 0) + s.mins));

  const list = document.getElementById("subjectList");
  list.innerHTML = "";
  Object.entries(bySubject)
    .sort((a, b) => b[1] - a[1])
    .forEach(([topic, mins]) => {
      const li = document.createElement("li");
      li.innerHTML = `<span><strong>${topic}</strong></span><span>${(mins / 60).toFixed(1)} hrs</span>`;
      list.appendChild(li);
    });
}

renderAll();
