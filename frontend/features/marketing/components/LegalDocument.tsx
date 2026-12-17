import { ArrowLeft, FileDown } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import type { LegalPoint, LegalSection } from '../constants/terms-of-service';

interface LegalDocumentProps {
  title: string;
  subtitle: ReactNode;
  sections: readonly LegalSection[];
  pdfHref?: string;
  annex?: { id: string; title: string };
  children?: ReactNode;
}

// An https address, without the punctuation that ends the sentence after it
const URL_PATTERN = /(https:\/\/\S+?)(?=[.,;:)]?(?:\s|$))/;

/**
 * Turns https addresses in legal text into links. TikTok's joint controller terms require
 * a hyperlink to its privacy notice in ours, and plain text addresses can't be clicked.
 */
export function TextWithLinks({ text }: { text: string }) {
  // split() with a capturing group puts each matched address at an odd index
  return text.split(new RegExp(URL_PATTERN, 'g')).map((part, index) =>
    index % 2 === 1 ? (
      <a
        key={index}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="break-all underline hover:text-violet-300"
      >
        {part}
      </a>
    ) : (
      part
    )
  );
}

function LegalPointContent({ point }: { point: LegalPoint }) {
  if (typeof point === 'string') return <TextWithLinks text={point} />;

  return (
    <>
      <TextWithLinks text={point.text} />
      <ol className="mt-2 list-[lower-alpha] space-y-1.5 pl-5 marker:text-neutral-400">
        {point.items.map((item) => (
          <li key={item} className="pl-1">
            <TextWithLinks text={item} />
          </li>
        ))}
      </ol>
    </>
  );
}

export function LegalDocument({
  title,
  subtitle,
  sections,
  pdfHref,
  annex,
  children,
}: LegalDocumentProps) {
  return (
    <div className="font-grotesk min-h-screen bg-neutral-950 text-neutral-200">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-10">
          <Link
            href="/"
            className="mb-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-md border bg-neutral-900 p-2 text-sm font-medium text-neutral-100 shadow-xs transition-all hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-violet-300"
          >
            <ArrowLeft className="h-4 w-4" />
            Strona główna
          </Link>

          <h1 className="text-3xl font-semibold tracking-tight text-neutral-100 sm:text-4xl">
            {title}
          </h1>

          <div className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-400">{subtitle}</div>

          {pdfHref && (
            <a
              href={pdfHref}
              target="_blank"
              rel="noopener"
              className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm text-neutral-300 underline hover:text-violet-300"
            >
              <FileDown className="h-4 w-4" aria-hidden />
              Pobierz PDF
            </a>
          )}
        </header>

        <main className="space-y-10">
          <details className="rounded-2xl border border-neutral-700 bg-neutral-900 px-4 sm:px-6">
            <summary
              id="spis-tresci"
              className="cursor-pointer scroll-mt-5 py-4 font-semibold text-neutral-100 focus-visible:outline-2 focus-visible:outline-violet-300"
            >
              Spis treści
            </summary>
            <nav aria-label="Spis treści" className="pb-3">
              <ol className="divide-y divide-neutral-700">
                {[
                  ...sections.map((section, index) => ({
                    id: `paragraf-${index + 1}`,
                    title: `§ ${index + 1}. ${section.title}`,
                  })),
                  ...(annex ? [annex] : []),
                ].map((item) => (
                  <li key={item.id}>
                    <a
                      className="flex min-h-11 items-center py-2 text-sm text-violet-200 underline-offset-4 hover:underline focus-visible:outline-2"
                      href={`#${item.id}`}
                    >
                      {item.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </details>
          {sections.map((section, sectionIndex) => (
            <section key={section.title}>
              <h2
                id={`paragraf-${sectionIndex + 1}`}
                tabIndex={-1}
                className="mb-4 scroll-mt-6 text-xl font-semibold text-neutral-100 target:text-violet-300"
              >
                § {sectionIndex + 1}. {section.title}
              </h2>

              <ol className="space-y-3 pl-5 text-sm leading-relaxed text-neutral-300">
                {section.points.map((point, pointIndex) => (
                  <li key={pointIndex} className="list-decimal pl-2 marker:text-neutral-400">
                    <LegalPointContent point={point} />
                  </li>
                ))}
              </ol>
              <a
                className="mt-3 inline-flex min-h-11 items-center text-sm text-violet-200 underline underline-offset-4"
                href="#spis-tresci"
              >
                Wróć do spisu treści
              </a>
            </section>
          ))}

          {children}
        </main>

        <footer className="mt-16 border-t border-neutral-800 pt-6 text-xs text-neutral-400">
          © {new Date().getFullYear()} Vocare. Wszelkie prawa zastrzeżone.
        </footer>
      </div>
    </div>
  );
}
