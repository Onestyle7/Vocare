import { ArrowLeft, FileQuestion } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { CV_LIST_PATH } from '@/features/auth/tool-destination';

export default function NotFoundView({ documentMissing = false }: { documentMissing?: boolean }) {
  return (
    <main className="bg-background text-foreground font-poppins grid min-h-svh place-items-center px-5 py-12">
      <div className="flex max-w-md flex-col items-center gap-5 text-center">
        <span className="flex items-center gap-2 rounded-full bg-violet-100 px-4 py-2 font-semibold text-violet-800 dark:bg-violet-400/15 dark:text-violet-300">
          <FileQuestion aria-hidden size={20} /> Błąd 404
        </span>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {documentMissing ? 'Nie znaleźliśmy tego CV' : 'Nie znaleźliśmy tej strony'}
        </h1>
        <p className="text-foreground/75 leading-relaxed">
          {documentMissing
            ? 'Sprawdź, czy link jest poprawny, lub wybierz inny dokument z listy swoich CV.'
            : 'Sprawdź adres. Strona mogła zostać przeniesiona lub usunięta.'}
        </p>
        <div className="mt-2 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Button asChild className="min-h-11 bg-[#6741ca] text-white hover:bg-[#5733b9]">
            <Link href={documentMissing ? CV_LIST_PATH : '/'}>
              <ArrowLeft aria-hidden /> {documentMissing ? 'Wróć do listy CV' : 'Strona główna'}
            </Link>
          </Button>
          <Button asChild variant="outline" className="min-h-11">
            <Link href="/dashboard">Przejdź do pulpitu</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
