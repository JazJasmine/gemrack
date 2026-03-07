import { NextRequest, NextResponse } from 'next/server';
import { CreateAssetParameter, insert, query, toAsset } from '@/server/asset';
import { fail } from '@/server/jobs';
import { parseMultiData, upload } from '@/server/upload';

export const runtime = 'nodejs'; // REQUIRED for better-sqlite3
const DEFAULT_LIMIT = '50';
const MAX_LIMIT = 200;

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;

  const queryLimit = parseInt(searchParams.get('limit') || DEFAULT_LIMIT);
  const limit = Math.min(queryLimit, MAX_LIMIT);
  const offset = parseInt(searchParams.get('offset') ?? '0');
  const type = searchParams.get('type');
  const base = searchParams.get('base');
  const q = searchParams.get('q');

  // Support ?tag=a&tag=b
  const tagsA = searchParams.getAll('tag');

  // Support ?tags=a,b
  const tagsB = (searchParams.get('tags') ?? '')
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  const tags = [
    ...new Set(
      [...tagsA, ...tagsB].map((t) => t.trim().toLowerCase()).filter(Boolean),
    ),
  ];

  const result = query({
    limit,
    offset,
    type,
    base,
    tags,
    q,
  });

  return NextResponse.json(result);
}

// export const POST = async (req: NextRequest) => {
//   let body: CreateAssetParameter;
//   try {
//     body = (await req.json()) as CreateAssetParameter;
//   } catch {
//     return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
//   }

//   if (!body.name)
//     return NextResponse.json({ error: 'name is required' }, { status: 400 });
//   if (!body.type)
//     return NextResponse.json({ error: 'type is required' }, { status: 400 });

//   try {
//     const asset = insert(toAsset(body));

//     return NextResponse.json(
//       {
//         asset,
//       },
//       { status: 201 },
//     );
//   } catch (err) {
//     console.log(err);
//     return NextResponse.json(
//       {
//         message: 'Failed to create asset',
//         err,
//       },
//       { status: 500 },
//     );
//   }
// };

export const POST = async (req: NextRequest) => {
  const contentType = req.headers.get('content-type') || '';
  if (!contentType.includes('multipart/form-data')) {
    return NextResponse.json(
      { error: 'Expected multipart/form-data' },
      { status: 400 },
    );
  }

  const fields = await parseMultiData(req);

  if (!fields.zipPath) {
    fail(fields.id, 'Missing required zip file');
    return NextResponse.json({ id: fields.id }, { status: 202 });
  }

  if (!fields.name || !fields.type) {
    fail(fields.id, 'Missing required fields: name, type');
    return NextResponse.json({ id: fields.id }, { status: 202 });
  }

  const asset = toAsset(fields as CreateAssetParameter);

  upload(asset, fields.zipPath);

  return NextResponse.json({ id: asset.id }, { status: 202 });
};
