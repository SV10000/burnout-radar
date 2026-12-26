(() => {
  const header = document.getElementById("site-header");
  const menuToggle = document.getElementById("menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");

  // Sticky header border & shadow on scroll
  const handleScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  handleScroll();
  window.addEventListener("scroll", handleScroll, { passive: true });

  // Mobile navigation toggle
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener("click", () => {
      const open = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!open));
      menuToggle.classList.toggle("is-open", !open);
      mobileNav.hidden = open;
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.classList.remove("is-open");
        mobileNav.hidden = true;
      });
    });
  }

  // Reveal animations on scroll
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );
    reveals.forEach((el) => observer.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  // --- Interactive Burnout Radar Pulse Check ---
  const sleepSlider = document.getElementById("sleep-slider");
  const studySlider = document.getElementById("study-slider");
  const breaksSlider = document.getElementById("breaks-slider");
  const deadlinesSlider = document.getElementById("deadlines-slider");
  const moodButtons = document.querySelectorAll(".mood-btn");

  const sleepValue = document.getElementById("sleep-value");
  const studyValue = document.getElementById("study-value");
  const breaksValue = document.getElementById("breaks-value");
  const deadlinesValue = document.getElementById("deadlines-value");

  const gaugeArc = document.getElementById("gauge-arc");
  const radarScoreEl = document.getElementById("radar-score");
  const riskBadge = document.getElementById("risk-badge");
  const riskSummaryText = document.getElementById("risk-summary-text");
  const aiTipsList = document.getElementById("ai-tips-list");
  const weeklyChart = document.getElementById("weekly-chart");
  const weeklyAvgEl = document.getElementById("weekly-avg");

  const CIRCUMFERENCE = 2 * Math.PI * 82; // 515.22
  const moodOffsets = {
    energized: 14,
    steady: 5,
    stretched: -9,
    drained: -21,
  };

  let currentMood = "steady";

  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

  function updateRadar() {
    const sleep = parseFloat(sleepSlider.value);
    const study = parseFloat(studySlider.value);
    const breaks = parseInt(breaksSlider.value, 10);
    const deadlines = parseInt(deadlinesSlider.value, 10);

    sleepValue.textContent = `${sleep.toFixed(1)} hrs`;
    studyValue.textContent = `${study.toFixed(1)} hrs`;
    breaksValue.textContent = `${breaks} / 10`;
    deadlinesValue.textContent = `${deadlines} ${deadlines === 1 ? "task" : "tasks"}`;

    // Balance Score (0–100): higher = calmer & healthier rhythm
    let score = 58;
    // Sleep sweet spot 7–9 hrs
    if (sleep >= 7 && sleep <= 9) {
      score += 18;
    } else if (sleep >= 6) {
      score += 8;
    } else {
      score -= (6 - sleep) * 9;
    }

    // Study load sweet spot 3–6.5 hrs focused
    if (study <= 6.5) {
      score += 6;
    } else {
      score -= (study - 6.5) * 4.5;
    }

    // Breaks & screen-free time
    score += (breaks - 5) * 3.5;

    // Deadlines pressure
    score -= Math.max(0, deadlines - 2) * 3.2;

    // Mood adjustment
    score += moodOffsets[currentMood] ?? 0;

    score = Math.round(clamp(score, 12, 98));
    radarScoreEl.textContent = String(score);

    // Update SVG radial arc
    const offset = CIRCUMFERENCE - (score / 100) * CIRCUMFERENCE;
    gaugeArc.style.strokeDasharray = CIRCUMFERENCE.toFixed(2);
    gaugeArc.style.strokeDashoffset = offset.toFixed(2);

    // Risk band copy
    riskBadge.classList.remove("is-elevated");
    if (score >= 72) {
      gaugeArc.style.stroke = "#1d4ed8";
      riskBadge.textContent = "Low Risk · Steady Rhythm";
      riskSummaryText.textContent =
        "Your daily habits support sustained focus and calm recovery. Keep protecting your sleep window and short resets.";
    } else if (score >= 48) {
      gaugeArc.style.stroke = "#2563eb";
      riskBadge.textContent = "Moderate Load · Slow Down Slightly";
      riskSummaryText.textContent =
        "Early pressure signals are building. Prioritise your top two tasks and trim non-urgent screen noise tonight.";
    } else {
      gaugeArc.style.stroke = "#0b2545";
      riskBadge.classList.add("is-elevated");
      riskBadge.textContent = "Elevated Risk · Time to Reset";
      riskSummaryText.textContent =
        "Your routine looks stretched thin. Pause, hydrate, ask for help if deadlines overlap, and reclaim sleep first.";
    }

    // Dynamic Personalised AI tips
    const tips = [];
    if (sleep < 6.5) {
      tips.push("Aim for an extra 60 minutes of sleep tonight—memory and focus dip sharply below 6.5 hours.");
    }
    if (study > 7.5) {
      tips.push("Switch to 50/10 focused blocks and step away from your desk after every session.");
    }
    if (breaks <= 4) {
      tips.push("Schedule one screen-free tea or walk break this afternoon to reset mental fatigue.");
    }
    if (deadlines >= 5) {
      tips.push("Sort deadlines into Must-Finish Today vs. Can Wait 48 Hours to cut overwhelm.");
    }
    if (currentMood === "drained" || currentMood === "stretched") {
      tips.push("Start with a 2-minute box breathing reset (4s in, 4s hold, 4s out, 4s hold) before opening notes.");
    }
    if (tips.length === 0) {
      tips.push("Protect this momentum: lock in tomorrow’s top priority before you close your laptop tonight.");
      tips.push("Share a quick check-in with a friend or study partner—consistency grows easier together.");
    }

    aiTipsList.innerHTML = "";
    tips.slice(0, 3).forEach((tip) => {
      const li = document.createElement("li");
      li.textContent = tip;
      aiTipsList.appendChild(li);
    });

    // Weekly 7-day chart responding live to today's score
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const baseOffsets = [-5, 3, -2, 6, -4, 8, 0];
    const bars = baseOffsets.map((delta, idx) =>
      idx === 6 ? score : Math.round(clamp(score + delta, 18, 96))
    );
    const avg = Math.round(bars.reduce((sum, n) => sum + n, 0) / bars.length);
    weeklyAvgEl.textContent = `Avg: ${avg}`;

    weeklyChart.innerHTML = "";
    bars.forEach((value, idx) => {
      const col = document.createElement("div");
      col.className = "bar-col";

      const track = document.createElement("div");
      track.className = "bar-track";

      const fill = document.createElement("div");
      fill.className = `bar-fill${idx === 6 ? " is-today" : ""}`;
      fill.style.height = `${value}%`;
      fill.title = `${days[idx]}: ${value}/100`;

      const label = document.createElement("span");
      label.className = "bar-day";
      label.textContent = idx === 6 ? "Today" : days[idx];

      track.appendChild(fill);
      col.appendChild(track);
      col.appendChild(label);
      weeklyChart.appendChild(col);
    });
  }

  moodButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      moodButtons.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      currentMood = btn.dataset.mood;
      updateRadar();
    });
  });

  [sleepSlider, studySlider, breaksSlider, deadlinesSlider].forEach((input) => {
    input.addEventListener("input", updateRadar);
  });

  updateRadar();

  // --- Mini Priority Planner ---
  const plannerForm = document.getElementById("planner-form");
  const taskInput = document.getElementById("task-input");
  const taskPriority = document.getElementById("task-priority");
  const taskList = document.getElementById("task-list");
  const plannerCount = document.getElementById("planner-count");

  let tasks = [
    { id: 1, title: "Finish ID&T poster summary", priority: "high", done: false },
    { id: 2, title: "Take a 15-min walk outside", priority: "medium", done: false },
    { id: 3, title: "Review morning lecture notes", priority: "low", done: true },
  ];

  function renderTasks() {
    const remaining = tasks.filter((t) => !t.done).length;
    plannerCount.textContent = `${remaining} remaining`;

    taskList.innerHTML = "";
    tasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = `task-item${task.done ? " is-done" : ""}`;

      const label = document.createElement("label");
      label.className = "task-main";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = task.done;
      checkbox.addEventListener("change", () => {
        task.done = checkbox.checked;
        renderTasks();
      });

      const span = document.createElement("span");
      span.className = "task-text";
      span.textContent = task.title;

      label.appendChild(checkbox);
      label.appendChild(span);

      const meta = document.createElement("div");
      meta.className = "task-meta";

      const tag = document.createElement("span");
      tag.className = `priority-tag priority-${task.priority}`;
      tag.textContent = task.priority === "medium" ? "Med" : task.priority;

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "task-delete";
      delBtn.setAttribute("aria-label", `Remove ${task.title}`);
      delBtn.textContent = "×";
      delBtn.addEventListener("click", () => {
        tasks = tasks.filter((t) => t.id !== task.id);
        renderTasks();
      });

      meta.appendChild(tag);
      meta.appendChild(delBtn);

      li.appendChild(label);
      li.appendChild(meta);
      taskList.appendChild(li);
    });
  }

  plannerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = taskInput.value.trim();
    if (!text) return;
    tasks.unshift({
      id: Date.now(),
      title: text,
      priority: taskPriority.value,
      done: false,
    });
    taskInput.value = "";
    renderTasks();
  });

  renderTasks();

  // --- Design Thinking 5-Phase Stepper ---
  const phaseData = {
    empathize: {
      activity: "Activities 1–3 · Empathize",
      title: "Listening to real student & faculty experiences",
      desc: "We started by learning the five-stage Design Thinking mindset and conducting empathy interviews with a lecturer, a current college student, and a senior student to see how stress quietly builds across a semester.",
      highlights: [
        "<strong>Stakeholder reach:</strong> Insights gathered from St Aloysius PU College, RUAS Bangalore, and MSRIT Bangalore.",
        "<strong>Core discovery:</strong> Many students keep studying through deep exhaustion without spotting early burnout signs.",
        "<strong>Social mission:</strong> Built to help campuses talk openly about balance, rest, and sustainable habits.",
      ],
    },
    define: {
      activity: "Activities 4–5 · Define",
      title: "Turning messy stress into one focused question",
      desc: "Using Mind Mapping, Problem Tree Analysis, and Empathy Mapping, we mapped six root branches—academic pressure, sleep patterns, stress levels, time management, lifestyle habits, and lost motivation.",
      highlights: [
        "<strong>Problem Statement:</strong> Students need a clearer way to manage academic work and healthy daily routines before burnout sets in.",
        "<strong>HMW Frame:</strong> How might we help students recognise and monitor stress and habits early?",
        "<strong>Top Pain Points:</strong> Prioritising deadlines, inconsistent routines, digital distractions, and lack of tailored advice.",
      ],
    },
    ideate: {
      activity: "Activity 6 · Ideate",
      title: "Twelve concepts distilled into Burnout Radar",
      desc: "Through team brainstorming, we generated 12 wellness ideas—from break reminders and guided breathing to sleep tracking and weekly reports—before selecting Burnout Radar for its desirability, feasibility, and viability.",
      highlights: [
        "<strong>Standout ideas:</strong> AI burnout risk assessment, daily task planner, mood tracking, and digital detox nudges.",
        "<strong>Why Burnout Radar won:</strong> Combines prevention, planning, and personalised insights in one lightweight app.",
        "<strong>Initial sketch:</strong> Clean mobile dashboard linking Overview, Mood, Habits, AI Tips, and Weekly Progress.",
      ],
    },
    prototype: {
      activity: "Activity 7 · Prototype",
      title: "Bringing the student wellness companion to life",
      desc: "We shaped an interactive prototype pairing a personalised daily planner, quick mood check-in, habit monitor, burnout risk meter, and weekly progress view so peers could explore every flow firsthand.",
      highlights: [
        "<strong>Design &amp; UI:</strong> Figma for interface layouts and Canva for crisp visual assets.",
        "<strong>Interactive build:</strong> HTML, CSS, and JavaScript powering this live web demonstration.",
        "<strong>Research loop:</strong> Google Forms for structured student feedback and cardboard sketches for physical demoing.",
      ],
    },
    test: {
      activity: "Activities 8–10 · Test & Present",
      title: "Refining every detail from student feedback",
      desc: "We tested the prototype with a group of college students who appreciated how relevant it felt—and told us exactly what would make them actually keep using it every week.",
      highlights: [
        "<strong>Simplify &amp; prioritise:</strong> Faster navigation and clear urgency labels on daily tasks.",
        "<strong>Stay gentle:</strong> Quick mood logs, meaningful AI suggestions, and zero notification overload.",
        "<strong>Final milestone:</strong> Complete Activity Book report (Act. 9) and Final Pitch / Poster presentation (Act. 10).",
      ],
    },
  };

  const phaseTabs = document.querySelectorAll(".phase-tab");
  const phaseActivity = document.getElementById("phase-activity");
  const phaseTitle = document.getElementById("phase-title");
  const phaseDesc = document.getElementById("phase-desc");
  const phaseHighlights = document.getElementById("phase-highlights");

  function renderPhase(key) {
    const info = phaseData[key];
    if (!info) return;
    phaseActivity.textContent = info.activity;
    phaseTitle.textContent = info.title;
    phaseDesc.textContent = info.desc;
    phaseHighlights.innerHTML = info.highlights.map((item) => `<li>${item}</li>`).join("");
  }

  phaseTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      phaseTabs.forEach((t) => {
        t.classList.remove("is-active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("is-active");
      tab.setAttribute("aria-selected", "true");
      renderPhase(tab.dataset.phase);
    });
  });

  renderPhase("empathize");
})();
