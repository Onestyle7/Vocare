export const destinations = {
  profile: { label: 'Profil', authenticatedUrl: '/dashboard/profile' },
  assistant: {
    label: 'Asystent',
    publicUrl: '/assistant',
    authenticatedUrl: '/dashboard/assistant',
  },
  market: {
    label: 'Analiza rynku',
    publicUrl: '/market-analysis',
    authenticatedUrl: '/dashboard/market-analysis',
  },
  roadmap: { label: 'Roadmapy', publicUrl: '/roadmap', authenticatedUrl: '/dashboard/roadmap' },
  resume: {
    label: 'Kreator CV',
    publicUrl: '/resume-creator',
    authenticatedUrl: '/dashboard/resume',
  },
  pricing: { label: 'Cennik', publicUrl: '/pricing', authenticatedUrl: '/pricing' },
  salary: {
    label: 'Kalkulator',
    publicUrl: '/salary-calculator',
    authenticatedUrl: '/dashboard/salary-calculator',
  },
  blog: { label: 'Blog', publicUrl: '/blog', authenticatedUrl: '/blog' },
} as const;

export type NavLink = {
  label: string;
  url: string;
  highlighted?: boolean;
  badge?: string;
};

const links = Object.values(destinations);

export function getHeaderNavLinks(isAuthenticated: boolean): NavLink[] {
  return links.flatMap((link) => {
    const url = isAuthenticated
      ? link.authenticatedUrl
      : 'publicUrl' in link
        ? link.publicUrl
        : null;
    return url ? [{ label: link.label, url }] : [];
  });
}

export function usesPublicNavigation(path: string) {
  return (
    path === '/' ||
    path.startsWith('/blog/') ||
    links.some((link) => 'publicUrl' in link && path === link.publicUrl)
  );
}

export const dashboardLink = { label: 'Wróć do pulpitu', url: '/dashboard' };
