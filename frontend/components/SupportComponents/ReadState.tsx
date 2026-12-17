'use client';

import { RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function ReadError({
  title,
  description,
  className,
}: {
  title: string;
  description?: string;
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <section
      aria-busy={pending}
      className={cn(
        'bg-card text-card-foreground font-poppins flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5',
        className
      )}
    >
      <div role="status" className="min-w-0 flex-1 basis-56">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
          {description ?? 'Spróbuj ponownie za chwilę.'}
        </p>
      </div>
      <Button
        variant="outline"
        type="button"
        className="min-h-11 gap-2"
        disabled={pending}
        onClick={() => startTransition(() => router.refresh())}
      >
        <RefreshCw
          aria-hidden
          className={pending ? 'animate-spin motion-reduce:animate-none' : ''}
        />
        {pending ? 'Odświeżam…' : 'Spróbuj ponownie'}
      </Button>
    </section>
  );
}

// Preserve the mounted view across a failed refresh. Never persist personal data
// in browser storage, restore an empty state, or reuse content after access denial.
export function ReadState({
  failed,
  title,
  description,
  children,
  retain = false,
}: {
  failed: boolean;
  title: string;
  description: string;
  children: ReactNode;
  retain?: boolean;
}) {
  const [previous, setPrevious] = useState<ReactNode>(null);
  useEffect(() => {
    if (!retain) setPrevious(null);
    else if (!failed) setPrevious(children);
  }, [children, failed, retain]);
  const stale = failed && retain ? previous : null;
  return (
    <>
      {failed && (
        <ReadError
          className="m-4"
          title={title}
          description={
            stale ? 'Poniżej widzisz ostatnio wczytane dane. Mogą być nieaktualne.' : description
          }
        />
      )}
      {failed ? stale : children}
    </>
  );
}
