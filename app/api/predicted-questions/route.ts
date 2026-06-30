import { NextResponse } from "next/server";
import db from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const studentId = searchParams.get("student_id");
  let rows;
  if (studentId) {
    rows = db
      .prepare(
        `SELECT pq.*, u.name as university_name FROM predicted_questions pq
         LEFT JOIN universities u ON u.id = pq.university_id
         WHERE pq.student_id = ? ORDER BY pq.created_at DESC`
      )
      .all(studentId);
  } else {
    rows = db
      .prepare(
        `SELECT pq.*, u.name as university_name, s.name as student_name
         FROM predicted_questions pq
         LEFT JOIN universities u ON u.id = pq.university_id
         LEFT JOIN students s ON s.id = pq.student_id
         ORDER BY pq.created_at DESC`
      )
      .all();
  }
  return NextResponse.json(rows);
}

// 교사가 직접 예상문제 등록
export async function POST(req: Request) {
  const { student_id, university_id, content } = await req.json();
  if (!student_id || !content)
    return NextResponse.json({ error: "student_id, content required" }, { status: 400 });
  const info = db
    .prepare(
      "INSERT INTO predicted_questions (student_id, university_id, content, source) VALUES (?, ?, ?, 'teacher')"
    )
    .run(student_id, university_id || null, content);
  return NextResponse.json({ id: info.lastInsertRowid });
}
