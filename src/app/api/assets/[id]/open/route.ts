import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import fs from 'fs';
import path from 'path';
import { connect, init } from '@/server/db';
import { NAS_ROOT } from '@/server/config';

export const runtime = 'nodejs';

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  init();
  const db = connect();

  const row = db
    .prepare('SELECT zip_path FROM assets WHERE id = ?')
    .get(id) as { zip_path: string } | undefined;

  if (!row) {
    return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
  }

  const absPath = path.join(NAS_ROOT, row.zip_path);

  if (!fs.existsSync(absPath)) {
    return NextResponse.json(
      { error: 'File not found on disk', path: row.zip_path },
      { status: 404 },
    );
  }

  exec(`explorer.exe /select,"${absPath}"`);

  return NextResponse.json({ ok: true });
}
