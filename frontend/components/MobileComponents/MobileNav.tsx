'use client';

import { Menu, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useEffect } from 'react';

import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useAuthContext } from '@/features/auth/components/AuthProvider';
import { toolSignInHref } from '@/features/auth/tool-destination';
import { logo } from '@/features/marketing/constants';
import { dashboardLink, getHeaderNavLinks } from '@/features/marketing/navigation';
import { useIsMobile } from '@/lib/hooks/useIsMobile';
import { cn } from '@/lib/utils';

import { Badge } from '../ui/badge';

const MobileNav: React.FC = () => {
  const pathname = usePathname();
  const isMobile = useIsMobile('(max-width: 1279px)');
  const [isOpen, setIsOpen] = React.useState(false);

  useEffect(() => {
    if (!isMobile) setIsOpen(false);
  }, [isMobile]);

  const { isAuthenticated } = useAuthContext();
  const filteredLinks = getHeaderNavLinks(isAuthenticated);
  const ctaHref = isAuthenticated ? dashboardLink.url : toolSignInHref(pathname);
  const ctaLabel = isAuthenticated ? dashboardLink.label : 'Zaloguj się';

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <Link href="/" className="ml-4 flex w-full text-2xl">
        <Image src={logo} alt="Vocare" width={128} height={128} className="invert dark:invert-0" />
      </Link>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Menu"
          className="grid size-16 shrink-0 place-items-center rounded-lg focus-visible:outline-2"
        >
          <Menu className="size-9" strokeWidth={1.5} aria-hidden />
        </button>
      </SheetTrigger>
      <SheetContent
        side="top"
        showCloseButton={false}
        aria-describedby={undefined}
        className="font-korbin z-[160] h-dvh overflow-y-auto"
      >
        <SheetTitle className="border-b px-5 pt-5 pr-16 pb-4 text-xl font-semibold">
          Menu Vocare
        </SheetTitle>
        <SheetClose
          aria-label="Zamknij menu"
          className="absolute top-3 right-3 grid size-11 place-items-center rounded-full focus-visible:outline-2"
        >
          <X aria-hidden />
        </SheetClose>

        <ul className="my-auto flex flex-col items-center gap-1 pb-6">
          {filteredLinks.map(({ label, url, highlighted, badge }) => {
            const isActive = pathname === url;

            return (
              <li key={label} className="relative">
                <SheetClose asChild>
                  <Link
                    href={url}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'relative inline-flex min-h-11 items-center text-[18px] font-normal uppercase',
                      isActive && 'underline'
                    )}
                  >
                    <span>{label}</span>

                    {highlighted && badge && (
                      <Badge
                        variant="outline"
                        className="pointer-events-none absolute -top-5 -right-10 scale-75 sm:-right-8"
                      >
                        {badge}
                      </Badge>
                    )}
                  </Link>
                </SheetClose>
              </li>
            );
          })}
          <li>
            <SheetClose asChild>
              <Link
                href={ctaHref}
                className="inline-flex min-h-11 items-center text-[18px] font-normal uppercase"
              >
                {ctaLabel}
              </Link>
            </SheetClose>
          </li>
        </ul>
      </SheetContent>
    </Sheet>
  );
};

export default MobileNav;
