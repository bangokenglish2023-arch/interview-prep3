import { NextResponse } from "next/server";
import db from "@/lib/db";

export async function GET() {
  const rows = db.prepare("SELECT * FROM students ORDER BY created_at DESC").all();
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const { name, record_text, target_university_id } = await req.json();
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });
  const info = db
    .prepare(
      "INSERT INTO students (name, record_text, target_university_id) VALUES (?, ?, ?)"
    )
    .run(name, record_text || null, target_university_id || null);
  return NextResponse.json({ id: info.lastInsertRowid });
}

export async function PUT(req: Request) {
  const { id, name, record_text, target_university_id } = await req.json();
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  db.prepare(
    "UPDATE students SET name = ?, record_text = ?, target_university_id = ? WHERE id = ?"
  ).run(name, record_text || null, target_university_id || null, id);
  return NextResponse.json({ ok: true });
}
