"use strict";

document.addEventListener("DOMContentLoaded", () => {
  initFooterYear();
  initMobileNav();
  initMetricCounters();
  initStrategyTabs();
  initEngagementPoll();
  initEventFiltersAndRsvp();
  initJoinForm();
});

function initFooterYear() {
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
}

function initMobileNav() {
  const toggleBtn = document.querySelector(".nav-toggle");
  const nav = document.getElementById("primary-nav");
  if (!toggleBtn || !nav) return;

  const closeNav = () => {
    nav.classList.remove("open");
    toggleBtn.setAttribute("aria-expanded", "false");
  };

  toggleBtn.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeNav);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      closeNav();
      toggleBtn.focus();
    }
  });
}

function initMetricCounters() {
  const counters = document.querySelectorAll(".metric-number[data-target]");
  if (!counters.length) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const setFinalValue = (el) => {
    const target = Number(el.dataset.target) || 0;
    const suffix = el.dataset.suffix || "";
    el.textContent = `${target.toLocaleString()}${suffix}`;
  };

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    counters.forEach(setFinalValue);
    return;
  }

  const animateCounter = (el) => {
    const target = Number(el.dataset.target) || 0;
    const suffix = el.dataset.suffix || "";
    const duration = 900;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(target * eased);
      el.textContent = `${current.toLocaleString()}${suffix}`;
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };

    requestAnimationFrame(step);
  };

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.35 }
  );

  counters.forEach((counter) => observer.observe(counter));
}

function initStrategyTabs() {
  const tabs = Array.from(document.querySelectorAll('.tab-btn[role="tab"]'));
  const panels = Array.from(document.querySelectorAll('.tab-panel[role="tabpanel"]'));
  if (!tabs.length || !panels.length) return;

  const activateTab = (targetTab) => {
    const targetPanelId = targetTab.getAttribute("aria-controls");

    tabs.forEach((tab) => {
      const isSelected = tab === targetTab;
      tab.classList.toggle("active", isSelected);
      tab.setAttribute("aria-selected", String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
    });

    panels.forEach((panel) => {
      const isMatch = panel.id === targetPanelId;
      panel.classList.toggle("active", isMatch);
      panel.hidden = !isMatch;
    });
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activateTab(tab));

    tab.addEventListener("keydown", (event) => {
      let nextIndex = null;
      if (event.key === "ArrowRight") {
        nextIndex = (index + 1) % tabs.length;
      } else if (event.key === "ArrowLeft") {
        nextIndex = (index - 1 + tabs.length) % tabs.length;
      }
      if (nextIndex !== null) {
        event.preventDefault();
        activateTab(tabs[nextIndex]);
        tabs[nextIndex].focus();
      }
    });
  });
}

function initEngagementPoll() {
  const form = document.getElementById("engagement-poll");
  if (!form) return;

  const STORAGE_KEY = "pulsecampus_poll_v1";
  const defaultCounts = { projects: 42, peers: 34, mentors: 26, events: 18 };

  const totalEl = document.getElementById("poll-total");
  const feedbackEl = document.getElementById("poll-feedback");
  const submitBtn = document.getElementById("poll-submit-btn");
  const resetBtn = document.getElementById("reset-poll-btn");
  const optionLabels = Array.from(form.querySelectorAll(".poll-option"));

  const loadState = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.counts) {
          return {
            counts: { ...defaultCounts, ...parsed.counts },
            votedOption: parsed.votedOption || null,
          };
        }
      }
    } catch {
      // Ignore storage failures in restricted contexts
    }
    return { counts: { ...defaultCounts }, votedOption: null };
  };

  const saveState = (state) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage failures in restricted contexts
    }
  };

  let state = loadState();

  const renderPoll = () => {
    const total = Object.values(state.counts).reduce((sum, n) => sum + n, 0);
    if (totalEl) {
      totalEl.textContent = `Total votes recorded: ${total}`;
    }

    optionLabels.forEach((label) => {
      const key = label.dataset.option;
      const count = state.counts[key] || 0;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;

      const pctEl = label.querySelector(`[data-pct-for="${key}"]`);
      const barEl = label.querySelector(`[data-bar-for="${key}"]`);
      const radio = label.querySelector('input[type="radio"]');

      if (pctEl) pctEl.textContent = `${pct}%`;
      if (barEl) barEl.style.width = `${pct}%`;

      const isSelected = radio ? radio.checked || state.votedOption === key : false;
      label.classList.toggle("selected", isSelected);
      if (radio) {
        radio.disabled = Boolean(state.votedOption);
        if (state.votedOption === key) {
          radio.checked = true;
        }
      }
    });

    if (submitBtn) {
      submitBtn.disabled = Boolean(state.votedOption);
      submitBtn.textContent = state.votedOption ? "Vote Recorded" : "Submit Vote";
    }
    if (resetBtn) {
      resetBtn.hidden = !state.votedOption;
    }
  };

  optionLabels.forEach((label) => {
    const radio = label.querySelector('input[type="radio"]');
    if (!radio) return;
    radio.addEventListener("change", () => {
      optionLabels.forEach((opt) => opt.classList.remove("selected"));
      label.classList.add("selected");
      if (feedbackEl) feedbackEl.textContent = "";
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (state.votedOption) return;

    const selected = form.querySelector('input[name="engagementDriver"]:checked');
    if (!selected) {
      if (feedbackEl) {
        feedbackEl.textContent = "Please choose an option before submitting.";
      }
      return;
    }

    const choice = selected.value;
    state.counts[choice] = (state.counts[choice] || 0) + 1;
    state.votedOption = choice;
    saveState(state);
    renderPoll();

    if (feedbackEl) {
      feedbackEl.textContent = "Thanks for sharing what engages you!";
    }
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      if (state.votedOption && state.counts[state.votedOption] > 0) {
        state.counts[state.votedOption] -= 1;
      }
      state.votedOption = null;
      form.querySelectorAll('input[name="engagementDriver"]').forEach((r) => {
        r.checked = false;
      });
      saveState(state);
      renderPoll();
      if (feedbackEl) {
        feedbackEl.textContent = "Select a new option and submit your vote.";
      }
    });
  }

  renderPoll();
}

