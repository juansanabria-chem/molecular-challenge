/**
 * The Molecular Intelligence Challenge — All-in-One Server & Installer
 * Evergreen School | Grade 10 Chemistry | Annex 14
 * Run: node start_assessment.js
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT || 3000);
const TEACHER_PASSWORD = process.env.TEACHER_PASSWORD || 'EvergreenChem2027!';
const TEST_TIMER_SEC = process.argv.includes('--test-timer')
  ? Number((process.argv.find(a => a.startsWith('--test-timer=')) || '--test-timer=120').split('=')[1])
  : 1800;

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'assessment_db.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(PUBLIC_DIR)) fs.mkdirSync(PUBLIC_DIR, { recursive: true });

const INDEX_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>The Molecular Intelligence Challenge — Evergreen School</title>
<style>
  :root { --navy:#0f2942; --navy-dark:#091b2c; --teal:#0d8a8a; --teal-light:#e6f5f5; --amber:#b45309; --amber-bg:#fef3c7; --bg:#f3f6f9; --surface:#fff; --border:#d4dde6; --text:#1c2938; --muted:#526377; --radius:10px; }
  * { box-sizing: border-box; }
  body { margin:0; font-family:"Century Gothic","Apple Gothic","Segoe UI",Roboto,sans-serif; background:var(--bg); color:var(--text); line-height:1.5; font-size:15px; }
  button,input,select,textarea { font-family:inherit; font-size:0.95rem; }
  .top-bar { background:var(--navy); color:#fff; padding:0.7rem 1.25rem; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem; border-bottom:3px solid var(--teal); position:sticky; top:0; z-index:30; }
  .brand-wrap { display:flex; align-items:center; gap:0.75rem; }
  .brand-wrap h1 { margin:0; font-size:1.12rem; }
  .brand-wrap p { margin:0; font-size:0.78rem; color:#bfd6ea; }
  .hud { display:flex; align-items:center; gap:0.9rem; flex-wrap:wrap; }
  .timer-pill { background:var(--navy-dark); border:1px solid #355d82; padding:0.35rem 0.75rem; border-radius:8px; font-weight:700; font-size:1rem; }
  .timer-pill.final-min { background:#7f1d1d; border-color:#f87171; }
  .save-pill { font-size:0.82rem; color:#cfe3f4; }
  .container { max-width:1240px; margin:1.1rem auto; padding:0 1rem; }
  .card { background:var(--surface); border:1px solid var(--border); border-radius:var(--radius); padding:1.25rem; box-shadow:0 2px 10px rgba(15,41,66,0.06); margin-bottom:1rem; }
  .assess-shell { display:grid; grid-template-columns:265px 1fr; gap:1rem; align-items:start; }
  @media (max-width:880px){ .assess-shell{ grid-template-columns:1fr; } }
  .sec-nav { background:var(--surface); border:1px solid var(--border); border-radius:var(--radius); padding:0.75rem; }
  .sec-btn { width:100%; text-align:left; background:#f8fafc; border:1px solid var(--border); border-radius:8px; padding:0.55rem 0.7rem; margin-bottom:0.45rem; cursor:pointer; display:flex; flex-direction:column; gap:2px; }
  .sec-btn.active { background:var(--navy); color:#fff; border-color:var(--navy); }
  .sec-status { font-size:0.74rem; opacity:0.82; }
  .btn { background:var(--navy); color:#fff; border:none; padding:0.52rem 1rem; border-radius:7px; cursor:pointer; font-weight:700; }
  .btn.teal { background:var(--teal); }
  .btn.outline { background:#fff; color:var(--navy); border:1px solid var(--border); }
  .btn.outline.active { background:var(--teal); color:#fff; border-color:var(--teal); }
  .btn.small { padding:0.34rem 0.65rem; font-size:0.82rem; }
  .btn-row { display:flex; flex-wrap:wrap; gap:0.45rem; margin:0.6rem 0; }
  .q-block { border-top:1px solid var(--border); padding-top:0.9rem; margin-top:0.9rem; }
  .q-block:first-child { border-top:none; padding-top:0; margin-top:0; }
  label.fld { display:block; font-weight:700; font-size:0.88rem; color:var(--navy); margin-bottom:0.25rem; }
  input[type="text"],input[type="number"],select,textarea { width:100%; padding:0.48rem 0.6rem; border:1px solid var(--border); border-radius:7px; }
  .grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:0.85rem; }
  .grid-3 { display:grid; grid-template-columns:repeat(3,1fr); gap:0.75rem; }
  @media (max-width:720px){ .grid-2,.grid-3{ grid-template-columns:1fr; } }
  .notice { background:var(--teal-light); border-left:4px solid var(--teal); padding:0.7rem 0.9rem; border-radius:6px; font-size:0.9rem; margin:0.6rem 0; }
  .notice.amber { background:var(--amber-bg); border-left-color:var(--amber); color:#5c2d00; }
  .lewis-stage { border:1px solid var(--border); border-radius:8px; background:#fbfcfe; overflow:hidden; }
  .geom-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(125px,1fr)); gap:0.5rem; }
  .geom-card { border:2px solid var(--border); border-radius:8px; padding:0.45rem; text-align:center; background:#fff; cursor:pointer; }
  .geom-card.selected { border-color:var(--teal); background:var(--teal-light); font-weight:700; }
  table.dtable { width:100%; border-collapse:collapse; font-size:0.86rem; margin:0.5rem 0; }
  table.dtable th,table.dtable td { border:1px solid var(--border); padding:0.45rem 0.6rem; text-align:left; }
  table.dtable th { background:#eef3f8; color:var(--navy); }
  .chip-pool { display:flex; flex-wrap:wrap; gap:0.4rem; margin:0.45rem 0; }
  .chip { border:1px solid var(--border); background:#fff; padding:0.35rem 0.65rem; border-radius:18px; cursor:pointer; font-size:0.84rem; }
  .chip.selected { background:var(--navy); color:#fff; border-color:var(--navy); }
  @media print { .no-print { display:none !important; } }
</style>
</head>
<body>
<header class="top-bar">
  <div class="brand-wrap">
    <svg width="38" height="38" viewBox="0 0 40 40" aria-label="Evergreen School Crest"><circle cx="20" cy="20" r="18" fill="#0d8a8a" stroke="#fff" stroke-width="2"/><path d="M20 8 L28 24 H12 Z" fill="#fff"/><circle cx="20" cy="28" r="3" fill="#fef3c7"/></svg>
    <div><h1>The Molecular Intelligence Challenge</h1><p>Decoding the Chemistry of Matter &bull; Evergreen School (Grade 10 &bull; Annex 14)</p></div>
  </div>
  <div class="hud" id="hud-bar" style="display:none;"><span id="hud-student" style="font-weight:700;font-size:0.9rem;"></span><span class="save-pill" id="save-status">All changes saved.</span><div class="timer-pill" id="timer-display" aria-live="polite">30:00</div></div>
</header>
<main class="container">
<section id="screen-welcome" class="card" style="max-width:760px; margin:1.5rem auto;">
  <h2 style="margin-top:0; color:var(--navy);">Evergreen School Materials Research Team &mdash; Candidate Check-In</h2>
  <p style="color:var(--muted); margin-top:0;">Subject: Chemistry, Biology and Technology V &bull; Quarter 1, Week 5 &bull; Performance 6.1</p>
  <div id="local-mode-banner" class="notice amber" style="display:none;"><strong>Supervised Local Fallback Mode Active:</strong> No assessment server was detected. Responses and timer are stored locally in this browser.</div>
  <div class="notice"><p style="margin:0 0 0.4rem;"><strong>Welcome to The Molecular Intelligence Challenge.</strong></p><p style="margin:0;">You will have a maximum of 30 minutes to complete this assessment.<br>You are allowed one attempt only.<br>Read every challenge carefully. You may move between missions and review your answers before submitting.<br>Your responses will be saved automatically.<br>You will not receive hints, solutions, or correctness feedback during the assessment.<br>When the time expires, your assessment will be submitted automatically.</p></div>
  <div class="grid-3" style="margin:0.9rem 0;">
    <div><label class="fld" for="in-name">Student Full Name</label><input type="text" id="in-name" placeholder="First and Last Name" /></div>
    <div><label class="fld" for="in-group">Grade / Group</label><input type="text" id="in-group" placeholder="e.g., 10A" /></div>
    <div><label class="fld" for="in-code">Individual Access Code</label><input type="text" id="in-code" placeholder="e.g., EGS-DEMO01" style="text-transform:uppercase;" /></div>
  </div>
  <label style="display:flex; align-items:center; gap:0.5rem; margin:0.75rem 0; cursor:pointer;"><input type="checkbox" id="ack-check" /><span>I have read and understood the assessment instructions.</span></label>
  <div id="auth-error" class="notice amber" style="display:none;"></div>
  <button class="btn teal" id="btn-start" style="font-size:1rem; padding:0.7rem 1.4rem;">START ASSESSMENT</button>
</section>
<section id="screen-assess" style="display:none;">
  <div id="time-alert" class="notice amber" style="display:none;"></div>
  <div class="assess-shell">
    <aside class="sec-nav">
      <button class="sec-btn active" data-sec="sec-m1"><strong>Mission 1 &mdash; Molecular Architect</strong><span class="sec-status" id="st-sec-m1">Not started</span></button>
      <button class="sec-btn" data-sec="sec-m2"><strong>Mission 2 &mdash; Charge Decoder</strong><span class="sec-status" id="st-sec-m2">Not started</span></button>
      <button class="sec-btn" data-sec="sec-m3"><strong>Mission 3 &mdash; Scientific Model Clinic</strong><span class="sec-status" id="st-sec-m3">Not started</span></button>
      <button class="sec-btn" data-sec="sec-cp"><strong>Knowledge Checkpoint</strong><span class="sec-status" id="st-sec-cp">Not started</span></button>
      <button class="sec-btn" data-sec="sec-m4"><strong>My Learning Journey</strong><span class="sec-status" id="st-sec-m4">Not started</span></button>
      <button class="sec-btn" data-sec="sec-rev"><strong>Review and Submit</strong><span class="sec-status" id="st-sec-rev">Ready</span></button>
    </aside>
    <div>
      <div id="sec-m1" class="card sec-panel">
        <h2 style="margin-top:0; color:var(--navy);">Mission 1 &mdash; The Molecular Architect (NH<sub>3</sub>)</h2>
        <div class="q-block"><h3>Challenge 1.1 &mdash; Electron Inventory</h3><p>Reference: N (Z=7, Group 15) &bull; H (Z=1, Group 1).</p><div class="grid-3"><div><label class="fld">Valence e⁻ from N</label><input type="number" id="m11-n" oninput="saveM11()"/></div><div><label class="fld">Valence e⁻ from 3 H</label><input type="number" id="m11-h" oninput="saveM11()"/></div><div><label class="fld">Total Valence e⁻</label><input type="number" id="m11-tot" oninput="saveM11()"/></div></div></div>
        <div class="q-block"><h3>Challenge 1.2 &mdash; Interactive Lewis Structure Builder (NH<sub>3</sub>)</h3><div class="btn-row"><button class="btn small teal" onclick="addLewisAtom('N')">+ Add N</button><button class="btn small outline" onclick="addLewisAtom('H')">+ Add H</button><button class="btn small outline" id="btn-bond-mode" onclick="toggleBondMode()">Connect Mode: OFF</button><select id="bond-order-sel" style="width:auto;padding:0.25rem 0.5rem;"><option value="1">Single Bond</option><option value="2">Double Bond</option><option value="3">Triple Bond</option></select><button class="btn small outline" onclick="addLonePairSelected()">+1 Lone Pair</button><button class="btn small outline" onclick="removeLonePairSelected()">&minus;1 Lone Pair</button><button class="btn small outline" onclick="deleteSelectedAtom()">Delete Selected</button><button class="btn small outline" onclick="clearLewis()">Clear</button></div><div class="lewis-stage"><svg id="lewis-svg" width="680" height="270" viewBox="0 0 680 270" style="width:100%;height:auto;display:block;"></svg></div><div id="lewis-a11y-list" style="font-size:0.82rem;color:var(--muted);margin-top:0.3rem;"></div></div>
        <div class="q-block"><h3>Challenge 1.3 &mdash; Geometry Prediction</h3><div class="grid-3"><div><label class="fld">Bonding Domains</label><input type="number" id="m13-bd" oninput="saveM13()"/></div><div><label class="fld">Lone-Pair Domains</label><input type="number" id="m13-ld" oninput="saveM13()"/></div><div><label class="fld">Total Domains</label><input type="number" id="m13-td" oninput="saveM13()"/></div></div><label class="fld" style="margin-top:0.7rem;">Electron-Domain Geometry:</label><div class="geom-grid" id="ed-geom-grid"></div><label class="fld" style="margin-top:0.7rem;">Molecular Geometry:</label><div class="geom-grid" id="mol-geom-grid"></div></div>
        <div class="q-block"><h3>Challenge 1.4 &mdash; Molecular Dipole Mapper (EN: N=3.04, H=2.20)</h3><div class="grid-2"><div><label class="fld">Partial Charge on N</label><select id="m14-nc" onchange="saveM14()"><option value="">-- Select --</option><option value="delta-">δ−</option><option value="delta+">δ+</option><option value="none">None</option></select></div><div><label class="fld">Partial Charge on H</label><select id="m14-hc" onchange="saveM14()"><option value="">-- Select --</option><option value="delta+">δ+</option><option value="delta-">δ−</option><option value="none">None</option></select></div><div><label class="fld">N–H Bond Dipole (+──▶)</label><select id="m14-ba" onchange="saveM14()"><option value="">-- Select --</option><option value="H_to_N">Tail (+) at H, arrowhead toward N</option><option value="N_to_H">Tail (+) at N, arrowhead toward H</option><option value="none">None</option></select></div><div><label class="fld">Net Polarity</label><select id="m14-np" onchange="saveM14()"><option value="">-- Select --</option><option value="polar_toward_N">Polar — Net dipole toward N / lone-pair side</option><option value="polar_toward_H">Polar — Away from N</option><option value="nonpolar">Nonpolar — Dipoles cancel</option></select></div></div></div>
        <div class="q-block"><h3>Challenge 1.5 &mdash; Structure–Property Connection (NH<sub>3</sub> vs. CH<sub>4</sub>)</h3><table class="dtable"><thead><tr><th>Substance</th><th>Formula</th><th>Observed Behavior with Water (25 &deg;C, 1 atm)</th></tr></thead><tbody><tr><td>Ammonia</td><td>NH<sub>3</sub></td><td>Highly soluble; also undergoes minor reversible reaction forming NH<sub>4</sub><sup>+</sup> and OH<sup>&minus;</sup>.</td></tr><tr><td>Methane</td><td>CH<sub>4</sub></td><td>Very low solubility; dispersed nonpolar molecules.</td></tr></tbody></table><label class="fld">Supporting Concept Cards:</label><div class="chip-pool" id="m15-cards"></div><div class="grid-2"><div><label class="fld">Claim</label><select id="m15-claim" onchange="saveM15()"><option value="">-- Select --</option><option value="nh3_interacts_strongly_water">NH₃ interacts much more strongly with water than CH₄ does.</option><option value="ch4_interacts_more">CH₄ is more soluble because of four C–H bonds.</option></select></div><div><label class="fld">Reasoning Chain</label><select id="m15-reason" onchange="saveM15()"><option value="">-- Select --</option><option value="polar_hbond_and_reversible">NH₃ is polar, forms H-bonds with water, and can react reversibly with it, whereas symmetric nonpolar CH₄ interacts weakly.</option><option value="polarity_only">Polarity alone completely determines solubility.</option><option value="ionic_dissociation">NH₃ is an ionic crystal.</option></select></div></div></div>
        <div class="btn-row" style="justify-content:flex-end;"><button class="btn teal" onclick="goSec('sec-m2')">Next: Mission 2 &rarr;</button></div>
      </div>

      <div id="sec-m2" class="card sec-panel" style="display:none;">
        <h2 style="margin-top:0; color:var(--navy);">Mission 2 &mdash; The Charge Decoder</h2>
        <div class="q-block"><h3>Challenge 2.1 &mdash; Ionic Charge (Sodium: Z=11, 10 e⁻)</h3><div class="grid-2"><div><label class="fld">Net Ionic Charge</label><select id="m21-chg" onchange="saveM21()"><option value="">-- Select --</option><option value="+1">+1</option><option value="-1">−1</option><option value="0">0</option></select></div><div><label class="fld">Ionic Symbol</label><select id="m21-sym" onchange="saveM21()"><option value="">-- Select --</option><option value="Na+">Na⁺</option><option value="Na-">Na⁻</option><option value="Na2+">Na²⁺</option></select></div><div><label class="fld">Electron Change</label><select id="m21-proc" onchange="saveM21()"><option value="">-- Select --</option><option value="lost_1">1 electron was lost</option><option value="gained_1">1 electron was gained</option></select></div><div><label class="fld">Scientific Explanation</label><select id="m21-reas" onchange="saveM21()"><option value="">-- Select --</option><option value="protons_exceed_electrons">11 protons (+11) and 10 electrons (−10) create a real net +1 charge.</option><option value="formal_bookkeeping">Formal-charge bookkeeping only.</option></select></div></div></div>
        <div class="q-block"><h3>Challenge 2.2 &mdash; Formal Charge Workshop (NH<sub>4</sub><sup>+</sup>)</h3><div class="grid-2"><div><label class="fld">Valence e⁻ of N</label><input type="number" id="m22-v" oninput="saveM22()"/></div><div><label class="fld">Nonbonding e⁻ on N</label><input type="number" id="m22-nb" oninput="saveM22()"/></div><div><label class="fld">Bonding e⁻ around N</label><input type="number" id="m22-b" oninput="saveM22()"/></div><div><label class="fld">Formal Charge on N</label><input type="number" id="m22-fc" oninput="saveM22()"/></div></div><label class="fld" style="margin-top:0.5rem;">Meaning of Formal Charge:</label><select id="m22-int" onchange="saveM22()"><option value="">-- Select --</option><option value="bookkeeping_equal_share">Bookkeeping convention assuming equal bond sharing, not a literal ionic charge.</option><option value="n_lost_all">N became a free N⁺ ion.</option></select></div>
        <div class="q-block"><h3>Challenge 2.3 &mdash; Oxidation State Decoder (H<sub>2</sub>O)</h3><div class="grid-3"><div><label class="fld">Ox. State of H</label><input type="number" id="m23-h" oninput="saveM23()"/></div><div><label class="fld">Ox. State of O</label><input type="number" id="m23-o" oninput="saveM23()"/></div><div><label class="fld">Sum in H<sub>2</sub>O</label><input type="number" id="m23-s" oninput="saveM23()"/></div></div><table class="dtable"><tr><th>Concept</th><th>Matching Scientific Example</th></tr><tr><td>Partial charge (δ+, δ−)</td><td><select id="m23-c-partial" onchange="saveM23()"><option value="">-- Select --</option><option value="partial">Unequal electron density in HCl gas without separated ions</option><option value="ionic">Real +1 charge on an isolated Na⁺ ion</option><option value="formal">Equal-sharing bookkeeping (+1 on N in NH₄⁺)</option><option value="oxidation">Electronegativity bookkeeping (−2 on O in H₂O, not a free O²⁻ ion)</option></select></td></tr><tr><td>Net ionic charge</td><td><select id="m23-c-ionic" onchange="saveM23()"><option value="">-- Select --</option><option value="partial">Unequal electron density in HCl gas without separated ions</option><option value="ionic">Real +1 charge on an isolated Na⁺ ion</option><option value="formal">Equal-sharing bookkeeping (+1 on N in NH₄⁺)</option><option value="oxidation">Electronegativity bookkeeping (−2 on O in H₂O, not a free O²⁻ ion)</option></select></td></tr><tr><td>Formal charge</td><td><select id="m23-c-formal" onchange="saveM23()"><option value="">-- Select --</option><option value="partial">Unequal electron density in HCl gas without separated ions</option><option value="ionic">Real +1 charge on an isolated Na⁺ ion</option><option value="formal">Equal-sharing bookkeeping (+1 on N in NH₄⁺)</option><option value="oxidation">Electronegativity bookkeeping (−2 on O in H₂O, not a free O²⁻ ion)</option></select></td></tr><tr><td>Oxidation state</td><td><select id="m23-c-ox" onchange="saveM23()"><option value="">-- Select --</option><option value="partial">Unequal electron density in HCl gas without separated ions</option><option value="ionic">Real +1 charge on an isolated Na⁺ ion</option><option value="formal">Equal-sharing bookkeeping (+1 on N in NH₄⁺)</option><option value="oxidation">Electronegativity bookkeeping (−2 on O in H₂O, not a free O²⁻ ion)</option></select></td></tr></table></div>
        <div class="q-block"><h3>Challenge 2.4 &mdash; Ionic Formula Constructor (Al<sup>3+</sup> &amp; O<sup>2&minus;</sup>)</h3><div class="btn-row"><button class="btn small teal" onclick="adjIon('Al',1)">+ Add Al³⁺</button><button class="btn small outline" onclick="adjIon('Al',-1)">&minus; Al³⁺</button><button class="btn small teal" onclick="adjIon('O',1)">+ Add O²⁻</button><button class="btn small outline" onclick="adjIon('O',-1)">&minus; O²⁻</button></div><div id="m24-tray" class="notice">Selected ions: 0 Al³⁺, 0 O²⁻</div><div class="grid-3"><div><label class="fld"># Al³⁺ ions</label><input type="number" id="m24-nal" oninput="saveM24()"/></div><div><label class="fld"># O²⁻ ions</label><input type="number" id="m24-no" oninput="saveM24()"/></div><div><label class="fld">Simplest Ratio</label><input type="text" id="m24-rat" oninput="saveM24()"/></div><div><label class="fld">Total Positive</label><input type="number" id="m24-pos" oninput="saveM24()"/></div><div><label class="fld">Total Negative</label><input type="number" id="m24-neg" oninput="saveM24()"/></div><div><label class="fld">Net Charge</label><input type="number" id="m24-net" oninput="saveM24()"/></div></div><div style="max-width:260px;margin-top:0.5rem;"><label class="fld">Ionic Formula</label><input type="text" id="m24-form" oninput="saveM24()"/></div></div>
        <div class="btn-row" style="justify-content:space-between;"><button class="btn outline" onclick="goSec('sec-m1')">&larr; Previous</button><button class="btn teal" onclick="goSec('sec-m3')">Next: Mission 3 &rarr;</button></div>
      </div>

      <div id="sec-m3" class="card sec-panel" style="display:none;">
        <h2 style="margin-top:0; color:var(--navy);">Mission 3 &mdash; The Scientific Model Clinic</h2>
        <div class="q-block"><h3>Report 1 &mdash; CO<sub>2</sub> Polarity</h3><div class="notice amber">Claim: &ldquo;CO₂ is polar because both C–O bonds are polar.&rdquo;</div><div class="grid-2"><div><label class="fld">Error</label><select id="m31-err" onchange="saveM31()"><option value="">-- Select --</option><option value="bond_polarity_not_molecular">Confuses polar bonds with molecular polarity.</option><option value="co_nonpolar">C–O bonds are nonpolar.</option></select></div><div><label class="fld">Left C–O Dipole</label><select id="m31-ld" onchange="saveM31()"><option value="">-- Select --</option><option value="C_to_O_left">Points left C → O</option><option value="O_to_C_right">Points right O → C</option></select></div><div><label class="fld">Right C–O Dipole</label><select id="m31-rd" onchange="saveM31()"><option value="">-- Select --</option><option value="C_to_O_right">Points right C → O</option><option value="O_to_C_left">Points left O → C</option></select></div><div><label class="fld">Net Dipole</label><select id="m31-net" onchange="saveM31()"><option value="">-- Select --</option><option value="zero_cancel">Zero (equal opposite dipoles cancel)</option><option value="points_right">Points right</option></select></div></div><label class="fld" style="margin-top:0.5rem;">Justification</label><select id="m31-reas" onchange="saveM31()"><option value="">-- Select --</option><option value="linear_symmetry_cancels">Linear symmetry causes equal opposite C–O dipoles to cancel.</option><option value="oxygen_loses_en">O loses EN in double bonds.</option></select></div>
        <div class="q-block"><h3>Report 2 &mdash; Solid NaCl Structure</h3><div class="notice amber">Flawed Diagram: Separated floating NaCl pairs.</div><div class="grid-2"><div><label class="fld">Error</label><select id="m32-err" onchange="saveM32()"><option value="">-- Select --</option><option value="discrete_molecules_wrong">Solid NaCl is an extended 3D crystal lattice, not discrete molecules.</option><option value="nacl_covalent">NaCl is covalent.</option></select></div><div><label class="fld">Replacement Model</label><select id="m32-mod" onchange="saveM32()"><option value="">-- Select --</option><option value="extended_lattice">Alternating 3D array of Na⁺ and Cl⁻ (1:1 ratio)</option><option value="sea_of_electrons">Electron sea</option></select></div></div><label class="fld" style="margin-top:0.5rem;">Maintaining Interaction</label><select id="m32-int" onchange="saveM32()"><option value="">-- Select --</option><option value="multidirectional_electrostatic">Multidirectional electrostatic attractions between Na⁺ and Cl⁻.</option><option value="single_pair_only">One-to-one sharing.</option></select></div>
        <div class="q-block"><h3>Report 3 &mdash; Formula Repair (CaCl with Ca²⁺, Cl⁻)</h3><div class="grid-3"><div><label class="fld">Inconsistency</label><select id="m33-err" onchange="saveM33()"><option value="">-- Select --</option><option value="not_electrically_neutral">CaCl has +1 net charge (not neutral).</option><option value="ca_is_1_plus">Ca should be +1.</option></select></div><div><label class="fld">Corrected Formula</label><input type="text" id="m33-fix" oninput="saveM33()"/></div><div><label class="fld">Justification</label><select id="m33-reas" onchange="saveM33()"><option value="">-- Select --</option><option value="two_cl_balance_one_ca">Two Cl⁻ (−2) balance one Ca²⁺ (+2).</option><option value="subscripts_optional">Subscripts show mass.</option></select></div></div></div>
        <div class="q-block"><h3>Report 4 &mdash; Experimental Evidence (Illustrative Data)</h3><div class="notice amber">Claim: &ldquo;All dissolved substances conduct, and all solid conductors have metallic bonding.&rdquo;</div><div class="grid-2"><div><label class="fld">Contradictions (Check both)</label><label><input type="checkbox" class="m34-chk" value="sucrose_aq" onchange="saveM34()"/> Sucrose(aq) dissolves without conducting</label><br><label><input type="checkbox" class="m34-chk" value="graphite_s" onchange="saveM34()"/> Graphite(s) conducts despite not being a metal</label><br><label><input type="checkbox" class="m34-chk" value="cu_s" onchange="saveM34()"/> Copper(s) conducts</label></div><div><label class="fld">NaCl(aq) Carriers</label><select id="m34-nacl" onchange="saveM34()"><option value="">-- Select --</option><option value="mobile_ions">Mobile hydrated Na⁺ and Cl⁻ ions</option><option value="free_electrons">Free electrons in water</option></select><label class="fld" style="margin-top:0.4rem;">Cu(s) Carriers</label><select id="m34-cu" onchange="saveM34()"><option value="">-- Select --</option><option value="delocalized_electrons">Mobile delocalized valence electrons</option><option value="mobile_cu_ions">Mobile Cu⁺ ions</option></select></div><div><label class="fld">Limitation</label><select id="m34-lim" onchange="saveM34()"><option value="">-- Select --</option><option value="unlit_not_zero_or_no_single_test">Conductivity alone cannot prove bond type (unlit LED ≠ zero).</option><option value="led_proves_bond">LED proves bond type.</option></select></div><div><label class="fld">Additional Observation</label><select id="m34-add" onchange="saveM34()"><option value="">-- Select --</option><option value="melting_point_or_malleability">Melting point, malleability, or brittleness</option><option value="sample_mass">Sample mass</option></select></div></div></div>
        <div class="btn-row" style="justify-content:space-between;"><button class="btn outline" onclick="goSec('sec-m2')">&larr; Previous</button><button class="btn teal" onclick="goSec('sec-cp')">Next: Checkpoint &rarr;</button></div>
      </div>

      <div id="sec-cp" class="card sec-panel" style="display:none;">
        <h2 style="margin-top:0; color:var(--navy);">Cumulative Knowledge Checkpoint</h2>
        <div class="q-block"><h3>Task 1 &mdash; Atomic Models &amp; Evidence</h3><select id="cp-t1" onchange="saveCP()"><option value="">-- Select --</option><option value="h_emission_bohr_limitation">H emission spectrum led to Bohr quantized levels, later replaced by quantum-mechanical orbitals.</option><option value="bohr_current">Bohr fixed orbits remain the modern model.</option></select></div>
        <div class="q-block"><h3>Task 2 &mdash; Configuration: 1s² 2s² 2p⁶ 3s² 3p⁵</h3><div class="grid-3"><div><label class="fld">Valence e⁻</label><input type="number" id="cp-val" oninput="saveCP()"/></div><div><label class="fld">Period</label><input type="number" id="cp-per" oninput="saveCP()"/></div><div><label class="fld">Group</label><input type="number" id="cp-grp" oninput="saveCP()"/></div></div><label class="fld" style="margin-top:0.5rem;">Implication</label><select id="cp-imp" onchange="saveCP()"><option value="">-- Select --</option><option value="gain_one_or_one_covalent">Commonly forms −1 anion or 1 covalent bond.</option><option value="loses_seven">Loses 7 electrons.</option></select></div>
        <div class="btn-row" style="justify-content:space-between;"><button class="btn outline" onclick="goSec('sec-m3')">&larr; Previous</button><button class="btn teal" onclick="goSec('sec-m4')">Next: My Learning Journey &rarr;</button></div>
      </div>

      <div id="sec-m4" class="card sec-panel" style="display:none;">
        <h2 style="margin-top:0; color:var(--navy);">Mission 4 &mdash; My Learning Journey</h2>
        <div class="q-block"><label class="fld">1. Consolidated Learning</label><select id="ml-r1" onchange="saveML()"><option value="">-- Select --</option><option>Atomic models &amp; orbitals</option><option>Electron configurations &amp; periodicity</option><option>Ionic, covalent &amp; metallic bonding</option><option>Lewis structures, VSEPR &amp; polarity</option><option>Ionic, formal &amp; oxidation charges</option><option>Connecting models to conductivity &amp; solubility</option></select></div>
        <div class="q-block"><label class="fld">2. Evidence of My Learning</label><textarea id="ml-r2" rows="3" oninput="saveML()"></textarea></div>
        <div class="q-block"><label class="fld">3. Area for Improvement</label><select id="ml-r3" onchange="saveML()"><option value="">-- Select --</option><option>Lewis structures &amp; lone pairs</option><option>Geometry &amp; dipole cancellation</option><option>Charge representations</option><option>Ionic formulas</option><option>Material properties</option></select><textarea id="ml-r3-note" rows="2" placeholder="Optional..." style="margin-top:0.4rem;" oninput="saveML()"></textarea></div>
        <div class="q-block"><label class="fld">4. My Next Action</label><textarea id="ml-r4" rows="2" oninput="saveML()"></textarea></div>
        <div class="btn-row" style="justify-content:space-between;"><button class="btn outline" onclick="goSec('sec-cp')">&larr; Previous</button><button class="btn teal" onclick="goSec('sec-rev')">Next: Review &rarr;</button></div>
      </div>

      <div id="sec-rev" class="card sec-panel" style="display:none;">
        <h2 style="margin-top:0; color:var(--navy);">Review and Submit</h2>
        <div id="rev-summary"></div>
        <div class="notice amber">Submitting will permanently complete your official assessment attempt. You will not be able to modify your responses afterward.</div>
        <div class="btn-row"><button class="btn outline" onclick="goSec('sec-m1')">Return to Assessment</button><button class="btn teal" onclick="submitAssessment(false)">Confirm Submission</button></div>
      </div>
    </div>
  </div>
</section>
<section id="screen-done" class="card" style="display:none; max-width:720px; margin:1.5rem auto;">
  <h2 style="margin-top:0; color:var(--navy);">Assessment successfully submitted.</h2>
  <div id="receipt-body"></div><div id="released-results" style="display:none;margin-top:1rem;"></div>
  <div class="btn-row no-print" style="margin-top:1rem;"><button class="btn teal" onclick="window.print()">Download / Print Receipt (PDF)</button></div>
</section>
</main>
<script>
let useLocalFallback=false, attemptMeta={accessCode:'',sessionToken:'',studentName:'',group:'',attemptId:'',remainingSeconds:1800,deadlineMs:0};
let responses={m1_1:{},m1_2:{atoms:[],bonds:[]},m1_3:{},m1_4:{},m1_5:{evidence:[]},m2_1:{},m2_2:{},m2_3:{correlations:{}},m2_4:{nAl:0,nO:0},m3_1:{},m3_2:{},m3_3:{},m3_4:{contradictions:[]},checkpoint:{},meta:{}};
let timerInterval=null,saveTimeout=null,isLocked=false,alertFlags={ten:false,five:false,one:false};
async function detectMode(){ if(location.protocol==='file:'||location.search.includes('mode=local')) useLocalFallback=true; else { try{ const r=await fetch('/api/health'); if(!r.ok) useLocalFallback=true; }catch{ useLocalFallback=true; } } document.getElementById('local-mode-banner').style.display=useLocalFallback?'block':'none'; }
detectMode();
document.getElementById('btn-start').addEventListener('click',async()=>{
  const name=document.getElementById('in-name').value.trim(), group=document.getElementById('in-group').value.trim(), code=document.getElementById('in-code').value.trim().toUpperCase(), ack=document.getElementById('ack-check').checked, errBox=document.getElementById('auth-error');
  errBox.style.display='none';
  if(!name||!group||!code){ errBox.textContent='Please enter your full name, grade/group, and access code.'; errBox.style.display='block'; return; }
  if(!ack){ errBox.textContent='Please confirm that you have read the instructions.'; errBox.style.display='block'; return; }
  if(useLocalFallback){
    const key='egs_local_att_'+code, saved=JSON.parse(localStorage.getItem(key)||'null');
    if(saved&&(saved.status==='SUBMITTED'||saved.status==='EXPIRED')){ showAlreadyCompleted(saved.receipt); return; }
    if(saved){ attemptMeta=saved.meta; responses=saved.responses||responses; }
    else { attemptMeta={accessCode:code,studentName:name,group,attemptId:'LOC-'+Math.random().toString(16).slice(2,8).toUpperCase(),deadlineMs:Date.now()+1800000}; localStorage.setItem(key,JSON.stringify({status:'IN_PROGRESS',meta:attemptMeta,responses})); }
    enterAssessment(); return;
  }
  const res=await fetch('/api/student/start',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,group,accessCode:code})});
  const data=await res.json();
  if(res.status===409&&data.alreadyCompleted){ showAlreadyCompleted(data.receipt); return; }
  if(!res.ok){ errBox.textContent=data.error||'Authorization failed.'; errBox.style.display='block'; return; }
  attemptMeta={...data,accessCode:code,deadlineMs:Date.now()+data.remainingSeconds*1000};
  if(data.responses&&Object.keys(data.responses).length) responses={...responses,...data.responses};
  enterAssessment();
});
function showAlreadyCompleted(r){ document.getElementById('screen-welcome').style.display='none'; document.getElementById('screen-done').style.display='block'; document.querySelector('#screen-done h2').textContent='Your official assessment attempt has already been completed. Please contact your teacher if you require assistance.'; renderReceipt(r); }
function enterAssessment(){ document.getElementById('screen-welcome').style.display='none'; document.getElementById('screen-assess').style.display='block'; document.getElementById('hud-bar').style.display='flex'; document.getElementById('hud-student').textContent=\`\${attemptMeta.studentName} (\${attemptMeta.group})\`; hydrateUI(); startTimer(); }
function startTimer(){
  if(timerInterval) clearInterval(timerInterval);
  const tick=()=>{
    const rem=Math.max(0,Math.floor((attemptMeta.deadlineMs-Date.now())/1000));
    const m=String(Math.floor(rem/60)).padStart(2,'0'), s=String(rem%60).padStart(2,'0');
    const disp=document.getElementById('timer-display'); disp.textContent=\`\${m}:\${s}\`; disp.classList.toggle('final-min',rem<=60);
    const al=document.getElementById('time-alert');
    if(rem<=600&&rem>595&&!alertFlags.ten){ alertFlags.ten=true; al.textContent='Time notice: 10 minutes remaining.'; al.style.display='block'; }
    if(rem<=300&&rem>295&&!alertFlags.five){ alertFlags.five=true; al.textContent='Time notice: 5 minutes remaining.'; al.style.display='block'; }
    if(rem<=60&&rem>0&&!alertFlags.one){ alertFlags.one=true; al.textContent='Final minute: 1 minute remaining.'; al.style.display='block'; }
    if(rem<=0&&!isLocked){ clearInterval(timerInterval); submitAssessment(true); }
  }; tick(); timerInterval=setInterval(tick,1000);
}
function scheduleSave(){
  if(isLocked) return; updateNavStatuses(); document.getElementById('save-status').textContent='Saving...'; clearTimeout(saveTimeout);
  saveTimeout=setTimeout(async()=>{
    if(useLocalFallback){ localStorage.setItem('egs_local_att_'+attemptMeta.accessCode,JSON.stringify({status:'IN_PROGRESS',meta:attemptMeta,responses})); document.getElementById('save-status').textContent='Saved locally'; return; }
    try{
      const r=await fetch('/api/student/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({accessCode:attemptMeta.accessCode,sessionToken:attemptMeta.sessionToken,responses})});
      const d=await r.json(); if(d.expired){ submitAssessment(true); return; } if(d.sessionConflict){ alert(d.error); isLocked=true; return; }
      document.getElementById('save-status').textContent='All changes saved ('+new Date().toLocaleTimeString()+')';
    }catch{ document.getElementById('save-status').textContent='Connection interrupted'; }
  },300);
}
document.querySelectorAll('.sec-btn').forEach(b=>b.addEventListener('click',()=>goSec(b.dataset.sec)));
function goSec(id){ document.querySelectorAll('.sec-panel').forEach(p=>p.style.display='none'); document.getElementById(id).style.display='block'; document.querySelectorAll('.sec-btn').forEach(b=>b.classList.toggle('active',b.dataset.sec===id)); if(id==='sec-rev') renderReviewSummary(); }
function updateNavStatuses(){
  const st=(id,a,b)=>{ document.getElementById('st-'+id).textContent=b?'Completed':(a?'In progress':'Not started'); };
  st('sec-m1',!!(responses.m1_1.totVal||responses.m1_2.atoms.length),!!(responses.m1_1.totVal&&responses.m1_2.atoms.length>=4&&responses.m1_3.molGeom&&responses.m1_4.netPolarity&&responses.m1_5.claim));
  st('sec-m2',!!(responses.m2_1.charge||responses.m2_2.fc!==undefined),!!(responses.m2_1.symbol&&responses.m2_2.fc!==undefined&&responses.m2_3.oxO!==undefined&&responses.m2_4.formula));
  st('sec-m3',!!(responses.m3_1.errorId||responses.m3_2.errorId),!!(responses.m3_1.reason&&responses.m3_2.interaction&&responses.m3_3.fixedFormula&&responses.m3_4.limitation));
  st('sec-cp',!!(responses.checkpoint.task1||responses.checkpoint.valE),!!(responses.checkpoint.task1&&responses.checkpoint.valE&&responses.checkpoint.implication));
  st('sec-m4',!!(responses.meta.r1||responses.meta.r2),!!(responses.meta.r1&&responses.meta.r2&&responses.meta.r3&&responses.meta.r4));
}
let selAtomId=null,bondMode=false,bondStartId=null,dragAtomId=null;
function addLewisAtom(el){ const a=responses.m1_2.atoms,id='a'+(a.length?Math.max(...a.map(x=>Number(x.id.slice(1))))+1:1); a.push({id,el,x:180+(a.length*75)%340,y:90+(a.length%2)*80,lonePairs:0}); selAtomId=id; renderLewis(); scheduleSave(); }
function toggleBondMode(){ bondMode=!bondMode; bondStartId=null; document.getElementById('btn-bond-mode').textContent=bondMode?'Connect Mode: ON':'Connect Mode: OFF'; document.getElementById('btn-bond-mode').classList.toggle('active',bondMode); }
function addLonePairSelected(){ const a=responses.m1_2.atoms.find(x=>x.id===selAtomId); if(a&&a.lonePairs<4){ a.lonePairs++; renderLewis(); scheduleSave(); } }
function removeLonePairSelected(){ const a=responses.m1_2.atoms.find(x=>x.id===selAtomId); if(a&&a.lonePairs>0){ a.lonePairs--; renderLewis(); scheduleSave(); } }
function deleteSelectedAtom(){ if(!selAtomId) return; responses.m1_2.atoms=responses.m1_2.atoms.filter(a=>a.id!==selAtomId); responses.m1_2.bonds=responses.m1_2.bonds.filter(b=>b.a!==selAtomId&&b.b!==selAtomId); selAtomId=null; renderLewis(); scheduleSave(); }
function clearLewis(){ responses.m1_2={atoms:[],bonds:[]}; selAtomId=null; bondStartId=null; renderLewis(); scheduleSave(); }
function removeBond(i){ responses.m1_2.bonds.splice(i,1); renderLewis(); scheduleSave(); }
function renderLewis(){
  const svg=document.getElementById('lewis-svg'),{atoms,bonds}=responses.m1_2; let h='';
  bonds.forEach((b,idx)=>{ const a1=atoms.find(a=>a.id===b.a),a2=atoms.find(a=>a.id===b.b); if(!a1||!a2) return; const dx=a2.x-a1.x,dy=a2.y-a1.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,offs=b.order===1?[0]:(b.order===2?[-4,4]:[-6,0,6]); offs.forEach(o=>{ h+=\`<line x1="\${a1.x+nx*o}" y1="\${a1.y+ny*o}" x2="\${a2.x+nx*o}" y2="\${a2.y+ny*o}" stroke="#0f2942" stroke-width="3" onclick="removeBond(\${idx})"/>\`; }); });
  atoms.forEach(a=>{ const s=a.id===selAtomId||a.id===bondStartId; h+=\`<g data-id="\${a.id}" style="cursor:grab;"><circle cx="\${a.x}" cy="\${a.y}" r="22" fill="\${a.el==='N'?'#1d4ed8':'#475569'}" stroke="\${s?'#d97706':'#0f2942'}" stroke-width="\${s?4:2}"/><text x="\${a.x}" y="\${a.y+6}" text-anchor="middle" fill="#fff" font-size="16" font-weight="700">\${a.el}</text>\`; const lp=[[0,-30],[0,30],[-30,0],[30,0]]; for(let i=0;i<a.lonePairs;i++){ const [ox,oy]=lp[i],hz=oy!==0; h+=\`<circle cx="\${a.x+ox-(hz?4:0)}" cy="\${a.y+oy-(hz?0:4)}" r="3.2" fill="#d97706"/><circle cx="\${a.x+ox+(hz?4:0)}" cy="\${a.y+oy+(hz?0:4)}" r="3.2" fill="#d97706"/>\`; } h+=\`</g>\`; });
  svg.innerHTML=h; document.getElementById('lewis-a11y-list').textContent=\`Atoms: \${atoms.map(a=>\`\${a.el}(\${a.lonePairs} LP)\`).join(', ')||'None'} | Bonds: \${bonds.length}\`;
}
const lsvg=document.getElementById('lewis-svg');
lsvg.addEventListener('pointerdown',e=>{ const g=e.target.closest('g[data-id]'); if(!g) return; const id=g.dataset.id; if(bondMode){ if(!bondStartId){ bondStartId=id; renderLewis(); } else if(bondStartId!==id){ const order=Number(document.getElementById('bond-order-sel').value),ex=responses.m1_2.bonds.find(b=>(b.a===bondStartId&&b.b===id)||(b.a===id&&b.b===bondStartId)); if(ex) ex.order=order; else responses.m1_2.bonds.push({a:bondStartId,b:id,order}); bondStartId=null; renderLewis(); scheduleSave(); } return; } selAtomId=id; dragAtomId=id; renderLewis(); });
lsvg.addEventListener('pointermove',e=>{ if(!dragAtomId) return; const r=lsvg.getBoundingClientRect(),a=responses.m1_2.atoms.find(x=>x.id===dragAtomId); if(a){ a.x=Math.max(30,Math.min(650,(e.clientX-r.left)*(680/r.width))); a.y=Math.max(30,Math.min(240,(e.clientY-r.top)*(270/r.height))); renderLewis(); } });
lsvg.addEventListener('pointerup',()=>{ if(dragAtomId){ dragAtomId=null; scheduleSave(); } });
const geomOpts=[{id:'linear',label:'Linear'},{id:'bent',label:'Bent'},{id:'trigonal_planar',label:'Trigonal Planar'},{id:'trigonal_pyramidal',label:'Trigonal Pyramidal'},{id:'tetrahedral',label:'Tetrahedral'}];
function renderGeomGrids(){ document.getElementById('ed-geom-grid').innerHTML=geomOpts.map(g=>\`<button type="button" class="geom-card \${responses.m1_3.edGeom===g.id?'selected':''}" onclick="pickGeom('edGeom','\${g.id}')">\${g.label}</button>\`).join(''); document.getElementById('mol-geom-grid').innerHTML=geomOpts.map(g=>\`<button type="button" class="geom-card \${responses.m1_3.molGeom===g.id?'selected':''}" onclick="pickGeom('molGeom','\${g.id}')">\${g.label}</button>\`).join(''); }
function pickGeom(f,v){ responses.m1_3[f]=v; renderGeomGrids(); scheduleSave(); }
const m15CardOpts=[['polar_molecule','Polar molecule'],['nonpolar_molecule','Nonpolar molecule'],['symmetric_geom','Symmetric geometry'],['unequal_e_dist','Unequal electron distribution'],['h_bonding_water','Hydrogen bonding with water'],['solubility_evidence','Solubility evidence']];
function renderM15Cards(){ document.getElementById('m15-cards').innerHTML=m15CardOpts.map(([id,lbl])=>\`<button type="button" class="chip \${responses.m1_5.evidence.includes(id)?'selected':''}" onclick="toggleM15Card('\${id}')">\${lbl}</button>\`).join(''); }
function toggleM15Card(id){ const a=responses.m1_5.evidence,i=a.indexOf(id); if(i>=0) a.splice(i,1); else a.push(id); renderM15Cards(); scheduleSave(); }
function saveM11(){ responses.m1_1={nVal:document.getElementById('m11-n').value,hVal:document.getElementById('m11-h').value,totVal:document.getElementById('m11-tot').value}; scheduleSave(); }
function saveM13(){ responses.m1_3.bondingDomains=document.getElementById('m13-bd').value; responses.m1_3.loneDomains=document.getElementById('m13-ld').value; responses.m1_3.totalDomains=document.getElementById('m13-td').value; scheduleSave(); }
function saveM14(){ const np=document.getElementById('m14-np').value; responses.m1_4={nCharge:document.getElementById('m14-nc').value,hCharge:document.getElementById('m14-hc').value,bondArrow:document.getElementById('m14-ba').value,netPolarity:np.startsWith('polar')?'polar':(np==='nonpolar'?'nonpolar':''),netArrow:np==='polar_toward_N'?'toward_N_lone_pair':np}; scheduleSave(); }
function saveM15(){ responses.m1_5.claim=document.getElementById('m15-claim').value; responses.m1_5.reasoning=document.getElementById('m15-reason').value; scheduleSave(); }
function saveM21(){ responses.m2_1={charge:document.getElementById('m21-chg').value,symbol:document.getElementById('m21-sym').value,process:document.getElementById('m21-proc').value,reason:document.getElementById('m21-reas').value}; scheduleSave(); }
function saveM22(){ responses.m2_2={val:document.getElementById('m22-v').value,nonbond:document.getElementById('m22-nb').value,bond:document.getElementById('m22-b').value,fc:document.getElementById('m22-fc').value,interpret:document.getElementById('m22-int').value}; scheduleSave(); }
function saveM23(){ responses.m2_3={oxH:document.getElementById('m23-h').value,oxO:document.getElementById('m23-o').value,oxSum:document.getElementById('m23-s').value,correlations:{partial:document.getElementById('m23-c-partial').value,ionic:document.getElementById('m23-c-ionic').value,formal:document.getElementById('m23-c-formal').value,oxidation:document.getElementById('m23-c-ox').value}}; scheduleSave(); }
function adjIon(t,d){ if(t==='Al') responses.m2_4.nAl=Math.max(0,(Number(responses.m2_4.nAl)||0)+d); else responses.m2_4.nO=Math.max(0,(Number(responses.m2_4.nO)||0)+d); document.getElementById('m24-tray').textContent=\`Selected ions: \${responses.m2_4.nAl} Al³⁺, \${responses.m2_4.nO} O²⁻\`; scheduleSave(); }
function saveM24(){ responses.m2_4.nAl=document.getElementById('m24-nal').value; responses.m2_4.nO=document.getElementById('m24-no').value; responses.m2_4.ratio=document.getElementById('m24-rat').value; responses.m2_4.totPos=document.getElementById('m24-pos').value; responses.m2_4.totNeg=document.getElementById('m24-neg').value; responses.m2_4.net=document.getElementById('m24-net').value; responses.m2_4.formula=document.getElementById('m24-form').value; scheduleSave(); }
function saveM31(){ responses.m3_1={errorId:document.getElementById('m31-err').value,leftDipole:document.getElementById('m31-ld').value,rightDipole:document.getElementById('m31-rd').value,netDipole:document.getElementById('m31-net').value,reason:document.getElementById('m31-reas').value}; scheduleSave(); }
function saveM32(){ responses.m3_2={errorId:document.getElementById('m32-err').value,modelChoice:document.getElementById('m32-mod').value,interaction:document.getElementById('m32-int').value}; scheduleSave(); }
function saveM33(){ responses.m3_3={errorId:document.getElementById('m33-err').value,fixedFormula:document.getElementById('m33-fix').value,reason:document.getElementById('m33-reas').value}; scheduleSave(); }
function saveM34(){ responses.m3_4={contradictions:[...document.querySelectorAll('.m34-chk:checked')].map(c=>c.value),naclCarrier:document.getElementById('m34-nacl').value,cuCarrier:document.getElementById('m34-cu').value,limitation:document.getElementById('m34-lim').value,additionalObs:document.getElementById('m34-add').value}; scheduleSave(); }
function saveCP(){ responses.checkpoint={task1:document.getElementById('cp-t1').value,valE:document.getElementById('cp-val').value,period:document.getElementById('cp-per').value,group:document.getElementById('cp-grp').value,implication:document.getElementById('cp-imp').value}; scheduleSave(); }
function saveML(){ responses.meta={r1:document.getElementById('ml-r1').value,r2:document.getElementById('ml-r2').value,r3:document.getElementById('ml-r3').value,r3Note:document.getElementById('ml-r3-note').value,r4:document.getElementById('ml-r4').value}; scheduleSave(); }
function hydrateUI(){ renderLewis(); renderGeomGrids(); renderM15Cards(); updateNavStatuses(); }
function renderReviewSummary(){
  const secs=['sec-m1','sec-m2','sec-m3','sec-cp','sec-m4'],labels=['Mission 1','Mission 2','Mission 3','Checkpoint','My Learning Journey']; let done=0;
  const rows=secs.map((id,i)=>{ const st=document.getElementById('st-'+id).textContent; if(st==='Completed') done++; return \`<tr><td>\${labels[i]}</td><td><strong>\${st}</strong></td></tr>\`; }).join('');
  document.getElementById('rev-summary').innerHTML=\`<p>Completed: <strong>\${done}/5</strong> &bull; Time: <strong>\${document.getElementById('timer-display').textContent}</strong></p><table class="dtable">\${rows}</table>\`;
}
async function submitAssessment(automatic){
  if(isLocked) return; isLocked=true; clearInterval(timerInterval); let receipt;
  if(useLocalFallback){
    const now=Date.now(); receipt={studentName:attemptMeta.studentName,group:attemptMeta.group,attemptId:attemptMeta.attemptId,submittedAt:new Date(now).toISOString(),submissionType:automatic?'automatic':'manual',status:automatic?'EXPIRED':'SUBMITTED',durationSeconds:Math.min(1800,Math.round((now-(attemptMeta.deadlineMs-1800000))/1000))};
    localStorage.setItem('egs_local_att_'+attemptMeta.accessCode,JSON.stringify({status:receipt.status,meta:attemptMeta,responses,receipt}));
  } else {
    const res=await fetch('/api/student/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({accessCode:attemptMeta.accessCode,sessionToken:attemptMeta.sessionToken,automatic,responses})});
    receipt=(await res.json()).receipt;
  }
  document.getElementById('screen-assess').style.display='none'; document.getElementById('hud-bar').style.display='none'; document.getElementById('screen-done').style.display='block'; renderReceipt(receipt);
}
function renderReceipt(r){ if(!r) return; document.getElementById('receipt-body').innerHTML=\`<table class="dtable"><tr><th>Student</th><td>\${r.studentName} (\${r.group||''})</td></tr><tr><th>Attempt ID</th><td><strong>\${r.attemptId}</strong></td></tr><tr><th>Status</th><td>\${r.status}</td></tr><tr><th>Submitted</th><td>\${r.submittedAt}</td></tr><tr><th>Type</th><td>\${r.submissionType}</td></tr></table>\`; }
</script>
</body>
</html>`;

const TEACHER_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Teacher Dashboard — The Molecular Intelligence Challenge</title>
<style>
  :root { --navy:#0f2942; --teal:#0d8a8a; --bg:#f3f6f9; --surface:#fff; --border:#d4dde6; --text:#1c2938; --muted:#526377; }
  * { box-sizing:border-box; } body { margin:0; font-family:"Century Gothic","Segoe UI",Roboto,sans-serif; background:var(--bg); color:var(--text); font-size:14px; }
  header { background:var(--navy); color:#fff; padding:0.85rem 1.4rem; display:flex; justify-content:space-between; align-items:center; border-bottom:3px solid var(--teal); }
  .wrap { max-width:1360px; margin:1rem auto; padding:0 1rem; } .card { background:var(--surface); border:1px solid var(--border); border-radius:10px; padding:1rem; margin-bottom:1rem; }
  .btn { background:var(--navy); color:#fff; border:none; padding:0.45rem 0.85rem; border-radius:6px; cursor:pointer; font-weight:700; }
  .btn.teal { background:var(--teal); } .btn.outline { background:#fff; color:var(--navy); border:1px solid var(--border); } .btn.danger { background:#b91c1c; }
  .grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:1rem; } .grid-3 { display:grid; grid-template-columns:repeat(3,1fr); gap:0.85rem; }
  table { width:100%; border-collapse:collapse; font-size:0.85rem; } th,td { border:1px solid var(--border); padding:0.45rem 0.55rem; text-align:left; vertical-align:top; } th { background:#eef3f8; color:var(--navy); }
  input,select,textarea { padding:0.4rem 0.55rem; border:1px solid var(--border); border-radius:6px; font-family:inherit; }
  @media print { .no-print { display:none !important; } }
</style>
</head>
<body>
<header class="no-print">
  <div><strong>Evergreen School &mdash; Teacher Dashboard (Annex 14B)</strong><div style="font-size:0.78rem;color:#bfd6ea;">The Molecular Intelligence Challenge</div></div>
  <div id="hdr-actions" style="display:none;gap:0.5rem;"><button class="btn teal" onclick="loadDash()">Refresh</button><button class="btn outline" onclick="exportCSV('/api/teacher/export/csv')">Class CSV</button><button class="btn outline" onclick="exportCSV('/api/teacher/export/criteria-csv')">Criteria CSV</button></div>
</header>
<main class="wrap">
  <section id="login-card" class="card" style="max-width:440px;margin:2.5rem auto;">
    <h2 style="margin-top:0;color:var(--navy);">Administrator Authentication</h2>
    <input type="password" id="t-pwd" placeholder="Teacher password" style="width:100%;margin-bottom:0.7rem;" />
    <div id="login-err" style="color:#b91c1c;margin-bottom:0.5rem;"></div>
    <button class="btn teal" onclick="login()">Sign In</button>
  </section>
  <div id="dash-area" style="display:none;">
    <div class="grid-3 no-print">
      <div class="card"><h3 style="margin-top:0;">Assessment Control</h3><p id="cfg-status"></p><button class="btn" onclick="toggleCfg('assessmentOpen')">Toggle Access</button> <button class="btn outline" onclick="toggleCfg('resultsReleased')">Toggle Results</button></div>
      <div class="card"><h3 style="margin-top:0;">Register Student</h3><div style="display:flex;gap:0.4rem;margin-bottom:0.4rem;"><input type="text" id="new-name" placeholder="Full Name" style="flex:2;"/><input type="text" id="new-group" placeholder="10A" style="flex:1;"/></div><button class="btn teal" onclick="addStudent()">Generate Code</button></div>
      <div class="card"><h3 style="margin-top:0;">Class Averages</h3><div id="class-avgs">No submitted attempts yet.</div></div>
    </div>
    <div class="card no-print"><h3 style="margin-top:0;">Students &amp; Results</h3><div style="overflow-x:auto;"><table><thead><tr><th>Student</th><th>Group</th><th>Code</th><th>Status</th><th>MS1</th><th>MS2</th><th>MS3</th><th>Overall</th><th>Actions</th></tr></thead><tbody id="stu-tbody"></tbody></table></div></div>
    <div id="report-card" class="card" style="display:none;"></div>
    <div class="card no-print"><h3 style="margin-top:0;">Audit Log</h3><div id="audit-area">No incidents recorded.</div></div>
  </div>
</main>
<script>
let token=sessionStorage.getItem('egs_t_token')||'', dashData=null;
async function login(){ const r=await fetch('/api/teacher/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:document.getElementById('t-pwd').value})}); const d=await r.json(); if(!r.ok){ document.getElementById('login-err').textContent=d.error; return; } token=d.token; sessionStorage.setItem('egs_t_token',token); loadDash(); }
async function loadDash(){ const r=await fetch('/api/teacher/dashboard',{headers:{Authorization:'Bearer '+token}}); if(r.status===401) return; dashData=await r.json(); document.getElementById('login-card').style.display='none'; document.getElementById('dash-area').style.display='block'; document.getElementById('hdr-actions').style.display='flex'; renderDash(); }
if(token) loadDash();
function renderDash(){
  const {config,students,attempts,auditLog}=dashData;
  document.getElementById('cfg-status').innerHTML=\`Access: <strong>\${config.assessmentOpen?'OPEN':'CLOSED'}</strong> &bull; Results: <strong>\${config.resultsReleased?'RELEASED':'HIDDEN'}</strong>\`;
  const scs=Object.values(attempts).filter(a=>!a.isTest&&a.scoring);
  if(scs.length){ const avg=f=>(scs.reduce((s,a)=>s+a.scoring[f],0)/scs.length).toFixed(1); document.getElementById('class-avgs').innerHTML=\`Submitted: <strong>\${scs.length}</strong><br>MS1: \${avg('ms1Percentage')}% &bull; MS2: \${avg('ms2Percentage')}% &bull; MS3: \${avg('ms3Percentage')}%\`; }
  document.getElementById('stu-tbody').innerHTML=students.map(s=>{ const a=attempts[s.accessCode],sc=a?.scoring; return \`<tr><td>\${s.name}</td><td>\${s.group}</td><td><code>\${s.accessCode}</code></td><td>\${a?a.status:'NOT_STARTED'}</td><td>\${sc?\`\${sc.ms1Points}/8\`:'—'}</td><td>\${sc?\`\${sc.ms2Points}/8\`:'—'}</td><td>\${sc?\`\${sc.ms3Points}/8\`:'—'}</td><td>\${sc?\`<strong>\${sc.totalPoints}/24 (\${sc.overallPercentage}%)</strong>\`:'—'}</td><td>\${sc?\`<button class="btn outline" onclick="openReport('\${s.accessCode}')">Report</button>\`:''} \${a?\`<button class="btn danger" onclick="invalidate('\${s.accessCode}')">Invalidate</button>\`:''}</td></tr>\`; }).join('');
  document.getElementById('audit-area').innerHTML=auditLog.length?auditLog.map(l=>\`<div>[\${l.timestamp}] \${l.studentName}: \${l.reason}</div>\`).join(''):'No incidents recorded.';
}
async function addStudent(){ const name=document.getElementById('new-name').value.trim(),group=document.getElementById('new-group').value.trim()||'10A'; if(!name) return; await fetch('/api/teacher/students',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({name,group})}); document.getElementById('new-name').value=''; loadDash(); }
async function toggleCfg(k){ await fetch('/api/teacher/config',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({[k]:!dashData.config[k]})}); loadDash(); }
async function invalidate(code){ const reason=prompt('Reason for invalidation:'); if(!reason) return; await fetch('/api/teacher/invalidate',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({accessCode:code,reason})}); loadDash(); }
function openReport(code){
  const a=dashData.attempts[code],sc=a.scoring,card=document.getElementById('report-card'); card.style.display='block';
  card.innerHTML=\`<div style="display:flex;justify-content:space-between;"><h2 style="margin:0;">\${a.studentName} (\${a.group})</h2><button class="btn teal no-print" onclick="window.print()">Print PDF</button></div><p>MS1: \${sc.ms1Points}/8 (\${sc.ms1Percentage}%) &bull; MS2: \${sc.ms2Points}/8 (\${sc.ms2Percentage}%) &bull; MS3: \${sc.ms3Points}/8 (\${sc.ms3Percentage}%) &bull; Overall: \${sc.totalPoints}/24 (\${sc.overallPercentage}%)</p><table><thead><tr><th>Criterion</th><th>Student</th><th>Expected</th><th>Score</th></tr></thead><tbody>\${sc.criteria.map(c=>\`<tr><td>\${c.ms}: \${c.name}</td><td>\${c.studentVal}</td><td>\${c.expectedVal}</td><td>\${c.score}/\${c.max}</td></tr>\`).join('')}</tbody></table>\`;
}
async function exportCSV(ep){ const r=await fetch(ep,{headers:{Authorization:'Bearer '+token}}); const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([await r.text()],{type:'text/csv'})); a.download='evergreen_results.csv'; a.click(); }
</script>
</body>
</html>`;

fs.writeFileSync(path.join(PUBLIC_DIR, 'index.html'), INDEX_HTML, 'utf8');
fs.writeFileSync(path.join(PUBLIC_DIR, 'teacher.html'), TEACHER_HTML, 'utf8');

function defaultDB() {
  return {
    config: { assessmentOpen: true, resultsReleased: false, durationSeconds: TEST_TIMER_SEC, isTestMode: TEST_TIMER_SEC !== 1800 },
    students: [{ id: 'stu-demo-1', name: 'Sample Student (QA)', group: '10A', accessCode: 'EGS-DEMO01', isTest: true }],
    attempts: {}, auditLog: [], teacherSessions: {}
  };
}
function loadDB() {
  if (!fs.existsSync(DB_FILE)) { const init = defaultDB(); saveDB(init); return init; }
  try { const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); db.config.durationSeconds = TEST_TIMER_SEC; db.config.isTestMode = TEST_TIMER_SEC !== 1800; return db; } catch { return defaultDB(); }
}
function saveDB(db) { const tmp = DB_FILE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8'); fs.renameSync(tmp, DB_FILE); }
let db = loadDB();

function scoreAttempt(resp = {}) {
  const criteria = [], diagnostics = [];
  const addCrit = (ms, id, name, max, score, studentVal, expectedVal, obs, auto = true) => {
    criteria.push({ ms, id, name, max, score, originalAutoScore: score, studentVal, expectedVal, obs, auto, teacherNote: '' });
  };
  const m11 = resp.m1_1 || {}; const nVal = Number(m11.nVal), hVal = Number(m11.hVal), totVal = Number(m11.totVal);
  let s11 = 0; if (m11.nVal !== undefined && m11.nVal !== '') { if (nVal === 5 && hVal === 3 && totVal === 8) s11 = 1; else if (nVal === 5 || totVal === 8) s11 = 0.5; }
  addCrit('MS1','MS1_1','Correct valence electron inventory',1,s11,`N=${m11.nVal??'—'}, H=${m11.hVal??'—'}, Total=${m11.totVal??'—'}`,'N=5, H=3, Total=8',s11===1?'Accurate.':'Check Group 15 (N=5) and 3×H.');
  const lewis = resp.m1_2 || { atoms: [], bonds: [] }; const nAtoms = (lewis.atoms||[]).filter(a=>a.el==='N'), hAtoms = (lewis.atoms||[]).filter(a=>a.el==='H'), bonds = lewis.bonds||[];
  let s12a = 0;
  if ((lewis.atoms||[]).length > 0 && nAtoms.length === 1 && hAtoms.length === 3 && bonds.length === 3) {
    const nId = nAtoms[0].id, conn = new Set(); let allS = true;
    bonds.forEach(b => { if (b.order !== 1) allS = false; if (b.a === nId) conn.add(b.b); else if (b.b === nId) conn.add(b.a); });
    if (conn.size === 3 && allS) s12a = 1; else if (conn.size >= 2) s12a = 0.5;
  }
  addCrit('MS1','MS1_2','Correct atomic connectivity and bond orders',1,s12a,`${nAtoms.length} N, ${hAtoms.length} H, ${bonds.length} bonds`,'1 N, 3 single N–H bonds',s12a===1?'Valid.':'Check connectivity.');
  let s12b = 0; if (nAtoms.length === 1) { const nLP = Number(nAtoms[0].lonePairs||0), hLP = hAtoms.reduce((a,b)=>a+Number(b.lonePairs||0),0); if (nLP===1&&hLP===0) s12b=1; else if (nLP===1) s12b=0.5; }
  addCrit('MS1','MS1_3','Correct lone-pair distribution',1,s12b,nAtoms.length?`N LP=${nAtoms[0].lonePairs||0}`:'None','1 LP on N, 0 on H',s12b===1?'Correct.':'Check lone pairs.');
  const m13 = resp.m1_3 || {}; const domOk = Number(m13.bondingDomains)===3 && Number(m13.loneDomains)===1 && Number(m13.totalDomains)===4;
  const geomOk = m13.edGeom==='tetrahedral' && m13.molGeom==='trigonal_pyramidal';
  const s13 = (domOk&&geomOk)?1:((domOk||m13.molGeom==='trigonal_pyramidal'||m13.edGeom==='tetrahedral')?0.5:0);
  addCrit('MS1','MS1_4','Correct electron-domain and molecular geometry analysis',1,s13,`ED=${m13.edGeom||'—'}, Mol=${m13.molGeom||'—'}`,'ED=Tetrahedral, Mol=Trigonal pyramidal',s13===1?'Accurate.':'Review VSEPR.');
  const m14 = resp.m1_4 || {}; const s14a = (m14.nCharge==='delta-'&&m14.hCharge==='delta+'&&m14.bondArrow==='H_to_N')?1:((m14.bondArrow==='H_to_N'||m14.nCharge==='delta-')?0.5:0);
  addCrit('MS1','MS1_5','Correct bond dipole directions and partial charges',1,s14a,`N=${m14.nCharge||'—'}, Arrow=${m14.bondArrow||'—'}`,'N=δ−, H=δ+, H→N',s14a===1?'Accurate.':'Check EN.');
  const s14b = (m14.netPolarity==='polar'&&m14.netArrow==='toward_N_lone_pair')?1:(m14.netPolarity==='polar'?0.5:0);
  addCrit('MS1','MS1_6','Correct molecular polarity',1,s14b,m14.netPolarity||'—','Polar toward N',s14b===1?'Accurate.':'Asymmetric geometry.');
  const m15 = resp.m1_5 || {}; const ev = m15.evidence||[]; const s15a = (ev.includes('solubility_evidence')&&ev.includes('h_bonding_water'))?1:((ev.includes('solubility_evidence')||ev.includes('h_bonding_water'))?0.5:0);
  addCrit('MS1','MS1_7','Appropriate selection of property evidence',1,s15a,ev.join(',')||'None','Solubility + H-bonding',s15a===1?'Accurate.':'Check evidence.');
  const s15b = (m15.claim==='nh3_interacts_strongly_water'&&m15.reasoning==='polar_hbond_and_reversible')?1:(m15.claim==='nh3_interacts_strongly_water'?0.5:0);
  addCrit('MS1','MS1_8','Scientifically coherent structure–property reasoning',1,s15b,m15.reasoning||'—','Polarity + H-bonding + reversible reaction',s15b===1?'Accurate.':'Connect structure to properties.');
  const m21 = resp.m2_1 || {};
  addCrit('MS2','MS2_1','Correct ionic charge and symbol',1,(m21.charge==='+1'&&m21.symbol==='Na+')?1:((m21.charge==='+1'||m21.symbol==='Na+')?0.5:0),`${m21.charge||'—'}, ${m21.symbol||'—'}`,'+1, Na⁺','');
  addCrit('MS2','MS2_2','Correct interpretation of electron gain or loss',1,(m21.process==='lost_1'&&m21.reason==='protons_exceed_electrons')?1:(m21.process==='lost_1'?0.5:0),m21.process||'—','Lost 1 e⁻','');
  const m22 = resp.m2_2 || {};
  addCrit('MS2','MS2_3','Correct formal charge calculation',1,(Number(m22.val)===5&&Number(m22.nonbond)===0&&Number(m22.bond)===8&&Number(m22.fc)===1)?1:(Number(m22.fc)===1?0.5:0),`FC=${m22.fc??'—'}`,'FC=+1','');
  addCrit('MS2','MS2_4','Correct interpretation of formal charge',1,m22.interpret==='bookkeeping_equal_share'?1:0,m22.interpret||'—','Bookkeeping convention','');
  const m23 = resp.m2_3 || {};
  addCrit('MS2','MS2_5','Correct oxidation state assignments',1,(Number(m23.oxH)===1&&Number(m23.oxO)===-2&&Number(m23.oxSum)===0)?1:0,`H=${m23.oxH??'—'}, O=${m23.oxO??'—'}`,'H=+1, O=−2, Sum=0','');
  const cm = m23.correlations||{}; const hits = ['partial','ionic','formal','oxidation'].filter(k=>cm[k]===k).length;
  addCrit('MS2','MS2_6','Correct distinction between charge representations',1,hits===4?1:(hits>=2?0.5:0),`${hits}/4`,'4/4','');
  const m24 = resp.m2_4 || {}; const fn = String(m24.formula||'').replace(/\s+/g,'').toUpperCase();
  addCrit('MS2','MS2_7','Correct neutral ionic formula and simplest ratio',1,(Number(m24.nAl)===2&&Number(m24.nO)===3&&fn==='AL2O3')?1:(fn==='AL2O3'?0.5:0),m24.formula||'—','Al₂O₃ (2:3)','');
  addCrit('MS2','MS2_8','Correct charge-balance calculation',1,(Number(m24.totPos)===6&&Number(m24.totNeg)===-6&&Number(m24.net)===0)?1:0,`Net=${m24.net??'—'}`,'+6, −6, Net 0','');
  const m31 = resp.m3_1 || {};
  addCrit('MS3','MS3_1','Correct identification of the molecular polarity error',1,m31.errorId==='bond_polarity_not_molecular'?1:0,m31.errorId||'—','Polar bonds ≠ polar molecule','');
  addCrit('MS3','MS3_2','Correct molecular dipole correction and reasoning',1,(m31.leftDipole==='C_to_O_left'&&m31.rightDipole==='C_to_O_right'&&m31.netDipole==='zero_cancel'&&m31.reason==='linear_symmetry_cancels')?1:0,m31.netDipole||'—','Zero net dipole (linear symmetry)','');
  const m32 = resp.m3_2 || {};
  addCrit('MS3','MS3_3','Correct identification of the ionic structure error',1,m32.errorId==='discrete_molecules_wrong'?1:0,m32.errorId||'—','Extended lattice','');
  addCrit('MS3','MS3_4','Correct ionic structure representation',1,(m32.modelChoice==='extended_lattice'&&m32.interaction==='multidirectional_electrostatic')?1:0,m32.modelChoice||'—','3D lattice + electrostatic','');
  const m33 = resp.m3_3 || {}; const fx = String(m33.fixedFormula||'').replace(/\s+/g,'').toUpperCase();
  addCrit('MS3','MS3_5','Correct identification of the chemical formula error',1,m33.errorId==='not_electrically_neutral'?1:0,m33.errorId||'—','Not neutral','');
  addCrit('MS3','MS3_6','Correct formula repair and charge justification',1,(fx==='CACL2'&&m33.reason==='two_cl_balance_one_ca')?1:(fx==='CACL2'?0.5:0),m33.fixedFormula||'—','CaCl₂','');
  const m34 = resp.m3_4 || {}; const ct = m34.contradictions||[];
  addCrit('MS3','MS3_7','Appropriate interpretation of experimental evidence',1,(ct.includes('sucrose_aq')&&ct.includes('graphite_s')&&m34.naclCarrier==='mobile_ions'&&m34.cuCarrier==='delocalized_electrons')?1:0,ct.join(',')||'—','Sucrose & Graphite; ions vs electrons','');
  addCrit('MS3','MS3_8','Recognition of evidence limitations and additional evidence',1,(m34.limitation==='unlit_not_zero_or_no_single_test'&&m34.additionalObs==='melting_point_or_malleability')?1:0,m34.limitation||'—','Conductivity alone insufficient','');

  const ms1Pts = criteria.filter(c=>c.ms==='MS1').reduce((s,c)=>s+c.score,0);
  const ms2Pts = criteria.filter(c=>c.ms==='MS2').reduce((s,c)=>s+c.score,0);
  const ms3Pts = criteria.filter(c=>c.ms==='MS3').reduce((s,c)=>s+c.score,0);
  const totalPts = ms1Pts + ms2Pts + ms3Pts;
  const cp = resp.checkpoint||{};
  return {
    criteria, ms1Points:ms1Pts, ms1Percentage:Math.round((ms1Pts/8)*1000)/10,
    ms2Points:ms2Pts, ms2Percentage:Math.round((ms2Pts/8)*1000)/10,
    ms3Points:ms3Pts, ms3Percentage:Math.round((ms3Pts/8)*1000)/10,
    totalPoints:totalPts, overallPercentage:Math.round((totalPts/24)*1000)/10,
    checkpoint:{ summary:`${(cp.task1==='h_emission_bohr_limitation'?1:0)+(Number(cp.valE)===7&&Number(cp.period)===3&&Number(cp.group)===17&&cp.implication==='gain_one_or_one_covalent'?1:0)}/2 accurate` },
    diagnostics, reviewStatus:'PROVISIONAL_AUTO'
  };
}

function readBody(req){ return new Promise((res,rej)=>{ let d=''; req.on('data',c=>{d+=c;}); req.on('end',()=>{ try{res(d?JSON.parse(d):{});}catch{rej(new Error('JSON'));} }); }); }
function sendJSON(res,c,o){ res.writeHead(c,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}); res.end(JSON.stringify(o)); }
function safeCSV(v){ let s=String(v??''); if(/^[=+\-@\t\r]/.test(s)) s="'"+s; return `"${s.replace(/"/g,'""')}"`; }
function requireTeacher(req){ const t=(req.headers.authorization||'').replace(/^Bearer\s+/i,''); return !!(t&&db.teacherSessions[t]); }
function finalizeIfExpired(a){ if(a.status==='IN_PROGRESS'&&Date.now()>=a.deadlineMs){ a.status='EXPIRED'; a.submissionType='automatic'; a.submittedAt=new Date(a.deadlineMs).toISOString(); a.durationSeconds=db.config.durationSeconds; a.scoring=scoreAttempt(a.responses); saveDB(db); } }

const server = http.createServer(async (req, res) => {
  const p = new URL(req.url, `http://${req.headers.host}`).pathname;
  if (req.method==='GET' && (p==='/'||p==='/index.html')) { res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}); return res.end(fs.readFileSync(path.join(PUBLIC_DIR,'index.html'))); }
  if (req.method==='GET' && (p==='/teacher'||p==='/teacher.html')) { res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}); return res.end(fs.readFileSync(path.join(PUBLIC_DIR,'teacher.html'))); }
  if (req.method==='GET' && p==='/api/health') return sendJSON(res,200,{ok:true,isTestMode:db.config.isTestMode,durationSeconds:db.config.durationSeconds});
  if (req.method==='POST' && p==='/api/student/start') {
    const b=await readBody(req), code=String(b.accessCode||'').trim().toUpperCase(), stu=db.students.find(s=>s.accessCode===code);
    if(!stu) return sendJSON(res,403,{error:'Invalid or unauthorized access code.'});
    let a=db.attempts[code];
    if(a){ finalizeIfExpired(a); if(a.status==='SUBMITTED'||a.status==='EXPIRED') return sendJSON(res,409,{alreadyCompleted:true,receipt:{studentName:stu.name,group:stu.group,attemptId:a.attemptId,submittedAt:a.submittedAt,submissionType:a.submissionType,status:a.status,durationSeconds:a.durationSeconds}}); a.sessionToken=crypto.randomUUID(); saveDB(db); return sendJSON(res,200,{attemptId:a.attemptId,sessionToken:a.sessionToken,studentName:stu.name,group:stu.group,remainingSeconds:Math.max(0,Math.floor((a.deadlineMs-Date.now())/1000)),responses:a.responses,status:a.status}); }
    const now=Date.now(), st=crypto.randomUUID();
    a={attemptId:'ATT-'+crypto.randomBytes(4).toString('hex').toUpperCase(),accessCode:code,studentName:stu.name,group:stu.group,isTest:!!stu.isTest,status:'IN_PROGRESS',startTime:new Date(now).toISOString(),startMs:now,deadlineMs:now+db.config.durationSeconds*1000,sessionToken:st,responses:{},scoring:null};
    db.attempts[code]=a; saveDB(db);
    return sendJSON(res,200,{attemptId:a.attemptId,sessionToken:st,studentName:stu.name,group:stu.group,remainingSeconds:db.config.durationSeconds,responses:{},status:'IN_PROGRESS'});
  }
  if (req.method==='POST' && p==='/api/student/save') {
    const b=await readBody(req), a=db.attempts[String(b.accessCode||'').toUpperCase()];
    if(!a) return sendJSON(res,404,{error:'Not found'}); finalizeIfExpired(a);
    if(a.status!=='IN_PROGRESS') return sendJSON(res,409,{expired:true});
    if(a.sessionToken!==b.sessionToken) return sendJSON(res,409,{sessionConflict:true,error:'Opened in another tab/device.'});
    a.responses=b.responses||{}; saveDB(db); return sendJSON(res,200,{ok:true});
  }
  if (req.method==='POST' && p==='/api/student/submit') {
    const b=await readBody(req), a=db.attempts[String(b.accessCode||'').toUpperCase()];
    if(!a) return sendJSON(res,404,{error:'Not found'}); finalizeIfExpired(a);
    if(a.status!=='IN_PROGRESS') return sendJSON(res,200,{receipt:{studentName:a.studentName,group:a.group,attemptId:a.attemptId,submittedAt:a.submittedAt,submissionType:a.submissionType,status:a.status,durationSeconds:a.durationSeconds}});
    if(b.responses) a.responses=b.responses;
    const now=Date.now(), auto=!!b.automatic||now>=a.deadlineMs;
    a.status=auto?'EXPIRED':'SUBMITTED'; a.submissionType=auto?'automatic':'manual'; a.submittedAt=new Date(Math.min(now,a.deadlineMs)).toISOString();
    a.durationSeconds=Math.min(db.config.durationSeconds,Math.max(1,Math.round((now-a.startMs)/1000))); a.scoring=scoreAttempt(a.responses); saveDB(db);
    return sendJSON(res,200,{receipt:{studentName:a.studentName,group:a.group,attemptId:a.attemptId,submittedAt:a.submittedAt,submissionType:a.submissionType,status:a.status,durationSeconds:a.durationSeconds}});
  }
  if (req.method==='POST' && p==='/api/teacher/login') {
    const b=await readBody(req); if(String(b.password||'')!==TEACHER_PASSWORD) return sendJSON(res,401,{error:'Invalid password.'});
    const t=crypto.randomUUID(); db.teacherSessions[t]=Date.now(); saveDB(db); return sendJSON(res,200,{token:t});
  }
  if (p.startsWith('/api/teacher/')) {
    if(!requireTeacher(req)) return sendJSON(res,401,{error:'Unauthorized'});
    if(req.method==='GET'&&p==='/api/teacher/dashboard'){ Object.values(db.attempts).forEach(finalizeIfExpired); return sendJSON(res,200,{config:db.config,students:db.students,attempts:db.attempts,auditLog:db.auditLog}); }
    if(req.method==='POST'&&p==='/api/teacher/students'){ const b=await readBody(req), stu={id:'stu-'+crypto.randomUUID().slice(0,8),name:String(b.name||'').trim(),group:String(b.group||'10A').trim(),accessCode:'EGS-'+crypto.randomBytes(3).toString('hex').toUpperCase(),isTest:false}; db.students.push(stu); saveDB(db); return sendJSON(res,200,{student:stu}); }
    if(req.method==='POST'&&p==='/api/teacher/config'){ const b=await readBody(req); if(typeof b.assessmentOpen==='boolean') db.config.assessmentOpen=b.assessmentOpen; if(typeof b.resultsReleased==='boolean') db.config.resultsReleased=b.resultsReleased; saveDB(db); return sendJSON(res,200,{config:db.config}); }
    if(req.method==='POST'&&p==='/api/teacher/invalidate'){ const b=await readBody(req), code=String(b.accessCode||'').toUpperCase(), prev=db.attempts[code]; if(!prev) return sendJSON(res,400,{error:'Not found'}); db.auditLog.unshift({timestamp:new Date().toISOString(),studentName:prev.studentName,reason:b.reason}); delete db.attempts[code]; saveDB(db); return sendJSON(res,200,{ok:true}); }
    if(req.method==='GET'&&p==='/api/teacher/export/csv'){
      const h=['Student_Name','Group','Attempt_ID','Assessment_Status','Duration_Seconds','MS1_Points','MS1_Percentage','MS2_Points','MS2_Percentage','MS3_Points','MS3_Percentage','Total_Points','Overall_Percentage'];
      const rows=db.students.filter(s=>!s.isTest).map(s=>{ const a=db.attempts[s.accessCode],sc=a?.scoring||{}; return [s.name,s.group,a?.attemptId||'',a?a.status:'NOT_STARTED',a?.durationSeconds||'',sc.ms1Points??'',sc.ms1Percentage??'',sc.ms2Points??'',sc.ms2Percentage??'',sc.ms3Points??'',sc.ms3Percentage??'',sc.totalPoints??'',sc.overallPercentage??'']; });
      res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="evergreen_results.csv"'});
      return res.end([h.map(safeCSV).join(','),...rows.map(r=>r.map(safeCSV).join(','))].join('\n'));
    }
    if(req.method==='GET'&&p==='/api/teacher/export/criteria-csv'){
      const h=['Student_Name','Group','Microskill','Criterion_ID','Criterion_Name','Score','Max']; const rows=[];
      Object.values(db.attempts).filter(a=>!a.isTest&&a.scoring).forEach(a=>a.scoring.criteria.forEach(c=>rows.push([a.studentName,a.group,c.ms,c.id,c.name,c.score,c.max])));
      res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="evergreen_criteria.csv"'});
      return res.end([h.map(safeCSV).join(','),...rows.map(r=>r.map(safeCSV).join(','))].join('\n'));
    }
  }
  res.writeHead(404); res.end('Not found');
});

server.listen(PORT, () => {
  console.log('Molecular Intelligence Challenge running at http://localhost:' + PORT);
  console.log('Teacher Dashboard: http://localhost:' + PORT + '/teacher');
});