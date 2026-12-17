import {
  ChartNoAxesColumn,
  CheckCheck,
  Compass,
  FileDown,
  FilePenLine,
  ListChecks,
  type LucideIcon,
  Map,
  NotebookPen,
  Route,
  Scale,
  SearchCheck,
  Target,
  TextSearch,
  Wallet,
} from 'lucide-react';

const highlights = {
  home: [
    [Compass, 'Ścieżki kariery'],
    [Route, 'Plan działania'],
    [FilePenLine, 'Kreator CV'],
  ],
  advisor: [
    [Target, 'Propozycje stanowisk'],
    [Scale, 'Mocne strony i ryzyka'],
    [SearchCheck, 'Oferty pracy'],
  ],
  plan: [
    [Map, 'Etapy planu'],
    [CheckCheck, 'Śledzenie postępów'],
    [NotebookPen, 'Własne notatki'],
  ],
  market: [
    [Wallet, 'Widełki płacowe'],
    [ChartNoAxesColumn, 'Trendy na rynku'],
    [ListChecks, 'Potrzebne umiejętności'],
  ],
  resume: [
    [FilePenLine, 'Edycja CV'],
    [TextSearch, 'Analiza treści'],
    [FileDown, 'Pobieranie PDF'],
  ],
} satisfies Record<string, [LucideIcon, string][]>;

export function ToolHighlights({ tool }: { tool: keyof typeof highlights }) {
  return (
    <ul className="mt-8 grid w-full max-w-127.5 grid-cols-3 gap-3 border-t border-white/15 pt-5 text-[13px] leading-snug text-[#c5c7d4] sm:mt-10 sm:gap-6 sm:text-sm">
      {highlights[tool].map(([Icon, label]) => (
        <li
          key={label}
          className={
            tool === 'home'
              ? 'flex min-w-0 flex-col items-center gap-2 wrap-anywhere xl:items-start'
              : 'flex min-w-0 flex-col items-center gap-2 wrap-anywhere lg:items-start'
          }
        >
          <Icon aria-hidden size={24} strokeWidth={1.6} className="text-[#aaa5ff]" />
          {label}
        </li>
      ))}
    </ul>
  );
}
