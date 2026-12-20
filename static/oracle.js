// ── Tables ────────────────────────────────────────────────────────────────────

const ORACLE_YN = {
  unlikely: ["No, and…","No, and…","No","No","No, but…","Yes, but…"],
  neutral:  ["No, and…","No","No","Yes, but…","Yes","Yes, and…"],
  likely:   ["No, but…","Yes, but…","Yes","Yes","Yes","Yes, and…"],
};

const ORACLE_YN_COLORS = {
  "No, and…":  "var(--danger)",
  "No":        "#c0392b",
  "No, but…":  "#e67e22",
  "Yes, but…": "#f39c12",
  "Yes":       "var(--success,#22c55e)",
  "Yes, and…": "#16a34a",
};

const ORACLE_REACTION = [
  { label:"Hostile",    detail:"Draws weapon, demands you leave, may attack",       min:2  },
  { label:"Unfriendly", detail:"Suspicious, curt, wants nothing to do with you",    min:4  },
  { label:"Wary",       detail:"Cautious, asks questions, needs convincing",         min:6  },
  { label:"Neutral",    detail:"Indifferent — business only, no favours",            min:8  },
  { label:"Cautious",   detail:"Willing to talk, but keeps hand near sidearm",       min:10 },
  { label:"Friendly",   detail:"Open, helpful, may share information freely",        min:12 },
];

const ORACLE_MOTIVATIONS = [
  "Needs passage off this station — fast, no questions",
  "Hunting someone who owes them a debt",
  "Carrying contraband they claim is 'just cargo'",
  "Fleeing a faction they used to work for",
  "Looking to hire muscle for a dangerous run",
  "Wants to buy something you may have",
  "Gathering intelligence on local shipping lanes",
  "Grieving — lost crew, looking for answers",
  "Brokering a deal between two hostile parties",
  "Running a scam, sizing you up as a mark",
  "Genuinely just wants a drink and to be left alone",
  "Carrying a message they haven't read",
];

const ORACLE_ATMOSPHERES = [
  "Recycled air smells faintly of burnt insulation and old coffee",
  "The lighting flickers every few minutes — no one seems to notice",
  "A low hum from the drive core vibrates through the deck plating",
  "Comms chatter bleeds through a half-open channel somewhere",
  "The docking bay is quieter than it should be for this time of cycle",
  "Someone has scratched a warning into the bulkhead in three languages",
  "The gravity feels slightly off — objects drift a centimetre before settling",
  "A news feed plays on a cracked screen: another border dispute, another denial",
  "The smell of coolant and machine oil hangs in the corridor",
  "Two crew members stop talking the moment you walk in",
  "Emergency lighting is on in the next section — no alarm, no explanation",
  "A child's drawing is taped to a console. No children are aboard.",
  "The station clock is wrong by six hours and no one has fixed it",
  "Static bursts from the intercom at irregular intervals",
  "The cargo manifest doesn't match what's actually in the hold",
  "Someone left a meal half-eaten at the nav station",
];

const ORACLE_SCENES = [
  { type:"Expected",    detail:"Scene plays out as anticipated — no surprises",                color:"var(--text-muted,#888)" },
  { type:"Expected",    detail:"Scene plays out as anticipated — no surprises",                color:"var(--text-muted,#888)" },
  { type:"Altered",     detail:"Scene happens but with an unexpected twist or complication",   color:"#f39c12" },
  { type:"Altered",     detail:"Scene happens but a key element is missing or changed",        color:"#f39c12" },
  { type:"Interrupted", detail:"Scene is cut short — something urgent demands attention",      color:"#e67e22" },
  { type:"Interrupted", detail:"A third party arrives and changes the dynamic entirely",       color:"#e67e22" },
  { type:"Chaos",       detail:"Scene goes sideways — roll a Complication immediately",        color:"var(--danger)" },
];

const ORACLE_COMPLICATIONS = [
  "Equipment fails at the worst possible moment",
  "A faction you've crossed shows up — they remember you",
  "The contact is dead, missing, or compromised",
  "Local authorities are conducting an inspection — right now",
  "Someone on your crew has a history with someone here",
  "The cargo is not what you were told it was",
  "A distress signal locks onto your ship's transponder",
  "You're being followed — and they're not hiding it",
  "The deal was a setup — someone tipped them off",
  "A rival ship just docked and is after the same thing",
  "Power failure — station, ship, or both",
  "A passenger or crew member has gone missing",
];

