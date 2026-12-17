'use client';

import Link from 'next/link';
import { type ReactNode, useEffect, useMemo, useState } from 'react';

import { createArticleSearch } from '../utils/articleSearch';
import { BLOG_CATEGORIES } from '../utils/constants';
import type { ArticleSearchItem } from '../utils/pagination';
import ArticleCard from './ArticleCard';
import SearchBar from './SearchBar';

export const SEARCH_INDEX_URL = '/blog/search-index.json';

type IndexState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; items: ArticleSearchItem[] }
  | { status: 'error' };

/**
 * Search over every post, while the page itself only renders one page of the listing.
 * `children` is the server-rendered page (cards + pagination), shown while the query is empty.
 * The index of all posts is fetched on the first keystroke, not shipped with the page.
 */
export default function SearchView({ children }: { children: ReactNode }) {
  const [searchValue, setSearchValue] = useState('');
  const [index, setIndex] = useState<IndexState>({ status: 'idle' });
  const query = searchValue.trim();

  useEffect(() => {
    if (query.length < 2 || index.status !== 'idle') return;
    setIndex({ status: 'loading' });
    fetch(SEARCH_INDEX_URL)
      .then((response) => {
        if (!response.ok) throw new Error(`Search index: HTTP ${response.status}`);
        return response.json() as Promise<ArticleSearchItem[]>;
      })
      .then((items) => setIndex({ status: 'ready', items }))
      .catch(() => setIndex({ status: 'error' }));
  }, [query, index.status]);

  const search = useMemo(
    () => (index.status === 'ready' ? createArticleSearch(index.items) : null),
    [index]
  );
  const results = search ? search(query) : [];

  return (
    <>
      <SearchBar className="my-8 md:my-15" value={searchValue} onChange={setSearchValue} />
      {query ? (
        <section
          aria-label="Wyniki wyszukiwania"
          className="mx-auto grid max-w-275 grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] items-stretch gap-3 sm:gap-7"
        >
          <p role="status" className="text-muted-foreground col-span-full text-base">
            {query.length < 2
              ? 'Wpisz co najmniej dwa znaki.'
              : index.status === 'error'
                ? 'Nie udało się wczytać wyszukiwarki.'
                : !search
                  ? 'Szukam artykułów…'
                  : results.length
                    ? `Liczba wyników: ${results.length}`
                    : 'Nie znaleziono pasujących artykułów.'}
          </p>
          {query.length >= 2 && index.status === 'error' && (
            <button
              className="col-span-full min-h-11 cursor-pointer underline"
              type="button"
              onClick={() => setIndex({ status: 'idle' })}
            >
              Spróbuj ponownie
            </button>
          )}
          {results.map((article) => (
            <Link
              href={`/blog/${article.category}/${article.slug}`}
              key={article.slug}
              className="block h-full w-full min-w-0 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
              aria-label={article.title}
            >
              <ArticleCard article={article} />
            </Link>
          ))}
          {query.length >= 2 && search && results.length === 0 && (
            <nav
              className="col-span-full flex flex-wrap justify-center gap-2"
              aria-label="Przeglądaj kategorie"
            >
              {Object.entries(BLOG_CATEGORIES).map(([slug, category]) => (
                <Link
                  href={`/blog/${slug}`}
                  key={slug}
                  className="hover:bg-muted inline-flex min-h-11 items-center rounded-full border px-4 text-sm"
                >
                  {category.label}
                </Link>
              ))}
            </nav>
          )}
        </section>
      ) : (
        children
      )}
    </>
  );
}
