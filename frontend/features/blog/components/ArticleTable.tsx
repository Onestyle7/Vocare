'use client';

import { type ReactNode, useEffect, useId, useRef, useState } from 'react';

export function ArticleTable({ children }: { children: ReactNode }) {
  const viewport = useRef<HTMLDivElement>(null);
  const hint = useId();
  const [label, setLabel] = useState('');

  useEffect(() => {
    const container = viewport.current;
    const table = container?.querySelector('table');
    if (!container || !table) return;
    const measure = () => {
      const headers = Array.from(table.querySelectorAll('thead th'))
        .slice(0, 2)
        .map((th) => th.textContent)
        .join(', ');
      setLabel(
        container.scrollWidth > container.clientWidth + 1 ? headers || 'Tabela w artykule' : ''
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    observer.observe(table);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="my-6 min-w-0">
      {label && (
        <p id={hint} className="text-muted-foreground mb-2 text-sm">
          Przewiń w bok palcem lub strzałkami, żeby zobaczyć dalsze kolumny.
        </p>
      )}
      <div
        ref={viewport}
        role={label ? 'region' : undefined}
        aria-label={label || undefined}
        aria-describedby={label ? hint : undefined}
        tabIndex={label ? 0 : undefined}
        className="border-border/60 overflow-x-auto rounded-xl border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
      >
        {children}
      </div>
    </div>
  );
}
