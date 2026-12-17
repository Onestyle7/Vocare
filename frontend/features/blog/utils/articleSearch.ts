import Fuse from 'fuse.js';

import { FUSE_OPTIONS } from './constants';
import type { ArticleSearchItem } from './pagination';

export function createArticleSearch(items: ArticleSearchItem[]) {
  const fuse = new Fuse(items, FUSE_OPTIONS);
  const vocabulary = new Set(
    items.flatMap(
      (article) =>
        [article.title, ...article.tags]
          .join(' ')
          .toLocaleLowerCase('pl')
          .match(/[\p{L}\p{N}]+/gu) ?? []
    )
  );

  return (input: string) => {
    const query = input.trim().toLocaleLowerCase('pl');
    if (query.length < 2) return [];
    // Fuse counts a transposition as two edits. Only correct it to a word
    // actually used in titles or tags, leaving any existing term intact.
    let term = query;
    if (query.length >= 4 && query.length <= 24 && !vocabulary.has(query)) {
      for (let i = 0; i < query.length - 1; i++) {
        const candidate = query.slice(0, i) + query[i + 1] + query[i] + query.slice(i + 2);
        if (vocabulary.has(candidate)) {
          term = candidate;
          break;
        }
      }
    }
    return fuse.search(term).map(({ item }) => item);
  };
}
