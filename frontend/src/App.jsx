import { useState, useRef } from "react";
import "./styles.css";
import ResumeAnalyzer from "./ResumeAnalyzer";

const API_BASE = import.meta.env.VITE_API_URL || "/api";
const DEMO_USER = { id: 0, name: "Demo User", email: "demo@resumeai.com" };

function getToken() {
  return localStorage.getItem("token");
}
function authHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${getToken()}`,
  };
}

const emptyResume = {
  contact: {
    name: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    website: "",
  },
  summary: "",
  experience: [
    {
      company: "",
      title: "",
      start: "",
      end: "",
      current: false,
      bullets: [""],
    },
  ],
  education: [
    { school: "", degree: "", field: "", start: "", end: "", gpa: "" },
  ],
  skills: [""],
  additional: "",
};

// ─────────────────────────────────────────────────────────────
// AUTH PAGE
// ─────────────────────────────────────────────────────────────
function AuthPage({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "", name: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(
        API_BASE + (mode === "login" ? "/auth/login" : "/auth/register"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            mode === "login"
              ? { email: form.email, password: form.password }
              : form,
          ),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Auth failed");
      localStorage.setItem("token", data.token);
      onAuth(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-bg-circle c1" />
      <div className="auth-bg-circle c2" />
      <div className="auth-card">
        <div className="logo-mark">R</div>
        <h1>ResumeAI</h1>
        <p className="tagline">Tailor your resume with AI precision</p>
        <div className="tab-row">
          <button
            className={mode === "login" ? "tab active" : "tab"}
            onClick={() => setMode("login")}
          >
            Sign In
          </button>
          <button
            className={mode === "register" ? "tab active" : "tab"}
            onClick={() => setMode("register")}
          >
            Register
          </button>
        </div>
        <form onSubmit={submit}>
          {mode === "register" && (
            <input
              className="field"
              placeholder="Full Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          )}
          <input
            className="field"
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <input
            className="field"
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
          {error && <p className="err">{error}</p>}
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading
              ? "Please wait…"
              : mode === "login"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>
        <div className="demo-divider">
          <span>or</span>
        </div>
        <button
          className="btn-demo"
          onClick={() => {
            localStorage.setItem("token", "demo");
            onAuth(DEMO_USER);
          }}
        >
          Try Demo — no account needed
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// RESUME SELECT PAGE
// ─────────────────────────────────────────────────────────────
function ResumeSelectPage({
  onUploadNew,
  onBuildNew,
  onAnalyze,
  onSignOut,
  userName,
}) {
  const ref = useRef();
  const [drag, setDrag] = useState(false);

  function handleFile(f) {
    if (f) onUploadNew(f);
  }

  return (
    <div className="select-page">
      <div className="select-topbar">
        <div className="header-left">
          <div className="logo-sm">R</div>
          <span className="brand">ResumeAI</span>
        </div>
        <div className="header-right">
          <span className="user-name">{userName}</span>
          <button className="nav-btn signout" onClick={onSignOut}>
            Sign Out
          </button>
        </div>
      </div>

      <div className="select-header">
        <div className="logo-mark" style={{ margin: "0 auto 1.25rem" }}>
          R
        </div>
        <h2>How would you like to start?</h2>
        <p>Upload an existing resume or build a new one step by step</p>
      </div>

      <div className="select-two-col">
        <div
          className={`select-big-card upload-card${drag ? " drag-over" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0]); }}
          onClick={() => ref.current.click()}
        >
          <input ref={ref} type="file" accept=".pdf,.docx" hidden onChange={(e) => handleFile(e.target.files[0])} />
          <div className="big-card-icon upload-icon-bg">⬆</div>
          <p className="big-card-title">Upload Resume and Let AI do the work</p>
          <p className="big-card-sub">PDF or DOCX · Drag & drop or click to browse</p>
        </div>

        <div className="select-big-card build-card" onClick={onBuildNew}>
          <div className="big-card-icon build-icon-bg">✎</div>
          <p className="big-card-title">Use Existing Info to Create your Resume</p>
          <p className="big-card-sub">Fill in your details step by step with a live document preview</p>
        </div>

        <div className="select-big-card" onClick={onAnalyze}>
          <div className="big-card-icon" style={{ background: "#e8f5e9", color: "#2e7d32" }}>◎</div>
          <p className="big-card-title">Analyze Match</p>
          <p className="big-card-sub">See how well your resume matches a job description</p>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// LIVE PREVIEW — word-doc style
