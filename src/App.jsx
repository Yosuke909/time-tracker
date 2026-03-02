import { useState, useEffect, useMemo, useCallback } from "react";

// ── localStorage helpers ──
function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn("localStorage save failed:", e);
  }
}

function usePersistentState(key, fallback) {
  const [state, setState] = useState(() => loadFromStorage(key, fallback));
  useEffect(() => { saveToStorage(key, state); }, [key, state]);
  return [state, setState];
}

// ── Constants ──
const DEFAULT_CATEGORIES = [
  { id: "midashinami", name: "身支度", color: "#F59E0B" },
  { id: "shokuji", name: "食事", color: "#EF4444" },
  { id: "suimin", name: "睡眠", color: "#6366F1" },
  { id: "sumaho", name: "スマホ", color: "#EC4899" },
  { id: "kyukei", name: "休憩", color: "#8B5CF6" },
  { id: "jugyo", name: "授業", color: "#3B82F6" },
  { id: "gakko_benkyo", name: "学校の勉強", color: "#0891B2" },
  { id: "kyomi_benkyo", name: "興味の勉強", color: "#0D9488" },
  { id: "undo", name: "運動", color: "#16A34A" },
  { id: "tomodachi", name: "友達", color: "#EA580C" },
  { id: "dokusho", name: "読書", color: "#9333EA" },
  { id: "nikki", name: "日記", color: "#64748B" },
  { id: "detech", name: "DeTech", color: "#0891B2" },
  { id: "eigo_coaching", name: "英語コーチング", color: "#C026D3" },
  { id: "other_biz", name: "その他ビジネス", color: "#78716C" },
];

const DAYS_JP = ["月", "火", "水", "木", "金", "土", "日"];

function getWeekDates(weekNum, year = 2025) {
  const jan1 = new Date(year, 0, 1);
  const dayOfWeek = jan1.getDay();
  const mondayOffset = dayOfWeek <= 1 ? 1 - dayOfWeek : 8 - dayOfWeek;
  const firstMonday = new Date(year, 0, 1 + mondayOffset);
  const weekStart = new Date(firstMonday);
  weekStart.setDate(firstMonday.getDate() + (weekNum - 1) * 7);
  const dates = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    dates.push(d);
  }
  return dates;
}

function generateId() {
  return Math.random().toString(36).substr(2, 9);
}

function timeToMinutes(t) {
  if (!t) return 0;
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

// ── Icons ──
const PlusIcon = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="8" y1="3" x2="8" y2="13" /><line x1="3" y1="8" x2="13" y2="8" />
  </svg>
);
const TrashIcon = () => (
  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M2 4h12M5.3 4V2.7a1 1 0 011-1h3.4a1 1 0 011 1V4M6.3 7v4M9.7 7v4M3.3 4l.9 9a1.3 1.3 0 001.3 1.2h5a1.3 1.3 0 001.3-1.2l.9-9" />
  </svg>
);
const DownloadIcon = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M8 2v8m0 0l-3-3m3 3l3-3M2 12v1.5a1 1 0 001 1h10a1 1 0 001-1V12" />
  </svg>
);
const UploadIcon = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M8 10V2m0 0L5 5m3-3l3 3M2 12v1.5a1 1 0 001 1h10a1 1 0 001-1V12" />
  </svg>
);

// ── Styles ──
const FONT = `'Noto Sans JP', -apple-system, BlinkMacSystemFont, sans-serif`;

const inputStyle = {
  background: "#fff",
  border: "1px solid #E2E8F0",
  borderRadius: 8,
  padding: "8px 11px",
  color: "#1E293B",
  fontSize: 13,
  fontFamily: FONT,
  outline: "none",
  transition: "border-color 0.15s",
};

const thStyle = {
  padding: "10px 8px",
  textAlign: "center",
  borderBottom: "2px solid #F1F5F9",
  color: "#64748B",
  fontWeight: 600,
  fontSize: 11,
};

const tdStyle = {
  padding: "9px 8px",
  textAlign: "center",
  borderBottom: "1px solid #F8FAFC",
};

