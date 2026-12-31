import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, globSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, parse } from 'node:path';
import matter from 'gray-matter';

let download;
let index;

async function fetchRepo() {
  const res = await fetch('https://api.github.com/repos/gabriellewee/logs/tarball', {
    headers: { Authorization: `Bearer ${process.env.LOGS_TOKEN}` }
  });
  if (!res.ok) throw new Error(`Logs fetch failed: ${res.status}`);

  const dir = mkdtempSync(join(tmpdir(), 'logs-'));
  const file = join(dir, 'logs.tar.gz');
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  execFileSync('tar', ['-xzf', file, '-C', dir, '--strip-components=1']);
  return dir;
}

const getRepo = () => (download ??= fetchRepo());

export default async function getLog(folder) {
  const root = join(await getRepo(), folder);
  return globSync('**/*.md', { cwd: root })
    .map(path => ({ path, ...matter.read(join(root, path)).data }));
}

export async function publishCover(cover) {
  const value = Array.isArray(cover) ? cover[0] : cover;
  if (!value) return null;

  const target = value.replace(/^\[\[|\]\]$/g, '').split('|')[0];
  const root = await getRepo();
  index ??= new Map(
    globSync('**/*.{jpg,jpeg,png,gif,webp,avif,svg}', { cwd: root })
      .map(p => [parse(p).base, p])
  );

  const match = target.includes('/') ? target : index.get(target);
  if (!match || !existsSync(join(root, match))) return null;

  return join(root, match);
}