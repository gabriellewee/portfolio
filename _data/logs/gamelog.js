import { parse } from 'node:path';
import getLog, { publishCover } from '../../_config/helpers/logs.js';

const getImage = (cover) => {
  const value = Array.isArray(cover) ? cover[0] : cover;
  return /^https?:\/\//.test(value) ? value : publishCover(value);
};

export default async () => {
  const games = await Promise.all((await getLog('Gamelog')).map(async game => ({
    ...game,
    title: game.Title || parse(game.path).name,
    image: await getImage(game.cover ?? game.Cover)
  })));
  games.sort((a, b) => (b.Acquired ?? 0) - (a.Acquired ?? 0) || String(a.title).localeCompare(String(b.title)));
  return Array.from({ length: Math.ceil(games.length / 16) }, (_, i) => ({ games: games.slice(i * 16, i * 16 + 16) }));
};