import { parse } from 'node:path';
import getLog, { publishCover } from '../../_config/helpers/logs.js';

export default async () => {
  const books = (await getLog('Booklog'))
    .map(book => ({
      ...book,
      year: Number(String(book.base).match(/(\d{4})\.base/)?.[1])
    }))
    .filter(book => book.year >= 2024)
    .sort((a, b) => b.year - a.year);

  return Promise.all(books.map(async book => ({
    ...book,
    title: book.Title || parse(book.path).name,
    image: await publishCover(book.cover)
  })));
};