import Link from 'next/link';

import { legal_links } from '@/features/marketing/constants';

const links = [{ name: 'STRONA GŁÓWNA', url: '/' }, ...legal_links];

/**
 * Footer for ad landing pages: the way back to the home page, the legal documents and the cookie
 * preferences, nothing else.
 */
export function CampaignFooter() {
  return (
    <footer className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 border-t border-white/10 px-5 py-8 text-[13px] font-light text-[#F1F4FF]/50 sm:flex-row sm:px-8">
      <p>© {new Date().getFullYear()} Vocare</p>
      <nav className="flex flex-wrap items-center justify-center gap-5">
        {links.map((link) => (
          <Link key={link.url} href={link.url} className="hover:text-[#F1F4FF]">
            {link.name}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