const ORACLE_CHAOS_INTERRUPTS = [
  "An NPC acts against their established interest",
  "A resource runs out at the worst time",
  "A faction makes an unexpected move",
  "Something from the ship's past resurfaces",
  "A new threat enters the scene",
  "An opportunity appears — but with a catch",
];

const ORACLE_VERBS = [
  "intercept","salvage","transmit","breach","evade","dock","scan","extract","detonate","negotiate",
  "smuggle","repair","infiltrate","abandon","pursue","signal","decrypt","jettison","ambush","bribe",
  "escort","hijack","survey","disable","launch","retrieve","betray","patrol","overload","divert",
  "quarantine","deploy","expose","flee","capture","trade","jam","investigate","sabotage","warn",
  "recruit","destroy","conceal","demand","locate","transfer","threaten","observe","defect","ignite",
];

const ORACLE_NOUNS = [
  "freighter","beacon","manifest","reactor","transponder","cargo","station","crew","contract","wreck",
  "signal","vault","datacore","patrol","fugitive","weapon","fuel cell","black box","colony","broker",
  "faction","pilot","medkit","drive core","docking bay","scanner","hull","lockdown","bounty","relic",
  "smuggler","coordinates","distress call","airlock","mercenary","shipment","AI core","warlord","debris field","cache",
  "informant","jump point","quarantine zone","engineer","satellite","prisoner","nav chart","outpost","plague","deal",
  "sensor array","refugee","wormhole","arms dealer","derelict","override code","syndicate","medic","probe","gate",
  "contraband","navigator","hull breach","bounty hunter","power core","spy","colony ship","relay","escape pod","pirate",
  "fuel depot","diplomat","asteroid","cryo pod","gunship","trader","nebula","blockade","mechanic","jump drive",
  "warden","salvager","data chip","cruiser","debris","contact","starport","enforcer","black market","captain",
  "scanner ghost","hull plate","courier","stowaway","grid","mining rig","assassin","garrison","power cell","wreckage",
  "turret","fuel line","spy drone","gunner","lockbox","signal jammer","escape route","faction leader","hull scar","data vault",
  "patrol route","cryo bay","arms cache","debris cloud","station master","black site","jump gate","crew manifest","distress pod","salvage claim",
  "sensor ping","cargo hold","enforcer squad","nav beacon","power surge","hull stress","spy network","lockdown code","mining claim","jump coordinates",
  "garrison commander","fuel reserve","smuggler ring","relay node","medic bay","wreck site","turret array","refugee camp","override key","bounty contract",
  "fuel shortage","spy satellite","colony drop","gunner post","signal burst","escape vector","faction war","hull damage","data breach","patrol ship",
  "cryo failure","arms deal","pilot error","debris impact","hull rupture","courier run","warlord fleet","stowaway manifest","grid failure","mining accident",
  "nav failure","garrison breach","power failure","relay node","wreck claim","docking clamp","pressure seal","jump window","sensor blind spot","hull rating",
  "fuel scoop","cargo manifest","distress frequency","boarding party","drive signature","transponder spoof","nav lock","hull patch","power tap","signal ghost",
  "jump sickness","crew debt","faction mark","bounty post","salvage rights","port authority","black channel","drive flare","hull void","cargo seal",
  "distress buoy","boarding hook","drive wash","transponder clone","nav error","hull stress fracture","power bleed","signal decay","jump lag","crew manifest",
];

const ORACLE_ADJECTIVES = [
  "derelict","encrypted","hostile","unstable","classified","abandoned","overloaded","corrupted","armed","silent",
  "damaged","stolen","quarantined","rogue","ancient","volatile","hidden","compromised","desperate","illegal",
  "malfunctioning","unknown","booby-trapped","pressurised","fractured","sealed","leaking","automated","military-grade","jury-rigged",
  "unmarked","counterfeit","experimental","overdue","ghost","locked","burning","frozen","drifting","shielded",
  "remote","contested","decaying","active","dormant","critical","live","dead","black-market","intercepted",
];



let oracleChaos = 5;
try { oracleChaos = JSON.parse(localStorage.getItem('ftj:oracle-chaos') || '5'); } catch {}

