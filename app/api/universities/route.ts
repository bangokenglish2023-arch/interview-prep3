import { NextResponse } from "next/server";
import db from "@/lib/db";

export async function GET() {
  const rows = db.prepare("SELECT * FROM universities ORDER BY name").all();
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const { name, department } = await req.json();
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });
  const info = db
    .prepare("INSERT INTO universities (name, department) VALUES (?, ?)")
    .run(name, department || null);
  return NextResponse.json({ id: info.lastInsertRowid });
}
