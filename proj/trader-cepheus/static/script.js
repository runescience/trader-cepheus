// ── Utilities ─────────────────────────────────────────────────────────────────
function d6() { return Math.ceil(Math.random() * 6); }
function d66() { return d6() * 10 + d6(); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function lookupD66(table, roll) {
  return table.find(r => roll >= r[0] && roll <= r[1]);
}

// ── Tab switching (top-level pages) ──────────────────────────────────────────
document.querySelectorAll(".top-nav-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".top-nav-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.page)?.classList.add("active");
  });
});

// ── Inner tab switching ───────────────────────────────────────────────────────
document.addEventListener("click", e => {
  const btn = e.target.closest(".tab-btn");
  if (!btn) return;
  const container = btn.closest(".panel-body, .page");
  if (!container) return;
  container.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  container.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));
  btn.classList.add("active");
  container.querySelector("#" + btn.dataset.tab)?.classList.add("active");
});

// Activate first inner tab in each panel on load
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".tabs").forEach(tabs => {
    const first = tabs.querySelector(".tab-btn");
    if (first && !tabs.querySelector(".tab-btn.active")) {
      first.classList.add("active");
      const pane = tabs.closest(".panel-body, .page")?.querySelector("#" + first.dataset.tab);
      if (pane) pane.classList.add("active");
    }
  });
});

// ── Session Log ───────────────────────────────────────────────────────────────
const LOG_KEY = "ftj:log";
let sessionLog = [];
try { sessionLog = JSON.parse(localStorage.getItem(LOG_KEY)) || []; } catch { sessionLog = []; }

function logEvent(text) {
  const ts = new Date().toLocaleTimeString();
  sessionLog.unshift({ ts, text });
  if (sessionLog.length > 200) sessionLog.length = 200;
  localStorage.setItem(LOG_KEY, JSON.stringify(sessionLog));
  renderLog();
}

function renderLog() {
  const el = document.getElementById("ftj-log-list");
  if (!el) return;
  if (!sessionLog.length) {
    el.innerHTML = `<div class="log-empty">No entries yet.</div>`;
    return;
  }
  el.innerHTML = sessionLog.map(e =>
    `<div class="log-entry"><span class="log-time">${e.ts}</span><span class="log-text">${e.text}</span></div>`
  ).join("");
}

document.addEventListener("DOMContentLoaded", () => {
  renderLog();
  document.getElementById("btn-log-clear")?.addEventListener("click", () => {
    if (confirm("Clear session log?")) {
      sessionLog = [];
      localStorage.setItem(LOG_KEY, JSON.stringify(sessionLog));
      renderLog();
    }
  });
});

// ── Quarter-Day Tracker ───────────────────────────────────────────────────────
const QD_NAMES = ["Watch 1", "Watch 2", "Watch 3", "Watch 4"];
const QD_KEY   = "ftj:qd";

function qdLoad() {
  try { return JSON.parse(localStorage.getItem(QD_KEY)) || { day: 1, qd: 0 }; }
  catch { return { day: 1, qd: 0 }; }
}
function qdSave(s) { localStorage.setItem(QD_KEY, JSON.stringify(s)); }

let qdState = qdLoad();

function qdRender() {
  const lbl = document.getElementById("qd-day-label");
  if (lbl) lbl.textContent = `Day ${qdState.day}`;
  QD_NAMES.forEach((name, i) => {
    const el = document.getElementById(`qd-${i}`);
    if (!el) return;
    el.classList.toggle("qd-done",    i < qdState.qd);
    el.classList.toggle("qd-current", i === qdState.qd);
    el.classList.toggle("qd-future",  i > qdState.qd);
  });
}

function qdAdvance() {
  const action = document.getElementById("qd-action")?.value || "travel";
  const resultEl = document.getElementById("qd-result");
  const lines = [];

  lines.push(`<strong>Day ${qdState.day} — ${QD_NAMES[qdState.qd]}: ${action.charAt(0).toUpperCase() + action.slice(1)}</strong>`);

  if (action === "travel") {
    const skill   = crewSkillFor("travel");
    const thresh  = skill ? 0.5 - skill * 0.06 : 0.35;
    const success = Math.random() > thresh;
    const who     = crewRoster.find(c => c.role === "Pilot" || c.role === "Captain");
    const byLine  = who ? ` <span class="text-muted">(${who.name}, skill ${who.skill})</span>` : "";
    lines.push(success
      ? `✅ Navigation check passed — on course.${byLine}`
      : `❌ Navigation mishap: ${pick(FTJ_MISHAPS)}${byLine}`);
    supplyConsume();
    lines.push(`<span class="text-muted">Supplies consumed for travel watch.</span>`);
  }

  if (action === "explore") {
    lines.push(`<strong>Sector Scan:</strong>`);
    rollSectorDiscover();
    lines.push(`<span class="text-muted">See Sector Scan result in Travel Rolls panel.</span>`);
  }

  if (action === "trade") {
    const skill   = crewSkillFor("trade");
    const thresh  = skill ? 0.5 - skill * 0.06 : 0.4;
    const success = Math.random() > thresh;
    const cargoVal = cargoTotalValue();
    const base    = (d6() + d6()) * 100;
    const bonus   = cargoVal > 0 ? Math.floor(cargoVal * 0.1) : 0;
    const credits = success ? base + bonus : 0;
    const who     = crewRoster.find(c => c.role === "Trader");
    const byLine  = who ? ` <span class="text-muted">(${who.name}, skill ${who.skill})</span>` : "";
    lines.push(success
      ? `✅ Trade deal: +${credits} credits${bonus > 0 ? ` (incl. ${bonus} cargo bonus)` : ""}.${byLine}`
      : `❌ No deal — market unfavorable.${byLine}`);
    if (success) { supplyAdjust("credits", credits); logEvent(`Trade: +${credits} credits`); }
  }

  if (action === "repair") {
    const skill   = crewSkillFor("repair");
    const thresh  = skill ? 0.5 - skill * 0.06 : 0.4;
    const success = Math.random() > thresh;
    const who     = crewRoster.find(c => c.role === "Engineer");
    const byLine  = who ? ` <span class="text-muted">(${who.name}, skill ${who.skill})</span>` : "";
    if (success) shipAdjust("hull", 1);
    lines.push(success
      ? `✅ Repairs complete — hull +1 (now ${shipState.hull}/${shipState.hullMax}).${byLine}`
      : `❌ Repair failed — need better parts or more time.${byLine}`);
  }

  if (action === "rest") {
    lines.push(`✅ Crew rests. Morale maintained.`);
  }

  const html = lines.map(l => `<div style="margin-bottom:4px">${l}</div>`).join("");
  if (resultEl) { resultEl.innerHTML = html; resultEl.style.display = "block"; }
  logEvent(`QD Day ${qdState.day} ${QD_NAMES[qdState.qd]}: ${action}`);

  qdState.qd++;
  if (qdState.qd >= 4) { qdState.qd = 0; qdState.day++; }
  qdSave(qdState);
  qdRender();
}

document.addEventListener("DOMContentLoaded", () => {
  qdRender();
  document.getElementById("btn-qd-advance")?.addEventListener("click", qdAdvance);
  document.getElementById("btn-qd-reset")?.addEventListener("click", () => {
    qdState = { day: 1, qd: 0 };
    qdSave(qdState);
    qdRender();
    const r = document.getElementById("qd-result");
    if (r) r.style.display = "none";
  });
});

