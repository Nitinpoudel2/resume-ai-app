// ResumeAnalyzer.jsx — Dashboard version
import { useState, useRef, useEffect } from "react";
import "./ResumeAnalyzer.css";

const API_BASE = import.meta.env.VITE_API_URL || "/api";

// ─── Animated Number ──────────────────────────────────────────
function AnimatedNumber({ target }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = target / 40;
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setVal(target); clearInterval(timer); }
      else setVal(Math.floor(start));
    }, 20);
    return () => clearInterval(timer);
  }, [target]);
  return <>{val}</>;
}

// ─── Circular Gauge ───────────────────────────────────────────
function CircularGauge({ score, size = 160, stroke = 12 }) {
  const r      = (size - stroke) / 2;
  const circ   = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color  = score >= 75 ? "#00e5a0" : score >= 50 ? "#ffc94d" : "#ff5c5c";

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
      <circle
        cx={size/2} cy={size/2} r={r}
        fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round"
        transform={`rotate(-90 ${size/2} ${size/2})`}
        style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(.4,0,.2,1)", filter: `drop-shadow(0 0 8px ${color}60)` }}
      />
      <text x={size/2} y={size/2 - 8} textAnchor="middle" fontSize={size * 0.2} fontWeight="700"
        fill={color} fontFamily="DM Mono, monospace">
        <AnimatedNumber target={score} />
      </text>
      <text x={size/2} y={size/2 + 14} textAnchor="middle" fontSize="11" fill="rgba(255,255,255,0.4)" fontFamily="Sora, sans-serif">
        % match
      </text>
    </svg>
  );
}

// ─── Mini Bar ─────────────────────────────────────────────────
function MiniBar({ label, score, delay = 0 }) {
  const [width, setWidth] = useState(0);
  const color = score >= 75 ? "#00e5a0" : score >= 50 ? "#ffc94d" : "#ff5c5c";
  useEffect(() => {
    const t = setTimeout(() => setWidth(score), 100 + delay);
    return () => clearTimeout(t);
  }, [score]);
  return (
    <div className="mini-bar">
      <div className="mini-bar-header">
        <span className="mini-bar-label">{label}</span>
        <span className="mini-bar-score" style={{ color }}>{score}%</span>
      </div>
      <div className="mini-bar-track">
        <div className="mini-bar-fill" style={{ width: `${width}%`, background: `linear-gradient(90deg, ${color}99, ${color})`, boxShadow: `0 0 10px ${color}50` }} />
      </div>
    </div>
  );
}

// ─── Keyword Pill ─────────────────────────────────────────────
function Pill({ word, found }) {
  return (
    <span className={`pill ${found ? "pill-found" : "pill-missing"}`}>
      <span className="pill-dot">{found ? "●" : "○"}</span>
      {word}
    </span>
  );
}

