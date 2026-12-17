// components/HorizontalCarousel.tsx
'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';

interface HorizontalCarouselProps {
  children: React.ReactNode;
  label: string;
  /** Ile kart ma być widać jednocześnie (desktop). Np. 2.33 */
  desktopCardsPerView?: number;
}

export default function HorizontalCarousel({
  children,
  label,
  desktopCardsPerView = 2.33,
}: HorizontalCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: 'left' | 'right') => {
    const track = trackRef.current;
    if (!track) return;
    const step = track.firstElementChild?.getBoundingClientRect().width || track.clientWidth;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({
      left: dir === 'left' ? -step : step,
      behavior: reduced ? 'instant' : 'smooth',
    });
  };

  return (
    <div
      className="relative w-full max-w-full min-w-0 overflow-hidden"
      style={
        {
          // mobile 1 karta, na lg ~2.33 karty
          '--cards': 1,
          '--cards-lg': desktopCardsPerView,
        } as React.CSSProperties
      }
    >
      {/* TOR */}
      <div
        ref={trackRef}
        role="region"
        aria-label={label}
        tabIndex={0}
        onKeyDown={(event) => {
          if (
            event.target !== event.currentTarget ||
            (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')
          )
            return;
          event.preventDefault();
          scroll(event.key === 'ArrowLeft' ? 'left' : 'right');
        }}
        className="no-scrollbar focus-visible:outline-action-link flex w-full max-w-full snap-x snap-mandatory overflow-x-auto px-1 focus-visible:outline-2 focus-visible:-outline-offset-2 dark:focus-visible:outline-violet-300"
        style={{
          width: '100%',
          maxWidth: '100%',
        }}
      >
        {children}
      </div>

      {/* Strzałki – wewnątrz kontenera, desktop only */}
      <button
        onClick={() => scroll('left')}
        className="bg-background/80 absolute top-1/2 left-1 z-10 hidden size-11 -translate-y-1/2 rounded-full border p-2 shadow md:grid md:place-items-center"
        aria-label="Poprzednia karta"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        onClick={() => scroll('right')}
        className="bg-background/80 absolute top-1/2 right-1 z-10 hidden size-11 -translate-y-1/2 rounded-full border p-2 shadow md:grid md:place-items-center"
        aria-label="Następna karta"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}
