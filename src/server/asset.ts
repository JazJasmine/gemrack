import { normalize, sanitizeFilename } from '@/utils/string';
import { connect, init } from './db';
import { parseTags } from '@/utils/tags';

export type CreateAssetParameter = {
  id: string;
  name: string;
  type: string;
  sourceUrl?: string;
  avatarBase?: string;
  tags?: string;
};

export type SearchAssetParameter = {
  limit: number;
  offset: number;
  base?: string | null;
  type?: string | null;
  tags?: string[] | null;
  q?: string | null;
};

export type Asset = {
  id: string;
  name: string;
  type: string;
  zipPath: string;
  avatarBase?: string;
  sourceUrl?: string;
  createdAt: number;
  tags: string[];
};

const fromDb = (row: any) => ({
  id: row.id,
  name: row.name,
  type: row.type,
  zipPath: row.zip_path,
  avatarBase: row.avatar_base,
  sourceUrl: row.source_url,
  createdAt: row.created_at,
  tags: row.tags ? row.tags.split(',') : [],
});

export const toAsset = (body: CreateAssetParameter): Asset => {
  const name = (body.name ?? '').trim();
  const type = (body.type ?? '').trim();

  const now = new Date();
  const id = body.id;
  const tags = parseTags(body.tags);

  const month = (now.getMonth() + 1).toString().padStart(2, '0');

  return {
    id,
    name,
    type,
    avatarBase: body.avatarBase ?? '',
    sourceUrl: body.sourceUrl ?? '',
    zipPath: `/${now.getFullYear()}/${month}/${id}_${sanitizeFilename(name)}.zip`,
    createdAt: Date.now(),
    tags,
  };
};

export const insert = (asset: Asset): Asset => {
  init();
  const db = connect();

  const insertAsset = db.prepare(
    `
    INSERT INTO assets(id, name, type, zip_path, avatar_base, source_url, created_at)
    VALUES (
    @id,
    @name,
    @type,
    @zipPath,
    @avatarBase,
    @sourceUrl,
    @createdAt
  )
  `,
  );

  const upsertTag = db.prepare(`
    INSERT INTO tags(name)
    VALUES (?)
    ON CONFLICT(name) DO NOTHING
  `);
  const getTagId = db.prepare(`SELECT id FROM tags WHERE name = ?`);
  const linkTag = db.prepare(`
    INSERT OR IGNORE INTO asset_tags(asset_id, tag_id)
    VALUES (?, ?)
  `);

  const transaction = db.transaction(() => {
    insertAsset.run(asset);

    for (const tag of asset.tags) {
      upsertTag.run(tag);
      const row = getTagId.get(tag) as { id: number } | undefined;
      if (!row) throw new Error(`Failed to resolve tag id for '${tag}'`);

      linkTag.run(asset.id, row.id);
    }
  });

  transaction();
  return asset;
};

export const query = ({
  type,
  base,
  q,
  tags,
  limit,
  offset,
}: SearchAssetParameter) => {
  init();
  const db = connect();

  let rows: any[] = [];
  let total = 0;

  // ---- Base query parts ----
  const where: string[] = [];
  const params: any[] = [];

  if (type) {
    where.push('a.type = ?');
    params.push(type);
  }

  if (base) {
    where.push('a.avatar_base = ?');
    params.push(base);
  }

  if (q) {
    where.push('a.name LIKE ?');
    params.push(`%${q}%`);
  }

  if (tags && tags.length > 0) {
    const placeholders = tags.map(() => '?').join(', ');
    where.push(`
    EXISTS (
      SELECT 1
      FROM asset_tags at
      JOIN tags t ON t.id = at.tag_id
      WHERE at.asset_id = a.id
        AND t.name IN (${placeholders})
    )
  `);
    params.push(...tags);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  // ---- Count query (for pagination UI) ----
  total = (
    db
      .prepare(
        `
    SELECT COUNT(*) as count
    FROM assets a
    ${whereSql}
  `,
      )
      .get(...params) as any
  ).count as number;

  // ---- Data query ----
  rows = db
    .prepare(
      `
    SELECT
      a.*,
      GROUP_CONCAT(t.name, ',') AS tags
    FROM assets a
    LEFT JOIN asset_tags at ON at.asset_id = a.id
    LEFT JOIN tags t ON t.id = at.tag_id
    ${whereSql}
    GROUP BY a.id
    ORDER BY a.created_at DESC
    LIMIT ? OFFSET ?
  `,
    )
    .all(...params, limit, offset);

  return {
    assets: rows.map(fromDb),
    total,
  };
};
