'use client';

import { ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';

import Button from '@/components/ui/assistant-button';
import { withCampaignParams } from '@/features/marketing/utils/campaignLink';
import { cn } from '@/lib/utils';

// After registration and sign-in the visitor lands straight in the CV creator, the free part of
// the offer the ads promise
const SIGN_UP_HREF = `/sign-up?callbackUrl=${encodeURIComponent('/dashboard/resume')}`;

export const SIGN_UP_CTA_LABEL = 'Załóż darmowe konto';

/**
 * Where on the page the button sits. Sent as `cta` in the sign-up address instead of a click
 * event: most visitors from ads accept cookies only on the sign-up page, and GA4 then records
 * that page view with its full address. An event fired here, before consent, would be lost.
 * Not in utm_content, which carries the ad's name.
 */
export type SignUpCtaPosition = 'hero' | 'steps' | 'final';

function signUpHref(position: SignUpCtaPosition): string {
  return `${SIGN_UP_HREF}&cta=${position}`;
}

type SignUpCtaProps = {
  position: SignUpCtaPosition;
  microcopy?: string;
  align?: 'center' | 'start';
  className?: string;
};

/** The page's only action. Carries the ad's UTM and click ids over to the sign-up page. */
export function SignUpCta({
  position,
  microcopy = 'Bez karty płatniczej. Start w 2 minuty.',
  align = 'center',
  className,
}: SignUpCtaProps) {
  const [href, setHref] = useState(() => signUpHref(position));

  useEffect(() => {
    setHref(withCampaignParams(signUpHref(position), window.location.search));
  }, [position]);

  return (
    <div
      className={cn(
        'flex flex-col gap-3',
        align === 'center'
          ? 'items-center text-center'
          : 'items-center text-center xl:items-start xl:text-left',
        className
      )}
    >
      <Button
        href={href}
        variant="primary"
        size="lg"
        icon={<ChevronRight size={20} />}
        iconPosition="right"
        className="h-14 px-8 text-base shadow-[0_8px_32px_rgba(123,125,245,0.35)]"
      >
        {SIGN_UP_CTA_LABEL}
      </Button>
      <p className="text-[13px] font-light text-[#F1F4FF]/60">{microcopy}</p>
    </div>
  );
}
