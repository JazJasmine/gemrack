import fs from 'fs';
import path from 'path';

export async function copyFileWithProgress(opts: {
  sourcePath: string;
  destPath: string;
  onProgress: (p: {
    transferredBytes: number;
    totalBytes: number;
    percent: number;
  }) => void;
}) {
  await fs.promises.mkdir(path.dirname(opts.destPath), { recursive: true });

  const stat = await fs.promises.stat(opts.sourcePath);
  const totalBytes = stat.size;

  const tmp = `${opts.destPath}.tmp`;
  try {
    await fs.promises.unlink(tmp);
  } catch {}

  return new Promise<{ totalBytes: number }>((resolve, reject) => {
    const rs = fs.createReadStream(opts.sourcePath);
    const ws = fs.createWriteStream(tmp);

    let transferred = 0;

    const fail = async (err: any) => {
      rs.destroy();
      ws.destroy();
      try {
        await fs.promises.unlink(tmp);
      } catch {}
      reject(err);
    };

    rs.on('data', (chunk) => {
      transferred += chunk.length;
      opts.onProgress({
        transferredBytes: transferred,
        totalBytes,
        percent: totalBytes ? (transferred / totalBytes) * 100 : 100,
      });
    });

    rs.on('error', fail);
    ws.on('error', fail);

    ws.on('close', async () => {
      try {
        await fs.promises.rename(tmp, opts.destPath);
        resolve({ totalBytes });
      } catch (e) {
        fail(e);
      }
    });

    rs.pipe(ws);
  });
}
