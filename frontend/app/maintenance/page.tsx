import { CreditCard, RefreshCw } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';

export default function Maintenance() {
  return (
    <main className="bg-background text-foreground font-poppins grid min-h-svh place-items-center px-5 py-12">
      <div className="flex max-w-lg flex-col items-center gap-5 text-center">
        <Link
          href="/"
          aria-label="Vocare — strona główna"
          className="text-xl font-bold tracking-tight"
        >
          Vocare
        </Link>
        <span className="inline-flex items-center gap-2 rounded-full bg-violet-100 px-4 py-2 text-sm font-medium text-violet-800 dark:bg-violet-400/15 dark:text-violet-300">
          <CreditCard aria-hidden size={18} />
          Przerwa techniczna
        </span>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Płatności są chwilowo niedostępne
        </h1>
        <p className="text-muted-foreground leading-relaxed">
          Trwają prace przy systemie płatności. Zakup pakietu tokenów lub subskrypcji będzie możliwy
          po ich zakończeniu.
        </p>
        <div className="mt-2 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Button
            asChild
            className="bg-action-primary hover:bg-action-primary-hover min-h-11 text-white"
          >
            <a href="/pricing">
              <RefreshCw aria-hidden />
              Sprawdź ponownie
            </a>
          </Button>
          <Button asChild variant="outline" className="min-h-11">
            <Link href="/dashboard">Przejdź do pulpitu</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
