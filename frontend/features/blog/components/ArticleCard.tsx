import { Clock7 } from 'lucide-react';
import Image from 'next/image';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter } from '@/components/ui/card';

import type { ArticleSearchItem } from '../utils/pagination';

export default function ArticleCard({
  article,
  priority = false,
}: {
  article: ArticleSearchItem;
  /** For the first cards of a listing: their cover is the LCP image, so it must not be lazy. */
  priority?: boolean;
}) {
  return (
    <Card className="group bg-card hover:border-primary flex h-full flex-col overflow-hidden rounded-xl border-2 border-transparent pt-0 text-left duration-300 hover:-translate-y-2 hover:border-2">
      <div className="bg-muted relative aspect-video w-full overflow-hidden">
        <Image
          src={article.coverImage}
          fill
          alt={article.title}
          priority={priority}
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <CardContent className="font-poppins flex-1 space-y-3">
        <div className="font-korbin flex flex-wrap gap-2">
          {article.tags.map((tag) => (
            <Badge key={article.slug + tag} className="block max-w-full truncate py-1">
              {tag}
            </Badge>
          ))}
        </div>
        <h2 className="font-bold">{article.title}</h2>
        <p className="text-muted-foreground text-sm">{article.description}</p>
      </CardContent>
      <CardFooter className="text- text-muted-foreground mt-auto flex items-center justify-between text-[12px]">
        {/* <p>{article.date.toDateString()}</p> */}
        <p className="font-poppins flex items-center gap-2">
          <Clock7 width={15} />
          {article.estimatedReadTime} min. czytania
        </p>
        <p className="font-poppins">Czytaj dalej&rarr;</p>
      </CardFooter>
    </Card>
  );
}
