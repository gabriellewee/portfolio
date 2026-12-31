import { parse } from 'node:path';
import getLog from '../../_config/helpers/logs.js';
const clean = value => [].concat(value ?? []).join(', ').replace(/\[\[|\]\]/g, '');

export default async () => {
  const ranges = {};
  for (const book of await getLog('Booklog')) {
    const [, start, end] = String(book.base).match(/(\d{4})-(\d{4})\.base/) ?? [];
    if (!start) continue;
    (ranges[start] ??= { id: `books-${start}-${end}`, label: `${start}–${end}`, books: [] }).books.push({
      title: String(book.Title || parse(book.path).name),
      author: clean(book.Author),
      mainAuthor: clean(book['Sort As'] || [].concat(book.Author ?? [])[0]),
      series: clean(book.Series),
      order: book.Order ?? Infinity
    });
  }
  return Object.keys(ranges).sort().reverse().map(key => ({
    ...ranges[key],
    books: ranges[key].books.sort((a, b) =>
      a.mainAuthor.localeCompare(b.mainAuthor) ||
      a.series.localeCompare(b.series) ||
      a.order - b.order ||
      a.title.localeCompare(b.title))
  }));
};