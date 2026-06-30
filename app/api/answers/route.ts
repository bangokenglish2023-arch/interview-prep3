import { NextResponse } from "next/server";
import db from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const predictedQuestionId = searchParams.get("predicted_question_id");
  let rows;
  if (predictedQuestionId) {
    rows = db
      .prepare("SELECT * FROM answers WHERE predicted_question_id = ? ORDER BY created_at DESC")
      .all(predictedQuestionId);
  } else {
    rows = db
      .prepare(
        `SELECT a.*, pq.content as question_content, s.name as student_name
         FROM answers a
         JOIN predicted_questions pq ON pq.id = a.predicted_question_id
         JOIN students s ON s.id = pq.student_id
         ORDER BY a.created_at DESC`
      )
      .all();
  }
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const { predicted_question_id, content } = await req.json();
  if (!predicted_question_id || !content)
    return NextResponse.json(
      { error: "predicted_question_id, content required" },
      { status: 400 }
    );
  const info = db
    .prepare("INSERT INTO answers (predicted_question_id, content) VALUES (?, ?)")
    .run(predicted_question_id, content);
  return NextResponse.json({ id: info.lastInsertRowid });
}
