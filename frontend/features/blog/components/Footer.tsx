import Link from 'next/link';

import { Button } from '@/components/ui/button';
import {
  contact_pages,
  down_links,
  links_pages,
  links_social,
} from '@/features/marketing/constants';
import { cn } from '@/lib/utils';

export default function Footer() {
  return (
    <footer className="mx-2 grid grid-cols-1 gap-10 pb-10 md:mx-0 md:grid-cols-2 md:gap-2 md:pb-40">
      <section className="border-t-2 text-center md:col-span-2">
        <Button
          asChild
          className="bg-action-primary hover:bg-action-primary-hover mt-8 min-h-11 rounded-full px-6 text-white md:mb-8"
        >
          <Link href="/dashboard/profile">Sprawdź Vocare</Link>
        </Button>
      </section>
      <nav
        aria-label="Linki w stopce"
        className="font-korbin grid min-w-0 grid-cols-2 gap-4 sm:grid-cols-3 md:col-span-2 md:justify-items-center"
      >
        <FooterLinkGroup title="Vocare" links={links_pages} />
        <FooterLinkGroup title="Społeczność" links={links_social} />
        <FooterLinkGroup title="Kontakt" links={contact_pages} />
      </nav>
      <section className="flex flex-col items-center justify-around gap-2 md:col-span-2 md:mt-10 md:flex-row">
        <FooterLegalLinks className="" links={down_links} />
        <p className="font-poppins text-center text-2xl">Twoja droga zaczyna się tutaj</p>
      </section>
    </footer>
  );
}

type FooterLink = {
  name: string;
  url: string;
};

function FooterLegalLinks({ links, className }: { links: FooterLink[]; className?: string }) {
  return (
    <div
      className={cn(
        'font-korbin text-muted-foreground flex flex-wrap items-center justify-center gap-x-4 text-center text-sm uppercase',
        className
      )}
    >
      {links.map(({ name, url }) => (
        <Link
          className="inline-flex min-h-11 items-center hover:underline"
          href={url}
          key={`${name}-${url}`}
        >
          {name}
        </Link>
      ))}
    </div>
  );
}

function FooterLinkGroup({ title, links }: { title: string; links: FooterLink[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <h3 className="text-muted-foreground uppercase">{title}</h3>
      <ul className="flex flex-col text-sm">
        {links.map((link) => (
          <li key={link.url}>
            <Link
              href={link.url}
              className="inline-flex min-h-11 items-center break-words hover:underline"
            >
              {link.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