function initEventFiltersAndRsvp() {
  const filterBtns = Array.from(document.querySelectorAll(".filter-btn[data-filter]"));
  const eventCards = Array.from(document.querySelectorAll(".event-card[data-category]"));
  const rsvpBtns = Array.from(document.querySelectorAll(".rsvp-btn[data-event-id]"));
  const RSVP_KEY = "pulsecampus_rsvps_v1";

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const category = btn.dataset.filter;
      filterBtns.forEach((b) => b.classList.toggle("active", b === btn));

      eventCards.forEach((card) => {
        const matches = category === "all" || card.dataset.category === category;
        card.hidden = !matches;
      });
    });
  });

  let savedRsvps = [];
  try {
    const raw = localStorage.getItem(RSVP_KEY);
    if (raw) savedRsvps = JSON.parse(raw);
  } catch {
    savedRsvps = [];
  }

  const updateRsvpButton = (btn, isGoing) => {
    btn.classList.toggle("is-rsvped", isGoing);
    btn.setAttribute("aria-pressed", String(isGoing));
    btn.textContent = isGoing ? "Going ✓" : "RSVP";
  };

  rsvpBtns.forEach((btn) => {
    const eventId = btn.dataset.eventId;
    updateRsvpButton(btn, savedRsvps.includes(eventId));

    btn.addEventListener("click", () => {
      const currentlyGoing = savedRsvps.includes(eventId);
      if (currentlyGoing) {
        savedRsvps = savedRsvps.filter((id) => id !== eventId);
      } else {
        savedRsvps.push(eventId);
      }
      try {
        localStorage.setItem(RSVP_KEY, JSON.stringify(savedRsvps));
      } catch {
        // Ignore storage failures
      }
      updateRsvpButton(btn, !currentlyGoing);
    });
  });
}

function initJoinForm() {
  const form = document.getElementById("join-form");
  if (!form) return;

  const nameInput = document.getElementById("full-name");
  const emailInput = document.getElementById("email-address");
  const roleSelect = document.getElementById("role-select");
  const nameError = document.getElementById("name-error");
  const emailError = document.getElementById("email-error");
  const successBox = document.getElementById("form-success");

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const clearFeedback = () => {
    if (nameError) nameError.textContent = "";
    if (emailError) emailError.textContent = "";
    if (successBox) successBox.hidden = true;
  };

  [nameInput, emailInput].forEach((input) => {
    if (input) {
      input.addEventListener("input", clearFeedback);
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearFeedback();

    const nameVal = nameInput ? nameInput.value.trim() : "";
    const emailVal = emailInput ? emailInput.value.trim() : "";
    const roleLabel = roleSelect
      ? roleSelect.options[roleSelect.selectedIndex].text
      : "Member";

    let isValid = true;

    if (nameVal.length < 2) {
      if (nameError) nameError.textContent = "Please enter your name (at least 2 characters).";
      isValid = false;
    }

    if (!emailPattern.test(emailVal)) {
      if (emailError) emailError.textContent = "Please enter a valid email address.";
      isValid = false;
    }

    if (!isValid) return;

    if (successBox) {
      successBox.textContent = `Welcome, ${nameVal}! You're registered as a ${roleLabel} (${emailVal}). Check your inbox for this week's circle schedule.`;
      successBox.hidden = false;
    }

    form.reset();
  });
}
