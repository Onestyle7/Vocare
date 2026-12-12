import Image from 'next/image';
import Link from 'next/link';

import { logo } from '@/features/marketing/constants';

/**
 * Header for ad landing pages: the logo only, linking to the home page. No navigation, so the
 * page's single call to action has no competing exits.
 */
export function CampaignHeader() {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center px-5 pt-5 sm:px-8">
      <Link href="/" aria-label="Vocare – strona główna">
        <Image src={logo} alt="Vocare" width={112} height={28} priority />
      </Link>
    </header>
  );
}