function oracleChaosAdj(delta) {
  oracleChaos = Math.max(1, Math.min(9, oracleChaos + delta));
  localStorage.setItem('ftj:oracle-chaos', JSON.stringify(oracleChaos));
  document.getElementById('oracle-chaos-val').textContent = oracleChaos;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function oPick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function od6() { return Math.ceil(Math.random() * 6); }
function od6x2() { return od6() + od6(); }

function oShow(id, html) {
  const el = document.getElementById(id);
  if (!el) return;
  el.innerHTML = html;
  el.style.display = 'block';
}

// ── Roll functions ────────────────────────────────────────────────────────────

function oracleRollYN() {
  const likely = document.querySelector('.oracle-likely-btn.active')?.dataset.likely || 'neutral';
  const table  = ORACLE_YN[likely];
  const roll   = od6() - 1;
  const result = table[roll];
  const color  = ORACLE_YN_COLORS[result] || '#888';
  oShow('oracle-yn-result',
    `<span class="roll-badge">d6=${roll+1}</span> <strong style="color:${color}">${result}</strong>`);
}

function oracleRollReaction() {
  const cha      = parseInt(document.getElementById('oracle-cha-mod').value) || 0;
  const rep      = document.getElementById('oracle-rep-bonus').checked ? 1 : 0;
  const hostile  = document.getElementById('oracle-hostile-mod').checked ? -2 : 0;
  const raw      = od6x2();
  const total    = Math.max(2, Math.min(12, raw + cha + rep + hostile));
  const row      = ORACLE_REACTION.slice().reverse().find(r => total >= r.min) || ORACLE_REACTION[0];
  const motiv    = oPick(ORACLE_MOTIVATIONS);
  oShow('oracle-reaction-result',
    `<span class="roll-badge">2d6=${raw}${cha||rep||hostile ? ` → ${total}` : ''}</span>
     <strong>${row.label}</strong><br>
     <span class="sub">${row.detail}</span><br>
     <span class="sub" style="margin-top:4px;display:block"><em>Motivation:</em> ${motiv}</span>`);
}

function oracleRollScene() {
  const roll = od6() - 1;
  const s    = ORACLE_SCENES[Math.min(roll, ORACLE_SCENES.length - 1)];
  oShow('oracle-scene-result',
    `<span class="roll-badge">d6=${roll+1}</span> <strong style="color:${s.color}">${s.type}</strong><br>
     <span class="sub">${s.detail}</span>`);
}

function oracleRollAtmo() {
  const a = oPick(ORACLE_ATMOSPHERES);
  oShow('oracle-atmo-result', `<em>${a}</em>`);
}

function oracleRollMotiv() {
  const m = oPick(ORACLE_MOTIVATIONS);
  oShow('oracle-motiv-result', m);
}

function oracleRollComp() {
  const c = oPick(ORACLE_COMPLICATIONS);
  oShow('oracle-comp-result', c);
}

function oracleRollPhrase() {
  const v = oPick(ORACLE_VERBS);
  const adj = oPick(ORACLE_ADJECTIVES);
  const n = oPick(ORACLE_NOUNS);
  oShow('oracle-phrase-result', `${v}, ${adj}, ${n}`);
}

function oracleRollChaos() {
  const roll = od6() + od6();
  const el   = document.getElementById('oracle-chaos-result');
  if (roll <= oracleChaos) {
    const interrupt = oPick(ORACLE_CHAOS_INTERRUPTS);
    oShow('oracle-chaos-result',
      `<span class="roll-badge">2d6=${roll} ≤ ${oracleChaos}</span> <strong style="color:var(--danger)">Interrupt!</strong><br>
       <span class="sub">${interrupt}</span>`);
  } else {
    oShow('oracle-chaos-result',
      `<span class="roll-badge">2d6=${roll} > ${oracleChaos}</span> <span class="sub">No interrupt.</span>`);
  }
}

// ── Init ──────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  const chaosEl = document.getElementById('oracle-chaos-val');
  if (chaosEl) chaosEl.textContent = oracleChaos;

  document.querySelectorAll('.oracle-likely-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.oracle-likely-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  document.getElementById('btn-oracle-yn')?.addEventListener('click', oracleRollYN);
  document.getElementById('btn-oracle-reaction')?.addEventListener('click', oracleRollReaction);
  document.getElementById('btn-oracle-scene')?.addEventListener('click', oracleRollScene);
  document.getElementById('btn-oracle-atmo')?.addEventListener('click', oracleRollAtmo);
  document.getElementById('btn-oracle-motiv')?.addEventListener('click', oracleRollMotiv);
  document.getElementById('btn-oracle-comp')?.addEventListener('click', oracleRollComp);
  document.getElementById('btn-oracle-phrase')?.addEventListener('click', oracleRollPhrase);
  document.getElementById('btn-oracle-chaos')?.addEventListener('click', oracleRollChaos);
});
