import { NextResponse } from "next/server";
import db from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const universityId = searchParams.get("university_id");
  let rows;
  if (universityId) {
    rows = db
      .prepare("SELECT * FROM past_questions WHERE university_id = ? ORDER BY created_at DESC")
      .all(universityId);
  } else {
    rows = db
      .prepare(
        `SELECT pq.*, u.name as university_name FROM past_questions pq
         JOIN universities u ON u.id = pq.university_id
         ORDER BY pq.created_at DESC`
      )
      .all();
  }
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const { university_id, year, category, content } = await req.json();
  if (!university_id || !content)
    return NextResponse.json({ error: "university_id, content required" }, { status: 400 });
  const info = db
    .prepare(
      "INSERT INTO past_questions (university_id, year, category, content) VALUES (?, ?, ?, ?)"
    )
    .run(university_id, year || null, category || null, content);
  return NextResponse.json({ id: info.lastInsertRowid });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  db.prepare("DELETE FROM past_questions WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
