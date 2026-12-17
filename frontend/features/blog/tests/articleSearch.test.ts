// @vitest-environment node

import { describe, expect, it } from 'vitest';

import { createArticleSearch } from '../utils/articleSearch';
import { getArticlesMetadata } from '../utils/blogUtils';
import { ARTICLES_FOLDER } from '../utils/constants';
import { toSearchItem } from '../utils/pagination';

const search = createArticleSearch(getArticlesMetadata(ARTICLES_FOLDER).map(toSearchItem));

describe('blog search on the published index', () => {
  it.each(['CV', ' cv '])('puts an article on CVs first for %s', (query) => {
    expect(search(query)[0]?.category).toBe('cv');
  });
  it.each(['urlop', 'ulrop', 'urlpo'])(
    'finds leave even with transposed letters in %s',
    (query) => {
      expect(search(query)[0]?.title.toLowerCase()).toContain('urlop');
    }
  );
  it.each(['zmiana branży', 'zmiana branzy'])('finds the career change guide for %s', (query) => {
    expect(
      search(query)
        .slice(0, 3)
        .map((item) => item.slug)
    ).toContain('jak-zmienic-branze');
  });
  it.each(['', 'x', 'zzzzxyz321', 'xxxxxxxxxxxxxxxxx'])(
    'returns no suggestions for %s',
    (query) => {
      expect(search(query)).toEqual([]);
    }
  );
});
