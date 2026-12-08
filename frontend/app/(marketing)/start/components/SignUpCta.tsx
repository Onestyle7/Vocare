'use client';

import { ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';

import Button from '@/components/ui/assistant-button';
import { withCampaignParams } from '@/features/marketing/utils/campaignLink';
import { cn } from '@/lib/utils';
import { type LandingCtaPosition, trackEvent } from '@/lib/utils/tracking';

// After registration and sign-in the visitor lands straight in the CV creator, the free part of
// the offer the ads promise
const SIGN_UP_HREF = `/sign-up?callbackUrl=${encodeURIComponent('/dashboard/resume')}`;

export const SIGN_UP_CTA_LABEL = 'Załóż darmowe konto';

type SignUpCtaProps = {
  position: LandingCtaPosition;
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
  const [href, setHref] = useState(SIGN_UP_HREF);

  useEffect(() => {
    setHref(withCampaignParams(SIGN_UP_HREF, window.location.search));
  }, []);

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
      {/* The link variant of Button takes no onClick; a click (also Enter on the link) bubbles here */}
      <div className="contents" onClick={() => trackEvent('LandingCtaClick', { position })}>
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
      </div>
      <p className="text-[13px] font-light text-[#F1F4FF]/60">{microcopy}</p>
    </div>
  );
}