// ── Main App ──
export default function App() {
  const [categories, setCategories] = usePersistentState("tt_categories", DEFAULT_CATEGORIES);
  const [entries, setEntries] = usePersistentState("tt_entries", {});
  const [currentWeek, setCurrentWeek] = useState(1);
  const [view, setView] = useState("input");
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatColor, setNewCatColor] = useState("#3B82F6");
  const [editingEntry, setEditingEntry] = useState(null);
  const [entryForm, setEntryForm] = useState({ startTime: "09:00", endTime: "10:00", category: "", content: "" });
  const [analysisRange, setAnalysisRange] = useState({ from: 1, to: 4 });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const now = new Date();
    const jan1 = new Date(now.getFullYear(), 0, 1);
    const dayOfYear = Math.floor((now - jan1) / 86400000);
    const weekNum = Math.min(52, Math.max(1, Math.ceil((dayOfYear + jan1.getDay()) / 7)));
    setCurrentWeek(weekNum);
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const getEntriesForDay = useCallback((weekNum, dayIdx) => {
    return entries[`${weekNum}-${dayIdx}`] || [];
  }, [entries]);

  const addEntry = (dayIdx) => {
    if (!entryForm.category) return;
    const key = `${currentWeek}-${dayIdx}`;
    const startMin = timeToMinutes(entryForm.startTime);
    const endMin = timeToMinutes(entryForm.endTime);
    const duration = endMin > startMin ? endMin - startMin : 0;
    const newEntry = {
      id: generateId(),
      startTime: entryForm.startTime,
      endTime: entryForm.endTime,
      duration,
      category: entryForm.category,
      content: entryForm.content,
    };
    setEntries(prev => ({ ...prev, [key]: [...(prev[key] || []), newEntry] }));
    setEditingEntry(null);
    setEntryForm({ startTime: entryForm.endTime, endTime: "10:00", category: "", content: "" });
    showToast("追加しました ✓");
  };

  const deleteEntry = (weekNum, dayIdx, entryId) => {
    const key = `${weekNum}-${dayIdx}`;
    setEntries(prev => ({ ...prev, [key]: (prev[key] || []).filter(e => e.id !== entryId) }));
  };

  const addCategory = () => {
    if (!newCatName.trim()) return;
    const id = newCatName.toLowerCase().replace(/\s/g, "_") + "_" + generateId();
    setCategories(prev => [...prev, { id, name: newCatName.trim(), color: newCatColor }]);
    setNewCatName("");
    showToast("カテゴリを追加 ✓");
  };

  const removeCategory = (id) => setCategories(prev => prev.filter(c => c.id !== id));
  const getCategoryById = (id) => categories.find(c => c.id === id);

  // ── Export / Import ──
  const exportData = () => {
    const data = { categories, entries, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `time-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click(); URL.revokeObjectURL(url);
    showToast("エクスポート完了 ✓");
  };

  const importData = () => {
    const input = document.createElement("input");
    input.type = "file"; input.accept = ".json";
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target.result);
          if (data.categories) setCategories(data.categories);
          if (data.entries) setEntries(data.entries);
          showToast("インポート完了 ✓");
        } catch { showToast("エラー: ファイルが正しくありません"); }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const clearAllData = () => {
    if (window.confirm("全てのデータを削除しますか？")) {
      setEntries({}); setCategories(DEFAULT_CATEGORIES);
      showToast("リセット完了");
    }
  };

  const exportCSV = () => {
    let csv = "週,曜日,開始時刻,終了時刻,所要時間(分),所要時間(h),カテゴリ,内容\n";
    for (let w = 1; w <= 52; w++) {
      for (let d = 0; d < 7; d++) {
        (entries[`${w}-${d}`] || []).forEach(e => {
          const cat = getCategoryById(e.category);
          csv += `Week ${w},${DAYS_JP[d]},${e.startTime},${e.endTime},${e.duration},${(e.duration / 60).toFixed(2)},${cat?.name || ""},${e.content || ""}\n`;
        });
      }
    }
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `time-tracker-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
    showToast("CSV出力完了 ✓");
  };

  // ── Analysis ──
  const analysisData = useMemo(() => {
    const data = {};
    categories.forEach(cat => { data[cat.id] = 0; });
    for (let w = analysisRange.from; w <= analysisRange.to; w++) {
      for (let d = 0; d < 7; d++) {
        (entries[`${w}-${d}`] || []).forEach(e => {
          if (data[e.category] !== undefined) data[e.category] += e.duration;
        });
      }
    }
    return data;
  }, [entries, categories, analysisRange]);

  const totalMinutes = useMemo(() => Object.values(analysisData).reduce((a, b) => a + b, 0), [analysisData]);
  const maxMinutes = useMemo(() => Math.max(...Object.values(analysisData), 1), [analysisData]);

  const weeklyBreakdown = useMemo(() => {
    const weeks = [];
    for (let w = analysisRange.from; w <= analysisRange.to; w++) {
      const weekData = {};
      categories.forEach(cat => { weekData[cat.id] = 0; });
      for (let d = 0; d < 7; d++) {
        (entries[`${w}-${d}`] || []).forEach(e => {
          if (weekData[e.category] !== undefined) weekData[e.category] += e.duration;
        });
      }
      weeks.push({ week: w, data: weekData });
    }
    return weeks;
  }, [entries, categories, analysisRange]);

  // ── Button helpers ──
  const tabBtn = (key, label) => ({
    padding: "8px 16px", borderRadius: 10, border: "none", cursor: "pointer",
    fontSize: 13, fontWeight: 600, fontFamily: FONT, transition: "all 0.2s",
    background: view === key ? "#1E293B" : "transparent",
    color: view === key ? "#fff" : "#94A3B8",
    boxShadow: view === key ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
  });

  return (
    <div style={{
      fontFamily: FONT,
      background: "#F8FAFC",
      minHeight: "100vh",
      color: "#1E293B",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@300;400;500;600;700&display=swap" rel="stylesheet" />

      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", top: 20, right: 20, zIndex: 9999,
          background: "#1E293B", color: "#fff",
          padding: "10px 20px", borderRadius: 10, fontSize: 13, fontWeight: 500,
          fontFamily: FONT, boxShadow: "0 8px 30px rgba(0,0,0,0.12)",
          animation: "fadeIn 0.3s ease",
        }}>{toast}</div>
      )}
      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(-10px); } to { opacity:1; transform:translateY(0); } }
        input:focus, select:focus { border-color: #3B82F6 !important; box-shadow: 0 0 0 3px rgba(59,130,246,0.1) !important; }
        ::selection { background: #BFDBFE; }
      `}</style>

      {/* ── Header ── */}
      <div style={{
        background: "#fff",
        borderBottom: "1px solid #E2E8F0",
        padding: "12px 24px",
        position: "sticky", top: 0, zIndex: 100,
        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      }}>
        <div style={{ maxWidth: 1400, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 22 }}>⏱</span>
            <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0F172A", letterSpacing: "-0.03em" }}>
              Time Tracker
            </h1>
          </div>

          <div style={{ display: "flex", gap: 4, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ background: "#F1F5F9", borderRadius: 12, padding: 3, display: "flex", gap: 2 }}>
              <button onClick={() => setView("input")} style={tabBtn("input", "入力")}>📝 入力</button>
              <button onClick={() => setView("analysis")} style={tabBtn("analysis", "分析")}>📊 分析</button>
            </div>

            <button onClick={() => setShowCategoryManager(!showCategoryManager)} style={{
              padding: "8px 14px", borderRadius: 10, cursor: "pointer",
              fontSize: 13, fontWeight: 500, fontFamily: FONT, marginLeft: 6,
              background: showCategoryManager ? "#EEF2FF" : "#F1F5F9",
              border: showCategoryManager ? "1px solid #C7D2FE" : "1px solid #E2E8F0",
              color: showCategoryManager ? "#4F46E5" : "#64748B",
            }}>⚙ カテゴリ</button>

            <div style={{ display: "flex", gap: 3, marginLeft: 6 }}>
              <button onClick={exportData} title="JSONバックアップ" style={iconBtnStyle}><DownloadIcon /></button>
              <button onClick={importData} title="JSONインポート" style={iconBtnStyle}><UploadIcon /></button>
              <button onClick={exportCSV} title="CSV出力" style={{ ...iconBtnStyle, fontSize: 11, fontWeight: 600, fontFamily: FONT, padding: "6px 10px" }}>CSV</button>
            </div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1400, margin: "0 auto", padding: "20px 24px" }}>

        {/* ── Category Manager ── */}
        {showCategoryManager && (
          <div style={{
            background: "#fff", border: "1px solid #E2E8F0",
            borderRadius: 16, padding: 22, marginBottom: 20,
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: "#334155" }}>カテゴリ管理</h3>
              <button onClick={clearAllData} style={{
                background: "#FEF2F2", border: "1px solid #FECACA",
                borderRadius: 8, padding: "5px 12px", color: "#DC2626", fontSize: 12,
                cursor: "pointer", fontFamily: FONT, fontWeight: 500,
              }}>全リセット</button>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
              {categories.map(cat => (
                <div key={cat.id} style={{
                  display: "flex", alignItems: "center", gap: 7,
                  background: "#F8FAFC", borderRadius: 10, padding: "6px 12px",
                  border: "1px solid #E2E8F0",
                }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: cat.color }} />
                  <span style={{ fontSize: 13, fontWeight: 500, color: "#334155" }}>{cat.name}</span>
                  <button onClick={() => removeCategory(cat.id)} style={{
                    background: "none", border: "none", color: "#CBD5E1", cursor: "pointer",
                    padding: 2, display: "flex",
                  }} onMouseEnter={e => e.target.style.color = "#EF4444"}
                     onMouseLeave={e => e.target.style.color = "#CBD5E1"}>
                    <TrashIcon />
                  </button>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <input type="color" value={newCatColor} onChange={e => setNewCatColor(e.target.value)}
                style={{ width: 38, height: 38, border: "2px solid #E2E8F0", borderRadius: 10, cursor: "pointer", background: "#fff", padding: 2 }} />
              <input placeholder="新しいカテゴリ名" value={newCatName}
                onChange={e => setNewCatName(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addCategory()}
                style={{ ...inputStyle, flex: 1, minWidth: 150 }} />
              <button onClick={addCategory} style={{
                background: "#1E293B", border: "none", borderRadius: 10, padding: "9px 18px",
                color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: FONT,
                display: "flex", alignItems: "center", gap: 5,
              }}><PlusIcon /> 追加</button>
            </div>
          </div>
        )}

        {/* ══════════ INPUT VIEW ══════════ */}
        {view === "input" && (
          <>
            {/* Week nav */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button onClick={() => setCurrentWeek(Math.max(1, currentWeek - 1))} style={navBtnStyle}>◀</button>
                <div style={{
                  background: "#fff", border: "1px solid #E2E8F0",
                  borderRadius: 12, padding: "10px 24px", textAlign: "center",
                  boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
                }}>
                  <span style={{ fontSize: 20, fontWeight: 700, color: "#0F172A" }}>Week {currentWeek}</span>
                </div>
                <button onClick={() => setCurrentWeek(Math.min(52, currentWeek + 1))} style={navBtnStyle}>▶</button>
              </div>
              <select value={currentWeek} onChange={e => setCurrentWeek(Number(e.target.value))}
                style={{ ...inputStyle, width: 110 }}>
                {Array.from({ length: 52 }, (_, i) => i + 1).map(w => (
                  <option key={w} value={w}>Week {w}</option>
                ))}
              </select>
            </div>

            {/* Day cards - only weekday name, no date */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}>
              {DAYS_JP.map((dayName, dayIdx) => {
                const dayEntries = getEntriesForDay(currentWeek, dayIdx);
                const totalDay = dayEntries.reduce((s, e) => s + e.duration, 0);
                const isAdding = editingEntry === dayIdx;
                const isWeekend = dayIdx >= 5;

                return (
                  <div key={dayIdx} style={{
                    background: "#fff",
                    border: "1px solid #E2E8F0",
                    borderRadius: 14, overflow: "hidden",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                    transition: "box-shadow 0.2s",
                  }}>
                    {/* Day header */}
                    <div style={{
                      background: isWeekend ? "#FFF7ED" : "#F8FAFC",
                      padding: "12px 16px",
                      borderBottom: "1px solid #F1F5F9",
                      display: "flex", justifyContent: "space-between", alignItems: "center",
                    }}>
                      <span style={{
                        fontSize: 16, fontWeight: 700,
                        color: dayIdx === 5 ? "#2563EB" : dayIdx === 6 ? "#DC2626" : "#0F172A",
                      }}>
                        {dayName}
                      </span>
                      {totalDay > 0 && (
                        <span style={{
                          fontSize: 11, color: "#94A3B8", fontWeight: 500,
                          background: "#F1F5F9", padding: "2px 8px", borderRadius: 6,
                        }}>
                          {Math.floor(totalDay / 60)}h {totalDay % 60}m
                        </span>
                      )}
                    </div>

                    {/* Entries */}
                    <div style={{ padding: "8px 12px", minHeight: 44 }}>
                      {dayEntries.sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)).map(entry => {
                        const cat = getCategoryById(entry.category);
                        return (
                          <div key={entry.id} style={{
                            display: "flex", alignItems: "center", gap: 6,
                            padding: "8px 10px", marginBottom: 6,
                            background: `${cat?.color || "#64748B"}0A`,
                            borderLeft: `3px solid ${cat?.color || "#94A3B8"}`,
                            borderRadius: "0 8px 8px 0",
                          }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                                <span style={{
                                  background: `${cat?.color || "#64748B"}15`,
                                  color: cat?.color || "#64748B",
                                  padding: "2px 8px", borderRadius: 5, fontSize: 11, fontWeight: 600,
                                }}>{cat?.name || "?"}</span>
                                <span style={{ color: "#94A3B8", fontSize: 11 }}>
                                  {entry.startTime} → {entry.endTime}
                                </span>
                                <span style={{ color: "#CBD5E1", fontSize: 10 }}>({entry.duration}分)</span>
                              </div>
                              {entry.content && (
                                <div style={{ color: "#64748B", fontSize: 12, marginTop: 2 }}>{entry.content}</div>
                              )}
                            </div>
                            <button onClick={() => deleteEntry(currentWeek, dayIdx, entry.id)} style={{
                              background: "none", border: "none", color: "#CBD5E1", cursor: "pointer",
                              padding: 3, display: "flex",
                            }} onMouseEnter={e => e.currentTarget.style.color = "#EF4444"}
                               onMouseLeave={e => e.currentTarget.style.color = "#CBD5E1"}>
                              <TrashIcon />
                            </button>
                          </div>
                        );
                      })}

                      {/* Add form */}
                      {isAdding ? (
                        <div style={{
                          background: "#F8FAFC", borderRadius: 10, padding: 12,
                          border: "1px solid #E2E8F0", marginTop: 4,
                        }}>
                          <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                            <input type="time" value={entryForm.startTime}
                              onChange={e => setEntryForm(p => ({ ...p, startTime: e.target.value }))}
                              style={{ ...inputStyle, flex: 1 }} />
                            <span style={{ color: "#CBD5E1", alignSelf: "center", fontSize: 13 }}>→</span>
                            <input type="time" value={entryForm.endTime}
                              onChange={e => setEntryForm(p => ({ ...p, endTime: e.target.value }))}
                              style={{ ...inputStyle, flex: 1 }} />
                          </div>
                          <select value={entryForm.category}
                            onChange={e => setEntryForm(p => ({ ...p, category: e.target.value }))}
                            style={{ ...inputStyle, width: "100%", marginBottom: 8, boxSizing: "border-box" }}>
                            <option value="">カテゴリを選択</option>
                            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                          <input placeholder="内容 (任意)" value={entryForm.content}
                            onChange={e => setEntryForm(p => ({ ...p, content: e.target.value }))}
                            style={{ ...inputStyle, width: "100%", marginBottom: 8, boxSizing: "border-box" }} />
                          <div style={{ display: "flex", gap: 6 }}>
                            <button onClick={() => addEntry(dayIdx)} style={{
                              flex: 1, background: "#1E293B",
                              border: "none", borderRadius: 8, padding: "9px 0",
                              color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: FONT,
                            }}>追加</button>
                            <button onClick={() => setEditingEntry(null)} style={{
                              background: "#F1F5F9", border: "1px solid #E2E8F0",
                              borderRadius: 8, padding: "9px 14px",
                              color: "#64748B", fontSize: 13, cursor: "pointer", fontFamily: FONT,
                            }}>✕</button>
                          </div>
                        </div>
                      ) : (
                        <button onClick={() => {
                          setEditingEntry(dayIdx);
                          setEntryForm({ startTime: "09:00", endTime: "10:00", category: "", content: "" });
                        }} style={{
                          width: "100%", background: "#FAFBFC",
                          border: "1px dashed #D1D5DB", borderRadius: 8,
                          padding: "10px 0", color: "#94A3B8", fontSize: 12, fontWeight: 500,
                          cursor: "pointer", fontFamily: FONT, display: "flex",
                          alignItems: "center", justifyContent: "center", gap: 4, marginTop: 4,
                          transition: "all 0.15s",
                        }} onMouseEnter={e => { e.currentTarget.style.borderColor = "#3B82F6"; e.currentTarget.style.color = "#3B82F6"; }}
                           onMouseLeave={e => { e.currentTarget.style.borderColor = "#D1D5DB"; e.currentTarget.style.color = "#94A3B8"; }}>
                          <PlusIcon /> 追加
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ══════════ ANALYSIS VIEW ══════════ */}
        {view === "analysis" && (
          <>
            {/* Range selector */}
            <div style={{
              background: "#fff", borderRadius: 14, padding: 18, marginBottom: 18,
              border: "1px solid #E2E8F0", boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
              display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap",
            }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "#334155" }}>分析範囲</span>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <select value={analysisRange.from} onChange={e => setAnalysisRange(p => ({ ...p, from: Number(e.target.value) }))}
                  style={{ ...inputStyle, width: 80, fontSize: 12 }}>
                  {Array.from({ length: 52 }, (_, i) => i + 1).map(w => <option key={w} value={w}>W{w}</option>)}
                </select>
                <span style={{ color: "#CBD5E1", fontWeight: 500 }}>〜</span>
                <select value={analysisRange.to} onChange={e => setAnalysisRange(p => ({ ...p, to: Number(e.target.value) }))}
                  style={{ ...inputStyle, width: 80, fontSize: 12 }}>
                  {Array.from({ length: 52 }, (_, i) => i + 1).map(w => <option key={w} value={w}>W{w}</option>)}
                </select>
              </div>
              <span style={{ fontSize: 13, color: "#64748B", fontWeight: 600 }}>
                合計 {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m
              </span>
              <div style={{ display: "flex", gap: 5 }}>
                {[
                  { label: "1週", from: currentWeek, to: currentWeek },
                  { label: "4週", from: Math.max(1, currentWeek - 3), to: currentWeek },
                  { label: "12週", from: Math.max(1, currentWeek - 11), to: currentWeek },
                  { label: "全期間", from: 1, to: 52 },
                ].map(r => (
                  <button key={r.label} onClick={() => setAnalysisRange({ from: r.from, to: r.to })} style={{
                    background: "#F1F5F9", border: "1px solid #E2E8F0",
                    borderRadius: 8, padding: "5px 12px", color: "#475569", fontSize: 12, fontWeight: 500,
                    cursor: "pointer", fontFamily: FONT, transition: "all 0.15s",
                  }} onMouseEnter={e => { e.currentTarget.style.background = "#1E293B"; e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = "#1E293B"; }}
                     onMouseLeave={e => { e.currentTarget.style.background = "#F1F5F9"; e.currentTarget.style.color = "#475569"; e.currentTarget.style.borderColor = "#E2E8F0"; }}>
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Bar chart */}
            <div style={{
              background: "#fff", borderRadius: 14, padding: 24, marginBottom: 18,
              border: "1px solid #E2E8F0", boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, marginTop: 0, marginBottom: 20, color: "#0F172A" }}>
                カテゴリ別 合計時間
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {categories
                  .filter(cat => analysisData[cat.id] > 0)
                  .sort((a, b) => analysisData[b.id] - analysisData[a.id])
                  .map(cat => {
                    const mins = analysisData[cat.id];
                    const pct = (mins / maxMinutes) * 100;
                    const totalPct = totalMinutes > 0 ? ((mins / totalMinutes) * 100).toFixed(1) : 0;
                    return (
                      <div key={cat.id} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ width: 95, fontSize: 12, fontWeight: 600, color: "#334155", textAlign: "right", flexShrink: 0 }}>
                          {cat.name}
                        </div>
                        <div style={{ flex: 1, background: "#F1F5F9", borderRadius: 8, height: 30, overflow: "hidden" }}>
                          <div style={{
                            width: `${pct}%`, height: "100%", borderRadius: 8,
                            background: cat.color,
                            transition: "width 0.6s cubic-bezier(0.4,0,0.2,1)",
                            display: "flex", alignItems: "center", paddingLeft: 10, minWidth: pct > 0 ? 4 : 0,
                          }}>
                            {pct > 20 && (
                              <span style={{ fontSize: 11, fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>
                                {Math.floor(mins / 60)}h {mins % 60}m
                              </span>
                            )}
                          </div>
                        </div>
                        <div style={{ width: 85, fontSize: 11, color: "#64748B", textAlign: "right", flexShrink: 0, fontWeight: 500 }}>
                          {pct <= 20 && <span>{Math.floor(mins / 60)}h{mins % 60}m </span>}
                          <span style={{ color: "#94A3B8" }}>({totalPct}%)</span>
                        </div>
                      </div>
                    );
                  })}
                {categories.every(cat => analysisData[cat.id] === 0) && (
                  <div style={{ textAlign: "center", color: "#94A3B8", padding: 40, fontSize: 13 }}>
                    まだデータがありません
                  </div>
                )}
              </div>
            </div>

            {/* Weekly table */}
            <div style={{
              background: "#fff", borderRadius: 14, padding: 24,
              border: "1px solid #E2E8F0", boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
              overflowX: "auto",
            }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, marginTop: 0, marginBottom: 16, color: "#0F172A" }}>
                週別ブレイクダウン (h)
              </h3>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC" }}>
                    <th style={thStyle}>Week</th>
                    {categories.map(cat => (
                      <th key={cat.id} style={{ ...thStyle, whiteSpace: "nowrap", fontSize: 10 }}>
                        <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: cat.color, marginRight: 4, verticalAlign: "middle" }} />
                        {cat.name}
                      </th>
                    ))}
                    <th style={thStyle}>合計</th>
                  </tr>
                </thead>
                <tbody>
                  {weeklyBreakdown.map(wb => {
                    const weekTotal = Object.values(wb.data).reduce((a, b) => a + b, 0);
                    return (
                      <tr key={wb.week} style={{ cursor: "pointer" }}
                        onClick={() => { setCurrentWeek(wb.week); setView("input"); }}
                        onMouseEnter={e => e.currentTarget.style.background = "#F8FAFC"}
                        onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                        <td style={{ ...tdStyle, fontWeight: 700, color: "#3B82F6" }}>W{wb.week}</td>
                        {categories.map(cat => {
                          const m = wb.data[cat.id];
                          return (
                            <td key={cat.id} style={{
                              ...tdStyle, fontWeight: m > 0 ? 500 : 400,
                              color: m > 0 ? "#334155" : "#D1D5DB",
                            }}>
                              {m > 0 ? `${(m / 60).toFixed(1)}` : "–"}
                            </td>
                          );
                        })}
                        <td style={{ ...tdStyle, fontWeight: 700, color: "#0F172A" }}>
                          {weekTotal > 0 ? `${(weekTotal / 60).toFixed(1)}` : "–"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const iconBtnStyle = {
  background: "#F1F5F9",
  border: "1px solid #E2E8F0",
  borderRadius: 8, padding: "6px 9px",
  color: "#64748B", cursor: "pointer",
  display: "flex", alignItems: "center",
  transition: "all 0.15s",
};

const navBtnStyle = {
  background: "#fff",
  border: "1px solid #E2E8F0",
  borderRadius: 10, padding: "9px 14px",
  color: "#334155", cursor: "pointer",
  fontSize: 15, fontFamily: `'Noto Sans JP', sans-serif`,
  boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
  transition: "all 0.15s",
};
