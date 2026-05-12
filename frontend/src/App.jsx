import { useState, useEffect } from "react";

const API = "http://localhost:8001";

const IMPACT_COLORS = {
  HIGH:   { bg: "#2d1515", border: "#ff5252", badge: "#ff5252", text: "#ff5252" },
  MEDIUM: { bg: "#2d2010", border: "#ff9800", badge: "#ff9800", text: "#ff9800" },
};

export default function App() {
  const [stories, setStories]           = useState([]);
  const [selected, setSelected]         = useState("");
  const [loading, setLoading]           = useState(false);
  const [result, setResult]             = useState(null);
  const [error, setError]               = useState("");
  const [expandedTC, setExpandedTC]     = useState(null);
  const [expandedFW, setExpandedFW]     = useState(null);

  const fetchStories = () => {
    fetch(`${API}/userstories`)
      .then(r => r.json())
      .then(d => {
        const list = d.stories || [];
        setStories(list);
        if (list.length > 0 && !selected) setSelected(list[0]);
      })
      .catch(() => setError("Cannot reach backend at " + API + " — is the server running?"));
  };

  useEffect(() => { fetchStories(); }, []);

  const analyse = async () => {
    if (!selected) return;
    setLoading(true);
    setError("");
    setResult(null);
    setExpandedTC(null);
    setExpandedFW(null);
    try {
      const res = await fetch(`${API}/analyse`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ story_file: selected }),
      });
      if (!res.ok) throw new Error(await res.text());
      setResult(await res.json());
    } catch (e) {
      setError("Analysis failed: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#0d1b2a", color: "#fff", fontFamily: "Inter, system-ui, sans-serif" }}>

      {/* ── Header ── */}
      <div style={{ background: "#0d1b2a", borderBottom: "1px solid #1e3048", padding: "16px 32px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 36, height: 36, background: "linear-gradient(135deg, #0072ff, #00c6ff)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
            🎯
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 18 }}>Impact-Based Testing Analyzer</div>
            <div style={{ fontSize: 11, color: "#607d8b" }}>
              Local &nbsp;•&nbsp; No cloud dependency &nbsp;•&nbsp; sentence-transformers
            </div>
          </div>
        </div>
        <div style={{ fontSize: 12, color: "#607d8b" }}>
          {stories.length} story file{stories.length !== 1 ? "s" : ""} in&nbsp;
          <code style={{ color: "#00c6ff", fontSize: 11 }}>userstory/</code>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 24px" }}>

        {/* ── Story selector ── */}
        <div style={card()}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
            <span style={{ fontSize: 20 }}>📂</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>Select User Story to Analyse</div>
              <div style={{ fontSize: 12, color: "#607d8b" }}>
                Drop <code style={{ color: "#00c6ff" }}>.txt</code> or <code style={{ color: "#00c6ff" }}>.md</code> files into the <code style={{ color: "#00c6ff" }}>userstory/</code> folder, then click Refresh
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <select
              value={selected}
              onChange={e => { setSelected(e.target.value); setResult(null); setError(""); }}
              style={{ flex: 1, minWidth: 260, background: "#0a1628", border: "1px solid #1e3048", borderRadius: 8, color: "#fff", padding: "10px 14px", fontSize: 14, outline: "none", cursor: "pointer" }}
            >
              {stories.length === 0
                ? <option value="">-- No story files found in userstory/ --</option>
                : stories.map(s => <option key={s} value={s}>{s}</option>)
              }
            </select>
            <button onClick={fetchStories} style={btn("#1e3048", "#607d8b")}>↻ Refresh</button>
            <button
              onClick={analyse}
              disabled={loading || !selected}
              style={{ ...btn("#0072ff", "#fff"), padding: "10px 28px", fontSize: 15, fontWeight: 700, opacity: (!selected || loading) ? 0.5 : 1 }}
            >
              {loading ? "⏳ Analysing..." : "🔍 Analyse Impact"}
            </button>
          </div>

          {/* Story preview after analysis */}
          {result && (
            <div style={{ marginTop: 14, background: "#0a1628", borderRadius: 8, padding: "12px 14px", fontSize: 13, color: "#b0bec5", borderLeft: "3px solid #0072ff" }}>
              <div style={{ fontSize: 10, color: "#607d8b", fontWeight: 700, letterSpacing: 1, marginBottom: 6 }}>STORY CONTENT</div>
              <div style={{ whiteSpace: "pre-line", lineHeight: 1.6 }}>{result.story_text}</div>
            </div>
          )}
        </div>

        {/* ── Error ── */}
        {error && (
          <div style={{ background: "#2d1515", border: "1px solid #ff5252", borderRadius: 10, padding: "12px 16px", marginTop: 16, color: "#ff5252", fontSize: 13 }}>
            ❌ {error}
          </div>
        )}

        {/* ── Loading ── */}
        {loading && (
          <div style={card()}>
            <div style={{ textAlign: "center", padding: "48px 0" }}>
              <div style={{ fontSize: 36, marginBottom: 12 }}>🔍</div>
              <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 6 }}>Analysing impact...</div>
              <div style={{ color: "#607d8b", fontSize: 13 }}>
                Scanning test cases &amp; framework files &nbsp;•&nbsp; Computing semantic similarity
              </div>
            </div>
          </div>
        )}

        {/* ── Results ── */}
        {result && (
          <>
            {/* Keywords */}
            <div style={{ ...card(), paddingBottom: 14 }}>
              <div style={{ fontSize: 11, color: "#607d8b", fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>
                EXTRACTED KEYWORDS FROM STORY
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {result.story_keywords?.map(k => (
                  <span key={k} style={{ background: "#0a1628", border: "1px solid #1e3048", borderRadius: 16, padding: "3px 10px", fontSize: 11, color: "#00c6ff" }}>
                    {k}
                  </span>
                ))}
              </div>
            </div>

            {/* Metrics row */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: 10, marginTop: 14 }}>
              {[
                { label: "TCs Scanned",        value: result.summary.total_tcs_scanned,      color: "#607d8b" },
                { label: "Impacted TCs",        value: result.summary.impacted_tcs_count,     color: "#ff9800", sub: `${result.summary.high_tcs} HIGH` },
                { label: "FW Files Scanned",    value: result.summary.total_fw_files_scanned, color: "#607d8b" },
                { label: "Impacted FW Files",   value: result.summary.impacted_fw_count,      color: "#ff5252", sub: `${result.summary.high_fw} HIGH` },
                { label: "New TCs Required",    value: result.summary.new_tcs_suggested,      color: "#00e676" },
                { label: "New Scripts Required",value: result.summary.new_scripts_suggested,  color: "#9c27b0" },
              ].map(m => (
                <div key={m.label} style={{ background: "#162333", borderRadius: 10, padding: "16px 12px", border: "1px solid #1e3048", textAlign: "center" }}>
                  <div style={{ fontSize: 28, fontWeight: 700, color: m.color }}>{m.value}</div>
                  <div style={{ fontSize: 10, color: "#607d8b", fontWeight: 700, letterSpacing: 0.5, marginTop: 3 }}>{m.label}</div>
                  {m.sub && <div style={{ fontSize: 10, color: m.color, marginTop: 2 }}>{m.sub}</div>}
                </div>
              ))}
            </div>

            {/* ── Section 1: Impacted Test Cases ── */}
            <Section title="Impacted Test Cases" count={result.impacted_test_cases.length} icon="📋" color="#ff9800">
              {result.impacted_test_cases.length === 0
                ? <Empty text="No existing test cases are impacted by this story" />
                : result.impacted_test_cases.map((tc, i) => {
                    const c   = IMPACT_COLORS[tc.impact] || IMPACT_COLORS.MEDIUM;
                    const key = `tc_${i}`;
                    const open = expandedTC === key;
                    return (
                      <div key={key} style={{ background: c.bg, border: `1px solid ${c.border}`, borderRadius: 8, marginBottom: 8, overflow: "hidden" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", cursor: "pointer" }}
                          onClick={() => setExpandedTC(open ? null : key)}>
                          <ImpactBadge level={tc.impact} color={c.badge} />
                          <div style={{ fontWeight: 700, fontSize: 12, minWidth: 110, color: "#00c6ff" }}>{tc.tc_id}</div>
                          <div style={{ flex: 1, fontSize: 13 }}>{tc.title}</div>
                          <div style={{ fontSize: 11, color: "#607d8b", whiteSpace: "nowrap" }}>{tc.source_file}</div>
                          <Score v={tc.similarity_score} />
                          <Caret open={open} />
                        </div>
                        {open && (
                          <div style={{ borderTop: `1px solid ${c.border}`, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
                            {tc.steps    && <Field label="Test Steps"       value={tc.steps} />}
                            {tc.expected && <Field label="Expected Result"  value={tc.expected} />}
                            <Callout color={c.border} label="SUGGESTED UPDATE" text={tc.update_suggestion} />
                          </div>
                        )}
                      </div>
                    );
                  })
              }
            </Section>

            {/* ── Section 2: Impacted Framework Files ── */}
            <Section title="Impacted Automation Framework Files" count={result.impacted_framework_files.length} icon="⚙️" color="#ff5252">
              {result.impacted_framework_files.length === 0
                ? <Empty text="No automation framework files are impacted by this story" />
                : result.impacted_framework_files.map((fw, i) => {
                    const c   = IMPACT_COLORS[fw.impact] || IMPACT_COLORS.MEDIUM;
                    const key = `fw_${i}`;
                    const open = expandedFW === key;
                    return (
                      <div key={key} style={{ background: c.bg, border: `1px solid ${c.border}`, borderRadius: 8, marginBottom: 8, overflow: "hidden" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", cursor: "pointer" }}
                          onClick={() => setExpandedFW(open ? null : key)}>
                          <ImpactBadge level={fw.impact} color={c.badge} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 700, fontSize: 13 }}>{fw.file_name}</div>
                            <div style={{ fontSize: 11, color: "#607d8b" }}>{fw.file_type} — {fw.file_path}</div>
                          </div>
                          <ActionBadge action={fw.action} />
                          <Score v={fw.similarity_score} />
                          <Caret open={open} />
                        </div>
                        {open && (
                          <div style={{ borderTop: `1px solid ${c.border}`, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
                            <Callout color={c.border} label="WHAT TO DO" text={fw.guidance} />
                            {fw.missing_elements?.length > 0 && (
                              <div style={{ background: "#0a1628", borderRadius: 6, padding: "10px 12px", borderLeft: "3px solid #ff5252" }}>
                                <div style={{ fontSize: 10, color: "#ff5252", fontWeight: 700, letterSpacing: 1, marginBottom: 8 }}>MISSING ELEMENTS TO ADD</div>
                                {fw.missing_elements.map((el, j) => (
                                  <div key={j} style={{ fontSize: 12, color: "#b0bec5", marginBottom: 4 }}>• {el}</div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
              }
            </Section>

            {/* ── Section 3: New Test Cases Required ── */}
            <Section title="New Test Cases Required" count={result.new_test_cases_required.length} icon="🆕" color="#00e676">
              {result.new_test_cases_required.length === 0
                ? <Empty text="All story scenarios appear to be covered by existing test cases" />
                : result.new_test_cases_required.map((tc, i) => (
                    <div key={i} style={{ background: "#0a1f14", border: "1px solid #00e67640", borderRadius: 8, padding: "14px 16px", marginBottom: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                        <span style={{ background: "#00e676", color: "#000", borderRadius: 6, padding: "2px 10px", fontSize: 11, fontWeight: 800 }}>
                          {tc.suggested_tc_id}
                        </span>
                        <span style={{ fontWeight: 700, fontSize: 13 }}>{tc.title}</span>
                      </div>
                      <Field label="Suggested Steps"   value={tc.suggested_steps} />
                      <Field label="Expected Result"   value={tc.expected_result} />
                      <div style={{ fontSize: 11, color: "#607d8b", marginTop: 6 }}>Reason: {tc.reason}</div>
                    </div>
                  ))
              }
            </Section>

            {/* ── Section 4: New Scripts Required ── */}
            <Section title="New Automation Scripts Required" count={result.new_scripts_required.length} icon="📝" color="#9c27b0">
              {result.new_scripts_required.length === 0
                ? <Empty text="No new automation scripts identified — existing framework covers this story" />
                : result.new_scripts_required.map((s, i) => (
                    <div key={i} style={{ background: "#1a0d2e", border: "1px solid #9c27b040", borderRadius: 8, padding: "14px 16px", marginBottom: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                        <span style={{ background: "#9c27b0", color: "#fff", borderRadius: 6, padding: "2px 10px", fontSize: 11, fontWeight: 800 }}>
                          {s.file_type}
                        </span>
                        <span style={{ fontWeight: 700, fontSize: 13, color: "#00c6ff" }}>{s.suggested_file}</span>
                      </div>
                      <div style={{ fontSize: 12, color: "#b0bec5", marginBottom: 6 }}>{s.template_hint}</div>
                      <div style={{ fontSize: 11, color: "#607d8b" }}>Reason: {s.reason}</div>
                    </div>
                  ))
              }
            </Section>
          </>
        )}

        <div style={{ height: 48 }} />
      </div>
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Section({ title, count, icon, color, children }) {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ marginTop: 16 }}>
      <div
        style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", background: "#162333", borderRadius: open ? "10px 10px 0 0" : 10, border: "1px solid #1e3048", cursor: "pointer", userSelect: "none" }}
        onClick={() => setOpen(!open)}
      >
        <span style={{ fontSize: 18 }}>{icon}</span>
        <span style={{ fontWeight: 700, fontSize: 15, flex: 1 }}>{title}</span>
        <span style={{ background: color + "33", color, border: `1px solid ${color}55`, borderRadius: 12, padding: "2px 10px", fontSize: 12, fontWeight: 700 }}>
          {count}
        </span>
        <Caret open={open} />
      </div>
      {open && (
        <div style={{ background: "#0f1d2e", border: "1px solid #1e3048", borderTop: "none", borderRadius: "0 0 10px 10px", padding: "14px 16px" }}>
          {children}
        </div>
      )}
    </div>
  );
}

function ImpactBadge({ level, color }) {
  return (
    <div style={{ background: color, color: "#000", borderRadius: 6, padding: "2px 10px", fontSize: 11, fontWeight: 800, minWidth: 58, textAlign: "center" }}>
      {level}
    </div>
  );
}

function ActionBadge({ action }) {
  const colors = {
    UPDATE:          "#ff9800",
    ADD_TEST:        "#00c6ff",
    UPDATE_TEST:     "#ff9800",
    ADD_LOCATORS:    "#00e676",
    REVIEW:          "#607d8b",
    REVIEW_LOCATORS: "#607d8b",
  };
  const c = colors[action] || "#607d8b";
  return (
    <span style={{ background: c + "22", color: c, border: `1px solid ${c}55`, borderRadius: 6, padding: "2px 8px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>
      {action}
    </span>
  );
}

function Score({ v }) {
  return <span style={{ fontSize: 10, color: "#607d8b", whiteSpace: "nowrap" }}>score: {v}</span>;
}

function Caret({ open }) {
  return <span style={{ fontSize: 13, color: "#607d8b" }}>{open ? "▲" : "▼"}</span>;
}

function Field({ label, value }) {
  return (
    <div style={{ marginBottom: 4 }}>
      <div style={{ fontSize: 10, color: "#607d8b", fontWeight: 700, letterSpacing: 0.8, marginBottom: 3 }}>{label.toUpperCase()}</div>
      <div style={{ fontSize: 12, color: "#b0bec5", whiteSpace: "pre-line", lineHeight: 1.6 }}>{value}</div>
    </div>
  );
}

function Callout({ color, label, text }) {
  return (
    <div style={{ background: "#0a1628", borderRadius: 6, padding: "10px 12px", borderLeft: `3px solid ${color}` }}>
      <div style={{ fontSize: 10, color, fontWeight: 700, letterSpacing: 1, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 12, color: "#b0bec5" }}>{text}</div>
    </div>
  );
}

function Empty({ text }) {
  return (
    <div style={{ textAlign: "center", padding: "24px 0", color: "#607d8b", fontSize: 13 }}>
      ✓ {text}
    </div>
  );
}

function card() {
  return { background: "#162333", borderRadius: 12, padding: "20px 22px", border: "1px solid #1e3048", marginTop: 16 };
}

function btn(bg, color, fontSize = 13) {
  return { background: bg, color, border: "none", borderRadius: 7, padding: "7px 14px", fontSize, cursor: "pointer", fontFamily: "inherit", fontWeight: 600 };
}
