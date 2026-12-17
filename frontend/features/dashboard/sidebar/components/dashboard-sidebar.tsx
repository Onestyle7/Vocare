'use client';
import {
  BriefcaseBusiness,
  Calculator,
  CreditCard,
  FileCheck,
  Info,
  LayoutDashboard,
  Map,
  MessageCircleQuestion,
  TrendingUp,
  User,
} from 'lucide-react';
import Image from 'next/image';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { logo } from '@/features/marketing/constants';
import { destinations } from '@/features/marketing/navigation';

import NavSection from './nav-section';

export type NavLink = {
  name: string;
  icon: typeof LayoutDashboard;
  to: string;
};

export const SIDEBAR_DATA = {
  nav: [
    {
      name: 'Pulpit',
      icon: LayoutDashboard,
      to: '/dashboard',
    },
    {
      name: destinations.profile.label,
      icon: User,
      to: destinations.profile.authenticatedUrl,
    },
    {
      name: destinations.assistant.label,
      icon: BriefcaseBusiness,
      to: destinations.assistant.authenticatedUrl,
    },
    {
      name: destinations.market.label,
      icon: TrendingUp,
      to: destinations.market.authenticatedUrl,
    },
    {
      name: destinations.roadmap.label,
      icon: Map,
      to: destinations.roadmap.authenticatedUrl,
    },
    {
      name: destinations.resume.label,
      icon: FileCheck,
      to: destinations.resume.authenticatedUrl,
    },
    {
      name: destinations.salary.label,
      icon: Calculator,
      to: destinations.salary.authenticatedUrl,
    },
  ],
  info: [
    {
      name: destinations.pricing.label,
      icon: CreditCard,
      to: destinations.pricing.authenticatedUrl,
    },
    {
      name: 'Polityka Prywatności',
      icon: MessageCircleQuestion,
      to: '/privacy-policy',
    },
    {
      name: 'Regulamin',
      icon: Info,
      to: '/terms-of-service',
    },
  ],
};

export default function DashboardSidebar() {
  return (
    <Sidebar collapsible="icon" className="font-poppins z-99">
      <SidebarHeader className="flex h-(--header-h-sm) justify-center border-b-2 px-3 lg:h-(--header-h-lg)">
        <SidebarMenu>
          <SidebarMenuItem className="flex flex-row items-center justify-between">
            <div className="flex max-w-36 flex-col overflow-hidden whitespace-nowrap opacity-100 transition-all duration-300 ease-in-out group-data-[collapsible=icon]:max-w-0 group-data-[collapsible=icon]:opacity-0">
              <Image
                src={logo}
                alt="vocare"
                width={140}
                height={40}
                priority
                className="object-contain invert dark:invert-0"
              />
              <p className="text-foreground/75 mt-0.5 text-xs">Odblokuj swój potencjał</p>
            </div>

            <SidebarTrigger className="size-10 shrink-0 transition-all duration-300 group-data-[collapsible=icon]:w-full [&_svg]:size-5!" />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="flex justify-between">
        <NavSection links={SIDEBAR_DATA.nav} title="Nawigacja" />
        {/* TODO: Dodać licznik counterów i status subskrybcji */}
        <NavSection links={SIDEBAR_DATA.info} title="Informacje" />
      </SidebarContent>
      <SidebarFooter />
    </Sidebar>
  );
}