// ── Supply Tracker ────────────────────────────────────────────────────────────
const SUPPLY_KEY = "ftj:supply";

function supplyLoad() {
  try { return JSON.parse(localStorage.getItem(SUPPLY_KEY)) || { fuel: 10, rations: 10, credits: 500 }; }
  catch { return { fuel: 10, rations: 10, credits: 500 }; }
}
function supplySave(s) { localStorage.setItem(SUPPLY_KEY, JSON.stringify(s)); }

let supplyState = supplyLoad();

function supplyRender() {
  ["fuel", "rations"].forEach(k => {
    const el   = document.getElementById(`rt-${k}`);
    const warn = document.getElementById(`rt-${k}-warn`);
    if (el) el.textContent = supplyState[k];
    if (warn) warn.textContent = supplyState[k] <= 2 ? "⚠ Low!" : "";
  });
  const credEl = document.getElementById("rt-credits");
  if (credEl && document.activeElement !== credEl) credEl.value = supplyState.credits;
}

function supplySetCredits(val) {
  supplyState.credits = Math.max(0, isNaN(val) ? 0 : val);
  supplySave(supplyState);
  supplyRender();
}

function supplyAdjust(key, delta) {
  supplyState[key] = Math.max(0, (supplyState[key] || 0) + delta);
  supplySave(supplyState);
  supplyRender();
}

function supplyConsume() {
  supplyAdjust("fuel",    -1);
  supplyAdjust("rations", -1);
}

document.addEventListener("DOMContentLoaded", () => { supplyRender(); });

// ── Sector Hex Map ────────────────────────────────────────────────────────────
const HEX_COLS = 10, HEX_ROWS = 12, HEX_R = 26, HEX_PAD = 28;
const HEX_W = HEX_R * 2;
const HEX_H = Math.sqrt(3) * HEX_R;

const HEX_COLORS = [
  { label: "Station / Port",    hex: "#3b82f6" },
  { label: "Hostile / Danger",  hex: "#ef4444" },
  { label: "Derelict / Wreck",  hex: "#f97316" },
  { label: "Anomaly / Signal",  hex: "#a855f7" },
  { label: "Trade Route",       hex: "#fbbf24" },
  { label: "Cleared / Safe",    hex: "#22c55e" },
];

const HEX_NOTES_KEY = "ftj:hexnotes";

function hexLoadNotes() {
  try { return JSON.parse(localStorage.getItem(HEX_NOTES_KEY) || "{}"); }
  catch { return {}; }
}
function hexSaveNotes(n) { localStorage.setItem(HEX_NOTES_KEY, JSON.stringify(n)); }

let hexNotes = hexLoadNotes();
let hexCanvas, hexCtx;
let ctxMenu, ctxMenuKey;
let noteInput, noteInputKey;
let activeHexKey = (() => { try { return JSON.parse(localStorage.getItem('ftj:activehex') || 'null'); } catch { localStorage.removeItem('ftj:activehex'); return null; } })();

function hexLabel(key) {
  if (!key) return null;
  const [col, row] = key.split(",").map(Number);
  return "Sector " + String(col + 1).padStart(2, "0") + String(row + 1).padStart(2, "0");
}

function setActiveHex(key) {
  activeHexKey = key;
  if (key) localStorage.setItem('ftj:activehex', JSON.stringify(key)); else localStorage.removeItem('ftj:activehex');
  const lbl = document.getElementById("hex-active-label");
  if (lbl) lbl.textContent = key ? hexLabel(key) : "";
  const cur = document.getElementById("current-hex-label");
  if (cur) cur.textContent = key ? hexLabel(key) : "—";
}

const HEX_REGION_TINT = {
  deep:     null,
  nebula:   "rgba(168,85,247,0.07)",
  asteroid: "rgba(180,120,40,0.10)",
};
let hexRegion = "deep";

function hexSetRegion(val) {
  hexRegion = val;
  hexRender();
}

function hexCenter(col, row) {
  const x = HEX_PAD + HEX_R + col * (HEX_W * 0.75);
  const y = HEX_PAD + HEX_H / 2 + row * HEX_H + (col % 2 === 1 ? HEX_H / 2 : 0);
  return [x, y];
}

function drawHexPath(ctx, cx, cy) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i);
    ctx.lineTo(cx + HEX_R * Math.cos(angle), cy + HEX_R * Math.sin(angle));
  }
  ctx.closePath();
}

function hexAt(mx, my) {
  let best = null, bestDist = Infinity;
  for (let col = 0; col < HEX_COLS; col++) {
    for (let row = 0; row < HEX_ROWS; row++) {
      const [cx, cy] = hexCenter(col, row);
      const d = Math.hypot(mx - cx, my - cy);
      if (d < bestDist) { bestDist = d; best = [col, row]; }
    }
  }
  return bestDist <= HEX_R ? best : null;
}

function hexRender() {
  if (!hexCtx) return;
  const cw = HEX_PAD + HEX_COLS * (HEX_W * 0.75) + HEX_W * 0.25 + HEX_PAD;
  const ch = HEX_PAD + HEX_ROWS * HEX_H + HEX_H * 0.5 + HEX_PAD;
  hexCtx.clearRect(0, 0, cw, ch);

  if (HEX_REGION_TINT[hexRegion]) {
    hexCtx.fillStyle = HEX_REGION_TINT[hexRegion];
    hexCtx.fillRect(0, 0, cw, ch);
  }

  for (let col = 0; col < HEX_COLS; col++) {
    for (let row = 0; row < HEX_ROWS; row++) {
      const [cx, cy] = hexCenter(col, row);
      const data = hexNotes[`${col},${row}`];
      drawHexPath(hexCtx, cx, cy);
      hexCtx.fillStyle = data?.color ? data.color + "44" : "#dde8f0";
      hexCtx.fill();
      hexCtx.strokeStyle = "#7f9ab5";
      hexCtx.lineWidth = 1.5;
      hexCtx.stroke();

      const label = String(col + 1).padStart(2, "0") + String(row + 1).padStart(2, "0");
      hexCtx.fillStyle = "#2e4057";
      hexCtx.font = "7px 'Courier New', monospace";
      hexCtx.textAlign = "center";
      hexCtx.fillText(label, cx, cy - HEX_R * 0.45);

      if (data?.note) {
        hexCtx.fillStyle = "#1a4a7a";
        hexCtx.font = "bold 8px 'Courier New', monospace";
        hexCtx.fillText(data.note.slice(0, 8), cx, cy + HEX_R * 0.3);
      }
      if (data?.color) {
        hexCtx.beginPath();
        hexCtx.arc(cx, cy - HEX_R * 0.1, 4, 0, Math.PI * 2);
        hexCtx.fillStyle = data.color;
        hexCtx.fill();
      }
    }
  }
}

function hexGetCanvasPos(e) {
  const rect = hexCanvas.getBoundingClientRect();
  const sx = hexCanvas.width / rect.width;
  const sy = hexCanvas.height / rect.height;
  return [(e.clientX - rect.left) * sx, (e.clientY - rect.top) * sy];
}

