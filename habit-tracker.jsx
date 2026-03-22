import { useState, useEffect, useCallback } from "react";

/* ─────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────── */
const DAYS_SHORT = ["S","M","T","W","T","F","S"];
const WEEKS = 53;

const PALETTES = [
  { id:"emerald", dot:"#22c55e", glow:"#bbf7d0", badge:"#f0fdf4", text:"#15803d", grad:"linear-gradient(135deg,#22c55e,#16a34a)" },
  { id:"violet",  dot:"#8b5cf6", glow:"#ede9fe", badge:"#faf5ff", text:"#6d28d9", grad:"linear-gradient(135deg,#8b5cf6,#7c3aed)" },
  { id:"rose",    dot:"#f43f5e", glow:"#ffe4e6", badge:"#fff1f2", text:"#be123c", grad:"linear-gradient(135deg,#f43f5e,#e11d48)" },
  { id:"amber",   dot:"#f59e0b", glow:"#fef3c7", badge:"#fffbeb", text:"#b45309", grad:"linear-gradient(135deg,#f59e0b,#d97706)" },
  { id:"sky",     dot:"#0ea5e9", glow:"#e0f2fe", badge:"#f0f9ff", text:"#0369a1", grad:"linear-gradient(135deg,#0ea5e9,#0284c7)" },
  { id:"pink",    dot:"#ec4899", glow:"#fce7f3", badge:"#fdf2f8", text:"#9d174d", grad:"linear-gradient(135deg,#ec4899,#db2777)" },
];

const EMOJIS = ["🎯","💪","📚","🏃","🧘","💧","✍️","🎸","🌱","🍎","🧹","🛌","🧠","🚴","🥗"];

/* ─────────────────────────────────────────────
   DATE HELPERS
───────────────────────────────────────────── */
function buildGrid() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString().split("T")[0];
  const yearStart = new Date(today.getFullYear(), 0, 1);
  const startDow = yearStart.getDay();
  const grid = [];

  for (let w = 0; w < WEEKS; w++) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const offset = w * 7 + d - startDow;
      const date = new Date(yearStart);
      date.setDate(date.getDate() + offset);
      const dateStr = date.toISOString().split("T")[0];
      week.push({
        dateStr,
        isPast: date <= today,
        isToday: dateStr === todayStr,
        inYear: date.getFullYear() === today.getFullYear(),
      });
    }
    grid.push(week);
  }
  return grid;
}

function getMonthLabels(grid) {
  const seen = new Set();
  const labels = [];
  grid.forEach((week, wi) => {
    const first = week.find(c => c.inYear);
    if (!first) return;
    const m = new Date(first.dateStr).getMonth();
    if (!seen.has(m)) {
      seen.add(m);
      labels.push({
        wi,
        label: new Date(first.dateStr).toLocaleString("default", { month: "short" }),
      });
    }
  });
  return labels;
}

function calcStreak(completed) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let streak = 0;
  const d = new Date(today);
  while (true) {
    const ds = d.toISOString().split("T")[0];
    if (completed[ds]) { streak++; d.setDate(d.getDate() - 1); }
    else break;
  }
  return streak;
}

function calcLongest(completed) {
  const dates = Object.keys(completed).filter(k => completed[k]).sort();
  if (!dates.length) return 0;
  let best = 1, cur = 1;
  for (let i = 1; i < dates.length; i++) {
    const diff = (new Date(dates[i]) - new Date(dates[i - 1])) / 86400000;
    if (diff === 1) { cur++; if (cur > best) best = cur; } else cur = 1;
  }
  return best;
}

function calcPercent(completed, grid) {
  const valid = grid.flat().filter(c => c.isPast && c.inYear);
  const done = valid.filter(c => completed[c.dateStr]).length;
  return valid.length ? Math.round((done / valid.length) * 100) : 0;
}

