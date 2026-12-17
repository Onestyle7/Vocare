'use client';

import { ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';

import MobileNav from '@/components/MobileComponents/MobileNav';
import SkipToContent from '@/components/SupportComponents/SkipToContent';
import { Badge } from '@/components/ui/badge';
import { useAuthContext } from '@/features/auth/components/AuthProvider';
import { toolSignInHref } from '@/features/auth/tool-destination';
import { logo } from '@/features/marketing/constants';
import { dashboardLink, getHeaderNavLinks } from '@/features/marketing/navigation';
import { cn } from '@/lib/utils';

import Button from '../ui/assistant-button';

// import ThemeSwitch from '../SupportComponents/ThemeSwitch';

const Header = ({ darkSurface = false }: { darkSurface?: boolean }) => {
  const pathname = usePathname();
  const { isAuthenticated } = useAuthContext();
  const [isMobile, setIsMobile] = useState(false);
  const [showFloatingNav, setShowFloatingNav] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const floatingNavSwitch = true;

  // Magnetic hover states
  const navRef = useRef<HTMLUListElement>(null);
  const [dotLeft, setDotLeft] = useState(0);
  const [dotOpacity, setDotOpacity] = useState(0);
  const [activeDotLeft, setActiveDotLeft] = useState(0);
  const [activeDotOpacity, setActiveDotOpacity] = useState(0);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 1279px)');
    const handleResize = () => setIsMobile(mediaQuery.matches);

    handleResize();
    mediaQuery.addEventListener('change', handleResize);

    return () => mediaQuery.removeEventListener('change', handleResize);
  }, []);

  useEffect(() => {
    if (!navRef.current) return;

    const activeLink = navRef.current.querySelector(`[data-active="true"]`) as HTMLElement | null;
    if (!activeLink) {
      setActiveDotOpacity(0);
      return;
    }

    const rect = activeLink.getBoundingClientRect();
    const navRect = navRef.current.getBoundingClientRect();
    const relativeLeft = rect.left - navRect.left + rect.width / 2 - 3;

    setActiveDotLeft(relativeLeft);
    setActiveDotOpacity(1);
  }, [pathname, isMobile, isAuthenticated]);

  useEffect(() => {
    if (!floatingNavSwitch || isMobile) {
      setShowFloatingNav(false);
      return;
    }

    const headerNode = headerRef.current;
    if (!headerNode) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowFloatingNav(!entry.isIntersecting);
      },
      {
        threshold: 0,
        rootMargin: '-12px 0px 0px 0px',
      }
    );

    observer.observe(headerNode);

    return () => observer.disconnect();
  }, [isMobile, floatingNavSwitch]);

  const handleMouseEnter = (e: React.MouseEvent<HTMLLIElement>) => {
    const node = e.currentTarget;
    const rect = node.getBoundingClientRect();
    const navRect = navRef.current?.getBoundingClientRect();

    if (!navRect) return;

    const relativeLeft = rect.left - navRect.left + rect.width / 2 - 3;
    setDotLeft(relativeLeft);
    setDotOpacity(1);
  };

  const handleMouseLeave = () => {
    setDotOpacity(0);
  };

  const filteredLinks = getHeaderNavLinks(isAuthenticated);
  const floatingLinks = filteredLinks;

  return (
    <>
      <SkipToContent />
      <AnimatePresence>
        {floatingNavSwitch && !isMobile && showFloatingNav && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            className="pointer-events-none fixed inset-x-0 top-3 z-[140] flex justify-center px-3 sm:top-4 sm:px-0"
          >
            <nav className="font-poppins pointer-events-auto flex max-w-[calc(100vw-1.5rem)] items-center gap-1.5 overflow-x-auto rounded-full border border-black/10 bg-white/85 px-2 py-2 text-neutral-900 shadow-[0_18px_50px_rgba(15,23,42,0.16)] backdrop-blur-xl sm:max-w-[calc(100vw-2rem)] sm:gap-2 sm:px-3 dark:border-white/10 dark:bg-black/30 dark:text-white dark:shadow-[0_18px_60px_rgba(0,0,0,0.45)]">
              <Link
                href="/"
                aria-label="Strona główna Vocare"
                className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-black/5 transition-colors hover:bg-black/10 sm:h-10 sm:w-10"
              >
                <Image
                  src="/metadata/favicon-32x32.png"
                  alt="vocare"
                  width={24}
                  height={24}
                  className="pointer-events-none invert dark:invert-0"
                />
              </Link>

              <div className="h-6 w-px flex-none bg-black/10 dark:bg-white/10" />

              <ul className="flex items-center gap-1">
                {floatingLinks.map(({ label, url }) => {
                  const isActive = pathname === url;

                  return (
                    <li key={label}>
                      <Link
                        href={url}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                          'flex rounded-full px-3 py-2 text-[10px] font-light whitespace-nowrap transition-all sm:text-xs lg:px-4',
                          isActive
                            ? 'bg-action-primary text-white shadow-[0_10px_30px_rgba(146,150,253,0.3)]'
                            : 'text-neutral-600 hover:bg-black/5 hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white'
                        )}
                      >
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      <header
        ref={headerRef}
        className={cn(
          'font-poppins relative z-[100] flex items-center justify-end border-gray-400 max-xl:border-b-[1px] xl:justify-center dark:border-gray-600/30',
          darkSurface && 'dark text-foreground'
        )}
      >
        <div className="flex w-full items-center xl:hidden">
          <MobileNav />
        </div>
        <div className="mx-auto mt-10 hidden w-full max-w-[1280px] px-4 sm:px-8 md:px-12 lg:px-16 xl:block">
          <nav className="flex w-full items-center justify-between space-x-10">
            <Link href="/" aria-label="Strona główna Vocare">
              <Image
                src={logo}
                alt="vocare"
                width={164}
                height={164}
                className="pointer-events-none invert dark:invert-0"
                priority
              />
            </Link>

            <div className="relative">
              <ul
                ref={navRef}
                onMouseLeave={handleMouseLeave}
                className="flex items-center justify-center gap-3 opacity-[85%] 2xl:gap-5"
              >
                {filteredLinks.map(({ label, url, highlighted, badge }) => {
                  const isActive = pathname === url;

                  return (
                    <li
                      key={label}
                      onMouseEnter={handleMouseEnter}
                      data-active={isActive}
                      className="relative w-full"
                    >
                      <Link
                        href={url}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                          'relative flex items-center text-[15px] font-light whitespace-nowrap 2xl:text-[16px]',
                          highlighted && 'cursor-pointer'
                        )}
                      >
                        <span>{label}</span>

                        {highlighted && badge && (
                          <Badge
                            variant="outline"
                            className="pointer-events-none absolute -top-4 -right-6 scale-75"
                          >
                            {badge}
                          </Badge>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <motion.div
                animate={{ left: dotLeft, opacity: dotOpacity }}
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                className="absolute -bottom-2 h-1.5 w-1.5 rounded-full bg-current"
              />

              <motion.div
                animate={{ left: activeDotLeft, opacity: activeDotOpacity }}
                transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                className="absolute -bottom-2 h-1.5 w-1.5 rounded-full bg-gray-400/70"
              />
            </div>

            <div className="flex items-center space-x-4">
              {isAuthenticated ? (
                <Button
                  href={dashboardLink.url}
                  variant="ghost"
                  size="sm"
                  icon={
                    <ChevronRight
                      size={18}
                      strokeWidth={2}
                      className="transition-transform duration-300 ease-out group-hover:translate-x-1"
                    />
                  }
                  iconPosition="right"
                  className="group h-10 bg-[#191B1F] px-5 text-[15px] font-medium text-[#9296FD] hover:text-[#8491FE] sm:px-6"
                >
                  {dashboardLink.label}
                </Button>
              ) : (
                <Button
                  href={toolSignInHref(pathname)}
                  variant="ghost"
                  size="sm"
                  icon={
                    <ChevronRight
                      size={18}
                      strokeWidth={2}
                      className="transition-transform duration-300 ease-out group-hover:translate-x-1"
                    />
                  }
                  iconPosition="right"
                  className="group h-10 bg-[#191B1F] px-5 text-[15px] font-medium text-[#9296FD] hover:text-[#8491FE] sm:px-6"
                >
                  Zaloguj się
                </Button>
              )}
              {/* <ThemeSwitch /> */}
            </div>
          </nav>
        </div>
      </header>
    </>
  );
};

export default Header;