function hexUpdateNote(key, patch) {
  if (!hexNotes[key]) hexNotes[key] = {};
  if (patch.note || patch.color) {
    if (!hexNotes[key].events) hexNotes[key].events = [];
    const entry = patch.note || hexNotes[key].note || "Marked";
    hexNotes[key].events.push({ ts: new Date().toLocaleTimeString(), text: entry });
  }
  hexNotes[key] = { ...hexNotes[key], ...patch };
  if (!hexNotes[key].note && !hexNotes[key].color) delete hexNotes[key];
  hexSaveNotes(hexNotes);
  hexRender();
}

function hexClear(key) {
  delete hexNotes[key];
  hexSaveNotes(hexNotes);
  hexRender();
}

function showCtxMenu(x, y, key) {
  ctxMenuKey = key;
  ctxMenu.style.left = x + "px";
  ctxMenu.style.top  = y + "px";
  ctxMenu.style.display = "block";
}

function hideCtxMenu() { ctxMenu.style.display = "none"; }

function openNoteInput(key) {
  const [col, row] = key.split(",").map(Number);
  const rect = hexCanvas.getBoundingClientRect();
  const sx = hexCanvas.width / rect.width;
  const sy = hexCanvas.height / rect.height;
  const [cx, cy] = hexCenter(col, row);
  noteInputKey = key;
  noteInput.value = hexNotes[key]?.note || "";
  noteInput.style.left = (rect.left + cx / sx - 45) + "px";
  noteInput.style.top  = (rect.top  + cy / sy - 10) + "px";
  noteInput.style.display = "block";
  noteInput.focus();
  hideCtxMenu();
}

function commitNoteInput() {
  if (noteInputKey) {
    const v = noteInput.value.trim().slice(0, 10);
    if (v) hexUpdateNote(noteInputKey, { note: v });
    else {
      const d = { ...hexNotes[noteInputKey] };
      delete d.note;
      if (d.color) hexNotes[noteInputKey] = d;
      else delete hexNotes[noteInputKey];
      hexSaveNotes(hexNotes);
      hexRender();
    }
    noteInputKey = null;
  }
  noteInput.style.display = "none";
}

function reactionHTML() {
  const roll = d66();
  const row  = lookupD66(FTJ_REACTION, roll);
  if (!row) return "";
  logEvent(`Reaction [${roll}] → ${row[2]}: ${row[3]}`);
  return `<div class="result-card" style="margin-top:4px"><span class="roll-badge">${roll}</span><strong>${row[2]}</strong><br><span class="sub">${row[3]}</span></div>`;
}

function rollSectorDiscover(hexKey) {
  const roll = d66();
  const row  = lookupD66(FTJ_SECTOR_DISCOVER, roll);
  const el   = document.getElementById("hex-discover-result");
  if (!row) return;

  const resolvedKey = hexKey || activeHexKey;
  const tag = resolvedKey ? hexLabel(resolvedKey) + " " : "";

  if (resolvedKey && typeof hexUpdateNote === "function") {
    const color = roll >= 55 ? "#fbbf24"
      : roll >= 45 ? "#ef4444"
      : roll >= 35 ? "#f97316"
      : roll >= 25 ? "#a855f7"
      : "#22c55e";
    hexUpdateNote(resolvedKey, { color, note: row[2].slice(0, 10) });
  }

  let html = `<span class="roll-badge">${roll}</span><strong>${row[2]}</strong><br><span class="sub">${row[3]}</span>`;

  // Empty Space (11–24)
  if (roll >= 11 && roll <= 24) {
    logEvent(`${tag}Sector Scan [${roll}] → Empty Space: ${row[3]}`);
    html += `<div style="margin-top:6px">${threadBtn("Empty Space", row[3], resolvedKey)}</div>`;
  }

  // Signal / Contact (25–34)
  if (roll >= 25 && roll <= 34) {
    const typeRoll  = d6();
    const urgRoll   = d6();
    const sigType   = FTJ_SIGNAL_TYPE[typeRoll - 1];
    const urgency   = FTJ_SIGNAL_URGENCY[urgRoll - 1];
    logEvent(`${tag}Sector Scan [${roll}] → Signal: ${sigType.what} — ${urgency}`);
    html += `<div class="result-card" style="margin-top:6px">
      <div class="label">Signal Type <span class="roll-badge">d6=${typeRoll}</span></div>
      <div class="value">${sigType.what}</div>
      <div class="sub">${sigType.detail}</div>
      <div class="label" style="margin-top:4px">Urgency <span class="roll-badge">d6=${urgRoll}</span></div>
      <div class="sub">${urgency}</div>
      <div style="margin-top:6px">${threadBtn(sigType.what, sigType.detail + " — " + urgency, resolvedKey)}</div>
    </div>`;
  }

  // Hazard (35–44)
  if (roll >= 35 && roll <= 44) {
    const hazRoll  = d6();
    const sevRoll  = d6();
    const hazType  = FTJ_HAZARD_TYPE[hazRoll - 1];
    const severity = sevRoll <= 2 ? "Avoidable — costs 1 extra fuel to navigate around"
      : sevRoll <= 4 ? "Threatening — piloting check or take hull stress"
      : sevRoll === 5 ? "Severe — hull stress guaranteed, may lose cargo"
      : "Critical — immediate danger, all hands on deck";
    logEvent(`${tag}Sector Scan [${roll}] → Hazard (d6=${hazRoll}): ${hazType} — ${severity}`);
    html += `<div class="result-card" style="margin-top:6px">
      <div class="label">Hazard Type <span class="roll-badge">d6=${hazRoll}</span></div>
      <div class="value">${hazType}</div>
      <div class="label" style="margin-top:4px">Severity <span class="roll-badge">d6=${sevRoll}</span></div>
      <div class="sub">${severity}</div>
      <div style="margin-top:6px">${threadBtn("Hazard: " + hazType.split(" — ")[0], severity, resolvedKey)}</div>
    </div>`;
  }

  // Encounter (45–54)
  if (roll >= 45 && roll <= 54) {
    const vesRoll  = d6();
    const motRoll  = d6();
    const vessel   = FTJ_VESSEL_TYPE[vesRoll - 1];
    const motive   = FTJ_VESSEL_MOTIVE[motRoll - 1];
    logEvent(`${tag}Sector Scan [${roll}] → Encounter: ${vessel.type} — ${motive}`);
    html += `<div class="result-card" style="margin-top:6px">
      <div class="label">Vessel <span class="roll-badge">d6=${vesRoll}</span></div>
      <div class="value">${vessel.type}</div>
      <div class="sub">${vessel.detail}</div>
    </div>
    <div class="result-card" style="margin-top:4px">
      <div class="label">Motive <span class="roll-badge">d6=${motRoll}</span></div>
      <div class="sub">${motive}</div>
    </div>
    <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">
      <button class="btn btn-sm" onclick="this.outerHTML=reactionHTML()">Roll Reaction</button>
      ${threadBtn(vessel.type, vessel.detail + " — " + motive, resolvedKey)}
    </div>`;
  }

  // Discovery (55+)
  if (roll >= 55) {
    const discRoll = d6();
    const disc     = FTJ_DISCOVERY_TYPE[discRoll - 1];
    logEvent(`${tag}Sector Scan [${roll}] → Discovery (d6=${discRoll}): ${disc.type}`);
    html += `<div class="result-card" style="margin-top:6px">
      <div class="label">Discovery Type <span class="roll-badge">d6=${discRoll}</span></div>
      <div class="value">${disc.type}</div>
      <div class="sub">${disc.detail}</div>
      <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn btn-sm btn-primary" onclick="generateAndShowDerelict('${disc.type}')">Generate ${disc.type}</button>
        ${threadBtn(disc.type + " discovered", disc.detail, resolvedKey)}
      </div>
    </div>`;
  }

  if (el) { el.innerHTML = html; el.style.display = "block"; }
}

