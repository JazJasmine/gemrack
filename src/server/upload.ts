import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import Busboy from 'busboy';
import sharp from 'sharp';
import { NAS_ROOT, THUMBS_DIR, TMP_DIR } from './config';
import { NextRequest } from 'next/server';
import { complete, create, fail, update } from './jobs';
import { Asset, insert } from './asset';
import { copyFileWithProgress } from './copy';
import { Readable } from 'stream';

export const parseMultiData = async (req: NextRequest) => {
  const id = crypto.randomUUID();
  create(id);

  const fields: Record<string, string> = { id };
  const bb = Busboy({ headers: Object.fromEntries(req.headers.entries()) });

  let thumbConversion: Promise<sharp.OutputInfo> | undefined;

  const uploadPromise = new Promise<void>((resolve, reject) => {
    bb.on('field', (name, val) => {
      fields[name] = val;
    });

    bb.on('file', (name, file, info) => {
      const { filename } = info;
      const ext = path.extname(filename || '');

      if (name === 'zip') {
        fields.zipPath = path.join(TMP_DIR, `${id}.zip`);
        const ws = fs.createWriteStream(fields.zipPath);
        file.pipe(ws);
        ws.on('error', reject);
      } else if (name === 'thumb') {
        fields.thumbPath = path.join(THUMBS_DIR, `${id}.webp`);
        const chunks: Buffer[] = [];
        file.on('data', (chunk) => chunks.push(chunk));
        file.on('end', () => {
          const buf = Buffer.concat(chunks);
          thumbConversion = sharp(buf)
            .webp({ quality: 80 })
            .toFile(fields.thumbPath);
        });
        file.on('error', reject);
      } else {
        // discard unknown file fields
        file.resume();
      }
    });

    bb.on('error', reject);
    bb.on('finish', resolve);
  });

  update(id, { status: 'running', step: 'uploading', message: 'Uploading…' });

  const nodeStream = Readable.fromWeb(req.body as any);
  nodeStream.pipe(bb);

  try {
    await uploadPromise;
    if (thumbConversion) await thumbConversion;
  } catch (e: any) {
    fail(id, `Upload failed: ${e?.message ?? e}`);
    return fields;
  }

  return fields;
};

export const upload = async (asset: Asset, zipTmpPath: string) => {
  try {
    update(asset.id, {
      status: 'running',
      step: 'copying',
      message: 'Copying ZIP to NAS…',
    });

    const nasZipAbs = path.join(NAS_ROOT, asset.zipPath);

    // Copy ZIP → NAS with progress updates
    await copyFileWithProgress({
      sourcePath: zipTmpPath!,
      destPath: nasZipAbs,
      onProgress: (p) => {
        update(asset.id, {
          step: 'copying',
          percent: p.percent,
          transferredBytes: p.transferredBytes,
          totalBytes: p.totalBytes,
          message: `Copying… ${p.percent.toFixed(1)}%`,
        });
      },
    });

    update(asset.id, { step: 'db', message: 'Writing DB…' });
    insert(asset);

    try {
      await fs.promises.unlink(zipTmpPath!);
    } catch {}

    complete(asset.id);
  } catch (e: any) {
    fail(asset.id, String(e?.message ?? e));

    try {
      if (zipTmpPath) await fs.promises.unlink(zipTmpPath);
    } catch {}
  }
};