// ─── Drop Zone ────────────────────────────────────────────────
function DropZone({ file, setFile }) {
  const ref  = useRef();
  const [drag, setDrag] = useState(false);
  return (
    <div
      className={`dz${drag ? " dz-drag" : ""}${file ? " dz-done" : ""}`}
      onDragOver={e => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={e => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); }}
      onClick={() => ref.current.click()}
    >
      <input ref={ref} type="file" accept=".pdf,.docx" hidden onChange={e => setFile(e.target.files[0])} />
      {file ? (
        <div className="dz-file">
          <span className="dz-file-icon">📄</span>
          <span className="dz-file-name">{file.name}</span>
          <button className="dz-remove" onClick={e => { e.stopPropagation(); setFile(null); }}>✕</button>
        </div>
      ) : (
        <>
          <div className="dz-icon">⬆</div>
          <p className="dz-label">Drop resume here</p>
          <p className="dz-sub">PDF or DOCX · Click to browse</p>
        </>
      )}
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────
export default function ResumeAnalyzer({ onBack }) {
  const [resumeFile, setResumeFile] = useState(null);
  const [jdText,     setJdText]     = useState("");
  const [loading,    setLoading]    = useState(false);
  const [result,     setResult]     = useState(null);
  const [error,      setError]      = useState("");

  async function handleAnalyze() {
    if (!resumeFile)       { setError("Please upload your resume."); return; }
    if (!jdText.trim())    { setError("Please paste a job description."); return; }
    setError(""); setLoading(true); setResult(null);
    try {
      const form = new FormData();
      form.append("resume",  resumeFile);
      form.append("jd_text", jdText);
      const res  = await fetch(API_BASE + "/analyze", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Analysis failed");
      setResult(data);
    } catch (err) { setError(err.message); }
    finally       { setLoading(false); }
  }

  // ── INPUT SCREEN ──────────────────────────────────────────
  if (!result && !loading) return (
    <div className="az-shell">
      <header className="az-header">
        <button className="az-header-back" onClick={onBack}>← Back</button>
        <div className="az-header-brand">
          <span className="az-brand-dot" />
          Resume Analyzer
        </div>
        <div style={{ width: 80 }} />
      </header>

      <div className="az-input-page">
        <div className="az-input-hero">
          <h1>Resume Match Analyzer</h1>
          <p>Upload your resume and paste a job description to see your match score, missing keywords, and actionable suggestions.</p>
        </div>

        <div className="az-input-cards">
          {/* Resume upload card */}
          <div className="az-input-card">
            <div className="az-input-card-label">
              <span className="az-card-num">01</span> Your Resume
            </div>
            <DropZone file={resumeFile} setFile={setResumeFile} />
          </div>

          {/* JD card */}
          <div className="az-input-card">
            <div className="az-input-card-label">
              <span className="az-card-num">02</span> Job Description
            </div>
            <textarea
              className="az-jd-input"
              placeholder="Paste the full job description here…"
              value={jdText}
              onChange={e => setJdText(e.target.value)}
            />
          </div>
        </div>

        {error && <p className="az-err">{error}</p>}

        <button className="az-run-btn" onClick={handleAnalyze}>
          <span className="az-run-dot" />
          Run Analysis
        </button>
      </div>
    </div>
  );

  // ── LOADING SCREEN ────────────────────────────────────────
  if (loading) return (
    <div className="az-shell">
      <header className="az-header">
        <div style={{ width: 80 }} />
        <div className="az-header-brand"><span className="az-brand-dot" />Resume Analyzer</div>
        <div style={{ width: 80 }} />
      </header>
      <div className="az-loading-screen">
        <div className="az-loading-ring">
          <div className="az-loading-inner" />
        </div>
        <h2>Analyzing your resume</h2>
        <div className="az-loading-steps">
          {["Extracting resume content", "Parsing job requirements", "Comparing keywords", "Generating insights"].map((s, i) => (
            <div key={i} className="az-loading-step" style={{ animationDelay: `${i * 0.4}s` }}>
              <span className="az-step-dot" />
              {s}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ── DASHBOARD ─────────────────────────────────────────────
  const { overallScore, summary, sectionScores, foundKeywords, missingKeywords, suggestions } = result;
  const scoreColor = overallScore >= 75 ? "#00e5a0" : overallScore >= 50 ? "#ffc94d" : "#ff5c5c";
  const scoreLabel = overallScore >= 75 ? "Strong Match" : overallScore >= 50 ? "Moderate Match" : "Needs Work";

  return (
    <div className="az-shell">
      <header className="az-header">
        <button className="az-header-back" onClick={() => { setResult(null); setResumeFile(null); setJdText(""); }}>← New Analysis</button>
        <div className="az-header-brand"><span className="az-brand-dot" />Resume Analyzer</div>
        <button className="az-header-back" onClick={onBack}>Exit</button>
      </header>

      <div className="az-dashboard">

        {/* ── Row 1: Score + Summary + Quick stats ── */}
        <div className="az-row az-row-top">

          {/* Score card */}
          <div className="az-card az-card-score">
            <div className="az-card-label">Overall Match</div>
            <CircularGauge score={overallScore} />
            <div className="az-score-verdict" style={{ color: scoreColor }}>{scoreLabel}</div>
          </div>

          {/* Summary card */}
          <div className="az-card az-card-summary">
            <div className="az-card-label">AI Analysis Summary</div>
            <p className="az-summary-text">{summary}</p>
            <div className="az-summary-stats">
              <div className="az-stat-box" style={{ "--accent": "#00e5a0" }}>
                <span className="az-stat-val">{foundKeywords.length}</span>
                <span className="az-stat-name">Keywords Found</span>
              </div>
              <div className="az-stat-box" style={{ "--accent": "#ff5c5c" }}>
                <span className="az-stat-val">{missingKeywords.length}</span>
                <span className="az-stat-name">Keywords Missing</span>
              </div>
              <div className="az-stat-box" style={{ "--accent": "#ffc94d" }}>
                <span className="az-stat-val">{suggestions.length}</span>
                <span className="az-stat-name">Suggestions</span>
              </div>
            </div>
          </div>

          {/* Section scores card */}
          <div className="az-card az-card-sections">
            <div className="az-card-label">Section Breakdown</div>
            <div className="az-bars">
              {sectionScores.map((s, i) => (
                <MiniBar key={i} label={s.section} score={s.score} delay={i * 100} />
              ))}
            </div>
          </div>
        </div>

        {/* ── Row 2: Keywords ── */}
        <div className="az-row az-row-keywords">

          {/* Found keywords */}
          <div className="az-card az-card-kw">
            <div className="az-card-label">
              <span className="az-kw-dot found-dot" />
              Found in Resume
              <span className="az-kw-count found-count">{foundKeywords.length}</span>
            </div>
            <div className="az-pills">
              {foundKeywords.length > 0
                ? foundKeywords.map((w, i) => <Pill key={i} word={w} found={true} />)
                : <p className="az-empty">No matching keywords found</p>
              }
            </div>
          </div>

          {/* Missing keywords */}
          <div className="az-card az-card-kw">
            <div className="az-card-label">
              <span className="az-kw-dot missing-dot" />
              Missing from Resume
              <span className="az-kw-count missing-count">{missingKeywords.length}</span>
            </div>
            <div className="az-pills">
              {missingKeywords.length > 0
                ? missingKeywords.map((w, i) => <Pill key={i} word={w} found={false} />)
                : <p className="az-empty">No missing keywords — great job!</p>
              }
            </div>
          </div>
        </div>

        {/* ── Row 3: Suggestions ── */}
        <div className="az-row az-row-suggestions">
          <div className="az-card az-card-suggestions">
            <div className="az-card-label">💡 Improvement Suggestions</div>
            <div className="az-suggestions-grid">
              {suggestions.map((s, i) => (
                <div key={i} className="az-suggestion">
                  <div className="az-suggestion-num" style={{ background: `${scoreColor}20`, color: scoreColor }}>{i + 1}</div>
                  <p className="az-suggestion-text">{s}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}