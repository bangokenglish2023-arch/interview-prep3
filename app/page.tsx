"use client";

import { useEffect, useState, useCallback } from "react";

type University = { id: number; name: string; department: string | null };
type PastQuestion = {
  id: number;
  university_id: number;
  university_name?: string;
  year: string | null;
  category: string | null;
  content: string;
};
type Student = {
  id: number;
  name: string;
  record_text: string | null;
  target_university_id: number | null;
};
type PredictedQuestion = {
  id: number;
  student_id: number;
  university_id: number | null;
  university_name?: string;
  student_name?: string;
  content: string;
  source: "ai" | "teacher";
};
type Answer = {
  id: number;
  predicted_question_id: number;
  content: string;
  question_content?: string;
  student_name?: string;
};
type Feedback = {
  id: number;
  answer_id: number;
  teacher_name: string | null;
  content: string;
  score: number | null;
};

const TABS = [
  { key: "questions", label: "1. 기출문제 관리" },
  { key: "students", label: "2. 학생부 / 학생 관리" },
  { key: "predict", label: "3. 예상문제 생성" },
  { key: "answer", label: "4. 답변 작성" },
  { key: "feedback", label: "5. 교사 피드백" }
] as const;

type TabKey = (typeof TABS)[number]["key"];

async function api(path: string, opts?: RequestInit) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...opts
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "요청 실패");
  return data;
}

const card: React.CSSProperties = {
  background: "var(--paper-card)",
  border: "1px solid var(--line)",
  borderRadius: "var(--radius)",
  boxShadow: "var(--shadow)",
  padding: 20
};

const input: React.CSSProperties = {
  width: "100%",
  padding: "9px 10px",
  border: "1px solid var(--line)",
  borderRadius: 6,
  background: "#fff"
};

const label: React.CSSProperties = {
  fontSize: 12,
  color: "var(--ink-soft)",
  marginBottom: 4,
  display: "block",
  fontWeight: 600
};

const primaryBtn: React.CSSProperties = {
  background: "var(--ink)",
  color: "#fff",
  border: "none",
  borderRadius: 6,
  padding: "9px 16px",
  fontWeight: 600,
  fontSize: 14
};

const ghostBtn: React.CSSProperties = {
  background: "transparent",
  color: "var(--ink-soft)",
  border: "1px solid var(--line)",
  borderRadius: 6,
  padding: "7px 12px",
  fontSize: 13
};

