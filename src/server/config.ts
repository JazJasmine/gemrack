import path from 'path';

export const DATA_DIR = path.join(process.cwd(), 'data');
export const DB_PATH = path.join(DATA_DIR, 'gemrack.db');
export const TMP_DIR = path.join(DATA_DIR, 'tmp');
export const THUMBS_DIR = path.join(process.cwd(), 'public', 'thumbs');
export const SCHEMA_PATH = path.join(
  process.cwd(),
  'src',
  'server',
  'schema.sql',
);

export const NAS_ROOT = 'V:\\VRC\\_Assets';
