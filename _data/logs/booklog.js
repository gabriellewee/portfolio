import years from './years.js';
import decades from './decades.js';

const sameSeries = (a, b) =>
  Boolean(a?.series && b?.series) && a.series === b.series;

const sameAuthor = (a, b) =>
  sameSeries(a, b) && String(a.author) === String(b.author);

const getSpan = (books, i, matches) => {
  if (matches(books[i - 1], books[i])) return 0;

  let span = 1;
  while (matches(books[i], books[i + span])) span++;
  return span;
};

const addSpans = (books) =>
  books.map((book, i) => ({
    ...book,
    authorSpan: getSpan(books, i, sameAuthor),
    seriesSpan: getSpan(books, i, sameSeries)
  }));

export default async () => {
  const [books, ranges] = await Promise.all([years(), decades()]);
  const cards = Array.from({ length: Math.ceil(books.length / 16) }, (_, i) => ({ books: books.slice(i * 16, i * 16 + 16) }));
  return [
    ...cards,
    ...ranges.map(range => ({ range: { ...range, books: addSpans(range.books) } }))
  ];
};