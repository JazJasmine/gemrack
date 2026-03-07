export type JobStatus = 'queued' | 'running' | 'done' | 'error';

export type Job = {
  id: string;
  status: JobStatus;
  step: 'uploading' | 'copying' | 'db' | 'done' | 'error';
  message?: string;

  percent: number; // 0..100 for NAS copy stage
  transferredBytes: number;
  totalBytes: number;

  createdAt: number;

  error?: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __gemrackJobs: Map<string, Job> | undefined;
}

const jobs = (): Map<string, Job> => {
  if (!global.__gemrackJobs) global.__gemrackJobs = new Map();
  return global.__gemrackJobs;
};

export const create = (assetId: string, totalBytes = 0): Job => {
  const now = Date.now();
  const job: Job = {
    id: assetId,
    status: 'queued',
    step: 'uploading',
    percent: 0,
    transferredBytes: 0,
    totalBytes,
    createdAt: now,
  };

  jobs().set(assetId, job);
  return job;
};

export const get = (id: string): Job | null => jobs().get(id) ?? null;

export const update = (id: string, patch: Partial<Job>) => {
  const job = jobs().get(id);
  if (!job) return;

  Object.assign(job, patch);
};

export const fail = (id: string, error: string) =>
  update(id, { status: 'error', step: 'error', error, message: error });

export const complete = (id: string) =>
  update(id, {
    status: 'done',
    step: 'done',
    percent: 100,
    message: 'Done',
  });
