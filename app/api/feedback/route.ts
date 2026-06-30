import { NextResponse } from "next/server";
import db from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const answerId = searchParams.get("answer_id");
  let rows;
  if (answerId) {
    rows = db
      .prepare("SELECT * FROM feedbacks WHERE answer_id = ? ORDER BY created_at DESC")
      .all(answerId);
  } else {
    rows = db.prepare("SELECT * FROM feedbacks ORDER BY created_at DESC").all();
  }
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const { answer_id, teacher_name, content, score } = await req.json();
  if (!answer_id || !content)
    return NextResponse.json({ error: "answer_id, content required" }, { status: 400 });
  const info = db
    .prepare(
      "INSERT INTO feedbacks (answer_id, teacher_name, content, score) VALUES (?, ?, ?, ?)"
    )
    .run(answer_id, teacher_name || null, content, score || null);
  return NextResponse.json({ id: info.lastInsertRowid });
}
