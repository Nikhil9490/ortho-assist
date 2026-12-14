import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

// Tiny JSON-file store for the demo (questions inbox, extraction cache, email outbox).
// Files live in ./.data (gitignored). A real database replaces this later. Writes are queued
// per file so two requests cannot overwrite each other, and each write is atomic (temp + rename).

const DIR = path.join(process.cwd(), ".data");
const queues = new Map<string, Promise<unknown>>();

export async function readJson<T>(name: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(path.join(DIR, name), "utf8")) as T;
  } catch {
    return fallback;
  }
}

/** Read-modify-write under a per-file queue. `fn` returns the new value and a result. */
export function updateJson<T, R>(
  name: string,
  fallback: T,
  fn: (current: T) => { next: T; result: R },
): Promise<R> {
  const prev = queues.get(name) ?? Promise.resolve();
  const run = prev.then(async () => {
    const { next, result } = fn(await readJson(name, fallback));
    await mkdir(DIR, { recursive: true });
    const tmp = path.join(DIR, `${name}.${process.pid}.tmp`);
    await writeFile(tmp, JSON.stringify(next, null, 2));
    await rename(tmp, path.join(DIR, name));
    return result;
  });
  queues.set(
    name,
    run.catch(() => undefined),
  );
  return run;
}