function initHexMap() {
  hexCanvas = document.getElementById("hex-canvas");
  if (!hexCanvas) return;

  const cw = HEX_PAD + HEX_COLS * (HEX_W * 0.75) + HEX_W * 0.25 + HEX_PAD;
  const ch = HEX_PAD + HEX_ROWS * HEX_H + HEX_H * 0.5 + HEX_PAD;
  hexCanvas.width  = cw;
  hexCanvas.height = ch;
  hexCtx = hexCanvas.getContext("2d");

  ctxMenu   = document.getElementById("ctx-menu");
  noteInput = document.getElementById("hex-note-input");

  hexCanvas.addEventListener("contextmenu", e => {
    e.preventDefault();
    const [mx, my] = hexGetCanvasPos(e);
    const hit = hexAt(mx, my);
    if (!hit) return;
    const key = `${hit[0]},${hit[1]}`;
    setActiveHex(key);
    showCtxMenu(e.clientX, e.clientY, key);
  });

  hexCanvas.addEventListener("click", e => {
    hideCtxMenu();
    const [mx, my] = hexGetCanvasPos(e);
    const hit = hexAt(mx, my);
    if (!hit) return;
    const key  = `${hit[0]},${hit[1]}`;
    const data = hexNotes[key];
    const journal  = document.getElementById("hex-journal");
    const title    = document.getElementById("hex-journal-title");
    const entries  = document.getElementById("hex-journal-entries");
    if (!journal || !data?.events?.length) { if (journal) journal.style.display = "none"; return; }
    const label = String(hit[0] + 1).padStart(2, "0") + String(hit[1] + 1).padStart(2, "0");
    title.textContent = `Sector ${label} — ${data.note || "Log"}`;
    entries.innerHTML = [...data.events].reverse().map(ev =>
      `<div class="log-entry"><span class="log-time">${ev.ts}</span><span class="log-text">${ev.text}</span></div>`
    ).join("");
    journal.style.display = "block";
  });

  document.addEventListener("click", e => {
    if (!ctxMenu.contains(e.target)) hideCtxMenu();
  });

  const colorList = document.getElementById("ctx-colors");
  HEX_COLORS.forEach(({ label, hex }) => {
    const btn = document.createElement("button");
    btn.innerHTML = `<span style="width:10px;height:10px;border-radius:50%;background:${hex};display:inline-block"></span> ${label}`;
    btn.addEventListener("click", () => { hexUpdateNote(ctxMenuKey, { color: hex }); hideCtxMenu(); });
    colorList.appendChild(btn);
  });

  document.getElementById("ctx-note").addEventListener("click", () => openNoteInput(ctxMenuKey));
  document.getElementById("ctx-clear").addEventListener("click", () => { hexClear(ctxMenuKey); hideCtxMenu(); });
  document.getElementById("ctx-roll-discover").addEventListener("click", () => {
    const key = ctxMenuKey;
    setActiveHex(key);
    hideCtxMenu();
    rollSectorDiscover(key);
  });

  noteInput.addEventListener("blur", commitNoteInput);
  noteInput.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === "Escape") noteInput.blur(); });

  document.getElementById("btn-hex-clear-all")?.addEventListener("click", () => {
    if (confirm("Clear all sector notes?")) { hexNotes = {}; hexSaveNotes(hexNotes); hexRender(); }
  });

  document.getElementById("btn-hex-roll-d66")?.addEventListener("click", () => {
    const a = Math.ceil(Math.random() * 6);
    const b = Math.ceil(Math.random() * 6);
    document.getElementById("hex-roll-result").textContent = `${a}${b}`;
  });

  document.getElementById("btn-hex-discover")?.addEventListener("click", () => rollSectorDiscover());

  const legend = document.getElementById("hex-legend");
  if (legend) {
    HEX_COLORS.forEach(({ label, hex }) => {
      const item = document.createElement("div");
      item.className = "hex-legend-item";
      item.innerHTML = `<div class="hex-dot" style="background:${hex}"></div><span>${label}</span>`;
      legend.appendChild(item);
    });
  }

  hexRender();
}

document.addEventListener("DOMContentLoaded", initHexMap);

document.getElementById("btn-reset-all")?.addEventListener("click", () => {
  if (!confirm("Reset everything? All progress, maps, logs, crew and threads will be deleted.")) return;
  ["ftj:qd","ftj:supply","ftj:hexnotes","ftj:log","ftj:threads",
   "ftj:ship","ftj:crew","ftj:cargo","ftj:derelicts","ftj:activehex"].forEach(k => localStorage.removeItem(k));
  location.reload();
});

// ── Thread Tracker ───────────────────────────────────────────────────────────
const THREAD_KEY = "ftj:threads";
const THREAD_STATUSES = ["active", "escalating", "crisis", "resolved"];
let threads = [];
try { threads = JSON.parse(localStorage.getItem(THREAD_KEY)) || []; } catch { threads = []; }

function threadSave() { localStorage.setItem(THREAD_KEY, JSON.stringify(threads)); }

