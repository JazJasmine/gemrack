import { NextResponse } from 'next/server';
import { connect, init } from '@/server/db';

export const runtime = 'nodejs';

export async function GET() {
  init();
  const db = connect();
  const rows = db
    .prepare('SELECT name FROM tags ORDER BY name')
    .all() as { name: string }[];
  return NextResponse.json(rows.map((r) => r.name));
}