/* ─────────────────────────────────────────────
   CSS (injected once)
───────────────────────────────────────────── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Instrument+Sans:wght@400;500;600;700&display=swap');

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html { -webkit-font-smoothing: antialiased; }
body { font-family: 'Instrument Sans', sans-serif; background: #f3f4f6; }

/* HEADER */
.hdr {
  position: sticky; top: 0; z-index: 50;
  background: rgba(255,255,255,0.88);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(0,0,0,0.07);
}
.hdr-in {
  max-width: 980px; margin: 0 auto; padding: 0 24px;
  height: 66px; display: flex; align-items: center; justify-content: space-between;
}
.logo { display: flex; align-items: center; gap: 10px; }
.logo-mark {
  width: 36px; height: 36px; border-radius: 11px;
  background: linear-gradient(135deg, #1c1c1e, #444);
  display: flex; align-items: center; justify-content: center;
  font-size: 18px; box-shadow: 0 2px 10px rgba(0,0,0,0.2);
}
.logo-txt {
  font-family: 'Bricolage Grotesque', sans-serif;
  font-size: 21px; font-weight: 800; color: #1c1c1e; letter-spacing: -0.5px;
}
.hdr-right { display: flex; align-items: center; gap: 14px; }
.today-badge {
  font-size: 13px; color: #6b7280; font-weight: 500;
  background: #f9fafb; border: 1px solid #e5e7eb;
  padding: 5px 13px; border-radius: 20px;
}
.btn-new {
  display: flex; align-items: center; gap: 7px;
  background: #1c1c1e; color: #fff; border: none; border-radius: 13px;
  padding: 10px 18px; font-size: 14px; font-weight: 600; cursor: pointer;
  font-family: 'Instrument Sans', sans-serif;
  box-shadow: 0 2px 10px rgba(0,0,0,0.2);
  transition: background .15s, transform .15s, box-shadow .15s;
}
.btn-new:hover { background: #333; transform: translateY(-1px); box-shadow: 0 5px 18px rgba(0,0,0,0.25); }
.btn-new:active { transform: translateY(0); }

/* MAIN */
.main { max-width: 980px; margin: 0 auto; padding: 36px 24px 72px; }

/* EMPTY STATE */
.empty {
  display: flex; flex-direction: column; align-items: center;
  padding: 100px 20px; text-align: center;
  animation: fadeUp .5s ease both;
}
.empty-ico {
  width: 80px; height: 80px; border-radius: 26px;
  background: linear-gradient(135deg, #e9eaec, #f3f4f6);
  display: flex; align-items: center; justify-content: center;
  font-size: 36px; margin-bottom: 24px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.07);
}
.empty h2 {
  font-family: 'Bricolage Grotesque', sans-serif;
  font-size: 22px; font-weight: 800; color: #1c1c1e; margin-bottom: 8px;
}
.empty p { font-size: 15px; color: #9ca3af; margin-bottom: 32px; max-width: 300px; line-height: 1.65; }
.btn-empty {
  background: #1c1c1e; color: #fff; border: none; border-radius: 14px;
  padding: 13px 30px; font-size: 15px; font-weight: 600; cursor: pointer;
  font-family: 'Instrument Sans', sans-serif;
  box-shadow: 0 4px 18px rgba(0,0,0,0.2);
  transition: transform .15s, box-shadow .15s;
}
.btn-empty:hover { transform: translateY(-2px); box-shadow: 0 8px 28px rgba(0,0,0,0.22); }

/* CARDS */
.cards { display: flex; flex-direction: column; gap: 18px; }
.card {
  background: #fff; border-radius: 24px; padding: 26px 26px 20px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.04), 0 4px 18px rgba(0,0,0,0.07);
  transition: box-shadow .2s, transform .2s;
  animation: fadeUp .4s ease both;
  position: relative; overflow: hidden;
}
.card::after {
  content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px;
  background: var(--pd); border-radius: 24px 24px 0 0;
  opacity: 0; transition: opacity .2s;
}
.card:hover { box-shadow: 0 2px 6px rgba(0,0,0,0.04), 0 14px 48px rgba(0,0,0,0.11); transform: translateY(-2px); }
.card:hover::after { opacity: 1; }
.card-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.card-title { display: flex; align-items: center; gap: 12px; }
.c-emoji { font-size: 28px; line-height: 1; }
.c-name {
  font-family: 'Bricolage Grotesque', sans-serif;
  font-size: 19px; font-weight: 800; color: #1c1c1e; letter-spacing: -0.3px;
}
.del-btn {
  width: 30px; height: 30px; border-radius: 9px; border: none;
  background: none; cursor: pointer; color: #d1d5db;
  display: flex; align-items: center; justify-content: center;
  transition: color .15s, background .15s;
}
.del-btn:hover { color: #ef4444; background: #fef2f2; }

/* STATS */
.stats { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; flex-wrap: wrap; }
.spill {
  display: flex; align-items: center; gap: 5px;
  background: var(--pb); border-radius: 20px; padding: 6px 12px; flex-shrink: 0;
}
.si { font-size: 13px; }
.sv { font-size: 14px; font-weight: 700; color: var(--pt); }
.sl { font-size: 12px; color: var(--pt); opacity: .65; font-weight: 500; }
.spill-prog { flex: 1; min-width: 110px; max-width: 200px; gap: 10px; }
.pbar-wrap { flex: 1; height: 6px; background: rgba(0,0,0,0.07); border-radius: 6px; overflow: hidden; }
.pbar-fill { height: 100%; border-radius: 6px; transition: width .8s cubic-bezier(.4,0,.2,1); }
.pct { font-size: 13px; font-weight: 700; color: var(--pt); white-space: nowrap; }

/* HEATMAP */
.hm-wrap { overflow-x: auto; padding-bottom: 4px; }
.hm-months { display: flex; margin-bottom: 3px; padding-left: 22px; }
.hm-mlbl {
  width: 16px; font-size: 9px; color: #9ca3af; font-weight: 600;
  letter-spacing: .2px; flex-shrink: 0; margin-right: 3px;
  overflow: visible; white-space: nowrap;
}
.hm-body { display: flex; }
.hm-days { display: flex; flex-direction: column; gap: 3px; padding-top: 1px; margin-right: 5px; }
.hm-dlbl {
  height: 14px; width: 16px; font-size: 9px; color: #c4c9d4; font-weight: 600;
  display: flex; align-items: center; justify-content: flex-end;
}
.hm-cols { display: flex; gap: 3px; }
.hm-col { display: flex; flex-direction: column; gap: 3px; }
.hm-dot {
  width: 14px; height: 14px; border-radius: 3.5px;
  transition: transform .12s ease, box-shadow .12s ease, background .09s;
  flex-shrink: 0;
}
@keyframes pop {
  0%   { transform: scale(1); }
  40%  { transform: scale(1.75); }
  70%  { transform: scale(0.88); }
  100% { transform: scale(1); }
}
.hm-dot-pop { animation: pop .35s cubic-bezier(.4,0,.2,1); }
.hm-footer { min-height: 22px; margin-top: 10px; display: flex; align-items: center; }
.hm-tip { font-size: 12px; font-weight: 500; }
.hm-legend { display: flex; align-items: center; gap: 5px; margin-left: auto; }
.leg-l { font-size: 11px; color: #d1d5db; font-weight: 500; }
.leg-dot { width: 12px; height: 12px; border-radius: 3px; flex-shrink: 0; }

/* MODAL OVERLAY */
.overlay {
  position: fixed; inset: 0;
  background: rgba(0,0,0,0.35);
  backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
  display: flex; align-items: center; justify-content: center;
  z-index: 100;
  animation: fadeIn .15s ease both;
}
.modal {
  background: #fff; border-radius: 28px; padding: 36px;
  width: min(460px, 92vw);
  box-shadow: 0 32px 80px rgba(0,0,0,0.2);
  animation: slideUp .22s cubic-bezier(.4,0,.2,1) both;
}
.modal-hdr { display: flex; align-items: center; justify-content: space-between; margin-bottom: 26px; }
.modal-ttl {
  font-family: 'Bricolage Grotesque', sans-serif;
  font-size: 24px; font-weight: 800; color: #1c1c1e; letter-spacing: -0.5px;
}
.modal-x {
  width: 32px; height: 32px; border-radius: 10px; border: none;
  background: #f3f4f6; cursor: pointer; color: #9ca3af;
  display: flex; align-items: center; justify-content: center;
  transition: background .15s, color .15s;
}
.modal-x:hover { background: #fee2e2; color: #ef4444; }
.flbl {
  display: block; font-size: 11px; font-weight: 700; color: #9ca3af;
  letter-spacing: 0.9px; text-transform: uppercase; margin-bottom: 10px; margin-top: 22px;
}
.egrid { display: flex; flex-wrap: wrap; gap: 8px; }
.ebtn {
  width: 42px; height: 42px; font-size: 21px; border-radius: 12px;
  border: 2px solid transparent; background: #f3f4f6; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: transform .12s, border-color .12s, background .12s;
}
.ebtn:hover { transform: scale(1.15); background: #e9eaec; }
.ebtn-on { border-color: #1c1c1e !important; background: #e4e5e8 !important; transform: scale(1.1) !important; }
.tinput {
  width: 100%; padding: 13px 16px; font-size: 15px;
  border: 1.5px solid #e5e7eb; border-radius: 14px; outline: none;
  font-family: 'Instrument Sans', sans-serif; color: #1c1c1e;
  transition: border-color .15s, box-shadow .15s; background: #fafafa;
}
.tinput:focus { border-color: #1c1c1e; background: #fff; box-shadow: 0 0 0 3px rgba(28,28,30,0.07); }
.tinput::placeholder { color: #d1d5db; }
.crow { display: flex; gap: 12px; }
.cswatch {
  width: 32px; height: 32px; border-radius: 50%; cursor: pointer;
  border: 3px solid transparent;
  transition: transform .12s, box-shadow .12s, border-color .12s;
  box-shadow: 0 2px 6px rgba(0,0,0,0.15);
}
.cswatch:hover { transform: scale(1.15); }
.cswatch-on { border-color: #1c1c1e !important; transform: scale(1.2) !important; box-shadow: 0 3px 12px rgba(0,0,0,0.2) !important; }
.mactions { display: flex; gap: 12px; margin-top: 28px; }
.mbtn-cancel {
  flex: 1; padding: 13px; border-radius: 14px; border: 1.5px solid #e5e7eb;
  background: #fff; font-size: 15px; font-weight: 600; color: #9ca3af; cursor: pointer;
  font-family: 'Instrument Sans', sans-serif; transition: background .15s, color .15s;
}
.mbtn-cancel:hover { background: #f9fafb; color: #6b7280; }
.mbtn-add {
  flex: 2; padding: 13px; border-radius: 14px; border: none;
  background: #d1d5db; font-size: 15px; font-weight: 700; color: #fff; cursor: pointer;
  font-family: 'Instrument Sans', sans-serif;
  transition: opacity .15s, transform .15s, box-shadow .15s;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}
.mbtn-add:not(:disabled):hover { opacity: .88; transform: translateY(-1px); box-shadow: 0 5px 18px rgba(0,0,0,0.18); }
.mbtn-add:disabled { opacity: .4; cursor: not-allowed; }

/* ANIMATIONS */
@keyframes fadeUp {
  from { opacity: 0; transform: translateY(18px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes fadeIn {
  from { opacity: 0; } to { opacity: 1; }
}
@keyframes slideUp {
  from { opacity: 0; transform: translateY(28px) scale(.96); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}

/* SCROLLBAR */
::-webkit-scrollbar { height: 4px; width: 4px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #e5e7eb; border-radius: 4px; }

/* RESPONSIVE */
@media (max-width: 600px) {
  .card { padding: 18px 14px 16px; }
  .main { padding: 20px 14px 52px; }
  .hdr-in { padding: 0 16px; }
  .today-badge { display: none; }
  .c-name { font-size: 17px; }
  .spill-prog { min-width: 90px; }
}
`;

/* ─────────────────────────────────────────────
   HEATMAP COMPONENT
───────────────────────────────────────────── */
function Heatmap({ habit, grid, monthLabels, onToggle }) {
  const pal = PALETTES[habit.colorIdx % PALETTES.length];
  const [hovered, setHovered] = useState(null);
  const [popping, setPopping] = useState(null);

  function handleClick(cell) {
    if (!cell.isPast || !cell.inYear) return;
    onToggle(habit.id, cell.dateStr);
    setPopping(cell.dateStr);
    setTimeout(() => setPopping(null), 360);
  }

  return (
    <div className="hm-wrap">
      {/* Month labels */}
      <div className="hm-months">
        <div style={{ width: 22, flexShrink: 0 }} />
        {grid.map((_, wi) => {
          const lbl = monthLabels.find(l => l.wi === wi);
          return <div key={wi} className="hm-mlbl">{lbl ? lbl.label : ""}</div>;
        })}
      </div>

      {/* Grid */}
      <div className="hm-body">
        {/* Day labels */}
        <div className="hm-days">
          {DAYS_SHORT.map((d, i) => (
            <div key={i} className="hm-dlbl">{i % 2 === 1 ? d : ""}</div>
          ))}
        </div>

        {/* Columns */}
        <div className="hm-cols">
          {grid.map((week, wi) => (
            <div key={wi} className="hm-col">
              {week.map(cell => {
                const done = !!habit.completed[cell.dateStr];
                const active = cell.isPast && cell.inYear;
                const isHov = hovered === cell.dateStr;
                const isPop = popping === cell.dateStr;

                let bg = "#ebedf0";
                let boxShadow = "none";
                let opacity = 1;
                let outline = "none";
                let cursor = "default";
                let transform = "scale(1)";

                if (!active) {
                  bg = "#f0f1f5"; opacity = 0.4;
                } else if (done) {
                  bg = pal.dot; cursor = "pointer";
                  boxShadow = isHov
                    ? `0 0 0 3px ${pal.glow}, 0 2px 8px ${pal.dot}66`
                    : `0 1px 4px ${pal.dot}55`;
                  if (isHov) transform = "scale(1.45)";
                } else {
                  bg = isHov ? pal.glow : "#ebedf0";
                  boxShadow = isHov ? `0 0 0 2px ${pal.dot}55` : "none";
                  cursor = "pointer";
                  if (isHov) transform = "scale(1.45)";
                }
                if (cell.isToday && !done) outline = `2.5px solid ${pal.dot}`;

                return (
                  <div
                    key={cell.dateStr}
                    className={`hm-dot${isPop ? " hm-dot-pop" : ""}`}
                    style={{ background: bg, boxShadow, opacity, outline, cursor, transform, outlineOffset: "1px" }}
                    onClick={() => handleClick(cell)}
                    onMouseEnter={() => active && setHovered(cell.dateStr)}
                    onMouseLeave={() => setHovered(null)}
                    title={active ? cell.dateStr : ""}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="hm-footer">
        {hovered
          ? <span className="hm-tip" style={{ color: pal.text }}>
              {hovered} — {habit.completed[hovered] ? "✅ Completed" : "○ Not done"}
            </span>
          : <span className="hm-legend">
              <span className="leg-l">Less</span>
              {["#ebedf0", "#c6e48b", "#7bc96f", pal.dot, "#196127"].map((c, i) => (
                <span key={i} className="leg-dot" style={{ background: c }} />
              ))}
              <span className="leg-l">More</span>
            </span>
        }
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   HABIT CARD
───────────────────────────────────────────── */
function HabitCard({ habit, grid, monthLabels, onToggle, onDelete, index }) {
  const pal = PALETTES[habit.colorIdx % PALETTES.length];
  const streak  = calcStreak(habit.completed);
  const longest = calcLongest(habit.completed);
  const percent = calcPercent(habit.completed, grid);
  const total   = Object.values(habit.completed).filter(Boolean).length;

  return (
    <div
      className="card"
      style={{
        "--pd": pal.dot,
        "--pb": pal.badge,
        "--pt": pal.text,
        animationDelay: `${index * 55}ms`,
      }}
    >
      {/* Header */}
      <div className="card-top">
        <div className="card-title">
          <span className="c-emoji">{habit.emoji}</span>
          <span className="c-name">{habit.name}</span>
        </div>
        <button className="del-btn" onClick={() => onDelete(habit.id)} title="Delete habit">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Stats */}
      <div className="stats">
        <div className="spill"><span className="si">🔥</span><span className="sv">{streak}</span><span className="sl">streak</span></div>
        <div className="spill"><span className="si">🏆</span><span className="sv">{longest}</span><span className="sl">best</span></div>
        <div className="spill"><span className="si">✅</span><span className="sv">{total}</span><span className="sl">done</span></div>
        <div className="spill spill-prog">
          <div className="pbar-wrap">
            <div className="pbar-fill" style={{ width: `${percent}%`, background: pal.grad }} />
          </div>
          <span className="pct">{percent}%</span>
        </div>
      </div>

      {/* Heatmap */}
      <Heatmap habit={habit} grid={grid} monthLabels={monthLabels} onToggle={onToggle} />
    </div>
  );
}

/* ─────────────────────────────────────────────
   ADD HABIT MODAL
───────────────────────────────────────────── */
function Modal({ onAdd, onClose }) {
  const [name, setName]         = useState("");
  const [emoji, setEmoji]       = useState("🎯");
  const [colorIdx, setColorIdx] = useState(0);

  function handleAdd() {
    if (!name.trim()) return;
    onAdd({ name: name.trim(), emoji, colorIdx });
    onClose();
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-hdr">
          <h2 className="modal-ttl">New Habit</h2>
          <button className="modal-x" onClick={onClose}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Emoji */}
        <label className="flbl">Icon</label>
        <div className="egrid">
          {EMOJIS.map(e => (
            <button key={e} className={`ebtn${emoji === e ? " ebtn-on" : ""}`} onClick={() => setEmoji(e)}>{e}</button>
          ))}
        </div>

        {/* Name */}
        <label className="flbl">Name</label>
        <input
          className="tinput"
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleAdd()}
          placeholder="e.g. Morning run, Read 30 mins…"
          maxLength={40}
          autoFocus
        />

        {/* Color */}
        <label className="flbl">Color</label>
        <div className="crow">
          {PALETTES.map((p, i) => (
            <button
              key={p.id}
              className={`cswatch${colorIdx === i ? " cswatch-on" : ""}`}
              style={{ background: p.dot }}
              onClick={() => setColorIdx(i)}
            />
          ))}
        </div>

        {/* Actions */}
        <div className="mactions">
          <button className="mbtn-cancel" onClick={onClose}>Cancel</button>
          <button
            className="mbtn-add"
            disabled={!name.trim()}
            style={name.trim() ? { background: PALETTES[colorIdx].grad } : {}}
            onClick={handleAdd}
          >
            Add Habit
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   ROOT APP
───────────────────────────────────────────── */
export default function App() {
  const [habits, setHabits] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ht_v5") || "[]"); }
    catch { return []; }
  });
  const [showModal, setShowModal] = useState(false);

  // Stable references computed once per render
  const grid        = buildGrid();
  const monthLabels = getMonthLabels(grid);
  const today       = new Date().toISOString().split("T")[0];
  const doneToday   = habits.filter(h => h.completed[today]).length;

  // Persist
  useEffect(() => {
    localStorage.setItem("ht_v5", JSON.stringify(habits));
  }, [habits]);

  const addHabit = useCallback(({ name, emoji, colorIdx }) => {
    setHabits(prev => [
      ...prev,
      { id: Date.now().toString(), name, emoji, colorIdx, completed: {}, createdAt: new Date().toISOString() },
    ]);
  }, []);

  const deleteHabit = useCallback(id => {
    setHabits(prev => prev.filter(h => h.id !== id));
  }, []);

  const toggleDay = useCallback((id, dateStr) => {
    setHabits(prev => prev.map(h => {
      if (h.id !== id) return h;
      const c = { ...h.completed };
      if (c[dateStr]) delete c[dateStr]; else c[dateStr] = true;
      return { ...h, completed: c };
    }));
  }, []);

  return (
    <>
      <style>{CSS}</style>

      <header className="hdr">
        <div className="hdr-in">
          <div className="logo">
            <div className="logo-mark">◎</div>
            <span className="logo-txt">Streaks</span>
          </div>
          <div className="hdr-right">
            {habits.length > 0 && (
              <span className="today-badge">{doneToday}/{habits.length} done today</span>
            )}
            <button className="btn-new" onClick={() => setShowModal(true)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              New Habit
            </button>
          </div>
        </div>
      </header>

      <main className="main">
        {habits.length === 0 ? (
          <div className="empty">
            <div className="empty-ico">◎</div>
            <h2>No habits yet</h2>
            <p>Start building consistent daily habits and watch your streaks grow.</p>
            <button className="btn-empty" onClick={() => setShowModal(true)}>
              + Add your first habit
            </button>
          </div>
        ) : (
          <div className="cards">
            {habits.map((h, i) => (
              <HabitCard
                key={h.id}
                habit={h}
                grid={grid}
                monthLabels={monthLabels}
                onToggle={toggleDay}
                onDelete={deleteHabit}
                index={i}
              />
            ))}
          </div>
        )}
      </main>

      {showModal && <Modal onAdd={addHabit} onClose={() => setShowModal(false)} />}
    </>
  );
}
