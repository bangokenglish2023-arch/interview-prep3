import { NextResponse } from "next/server";
import db from "@/lib/db";

export async function POST(req: Request) {
  const { student_id, university_id, count } = await req.json();

  if (!student_id) {
    return NextResponse.json({ error: "student_id required" }, { status: 400 });
  }

  const student: any = db
    .prepare("SELECT * FROM students WHERE id = ?")
    .get(student_id);
  if (!student) {
    return NextResponse.json({ error: "student not found" }, { status: 404 });
  }
  if (!student.record_text) {
    return NextResponse.json(
      { error: "학생부 내용(record_text)이 비어 있습니다." },
      { status: 400 }
    );
  }

  const targetUniversityId = university_id || student.target_university_id;

  // 참고할 기출문제 가져오기 (대학 지정 시 해당 대학, 아니면 전체 중 최근 30개)
  let pastQuestions: any[];
  if (targetUniversityId) {
    pastQuestions = db
      .prepare(
        "SELECT content, category, year FROM past_questions WHERE university_id = ? ORDER BY created_at DESC LIMIT 30"
      )
      .all(targetUniversityId);
  } else {
    pastQuestions = db
      .prepare(
        "SELECT content, category, year FROM past_questions ORDER BY created_at DESC LIMIT 30"
      )
      .all();
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "서버에 ANTHROPIC_API_KEY 환경변수가 설정되어 있지 않습니다." },
      { status: 500 }
    );
  }

  const pastQuestionsText = pastQuestions.length
    ? pastQuestions
        .map((q, i) => `${i + 1}. [${q.year || "연도미상"}/${q.category || "구분없음"}] ${q.content}`)
        .join("\n")
    : "(등록된 기출문제 없음 - 일반적인 대학 면접 경향을 참고하여 생성)";

  const n = Math.min(Math.max(Number(count) || 5, 1), 10);

  const systemPrompt = `당신은 대학 입시 면접을 전문적으로 지도하는 입시 컨설턴트입니다.
주어진 학생의 학생부(생활기록부) 내용과 해당 대학의 기출 면접 문제 경향을 참고하여,
이 학생에게 실제로 나올 가능성이 높은 맞춤형 예상 면접 문제를 만드세요.

규칙:
- 반드시 학생부 내용에 근거한 구체적인 질문을 만들 것 (활동, 전공적합성, 진로, 탐구내용 등)
- 기출문제의 출제 스타일/난이도/형식을 참고할 것
- 단순 암기형 질문이 아니라 사고력과 논리를 확인하는 질문 위주로 구성
- 결과는 반드시 아래 JSON 형식의 배열만 출력 (다른 텍스트, 마크다운 금지)
[{"content": "질문내용", "based_on": "참고한 기출문제 번호 또는 일반"}]`;

  const userPrompt = `[기출 면접 문제 목록]\n${pastQuestionsText}\n\n[학생부 요약/내용]\n${student.record_text}\n\n위 정보를 바탕으로 예상 면접 문제 ${n}개를 JSON 배열로 생성해주세요.`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 2000,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }]
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        { error: `Claude API 오류: ${errText}` },
        { status: 500 }
      );
    }

    const data = await response.json();
    const textBlock = (data.content || []).find((c: any) => c.type === "text");
    let raw = textBlock?.text || "[]";
    raw = raw.replace(/```json|```/g, "").trim();

    let parsed: { content: string; based_on?: string }[] = [];
    try {
      parsed = JSON.parse(raw);
    } catch {
      return NextResponse.json(
        { error: "AI 응답 파싱 실패", raw },
        { status: 500 }
      );
    }

    const insertStmt = db.prepare(
      "INSERT INTO predicted_questions (student_id, university_id, content, source) VALUES (?, ?, ?, 'ai')"
    );
    const inserted = parsed.map((q) => {
      const info = insertStmt.run(student_id, targetUniversityId || null, q.content);
      return { id: info.lastInsertRowid, content: q.content };
    });

    return NextResponse.json({ generated: inserted });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