// ─────────────────────────────────────────────────────────────
function LivePreview({ data }) {
  const { contact, summary, experience, education, skills, additional } = data;
  const hasAny =
    contact.name ||
    summary ||
    experience[0]?.company ||
    education[0]?.school ||
    skills[0];

  return (
    <div className="preview-doc">
      <div className="preview-contact">
        <h1 className="preview-name">
          {contact.name || <span className="preview-placeholder">Your Name</span>}
        </h1>
        <div className="preview-contact-row">
          {[contact.email, contact.phone, contact.location, contact.linkedin, contact.website]
            .filter(Boolean)
            .map((v, i) => <span key={i}>{v}</span>)}
        </div>
      </div>

      {summary && (
        <div className="preview-section">
          <div className="preview-section-title">Summary</div>
          <p className="preview-body">{summary}</p>
        </div>
      )}

      {experience.some((e) => e.company || e.title) && (
        <div className="preview-section">
          <div className="preview-section-title">Experience</div>
          {experience.map((exp, i) =>
            exp.company || exp.title ? (
              <div key={i} className="preview-entry">
                <div className="preview-entry-header">
                  <span className="preview-entry-main">
                    {exp.title}{exp.company ? ` — ${exp.company}` : ""}
                  </span>
                  <span className="preview-entry-date">
                    {exp.start}{exp.start && (exp.current ? " – Present" : exp.end ? ` – ${exp.end}` : "")}
                  </span>
                </div>
                <ul className="preview-bullets">
                  {exp.bullets.filter((b) => b.trim()).map((b, j) => <li key={j}>{b}</li>)}
                </ul>
              </div>
            ) : null,
          )}
        </div>
      )}

      {education.some((e) => e.school || e.degree) && (
        <div className="preview-section">
          <div className="preview-section-title">Education</div>
          {education.map((edu, i) =>
            edu.school || edu.degree ? (
              <div key={i} className="preview-entry">
                <div className="preview-entry-header">
                  <span className="preview-entry-main">
                    {edu.degree}{edu.field ? ` in ${edu.field}` : ""}{edu.school ? ` — ${edu.school}` : ""}
                  </span>
                  <span className="preview-entry-date">
                    {edu.start}{edu.start && edu.end ? ` – ${edu.end}` : ""}
                  </span>
                </div>
                {edu.gpa && <p className="preview-body">GPA: {edu.gpa}</p>}
              </div>
            ) : null,
          )}
        </div>
      )}

      {skills.some((s) => s.trim()) && (
        <div className="preview-section">
          <div className="preview-section-title">Skills</div>
          <div className="preview-skills">
            {skills.filter((s) => s.trim()).map((s, i) => (
              <span key={i} className="preview-skill-tag">{s}</span>
            ))}
          </div>
        </div>
      )}

      {additional && (
        <div className="preview-section">
          <div className="preview-section-title">Additional Information</div>
          <p className="preview-body">{additional}</p>
        </div>
      )}

      {!hasAny && (
        <p className="preview-empty">Your resume will appear here as you fill in the form →</p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// STEP: CONTACT
// ─────────────────────────────────────────────────────────────
function StepContact({ data, onChange }) {
  const f = data.contact;
  const set = (k, v) => onChange({ ...data, contact: { ...f, [k]: v } });
  return (
    <div className="step-form">
      <h3 className="step-form-title">Contact Information</h3>
      <div className="field-row">
        <div className="field-group"><label>Full Name *</label><input className="field" placeholder="Nitin Paudel" value={f.name} onChange={(e) => set("name", e.target.value)} /></div>
        <div className="field-group"><label>Email *</label><input className="field" type="email" placeholder="nitin@email.com" value={f.email} onChange={(e) => set("email", e.target.value)} /></div>
      </div>
      <div className="field-row">
        <div className="field-group"><label>Phone</label><input className="field" placeholder="+1 (555) 000-0000" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></div>
        <div className="field-group"><label>Location</label><input className="field" placeholder="Mankato, MN" value={f.location} onChange={(e) => set("location", e.target.value)} /></div>
      </div>
      <div className="field-row">
        <div className="field-group"><label>LinkedIn</label><input className="field" placeholder="linkedin.com/in/username" value={f.linkedin} onChange={(e) => set("linkedin", e.target.value)} /></div>
        <div className="field-group"><label>Website / Portfolio</label><input className="field" placeholder="yoursite.com" value={f.website} onChange={(e) => set("website", e.target.value)} /></div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// STEP: EDUCATION
// ─────────────────────────────────────────────────────────────
function StepEducation({ data, onChange }) {
  const list = data.education;
  const set = (i, k, v) => onChange({ ...data, education: list.map((e, idx) => (idx === i ? { ...e, [k]: v } : e)) });
  const add = () => onChange({ ...data, education: [...list, { school: "", degree: "", field: "", start: "", end: "", gpa: "" }] });
  const del = (i) => onChange({ ...data, education: list.filter((_, idx) => idx !== i) });
  return (
    <div className="step-form">
      <h3 className="step-form-title">Education</h3>
      {list.map((edu, i) => (
        <div key={i} className="entry-card">
          <div className="entry-card-header">
            <span>Education {list.length > 1 ? i + 1 : ""}</span>
            {list.length > 1 && <button className="remove-btn" onClick={() => del(i)}>Remove</button>}
          </div>
          <div className="field-row">
            <div className="field-group"><label>School / University *</label><input className="field" placeholder="Minnesota State University" value={edu.school} onChange={(e) => set(i, "school", e.target.value)} /></div>
            <div className="field-group"><label>Degree *</label><input className="field" placeholder="Bachelor of Science" value={edu.degree} onChange={(e) => set(i, "degree", e.target.value)} /></div>
          </div>
          <div className="field-row">
            <div className="field-group"><label>Field of Study</label><input className="field" placeholder="Computer Science" value={edu.field} onChange={(e) => set(i, "field", e.target.value)} /></div>
            <div className="field-group"><label>GPA (optional)</label><input className="field" placeholder="3.8" value={edu.gpa} onChange={(e) => set(i, "gpa", e.target.value)} /></div>
          </div>
          <div className="field-row">
            <div className="field-group"><label>Start Year</label><input className="field" placeholder="2020" value={edu.start} onChange={(e) => set(i, "start", e.target.value)} /></div>
            <div className="field-group"><label>End Year</label><input className="field" placeholder="2024" value={edu.end} onChange={(e) => set(i, "end", e.target.value)} /></div>
          </div>
        </div>
      ))}
      <button className="add-btn" onClick={add}>+ Add Another Education</button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// STEP: EXPERIENCE
// ─────────────────────────────────────────────────────────────
function StepExperience({ data, onChange }) {
  const list = data.experience;
  const set = (i, k, v) => onChange({ ...data, experience: list.map((e, idx) => (idx === i ? { ...e, [k]: v } : e)) });
  const setBullet = (i, j, v) => onChange({ ...data, experience: list.map((e, idx) => idx !== i ? e : { ...e, bullets: e.bullets.map((b, bi) => (bi === j ? v : b)) }) });
  const addBullet = (i) => onChange({ ...data, experience: list.map((e, idx) => idx === i ? { ...e, bullets: [...e.bullets, ""] } : e) });
  const delBullet = (i, j) => onChange({ ...data, experience: list.map((e, idx) => idx !== i ? e : { ...e, bullets: e.bullets.filter((_, bi) => bi !== j) }) });
  const add = () => onChange({ ...data, experience: [...list, { company: "", title: "", start: "", end: "", current: false, bullets: [""] }] });
  const del = (i) => onChange({ ...data, experience: list.filter((_, idx) => idx !== i) });

  return (
    <div className="step-form">
      <h3 className="step-form-title">Work Experience</h3>
      {list.map((exp, i) => (
        <div key={i} className="entry-card">
          <div className="entry-card-header">
            <span>Position {list.length > 1 ? i + 1 : ""}</span>
            {list.length > 1 && <button className="remove-btn" onClick={() => del(i)}>Remove</button>}
          </div>
          <div className="field-row">
            <div className="field-group"><label>Job Title *</label><input className="field" placeholder="Software Engineer" value={exp.title} onChange={(e) => set(i, "title", e.target.value)} /></div>
            <div className="field-group"><label>Company *</label><input className="field" placeholder="Acme Corp" value={exp.company} onChange={(e) => set(i, "company", e.target.value)} /></div>
          </div>
          <div className="field-row">
            <div className="field-group"><label>Start Date</label><input className="field" placeholder="Jan 2022" value={exp.start} onChange={(e) => set(i, "start", e.target.value)} /></div>
            <div className="field-group"><label>End Date</label><input className="field" placeholder="Dec 2024" value={exp.end} onChange={(e) => set(i, "end", e.target.value)} disabled={exp.current} /></div>
          </div>
          <label className="checkbox-label">
            <input type="checkbox" checked={exp.current} onChange={(e) => set(i, "current", e.target.checked)} />
            I currently work here
          </label>
          <div className="bullets-section">
            <label>Responsibilities / Achievements</label>
            {exp.bullets.map((b, j) => (
              <div key={j} className="bullet-row">
                <span className="bullet-dot">•</span>
                <input className="field bullet-field" placeholder="Describe what you did and the impact…" value={b} onChange={(e) => setBullet(i, j, e.target.value)} />
                {exp.bullets.length > 1 && <button className="remove-bullet" onClick={() => delBullet(i, j)}>✕</button>}
              </div>
            ))}
            <button className="add-bullet-btn" onClick={() => addBullet(i)}>+ Add bullet</button>
          </div>
        </div>
      ))}
      <button className="add-btn" onClick={add}>+ Add Another Position</button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// STEP: SKILLS
// ─────────────────────────────────────────────────────────────
function StepSkills({ data, onChange }) {
  const list = data.skills;
  const set = (i, v) => onChange({ ...data, skills: list.map((s, idx) => (idx === i ? v : s)) });
  const add = () => onChange({ ...data, skills: [...list, ""] });
  const del = (i) => onChange({ ...data, skills: list.filter((_, idx) => idx !== i) });
  return (
    <div className="step-form">
      <h3 className="step-form-title">Skills</h3>
      <p className="step-hint">Add each skill separately — they appear as tags on your resume.</p>
      <div className="skills-grid">
        {list.map((s, i) => (
          <div key={i} className="skill-row">
            <input className="field" placeholder={`Skill (e.g. Python)`} value={s} onChange={(e) => set(i, e.target.value)} />
            {list.length > 1 && <button className="remove-bullet" onClick={() => del(i)}>✕</button>}
          </div>
        ))}
      </div>
      <button className="add-btn" onClick={add}>+ Add Skill</button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// STEP: SUMMARY & ADDITIONAL
// ─────────────────────────────────────────────────────────────
function StepAdditional({ data, onChange }) {
  return (
    <div className="step-form">
      <h3 className="step-form-title">Summary & Additional Info</h3>
      <div className="field-group" style={{ marginBottom: "1.5rem" }}>
        <label>Professional Summary</label>
        <p className="step-hint">A 2–4 sentence overview of who you are and what you bring.</p>
        <textarea className="jd-area" rows={4} placeholder="Results-driven software engineer with 3+ years of experience…" value={data.summary} onChange={(e) => onChange({ ...data, summary: e.target.value })} />
      </div>
      <div className="field-group">
        <label>Additional Information</label>
        <p className="step-hint">Certifications, languages, awards, volunteer work, hobbies…</p>
        <textarea className="jd-area" rows={4} placeholder="Certified AWS Solutions Architect · Fluent in English and Nepali…" value={data.additional} onChange={(e) => onChange({ ...data, additional: e.target.value })} />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// RESUME BUILDER
// ─────────────────────────────────────────────────────────────
const STEPS = ["Contact", "Education", "Experience", "Skills", "Summary", "Review"];

function ResumeBuilder({ onDone, onBack }) {
  const [step, setStep] = useState(0);
  const [resumeData, setResumeData] = useState(emptyResume);
  const isReview = step === STEPS.length - 1;
  const stepForms = [
    <StepContact key="c" data={resumeData} onChange={setResumeData} />,
    <StepEducation key="e" data={resumeData} onChange={setResumeData} />,
    <StepExperience key="x" data={resumeData} onChange={setResumeData} />,
    <StepSkills key="s" data={resumeData} onChange={setResumeData} />,
    <StepAdditional key="a" data={resumeData} onChange={setResumeData} />,
  ];

  return (
    <div className="builder-shell">
      <div className="builder-topbar">
        <button className="nav-btn" onClick={step === 0 ? onBack : () => setStep((s) => s - 1)}>← Back</button>
        <div className="builder-steps">
          {STEPS.map((s, i) => (
            <div key={i} className="stepper-item" onClick={() => setStep(i)}>
              <div className={`stepper-circle${i === step ? " active" : i < step ? " done" : ""}`}>
                {i < step ? "✓" : i + 1}
              </div>
              <span className={`stepper-label${i === step ? " active" : i < step ? " done" : ""}`}>{s}</span>
              {i < STEPS.length - 1 && <span className="stepper-arrow">›</span>}
            </div>
          ))}
        </div>
        <div style={{ width: 80 }} />
      </div>

      <div className={`builder-body${isReview ? " review-mode" : ""}`}>
        {!isReview && (
          <div className="builder-form-panel">
            <div className="builder-form-scroll">{stepForms[step]}</div>
            <div className="step-nav-row">
              <button className="btn-outline" onClick={step === 0 ? onBack : () => setStep((s) => s - 1)}>← Back</button>
              <button className="btn-primary step-next-btn" onClick={() => setStep((s) => s + 1)}>
                {step === STEPS.length - 2 ? "Review Resume →" : "Continue →"}
              </button>
            </div>
          </div>
        )}
        <div className={`builder-preview-panel${isReview ? " preview-full" : ""}`}>
          <div className="preview-topbar">
            <span className="preview-label">{isReview ? "Your Resume — Review & Confirm" : "Live Preview"}</span>
            {isReview && (
              <div className="review-actions">
                <button className="btn-outline" onClick={() => setStep(0)}>← Edit</button>
                <button className="btn-primary" onClick={() => onDone(resumeData)}>✦ Use this Resume</button>
              </div>
            )}
          </div>
          <div className="preview-scroll">
            <LivePreview data={resumeData} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// DROP ZONE
// ─────────────────────────────────────────────────────────────
function DropZone({ file, setFile }) {
  const ref = useRef();
  const [drag, setDrag] = useState(false);
  return (
    <div
      className={`drop-zone${drag ? " drag-over" : ""}${file ? " has-file" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); }}
      onClick={() => ref.current.click()}
    >
      <input ref={ref} type="file" accept=".pdf,.docx" hidden onChange={(e) => setFile(e.target.files[0])} />
      {file ? (
        <div className="file-info">
          <span className="file-icon">📄</span>
          <span className="file-name">{file.name}</span>
          <button className="remove-file" onClick={(e) => { e.stopPropagation(); setFile(null); }}>✕</button>
        </div>
      ) : (
        <>
          <div className="drop-icon">⬆</div>
          <p className="drop-label">Drop your resume here</p>
          <span className="drop-sub">PDF or DOCX · Click to browse</span>
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// PROGRESS BAR
// ─────────────────────────────────────────────────────────────
function ProgressBar({ step }) {
  const steps = ["Parsing", "Analyzing JD", "Rebuilding", "Done"];
  return (
    <div className="progress-wrap">
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${(step / (steps.length - 1)) * 100}%` }} />
      </div>
      {steps.map((s, i) => (
        <div key={i} className={`progress-step${i < step ? " done" : i === step ? " active" : ""}`}>
          <div className="step-dot">{i < step ? "✓" : i + 1}</div>
          <span>{s}</span>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// DIFF VIEW — fallback if JSON parse fails
// ─────────────────────────────────────────────────────────────
function DiffView({ original, rebuilt }) {
  const [side, setSide] = useState("rebuilt");
  return (
    <div className="diff-wrap">
      <div className="diff-tabs">
        <button className={side === "original" ? "dtab active" : "dtab"} onClick={() => setSide("original")}>Original</button>
        <button className={side === "rebuilt" ? "dtab active" : "dtab"} onClick={() => setSide("rebuilt")}>Rebuilt ✦</button>
        <button className={side === "split" ? "dtab active" : "dtab"} onClick={() => setSide("split")}>Split View</button>
      </div>
      {side === "split" ? (
        <div className="split-view">
          <div className="split-pane"><p className="pane-label">Original</p><pre className="resume-text">{original}</pre></div>
          <div className="split-pane rebuilt-pane"><p className="pane-label">Rebuilt</p><pre className="resume-text">{rebuilt}</pre></div>
        </div>
      ) : (
        <pre className={`resume-text solo${side === "rebuilt" ? " rebuilt-bg" : ""}`}>{side === "original" ? original : rebuilt}</pre>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// HISTORY
// ─────────────────────────────────────────────────────────────
function History({ jobs, onSelect }) {
  if (!jobs.length) return <p className="empty-state">No previous jobs yet.</p>;
  return (
    <ul className="history-list">
      {jobs.map((j) => (
        <li key={j.id} className="history-item" onClick={() => onSelect(j)}>
          <div className="history-left">
            <span className="history-file">{j.original_filename}</span>
            <span className={`history-status status-${j.status}`}>{j.status}</span>
          </div>
          <div className="history-right">
            {j.ats_score && <span className="ats-badge">ATS {j.ats_score}%</span>}
            <span className="history-date">{new Date(j.created_at).toLocaleDateString()}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

// ─────────────────────────────────────────────────────────────
// RESULT PREVIEW — renders rebuilt resume using LivePreview
// ─────────────────────────────────────────────────────────────
function ResultPreview({ rebuiltText, originalText }) {
  let builtData = null;
  try {
    builtData = JSON.parse(rebuiltText);
  } catch {}

  if (builtData && builtData.contact) {
    return (
      <div className="result-preview-wrap">
        <div className="result-preview-label">Rebuilt Resume</div>
        <div style={{ background: "#f0f0ec", borderRadius: "0 0 12px 12px", padding: "1.5rem" }}>
          <LivePreview data={builtData} />
        </div>
      </div>
    );
  }

  // Fallback to plain text diff if JSON parse fails
  return (
    <DiffView
      original={originalText || "Original not available."}
      rebuilt={rebuiltText || ""}
    />
  );
}

// ─────────────────────────────────────────────────────────────
// MAIN APP
// ─────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);
  const [screen, setScreen] = useState("select");
  const [resumeFile, setResumeFile] = useState(null);
  const [tab, setTab] = useState("new");
  const [jdText, setJdText] = useState("");
  const [jdUrl, setJdUrl] = useState("");
  const [jdMode, setJdMode] = useState("text");
  const [processing, setProcessing] = useState(false);
  const [progressStep, setProgressStep] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);

  async function loadHistory() {
    try {
      const res = await fetch(API_BASE + "/jobs", { headers: authHeaders() });
      const data = await res.json();
      setHistory(data.jobs || []);
    } catch {
      setHistory([]);
    }
  }

  function signOut() {
    localStorage.removeItem("token");
    setUser(null);
    setScreen("select");
    setResult(null);
    setResumeFile(null);
  }

  async function handleSubmit() {
    if (!resumeFile) { setError("Please select a resume."); return; }
    if (!jdText && !jdUrl) { setError("Please provide a job description."); return; }
    setError(""); setProcessing(true); setProgressStep(0); setResult(null);
    try {
      const formData = new FormData();
      formData.append("resume", resumeFile);
      formData.append("jd_text", jdMode === "text" ? jdText : "");
      formData.append("jd_url", jdMode === "url" ? jdUrl : "");
      setProgressStep(1);
      const res = await fetch(API_BASE + "/jobs/create", {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setProgressStep(2);
      let done = false;
      while (!done) {
        await new Promise((r) => setTimeout(r, 2500));
        const poll = await fetch(API_BASE + `/jobs/${data.job_id}`, { headers: authHeaders() });
        const pd = await poll.json();
        if (pd.job.status === "completed") { setProgressStep(3); setResult(pd.job); done = true; }
        else if (pd.job.status === "failed") throw new Error("AI processing failed.");
      }
    } catch (err) { setError(err.message); }
    finally { setProcessing(false); }
  }

  async function downloadResult(format) {
    const res = await fetch(API_BASE + `/jobs/${result.id}/download?format=${format}`, { headers: authHeaders() });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `rebuilt_resume.${format}`; a.click();
    URL.revokeObjectURL(url);
  }

  function resetAll() {
    setResult(null); setResumeFile(null); setJdText(""); setJdUrl("");
    setProgressStep(0); setError(""); setScreen("select");
  }

  if (!user)
    return <AuthPage onAuth={(u) => { setUser(u); loadHistory(); }} />;

  if (screen === "select")
    return (
      <ResumeSelectPage
        onUploadNew={(f) => { setResumeFile(f); setScreen("main"); }}
        onBuildNew={() => setScreen("builder")}
        onAnalyze={() => setScreen("analyzer")}
        userName={user.name}
        onSignOut={signOut}
      />
    );

  if (screen === "builder")
    return (
      <ResumeBuilder
        onBack={() => setScreen("select")}
        onDone={(builtData) => {
          const blob = new Blob([JSON.stringify(builtData)], { type: "application/json" });
          setResumeFile(new File([blob], "built_resume.json", { type: "application/json" }));
          setScreen("main");
        }}
      />
    );

  if (screen === "analyzer")
    return <ResumeAnalyzer onBack={() => setScreen("select")} />;

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <div className="logo-sm">R</div>
          <span className="brand">ResumeAI</span>
        </div>
        <nav className="nav">
          <button className={tab === "new" ? "nav-btn active" : "nav-btn"} onClick={() => setTab("new")}>New Job</button>
          <button className={tab === "history" ? "nav-btn active" : "nav-btn"} onClick={() => { setTab("history"); loadHistory(); }}>History</button>
        </nav>
        <div className="header-right">
          <span className="user-name">{user.name}</span>
          <button className="nav-btn" onClick={resetAll}>← Change Resume</button>
          <button className="nav-btn signout" onClick={signOut}>Sign Out</button>
        </div>
      </header>

      <main className="main">
        {tab === "new" && (
          <div className="new-job">
            {!result && !processing && (
              <>
                <div className="resume-chip">
                  <span>📄</span>
                  <span className="chip-name">{resumeFile?.name || "Built resume"}</span>
                  <button onClick={resetAll}>Change</button>
                </div>
                <div className="form-grid">
                  <div className="form-col" style={{ maxWidth: 620 }}>
                    <p className="section-label">Job Description</p>
                    <div className="jd-mode-row">
                      <button className={jdMode === "text" ? "mode-btn active" : "mode-btn"} onClick={() => setJdMode("text")}>Paste Text</button>
                      <button className={jdMode === "url" ? "mode-btn active" : "mode-btn"} onClick={() => setJdMode("url")}>Job URL</button>
                    </div>
                    {jdMode === "text" ? (
                      <textarea className="jd-area" rows={12} placeholder="Paste the full job description here…" value={jdText} onChange={(e) => setJdText(e.target.value)} />
                    ) : (
                      <input className="field" placeholder="https://careers.company.com/job/..." value={jdUrl} onChange={(e) => setJdUrl(e.target.value)} />
                    )}
                  </div>
                </div>
                {error && <p className="err">{error}</p>}
                <button className="btn-primary submit-btn" onClick={handleSubmit}>✦ &nbsp;Rebuild My Resume</button>
              </>
            )}

            {processing && (
              <div className="processing">
                <div className="spin-ring" />
                <h2>AI is rebuilding your resume…</h2>
                <p className="processing-sub">This usually takes 20–40 seconds</p>
                <ProgressBar step={progressStep} />
              </div>
            )}

            {result && (
              <div className="result-section">
                <div className="result-header">
                  <div className="result-title-row">
                    <h2>Resume Rebuilt ✓</h2>
                    {result.ats_score != null && (
                      <div className="ats-score-badge">
                        <span className="ats-label">ATS Score</span>
                        <span className="ats-value">{result.ats_score}%</span>
                      </div>
                    )}
                  </div>
                  <div className="result-actions">
                    <button className="btn-outline" onClick={() => downloadResult("pdf")}>⬇ Download PDF</button>
                    <button className="btn-outline" onClick={() => downloadResult("docx")}>⬇ Download DOCX</button>
                    <button className="btn-secondary" onClick={resetAll}>+ New Job</button>
                  </div>
                </div>

                {/* ── Rebuilt resume rendered in word-doc format ── */}
                <ResultPreview
                  rebuiltText={result.rebuilt_resume_text}
                  originalText={result.parsed_resume_text}
                />
              </div>
            )}
          </div>
        )}

        {tab === "history" && (
          <div className="history-section">
            <p className="section-label" style={{ marginBottom: "1rem" }}>Your Rebuild History</p>
            <History jobs={history} onSelect={(j) => { setResult(j); setTab("new"); }} />
          </div>
        )}
      </main>
    </div>
  );
}