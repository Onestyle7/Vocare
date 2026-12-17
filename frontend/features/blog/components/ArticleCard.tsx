import { Clock7 } from 'lucide-react';
import Image from 'next/image';

import { BLOG_CATEGORIES, isBlogCategorySlug } from '../utils/constants';
import type { ArticleSearchItem } from '../utils/pagination';

export default function ArticleCard({
  article,
  priority = false,
  heading: Heading = 'h2',
}: {
  article: ArticleSearchItem;
  priority?: boolean;
  heading?: 'h2' | 'h3';
}) {
  const category = isBlogCategorySlug(article.category)
    ? BLOG_CATEGORIES[article.category].label
    : article.category;
  return (
    <article className="font-poppins group bg-card text-card-foreground hover:border-primary grid h-full min-w-0 grid-cols-[minmax(0,1fr)_4.75rem] content-start gap-x-3 gap-y-2 overflow-hidden rounded-xl border p-3 text-left transition-colors sm:flex sm:flex-col sm:gap-0 sm:p-0">
      <div className="bg-muted relative col-start-2 row-start-1 aspect-square w-full overflow-hidden rounded-lg sm:aspect-video sm:rounded-none">
        <Image
          src={article.coverImage}
          fill
          alt=""
          priority={priority}
          sizes="(max-width: 639px) 76px, (max-width: 767px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover object-center motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
        />
      </div>
      <Heading className="col-start-1 row-start-1 self-center text-base leading-snug font-semibold [overflow-wrap:anywhere] sm:w-full sm:px-5 sm:pt-5 sm:text-lg">
        {article.title}
      </Heading>
      <p className="text-muted-foreground col-span-2 line-clamp-2 text-sm leading-relaxed sm:mx-5 sm:mt-3 sm:mb-5 sm:line-clamp-3">
        {article.description}
      </p>
      <div className="text-muted-foreground col-span-2 mt-auto flex flex-wrap items-center justify-between gap-2 text-xs sm:p-5 sm:pt-0">
        <span className="text-action-link font-medium dark:text-violet-300">{category}</span>
        <span className="inline-flex items-center gap-1.5">
          <Clock7 aria-hidden="true" size={14} />
          {article.estimatedReadTime} min czytania
        </span>
      </div>
    </article>
  );
}