export default function Page() {
  const [tab, setTab] = useState<TabKey>("questions");
  const [universities, setUniversities] = useState<University[]>([]);
  const [pastQuestions, setPastQuestions] = useState<PastQuestion[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [predicted, setPredicted] = useState<PredictedQuestion[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [err, setErr] = useState("");

  const loadAll = useCallback(async () => {
    try {
      const [u, pq, s, pred, ans, fb] = await Promise.all([
        api("/api/universities"),
        api("/api/questions"),
        api("/api/students"),
        api("/api/predicted-questions"),
        api("/api/answers"),
        api("/api/feedback")
      ]);
      setUniversities(u);
      setPastQuestions(pq);
      setStudents(s);
      setPredicted(pred);
      setAnswers(ans);
      setFeedbacks(fb);
    } catch (e: any) {
      setErr(e.message);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  return (
    <div style={{ maxWidth: 980, margin: "0 auto", padding: "32px 20px 80px" }}>
      <header style={{ marginBottom: 28 }}>
        <div style={{ fontSize: 12, letterSpacing: "0.12em", color: "var(--accent-gold)", fontWeight: 700 }}>
          INTERVIEW RECORD LEDGER
        </div>
        <h1 style={{ fontSize: 28, marginTop: 4 }}>면접 기록부</h1>
        <p style={{ color: "var(--ink-soft)", fontSize: 14, marginTop: 6 }}>
          대학별 기출문제 → 학생부 맞춤 예상문제 → 답변 기록 → 교사 첨삭까지 한 화면에서 관리합니다.
        </p>
      </header>

      <nav
        style={{
          display: "flex",
          gap: 6,
          borderBottom: "1px solid var(--line)",
          marginBottom: 24,
          flexWrap: "wrap"
        }}
      >
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              padding: "10px 14px",
              border: "none",
              background: "transparent",
              borderBottom: tab === t.key ? "2px solid var(--ink)" : "2px solid transparent",
              color: tab === t.key ? "var(--ink)" : "var(--ink-soft)",
              fontWeight: tab === t.key ? 700 : 500,
              fontSize: 14
            }}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {err && (
        <div style={{ ...card, borderColor: "var(--redpen)", color: "var(--redpen)", marginBottom: 16 }}>
          오류: {err}
        </div>
      )}

      {tab === "questions" && (
        <QuestionsTab
          universities={universities}
          pastQuestions={pastQuestions}
          onChange={loadAll}
          setErr={setErr}
        />
      )}
      {tab === "students" && (
        <StudentsTab
          universities={universities}
          students={students}
          onChange={loadAll}
          setErr={setErr}
        />
      )}
      {tab === "predict" && (
        <PredictTab
          universities={universities}
          students={students}
          predicted={predicted}
          onChange={loadAll}
          setErr={setErr}
        />
      )}
      {tab === "answer" && (
        <AnswerTab predicted={predicted} answers={answers} onChange={loadAll} setErr={setErr} />
      )}
      {tab === "feedback" && (
        <FeedbackTab answers={answers} feedbacks={feedbacks} onChange={loadAll} setErr={setErr} />
      )}
    </div>
  );
}

/* ---------------- 1. 기출문제 관리 ---------------- */
function QuestionsTab({
  universities,
  pastQuestions,
  onChange,
  setErr
}: {
  universities: University[];
  pastQuestions: PastQuestion[];
  onChange: () => void;
  setErr: (s: string) => void;
}) {
  const [uName, setUName] = useState("");
  const [uDept, setUDept] = useState("");
  const [universityId, setUniversityId] = useState<string>("");
  const [year, setYear] = useState("");
  const [category, setCategory] = useState("");
  const [content, setContent] = useState("");

  const addUniversity = async () => {
    if (!uName.trim()) return;
    try {
      await api("/api/universities", { method: "POST", body: JSON.stringify({ name: uName, department: uDept }) });
      setUName("");
      setUDept("");
      onChange();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const addQuestion = async () => {
    if (!universityId || !content.trim()) return;
    try {
      await api("/api/questions", {
        method: "POST",
        body: JSON.stringify({ university_id: Number(universityId), year, category, content })
      });
      setContent("");
      onChange();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const removeQuestion = async (id: number) => {
    try {
      await api(`/api/questions?id=${id}`, { method: "DELETE" });
      onChange();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div style={card}>
        <h3 style={{ fontSize: 16, marginBottom: 12 }}>대학 등록</h3>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 2fr auto", gap: 10 }}>
          <div>
            <label style={label}>대학명</label>
            <input style={input} value={uName} onChange={(e) => setUName(e.target.value)} placeholder="예: 서울대학교" />
          </div>
          <div>
            <label style={label}>학과 (선택)</label>
            <input style={input} value={uDept} onChange={(e) => setUDept(e.target.value)} placeholder="예: 경영학과" />
          </div>
          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <button style={primaryBtn} onClick={addUniversity}>추가</button>
          </div>
        </div>
        {universities.length > 0 && (
          <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 6 }}>
            {universities.map((u) => (
              <span key={u.id} style={{ fontSize: 12, background: "var(--paper)", border: "1px solid var(--line)", borderRadius: 20, padding: "4px 10px" }}>
                {u.name}{u.department ? ` · ${u.department}` : ""}
              </span>
            ))}
          </div>
        )}
      </div>

      <div style={card}>
        <h3 style={{ fontSize: 16, marginBottom: 12 }}>기출문제 등록</h3>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 10, marginBottom: 10 }}>
          <div>
            <label style={label}>대학 선택</label>
            <select style={input} value={universityId} onChange={(e) => setUniversityId(e.target.value)}>
              <option value="">대학을 선택하세요</option>
              {universities.map((u) => (
                <option key={u.id} value={u.id}>{u.name}{u.department ? ` (${u.department})` : ""}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={label}>연도</label>
            <input style={input} value={year} onChange={(e) => setYear(e.target.value)} placeholder="2025" />
          </div>
          <div>
            <label style={label}>구분</label>
            <input style={input} value={category} onChange={(e) => setCategory(e.target.value)} placeholder="제시문/생기부 기반 등" />
          </div>
        </div>
        <label style={label}>문제 내용</label>
        <textarea
          style={{ ...input, minHeight: 70 }}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="기출 면접 문제를 입력하세요"
        />
        <div style={{ marginTop: 10 }}>
          <button style={primaryBtn} onClick={addQuestion}>등록</button>
        </div>
      </div>

      <div style={card}>
        <h3 style={{ fontSize: 16, marginBottom: 12 }}>등록된 기출문제 ({pastQuestions.length})</h3>
        <div style={{ display: "grid", gap: 10 }}>
          {pastQuestions.map((q) => (
            <div key={q.id} style={{ border: "1px solid var(--line)", borderRadius: 8, padding: 12, display: "flex", justifyContent: "space-between", gap: 12 }}>
              <div>
                <div style={{ fontSize: 12, color: "var(--accent-gold)", fontWeight: 700, marginBottom: 4 }}>
                  {q.university_name} {q.year ? `· ${q.year}` : ""} {q.category ? `· ${q.category}` : ""}
                </div>
                <div style={{ fontSize: 14 }}>{q.content}</div>
              </div>
              <button style={ghostBtn} onClick={() => removeQuestion(q.id)}>삭제</button>
            </div>
          ))}
          {pastQuestions.length === 0 && <div style={{ color: "var(--ink-soft)", fontSize: 13 }}>등록된 기출문제가 없습니다.</div>}
        </div>
      </div>
    </div>
  );
}

/* ---------------- 2. 학생부 / 학생 관리 ---------------- */
function StudentsTab({
  universities,
  students,
  onChange,
  setErr
}: {
  universities: University[];
  students: Student[];
  onChange: () => void;
  setErr: (s: string) => void;
}) {
  const [name, setName] = useState("");
  const [recordText, setRecordText] = useState("");
  const [targetUniversityId, setTargetUniversityId] = useState("");

  const addStudent = async () => {
    if (!name.trim()) return;
    try {
      await api("/api/students", {
        method: "POST",
        body: JSON.stringify({
          name,
          record_text: recordText,
          target_university_id: targetUniversityId ? Number(targetUniversityId) : null
        })
      });
      setName("");
      setRecordText("");
      onChange();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div style={card}>
        <h3 style={{ fontSize: 16, marginBottom: 12 }}>학생 등록</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
          <div>
            <label style={label}>학생 이름</label>
            <input style={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 김민준" />
          </div>
          <div>
            <label style={label}>지원 대학 (선택)</label>
            <select style={input} value={targetUniversityId} onChange={(e) => setTargetUniversityId(e.target.value)}>
              <option value="">선택 안 함</option>
              {universities.map((u) => (
                <option key={u.id} value={u.id}>{u.name}{u.department ? ` (${u.department})` : ""}</option>
              ))}
            </select>
          </div>
        </div>
        <label style={label}>학생부(생활기록부) 내용 — 세특, 활동, 진로희망 등을 붙여넣으세요</label>
        <textarea
          style={{ ...input, minHeight: 140 }}
          value={recordText}
          onChange={(e) => setRecordText(e.target.value)}
          placeholder="예: 2학년 화학 세특 - 효소반응 속도 탐구활동을 진행하며..."
        />
        <div style={{ marginTop: 10 }}>
          <button style={primaryBtn} onClick={addStudent}>학생 등록</button>
        </div>
      </div>

      <div style={card}>
        <h3 style={{ fontSize: 16, marginBottom: 12 }}>등록된 학생 ({students.length})</h3>
        <div style={{ display: "grid", gap: 10 }}>
          {students.map((s) => {
            const uni = universities.find((u) => u.id === s.target_university_id);
            return (
              <div key={s.id} style={{ border: "1px solid var(--line)", borderRadius: 8, padding: 12 }}>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>
                  {s.name} {uni ? <span style={{ fontWeight: 400, color: "var(--ink-soft)", fontSize: 13 }}>· 지원: {uni.name}</span> : null}
                </div>
                <div style={{ fontSize: 13, color: "var(--ink-soft)", whiteSpace: "pre-wrap" }}>
                  {s.record_text ? (s.record_text.length > 160 ? s.record_text.slice(0, 160) + "…" : s.record_text) : "학생부 내용 없음"}
                </div>
              </div>
            );
          })}
          {students.length === 0 && <div style={{ color: "var(--ink-soft)", fontSize: 13 }}>등록된 학생이 없습니다.</div>}
        </div>
      </div>
    </div>
  );
}

/* ---------------- 3. 예상문제 생성 ---------------- */
function PredictTab({
  universities,
  students,
  predicted,
  onChange,
  setErr
}: {
  universities: University[];
  students: Student[];
  predicted: PredictedQuestion[];
  onChange: () => void;
  setErr: (s: string) => void;
}) {
  const [studentId, setStudentId] = useState("");
  const [universityId, setUniversityId] = useState("");
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [manualContent, setManualContent] = useState("");

  const generate = async () => {
    if (!studentId) return;
    setLoading(true);
    try {
      await api("/api/predict", {
        method: "POST",
        body: JSON.stringify({ student_id: Number(studentId), university_id: universityId ? Number(universityId) : undefined, count })
      });
      onChange();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  const addManual = async () => {
    if (!studentId || !manualContent.trim()) return;
    try {
      await api("/api/predicted-questions", {
        method: "POST",
        body: JSON.stringify({ student_id: Number(studentId), university_id: universityId ? Number(universityId) : undefined, content: manualContent })
      });
      setManualContent("");
      onChange();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const filtered = predicted.filter((p) => !studentId || p.student_id === Number(studentId));

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div style={card}>
        <h3 style={{ fontSize: 16, marginBottom: 4 }}>맞춤 예상문제 생성</h3>
        <p style={{ fontSize: 13, color: "var(--ink-soft)", marginBottom: 12 }}>
          학생을 선택하면 학생부 내용 + 해당 대학 기출문제를 바탕으로 AI가 예상문제를 생성합니다. 교사가 직접 문제를 추가할 수도 있습니다.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 10, marginBottom: 12 }}>
          <div>
            <label style={label}>학생</label>
            <select style={input} value={studentId} onChange={(e) => setStudentId(e.target.value)}>
              <option value="">학생 선택</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={label}>참고할 대학 (선택, 미지정시 학생 지원대학)</label>
            <select style={input} value={universityId} onChange={(e) => setUniversityId(e.target.value)}>
              <option value="">자동</option>
              {universities.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={label}>생성 개수</label>
            <input style={input} type="number" min={1} max={10} value={count} onChange={(e) => setCount(Number(e.target.value))} />
          </div>
        </div>
        <button style={primaryBtn} onClick={generate} disabled={loading || !studentId}>
          {loading ? "AI 생성 중..." : "AI로 예상문제 생성"}
        </button>

        <div style={{ borderTop: "1px solid var(--line)", marginTop: 18, paddingTop: 14 }}>
          <label style={label}>교사가 직접 예상문제 추가</label>
          <div style={{ display: "flex", gap: 8 }}>
            <input style={input} value={manualContent} onChange={(e) => setManualContent(e.target.value)} placeholder="예상 면접 문제를 직접 입력" />
            <button style={ghostBtn} onClick={addManual}>추가</button>
          </div>
        </div>
      </div>

      <div style={card}>
        <h3 style={{ fontSize: 16, marginBottom: 12 }}>예상문제 목록 ({filtered.length})</h3>
        <div style={{ display: "grid", gap: 10 }}>
          {filtered.map((p) => (
            <div key={p.id} style={{ border: "1px solid var(--line)", borderRadius: 8, padding: 12 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: 20,
                    background: p.source === "ai" ? "#eef2ff" : "#fef3e2",
                    color: p.source === "ai" ? "#3b4ea0" : "var(--accent-gold)"
                  }}
                >
                  {p.source === "ai" ? "AI 생성" : "교사 등록"}
                </span>
                {p.university_name && <span style={{ fontSize: 12, color: "var(--ink-soft)" }}>{p.university_name}</span>}
                {!studentId && p.student_name && <span style={{ fontSize: 12, color: "var(--ink-soft)" }}>· {p.student_name}</span>}
              </div>
              <div style={{ fontSize: 14 }}>{p.content}</div>
            </div>
          ))}
          {filtered.length === 0 && <div style={{ color: "var(--ink-soft)", fontSize: 13 }}>예상문제가 없습니다.</div>}
        </div>
      </div>
    </div>
  );
}

/* ---------------- 4. 답변 작성 ---------------- */
function AnswerTab({
  predicted,
  answers,
  onChange,
  setErr
}: {
  predicted: PredictedQuestion[];
  answers: Answer[];
  onChange: () => void;
  setErr: (s: string) => void;
}) {
  const [questionId, setQuestionId] = useState("");
  const [content, setContent] = useState("");

  const submit = async () => {
    if (!questionId || !content.trim()) return;
    try {
      await api("/api/answers", {
        method: "POST",
        body: JSON.stringify({ predicted_question_id: Number(questionId), content })
      });
      setContent("");
      onChange();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div style={card}>
        <h3 style={{ fontSize: 16, marginBottom: 12 }}>답변 작성</h3>
        <label style={label}>예상문제 선택</label>
        <select style={{ ...input, marginBottom: 10 }} value={questionId} onChange={(e) => setQuestionId(e.target.value)}>
          <option value="">문제를 선택하세요</option>
          {predicted.map((p) => (
            <option key={p.id} value={p.id}>
              [{p.student_name || `학생#${p.student_id}`}] {p.content.slice(0, 40)}
            </option>
          ))}
        </select>
        <label style={label}>나의 답변</label>
        <textarea
          style={{ ...input, minHeight: 140 }}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="면접 질문에 대한 답변을 작성하세요"
        />
        <div style={{ marginTop: 10 }}>
          <button style={primaryBtn} onClick={submit}>답변 저장</button>
        </div>
      </div>

      <div style={card}>
        <h3 style={{ fontSize: 16, marginBottom: 12 }}>저장된 답변 ({answers.length})</h3>
        <div style={{ display: "grid", gap: 10 }}>
          {answers.map((a) => (
            <div key={a.id} style={{ border: "1px solid var(--line)", borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 12, color: "var(--accent-gold)", fontWeight: 700, marginBottom: 4 }}>
                {a.student_name} · Q. {a.question_content}
              </div>
              <div style={{ fontSize: 14, whiteSpace: "pre-wrap" }}>{a.content}</div>
            </div>
          ))}
          {answers.length === 0 && <div style={{ color: "var(--ink-soft)", fontSize: 13 }}>저장된 답변이 없습니다.</div>}
        </div>
      </div>
    </div>
  );
}

/* ---------------- 5. 교사 피드백 ---------------- */
function FeedbackTab({
  answers,
  feedbacks,
  onChange,
  setErr
}: {
  answers: Answer[];
  feedbacks: Feedback[];
  onChange: () => void;
  setErr: (s: string) => void;
}) {
  const [answerId, setAnswerId] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [content, setContent] = useState("");
  const [score, setScore] = useState("");

  const submit = async () => {
    if (!answerId || !content.trim()) return;
    try {
      await api("/api/feedback", {
        method: "POST",
        body: JSON.stringify({
          answer_id: Number(answerId),
          teacher_name: teacherName,
          content,
          score: score ? Number(score) : undefined
        })
      });
      setContent("");
      setScore("");
      onChange();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div style={{ ...card, background: "var(--redpen-bg)", borderColor: "#eccac1" }}>
        <h3 style={{ fontSize: 16, marginBottom: 12, color: "var(--redpen)" }}>✎ 교사 피드백 작성</h3>
        <label style={label}>답변 선택</label>
        <select style={{ ...input, marginBottom: 10 }} value={answerId} onChange={(e) => setAnswerId(e.target.value)}>
          <option value="">피드백할 답변을 선택하세요</option>
          {answers.map((a) => (
            <option key={a.id} value={a.id}>
              [{a.student_name}] {a.content.slice(0, 30)}
            </option>
          ))}
        </select>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 10, marginBottom: 10 }}>
          <div>
            <label style={label}>교사 이름</label>
            <input style={input} value={teacherName} onChange={(e) => setTeacherName(e.target.value)} placeholder="예: 박지현 선생님" />
          </div>
          <div>
            <label style={label}>점수 (선택, 1~10)</label>
            <input style={input} type="number" min={1} max={10} value={score} onChange={(e) => setScore(e.target.value)} />
          </div>
        </div>
        <label style={label}>피드백 내용</label>
        <textarea
          style={{ ...input, minHeight: 110, borderColor: "#eccac1" }}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="답변에 대한 첨삭, 보완할 점, 칭찬할 점을 작성하세요"
        />
        <div style={{ marginTop: 10 }}>
          <button style={{ ...primaryBtn, background: "var(--redpen)" }} onClick={submit}>피드백 저장</button>
        </div>
      </div>

      <div style={card}>
        <h3 style={{ fontSize: 16, marginBottom: 12 }}>답변 + 피드백 기록</h3>
        <div style={{ display: "grid", gap: 14 }}>
          {answers.map((a) => {
            const fbs = feedbacks.filter((f) => f.answer_id === a.id);
            return (
              <div key={a.id} style={{ border: "1px solid var(--line)", borderRadius: 8, padding: 12 }}>
                <div style={{ fontSize: 12, color: "var(--accent-gold)", fontWeight: 700, marginBottom: 4 }}>
                  {a.student_name} · Q. {a.question_content}
                </div>
                <div style={{ fontSize: 14, marginBottom: 8 }}>{a.content}</div>
                {fbs.map((f) => (
                  <div
                    key={f.id}
                    style={{
                      background: "var(--redpen-bg)",
                      borderLeft: "3px solid var(--redpen)",
                      padding: "8px 10px",
                      fontSize: 13,
                      marginTop: 6,
                      borderRadius: 4
                    }}
                  >
                    <strong style={{ color: "var(--redpen)" }}>
                      {f.teacher_name || "교사"} 첨삭{f.score ? ` · ${f.score}/10` : ""}
                    </strong>
                    <div style={{ marginTop: 2, whiteSpace: "pre-wrap" }}>{f.content}</div>
                  </div>
                ))}
                {fbs.length === 0 && <div style={{ fontSize: 12, color: "var(--ink-soft)" }}>아직 피드백이 없습니다.</div>}
              </div>
            );
          })}
          {answers.length === 0 && <div style={{ color: "var(--ink-soft)", fontSize: 13 }}>답변이 없습니다.</div>}
        </div>
      </div>
    </div>
  );
}
