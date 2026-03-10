import { NextResponse } from 'next/server';
import { connect, init } from '@/server/db';

export const runtime = 'nodejs';

export async function GET() {
  init();
  const db = connect();
  const rows = db
    .prepare('SELECT DISTINCT type FROM assets ORDER BY type')
    .all() as { type: string }[];
  return NextResponse.json(rows.map((r) => r.type));
}