function threadBtn(name, desc, hexKey) {
  const n = (name || "").replace(/'/g, "\\'");
  const d = (desc || "").replace(/'/g, "\\'");
  const h = (hexKey || "").replace(/'/g, "\\'");
  return `<button class="btn btn-sm btn-thread" onclick="openThreadForm('${n}','${d}','${h}')">+ Thread</button>`;
}

function openThreadForm(name, desc, hexKey) {
  const el = document.getElementById("thread-quick-form");
  if (!el) return;
  document.getElementById("thread-form-name").value  = name || "";
  document.getElementById("thread-form-desc").value  = desc || "";
  el.dataset.hexKey = hexKey || "";
  el.style.display = "block";
  document.getElementById("thread-form-name").focus();
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function threadAdd(name, desc, status, derelictId, hexKey) {
  threads.unshift({ id: Date.now(), name, desc, status: status || "active", notes: "", derelictId: derelictId || null, hexKey: hexKey || null });
  threadSave();
  renderThreads();
  const tag = activeHexKey ? hexLabel(activeHexKey) + " " : "";
  logEvent(`${tag}Thread added: ${name}`);
}

function threadSetStatus(id, status) {
  const t = threads.find(t => t.id === id);
  if (t) { t.status = status; threadSave(); renderThreads(); }
}

function threadSetNotes(id, notes) {
  const t = threads.find(t => t.id === id);
  if (t) { t.notes = notes; threadSave(); }
}

function threadRemove(id) {
  threads = threads.filter(t => t.id !== id);
  threadSave();
  renderThreads();
}

function renderThreads() {
  const el = document.getElementById("ftj-thread-list");
  if (!el) return;
  const active   = threads.filter(t => t.status !== "resolved");
  const resolved = threads.filter(t => t.status === "resolved");

  if (!threads.length) {
    el.innerHTML = `<div class="log-empty">No threads yet. Use + Thread buttons after a roll.</div>`;
    return;
  }

  const cardHTML = t => {
    const faded = t.status === "resolved" ? "thread-faded" : "";
    const badgeClass = `thread-${t.status}`;
    const statusOpts = THREAD_STATUSES.map(s =>
      `<option value="${s}" ${s === t.status ? "selected" : ""}>${s.charAt(0).toUpperCase() + s.slice(1)}</option>`
    ).join("");
    return `<div class="thread-card ${faded}">
      <div class="thread-header">
        <span class="thread-name">${t.name}</span>
        <span class="thread-badge ${badgeClass}">${t.status}</span>
      </div>
      ${t.desc ? `<div class="thread-desc">${t.desc}</div>` : ""}
      ${t.hexKey ? `<div class="thread-desc" style="font-size:0.68rem;opacity:0.7">📍 Hex ${t.hexKey.split(',').map((n,i)=>String(+n+1).padStart(2,'0')).join('')}</div>` : ""}
      <div class="thread-actions">
        <select class="cs-input" style="font-size:0.68rem;padding:2px 4px;width:auto" onchange="threadSetStatus(${t.id},this.value)">${statusOpts}</select>
        ${t.derelictId ? `<button class="btn btn-sm" onclick="derelictView(${t.derelictId})">View Derelict</button>` : ""}
        <button class="btn btn-sm thread-delete" onclick="threadRemove(${t.id})">✕</button>
      </div>
      <textarea class="thread-notes" rows="2" placeholder="Notes…" onchange="threadSetNotes(${t.id},this.value)">${t.notes || ""}</textarea>
    </div>`;
  };

  let html = active.map(cardHTML).join("");
  if (resolved.length) {
    html += `<div class="thread-resolved-group"><hr class="divider"><div class="text-muted" style="font-size:0.65rem;margin-bottom:6px">RESOLVED</div>${resolved.map(cardHTML).join("")}</div>`;
  }
  el.innerHTML = html;
}

document.addEventListener("DOMContentLoaded", () => {
  renderThreads();

  document.getElementById("btn-thread-add")?.addEventListener("click", () => {
    const name = document.getElementById("thread-name-input")?.value.trim();
    if (!name) return;
    threadAdd(name, "", "active");
    document.getElementById("thread-name-input").value = "";
  });

  document.getElementById("btn-thread-form-add")?.addEventListener("click", () => {
    const name = document.getElementById("thread-form-name")?.value.trim();
    const desc = document.getElementById("thread-form-desc")?.value.trim();
    if (!name) return;
    const form = document.getElementById("thread-quick-form");
    const derelictId = form.dataset.derelictId ? Number(form.dataset.derelictId) : null;
    const hexKey = form.dataset.hexKey || null;
    threadAdd(name, desc, "active", derelictId, hexKey);
    form.dataset.derelictId = "";
    form.dataset.hexKey = "";
    form.style.display = "none";
  });

  document.getElementById("btn-thread-form-cancel")?.addEventListener("click", () => {
    document.getElementById("thread-quick-form").style.display = "none";
  });

  document.getElementById("btn-thread-clear-resolved")?.addEventListener("click", () => {
    threads = threads.filter(t => t.status !== "resolved");
    threadSave();
    renderThreads();
  });
});

// ── Derelict Store ─────────────────────────────────────────────────────────────────
const DERELICT_STORE_KEY = "ftj:derelicts";
let savedDerelicts = [];
try { savedDerelicts = JSON.parse(localStorage.getItem(DERELICT_STORE_KEY)) || []; } catch { savedDerelicts = []; }

function derelictStoreSave() { localStorage.setItem(DERELICT_STORE_KEY, JSON.stringify(savedDerelicts)); }

function derelictSaveRecord(data) {
  const record = {
    id:     Date.now(),
    ts:     new Date().toLocaleString(),
    sector: activeHexKey ? hexLabel(activeHexKey) : null,
    data
  };
  savedDerelicts.unshift(record);
  if (savedDerelicts.length > 50) savedDerelicts.length = 50;
  derelictStoreSave();
  renderDerelictList();
  return record.id;
}

function derelictDelete(id) {
  savedDerelicts = savedDerelicts.filter(r => r.id !== id);
  derelictStoreSave();
  renderDerelictList();
}

function derelictView(id) {
  const record = savedDerelicts.find(r => r.id === id);
  if (!record) return;
  renderDerelictFull(record.data, false); // false = don't re-save
  document.querySelectorAll(".top-nav-btn").forEach(b => b.classList.toggle("active", b.dataset.page === "page-other"));
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === "page-other"));
}

function renderDerelictList() {
  const el = document.getElementById("derelict-saved-list");
  if (!el) return;
  if (!savedDerelicts.length) {
    el.innerHTML = `<div class="log-empty">No saved derelicts yet.</div>`;
    return;
  }
  el.innerHTML = savedDerelicts.map(r => {
    const sectorTag = r.sector ? `<span class="roll-badge" style="background:var(--gold);color:var(--ink);margin-right:4px">${r.sector}</span>` : "";
    return `<div class="thread-card" style="margin-bottom:6px">
      <div class="thread-header">
        <span class="thread-name">${sectorTag}${r.data.type}</span>
        <span style="font-size:0.65rem;color:var(--muted)">${r.ts}</span>
      </div>
      <div class="thread-desc">${r.data.condition}</div>
      <div class="thread-actions">
        <button class="btn btn-sm" onclick="derelictView(${r.id})">View</button>
        <button class="btn btn-sm thread-delete" onclick="derelictDelete(${r.id})">✕</button>
      </div>
    </div>`;
  }).join("");
}

// ── Derelict Generator ─────────────────────────────────────────────────────────────────

const DERELICT_CAUSE = [
  "Drive failure — crew abandoned ship mid-transit",
  "Plague or biological agent — quarantine beacons disabled",
  "Pirate attack — stripped of valuables, crew fate unknown",
  "Mutiny — internal conflict, some crew may remain",
  "Experimental drive overload — reality distortion reported",
  "Corporate cover-up — deliberately scuttled to hide evidence",
];

const DERELICT_CONDITION = [
  "Intact — structurally sound, power offline",
  "Damaged — hull breaches in outer sections, core accessible",
  "Gutted — interior stripped, only framework remains",
  "Drifting debris — barely holding together, EVA required",
  "Partially crushed — collision or gravity damage",
  "Eerily pristine — no visible damage, crew simply gone",
];

const DERELICT_SECTIONS = [
  { name: "Bridge / Command",    detail: "Navigation console, captain's log, comms array" },
  { name: "Engineering",         detail: "Drive core, fuel lines, repair tools" },
  { name: "Crew Quarters",       detail: "Bunks, personal effects, possible survivors" },
  { name: "Cargo Hold",          detail: "Freight containers, manifest terminal" },
  { name: "Med Bay",             detail: "Supplies, cryo pods, medical records" },
  { name: "Armory",              detail: "Weapons locker, security station, sealed vault" },
  { name: "Airlock / Docking",   detail: "EVA suits, docking clamps, external access" },
  { name: "Server Room",         detail: "Ship AI core, encrypted logs, black box" },
];

const DERELICT_HAZARD = [
  "Vacuum breach — section depressurised",
  "Hostile survivor — armed and paranoid",
  "Automated defense still active",
  "Structural collapse imminent",
  "Biological contamination — suits required",
  "Trapped crew member — needs rescue",
  "Booby trap left by previous scavengers",
  "Power surge — live conduits exposed",
];

const DERELICT_LOOT = [
  { item: "Fuel cells",           value: "d6 × 50 credits" },
  { item: "Medical supplies",     value: "d6 rations restored" },
  { item: "Weapons cache",        value: "d6 × 100 credits" },
  { item: "Encrypted data core",  value: "quest item — unknown value" },
  { item: "Spare parts",          value: "hull stress −1" },
  { item: "Luxury cargo",         value: "d6 × 200 credits" },
  { item: "Nothing of value",     value: "the trip was a wash" },
  { item: "Alien relic",          value: "priceless or dangerous — GM decides" },
];

const DERELICT_CREW_FATE = [
  "All dead — cause unclear",
  "Escaped in pods — pods still docked, empty",
  "One survivor — catatonic, needs medical attention",
  "Crew turned hostile — driven mad by isolation",
  "No trace — vanished without a distress call",
  "Cryo pods intact — crew in stasis, unaware of time passed",
];

const DERELICT_ARMOR   = ["Light EVA Suit","Combat Vest","Reinforced Plate","Hazmat Suit","Powered Exoframe","Ballistic Jacket"];
const DERELICT_WEAPONS = ["Sidearm","Combat Rifle","Shotgun","Stun Baton","Plasma Cutter","Flechette Pistol"];

const DERELICT_LOOT_GENERIC = [
  { item: "Fuel cells",          value: "d6 × 50 credits" },
  { item: "Encrypted data core", value: "quest item — unknown value" },
  { item: "Spare parts",         value: "hull stress −1" },
  { item: "Luxury cargo",        value: "d6 × 200 credits" },
  { item: "Nothing of value",    value: "the trip was a wash" },
  { item: "Alien relic",         value: "priceless or dangerous — GM decides" },
];

function sectionLoot(name) {
  const roll = Math.random();
  if (name === "Med Bay")           return roll > 0.5 ? { item: "Medical supplies",      value: "d6 rations restored" } : null;
  if (name === "Airlock / Docking") return roll > 0.5 ? { item: "EVA Suit",               value: "vacuum protection" } : null;
  if (name === "Armory")            return roll > 0.5 ? { item: pick(DERELICT_ARMOR) + " + " + pick(DERELICT_WEAPONS), value: "d6×100 credits or keep" } : null;
  if (name === "Server Room")       return roll > 0.5 ? { item: "Ship AI Core",            value: "salvageable — d6×500 credits or install" } : null;
  if (name === "Engineering")       return roll > 0.5 ? { item: "Drive Core components",   value: "hull stress −2 or d6×150 credits" } : null;
  if (name === "Crew Quarters")     return roll > 0.75 ? { item: "Possible survivor",      value: "roll reaction — may need rescue or be hostile" } : null;
  return roll > 0.5 ? pick(DERELICT_LOOT_GENERIC) : null;
}

function generateDerelict(type) {
  const cause     = pick(DERELICT_CAUSE);
  const condition = pick(DERELICT_CONDITION);
  const crewFate  = pick(DERELICT_CREW_FATE);
  const sectionCount = 3 + d6();
  const shuffled  = [...DERELICT_SECTIONS].sort(() => Math.random() - 0.5);
  const sections  = shuffled.slice(0, sectionCount).map(s => ({
    ...s,
    hazard: Math.random() > 0.45 ? pick(DERELICT_HAZARD) : null,
    loot:   sectionLoot(s.name),
  }));
  return { type, cause, condition, crewFate, sections };
}

function renderDerelictFull(data, save = true) {
  const el = document.getElementById("derelict-output");
  if (!el) return;

  const tag = activeHexKey ? hexLabel(activeHexKey) + " " : "";

  let savedId = null;
  if (save) {
    savedId = derelictSaveRecord(data);
    logEvent(`${tag}Derelict generated: ${data.type} — ${data.condition.split(" — ")[0]}`);
  }

  const sectionsHtml = data.sections.map((s, i) => `
    <div class="result-card" style="margin-top:6px">
      <div class="label">Section ${i + 1}</div>
      <div class="value">${s.name}</div>
      <div class="sub">${s.detail}</div>
      ${s.hazard ? `<div style="margin-top:4px"><span class="roll-badge" style="background:var(--red)">Hazard</span> <span class="sub">${s.hazard}</span></div>` : ""}
      ${s.loot   ? `<div style="margin-top:4px;display:flex;align-items:center;gap:6px"><span class="roll-badge" style="background:var(--gold);color:var(--ink)">Loot</span> <strong>${s.loot.item}</strong> <span class="sub">— ${s.loot.value}</span><button class="btn btn-sm" style="padding:1px 6px" onclick="cargoAddItem('${s.loot.item.replace(/'/g,"\\'")}')" title="Add to cargo">+</button></div>` : ""}
    </div>`).join("");

  const threadBtnHtml = savedId
    ? `<button class="btn btn-sm btn-thread" onclick="openThreadFormDerelict('${data.type.replace(/'/g,"&apos;")}','${data.condition.split(" \u2014 ")[0].replace(/'/g,"&apos;")}',${savedId})">+ Thread</button>`
    : threadBtn(data.type, data.condition);

  el.innerHTML = `
    <div class="result-card event-card" style="border-left-color:var(--gold)">
      <div class="label">Type</div>
      <div class="value">${data.type}</div>
    </div>
    <div class="result-card" style="margin-top:6px">
      <div class="label">Condition</div>
      <div class="value">${data.condition}</div>
    </div>
    <div class="result-card" style="margin-top:6px">
      <div class="label">Cause of Abandonment</div>
      <div class="sub">${data.cause}</div>
    </div>
    <div class="result-card" style="margin-top:6px">
      <div class="label">Crew Fate</div>
      <div class="sub">${data.crewFate}</div>
    </div>
    <div style="margin-top:8px">${threadBtnHtml}</div>
    <hr class="divider">
    <div class="label" style="margin-bottom:2px">Sections (${data.sections.length})</div>
    ${sectionsHtml}`;
}

function renderDerelict(data) { renderDerelictFull(data, true); }

function openThreadFormDerelict(name, condition, derelictId) {
  const el = document.getElementById("thread-quick-form");
  if (!el) return;
  document.getElementById("thread-form-name").value = name || "";
  document.getElementById("thread-form-desc").value = condition || "";
  // store derelict id on the form so threadAdd can pick it up
  el.dataset.derelictId = derelictId || "";
  el.style.display = "block";
  document.getElementById("thread-form-name").focus();
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  // navigate to log page so form is visible
  document.querySelectorAll(".top-nav-btn").forEach(b => b.classList.toggle("active", b.dataset.page === "page-log"));
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === "page-log"));
}

function generateAndShowDerelict(type) {
  const resolvedType = type || document.getElementById("derelict-type-select")?.value || "Derelict Ship";
  renderDerelict(generateDerelict(resolvedType));
  // Switch to Other tab
  document.querySelectorAll(".top-nav-btn").forEach(b => b.classList.toggle("active", b.dataset.page === "page-other"));
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === "page-other"));
  if (type) document.getElementById("derelict-type-select").value = type;
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("btn-gen-derelict")?.addEventListener("click", () => generateAndShowDerelict());
  renderDerelictList();
});

// ── Ship & Crew ─────────────────────────────────────────────────────────────────
const SHIP_KEY  = "ftj:ship";
const CREW_KEY  = "ftj:crew";
const CARGO_KEY = "ftj:cargo";

const CREW_ROLES = ["Captain", "Pilot", "Engineer", "Medic", "Gunner", "Trader"];
// Which watch action each role's skill applies to
const ROLE_ACTION = { Captain: "travel", Pilot: "travel", Engineer: "repair", Medic: "rest", Gunner: "explore", Trader: "trade" };

let shipState = { name: "", hull: 10, hullMax: 10, drive: 3, weapons: 1, cargo: 20 };
let crewRoster = [];   // [{ id, name, role, skill }]
let cargoManifest = []; // [{ id, item, qty, buyPrice, sellPrice }]

try { shipState    = { ...shipState,    ...JSON.parse(localStorage.getItem(SHIP_KEY))  }; } catch {}
try { crewRoster   = JSON.parse(localStorage.getItem(CREW_KEY))  || []; } catch {}
try { cargoManifest= JSON.parse(localStorage.getItem(CARGO_KEY)) || []; } catch {}

function shipSave()  { localStorage.setItem(SHIP_KEY,  JSON.stringify(shipState)); }
function crewSave()  { localStorage.setItem(CREW_KEY,  JSON.stringify(crewRoster)); }
function crewSaveJSON() {
  const captain = crewRoster.find(c => c.captain);
  const warn = document.getElementById("crew-save-warn");
  if (!captain) {
    if (warn) warn.style.display = "inline";
    return;
  }
  if (warn) warn.style.display = "none";
  const filename = captain.name.trim().replace(/[^a-z0-9_\-]/gi, "_") + ".json";
  const blob = new Blob([JSON.stringify(crewRoster, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function crewLoadJSON(file) {
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const data = JSON.parse(ev.target.result);
      crewRoster = Array.isArray(data) ? data : [];
      crewSave();
      crewRender();
    } catch { alert("Invalid crew file."); }
  };
  reader.readAsText(file);
}

function cargoSave() { localStorage.setItem(CARGO_KEY, JSON.stringify(cargoManifest)); }

// ── Ship render
function shipRender() {
  const fields = ["name", "hull", "hullMax", "drive", "weapons", "cargo"];
  fields.forEach(f => {
    const el = document.getElementById(`ship-${f}`);
    if (el) el.value = shipState[f] ?? "";
  });
  const warn = document.getElementById("ship-hull-warn");
  if (warn) warn.textContent = shipState.hull <= 3 ? "⚠ Hull critical!" : "";
}

function shipSet(field, val) {
  shipState[field] = isNaN(val) ? val : Number(val);
  shipSave();
  shipRender();
}

function shipAdjust(field, delta) {
  shipState[field] = Math.max(0, (shipState[field] || 0) + delta);
  shipSave();
  shipRender();
}

// ── Crew render
function crewRender() {
  const el = document.getElementById("crew-list");
  if (!el) return;
  if (!crewRoster.length) {
    el.innerHTML = `<div class="log-empty">No crew. Add crew members below.</div>`;
    return;
  }
  const cards = crewRoster.map(c => {
    const roleOpts = CREW_ROLES.map(r =>
      `<option value="${r}" ${r === c.role ? "selected" : ""}>${r}</option>`
    ).join("");
    const captainStyle = c.captain ? "background:var(--gold);color:var(--ink);border-color:var(--gold)" : "";
    return `<div class="crew-card" style="${c.captain ? 'border-color:var(--gold)' : ''}">
      <div class="crew-card-header">
        <input class="cs-input crew-name-input" value="${c.name}" placeholder="Name" onchange="crewSetField(${c.id},'name',this.value)" style="flex:1;font-weight:bold">
        <button class="btn btn-sm" title="Set as Captain" style="${captainStyle}" onclick="crewSetCaptain(${c.id})">⭐</button>
        <button class="btn btn-sm" style="color:var(--red);border-color:var(--red)" onclick="crewRemove(${c.id})">✕</button>
      </div>
      <div class="crew-card-row">
        <label class="cs-label" style="flex:1">Role
          <select class="cs-input" onchange="crewSetField(${c.id},'role',this.value)">${roleOpts}</select>
        </label>
        <label class="cs-label" style="width:52px">Skill
          <input class="cs-input" type="number" min="1" max="6" value="${c.skill}" onchange="crewSetField(${c.id},'skill',+this.value)">
        </label>
      </div>
    </div>`;
  }).join("");
  el.innerHTML = cards;
}

function crewSetCaptain(id) {
  crewRoster.forEach(c => c.captain = (c.id === id ? !c.captain : false));
  crewSave();
  crewRender();
  document.getElementById("crew-save-warn").style.display = "none";
}


function crewAdd() {
  const name = document.getElementById("crew-add-name")?.value.trim();
  const role = document.getElementById("crew-add-role")?.value || "Pilot";
  if (!name) return;
  crewRoster.push({ id: Date.now(), name, role, skill: 3 });
  crewSave();
  crewRender();
  document.getElementById("crew-add-name").value = "";
  logEvent(`Crew added: ${name} (${role})`);
}

function crewRemove(id) {
  const c = crewRoster.find(c => c.id === id);
  crewRoster = crewRoster.filter(c => c.id !== id);
  crewSave();
  crewRender();
  if (c) logEvent(`Crew removed: ${c.name}`);
}

function crewSetField(id, field, val) {
  const c = crewRoster.find(c => c.id === id);
  if (c) { c[field] = val; crewSave(); }
}

// Returns skill value for a given action (0 if no crew assigned)
function crewSkillFor(action) {
  const role = Object.keys(ROLE_ACTION).find(r => ROLE_ACTION[r] === action);
  const c = crewRoster.find(c => c.role === role);
  return c ? Math.max(1, Math.min(6, c.skill || 3)) : 0;
}

// ── Cargo render
function cargoRender() {
  const el = document.getElementById("cargo-list");
  if (!el) return;
  if (!cargoManifest.length) {
    el.innerHTML = `<div class="log-empty">Cargo hold empty.</div>`;
    return;
  }
  let totalVal = 0;
  const rows = cargoManifest.map(c => {
    const val = c.qty * c.sellPrice;
    totalVal += val;
    return `<tr>
      <td><input class="cs-input" style="width:100%" value="${c.item}" onchange="cargoSetField(${c.id},'item',this.value)"></td>
      <td><input class="cs-input" type="number" min="0" style="width:40px" value="${c.qty}" onchange="cargoSetField(${c.id},'qty',+this.value)"></td>
      <td><input class="cs-input" type="number" min="0" style="width:50px" value="${c.buyPrice}" onchange="cargoSetField(${c.id},'buyPrice',+this.value)"></td>
      <td><input class="cs-input" type="number" min="0" style="width:50px" value="${c.sellPrice}" onchange="cargoSetField(${c.id},'sellPrice',+this.value)"></td>
      <td style="text-align:right;font-size:0.72rem">${val.toLocaleString()}</td>
      <td><button class="btn btn-sm" style="color:var(--red);border-color:var(--red)" onclick="cargoRemove(${c.id})">✕</button></td>
    </tr>`;
  }).join("");
  el.innerHTML = `<table class="terrain-table cargo-table" style="width:100%">
    <thead><tr><th style="width:auto">Item</th><th style="width:44px">Qty</th><th style="width:54px">Buy</th><th style="width:54px">Sell</th><th style="width:54px;text-align:right">Value</th><th style="width:24px"></th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td colspan="4" style="text-align:right;font-size:0.7rem;color:var(--muted)">Total sell value</td><td style="text-align:right;font-weight:bold">${totalVal.toLocaleString()}</td><td></td></tr></tfoot>
  </table>`;
}

function cargoAdd() {
  const item = document.getElementById("cargo-add-item")?.value.trim();
  if (!item) return;
  cargoManifest.push({ id: Date.now(), item, qty: 1, buyPrice: 0, sellPrice: 0 });
  cargoSave();
  cargoRender();
  document.getElementById("cargo-add-item").value = "";
}

function cargoAddItem(item) {
  cargoManifest.push({ id: Date.now(), item, qty: 1, buyPrice: 0, sellPrice: 0 });
  cargoSave();
  cargoRender();
  logEvent(`Cargo: ${item} added to hold`);
}

function cargoRemove(id) {
  cargoManifest = cargoManifest.filter(c => c.id !== id);
  cargoSave();
  cargoRender();
}

function cargoSetField(id, field, val) {
  const c = cargoManifest.find(c => c.id === id);
  if (c) { c[field] = val; cargoSave(); cargoRender(); }
}

// Total sell value of all cargo
function cargoTotalValue() {
  return cargoManifest.reduce((sum, c) => sum + c.qty * c.sellPrice, 0);
}


document.addEventListener("DOMContentLoaded", () => {
  shipRender();
  crewRender();
  cargoRender();

  // Ship field listeners
  ["name", "hull", "hullMax", "drive", "weapons", "cargo"].forEach(f => {
    document.getElementById(`ship-${f}`)?.addEventListener("change", e => shipSet(f, e.target.value));
  });

  document.getElementById("btn-crew-add")?.addEventListener("click", crewAdd);
  document.getElementById("btn-crew-save")?.addEventListener("click", crewSaveJSON);
  document.getElementById("btn-crew-load")?.addEventListener("change", e => {
    if (e.target.files[0]) crewLoadJSON(e.target.files[0]);
    e.target.value = "";
  });
  document.getElementById("btn-crew-defaults")?.addEventListener("click", () => {
    const defaults = [
      { name: "Mara",  role: "Captain",  skill: 3 },
      { name: "Sable", role: "Pilot",    skill: 3 },
      { name: "Rook",  role: "Engineer", skill: 3 },
      { name: "Voss",  role: "Medic",    skill: 3 },
      { name: "Dex",   role: "Gunner",   skill: 3 },
      { name: "Orin",  role: "Trader",   skill: 3 },
    ];
    defaults.forEach(c => crewRoster.push({ id: Date.now() + Math.random(), ...c }));
    crewSave();
    crewRender();
    logEvent("Default crew added");
  });
  document.getElementById("btn-cargo-add")?.addEventListener("click", cargoAdd);
});

// ── Tables ────────────────────────────────────────────────────────────────────
const FTJ_SECTOR_DISCOVER = [
  [11, 24, "Empty Space",        "Void, debris field, or faint background radiation — nothing of note"],
  [25, 34, "Signal / Contact",   "Distress beacon, encrypted transmission, or unknown transponder"],
  [35, 44, "Hazard",             "Asteroid cluster, ion storm, gravity well, or sensor ghost"],
  [45, 54, "Encounter",          "Patrol, pirate, merchant, or refugee vessel — roll reaction"],
  [55, 66, "Discovery",          "Derelict ship, uncharted station, alien artifact, or jump point"],
];

const FTJ_SIGNAL_TYPE = [
  { what: "Distress Beacon",        detail: "Life signs detected — crew or passengers in danger" },
  { what: "Encrypted Transmission", detail: "Unknown cipher — military, corporate, or criminal origin" },
  { what: "Ghost Transponder",      detail: "ID matches a ship listed as destroyed years ago" },
  { what: "Pirate Lure",            detail: "Fake distress signal — ambush likely if you approach" },
  { what: "Nav Beacon",             detail: "Automated waypoint marker — may indicate a hidden route" },
  { what: "Alien Origin",           detail: "Non-human signal pattern — source and intent unknown" },
];

const FTJ_SIGNAL_URGENCY = [
  "Ancient — signal has been broadcasting for years, source may be long dead",
  "Old — weeks or months old, situation may have resolved",
  "Recent — days old, still active",
  "Fresh — hours old, situation is ongoing",
  "Live — real-time transmission, someone is broadcasting right now",
  "Looping — automated repeat, origin unknown, no response to hails",
];

const FTJ_HAZARD_TYPE = [
  "Debris Field — wreckage of a ship or station, navigation hazard",
  "Ion Storm — disrupts sensors and comms for 1d6 watches",
  "Gravity Anomaly — unexpected mass shadow, jump drives offline until clear",
  "Sensor Ghost — false contact, may indicate cloaked vessel or sensor malfunction",
  "Mine Cluster — old military ordnance, still active",
  "Radiation Burst — solar or pulsar origin, hull and crew exposure risk",
];

const FTJ_VESSEL_TYPE = [
  { type: "System Patrol",    detail: "Armed government or corporate enforcement vessel" },
  { type: "Pirate Raider",    detail: "Opportunistic attacker, looking for easy cargo" },
  { type: "Free Merchant",    detail: "Independent trader, may have goods or intel to sell" },
  { type: "Refugee Ship",     detail: "Overcrowded, low on fuel and rations, desperate" },
  { type: "Bounty Hunter",    detail: "Hunting a specific target — may or may not be you" },
  { type: "Military Warship", detail: "Heavy armament, demands identification and compliance" },
];

const FTJ_VESSEL_MOTIVE = [
  "Fleeing — running from something behind them",
  "Hunting — actively searching for a target",
  "Lost — navigation failure, looking for a fix",
  "Trading — seeking buyers or sellers",
  "Patrolling — routine sweep, will inspect if suspicious",
  "Stranded — drive or fuel failure, needs assistance",
];

const FTJ_DISCOVERY_TYPE = [
  { type: "Derelict Ship",      detail: "Adrift and silent — cause of abandonment unknown" },
  { type: "Uncharted Station", detail: "No registry, no beacon — someone doesn't want it found" },
  { type: "Alien Artifact",    detail: "Non-human construction, age and purpose unclear" },
  { type: "Jump Point",        detail: "Unstable or uncharted jump corridor — destination unknown" },
  { type: "Abandoned Colony",  detail: "Settlement gone dark — supplies may remain, so may dangers" },
  { type: "Black Site",        detail: "Classified installation — heavily encrypted, no markings" },
];

const FTJ_MISHAPS = [
  "Off-course — drift 1 sector in random direction",
  "Fuel leak — lose 1 extra fuel this watch",
  "Sensor glitch — flying blind next watch",
  "Micro-debris impact — hull stress +1",
  "Crew fatigue — morale check required",
  "Navigation computer error — recalculate route",
];

const FTJ_REACTION = [
  [11, 14, "Hostile",       "Opens fire or demands immediate surrender"],
  [15, 24, "Suspicious",    "Weapons hot, hailing for ID and manifest"],
  [25, 36, "Wary",          "Keeps distance, willing to talk on comms"],
  [41, 52, "Neutral",       "Ignores you unless you hail first"],
  [53, 62, "Friendly",      "Shares nav data, local intel, or trade goods"],
  [63, 66, "Helpful",       "Offers escort, docking codes, or a job"],
];
