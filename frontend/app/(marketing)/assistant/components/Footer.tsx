import Image from 'next/image';
import Link from 'next/link';

import { Separator } from '@/components/ui/separator';
import {
  FooterNavLinks,
  logo,
  social_fb,
  social_instagram,
  social_linkedin,
  social_tiktok,
} from '@/features/marketing/constants';
import { SERVICE_PROVIDER } from '@/features/marketing/constants/legal';

const Footer = () => {
  return (
    <footer className="font-poppins mx-auto flex max-w-310.25 flex-col space-y-10 rounded-tl-[20px] rounded-tr-[20px] bg-[#16171B] px-5 py-8 text-[#F1F4FF] sm:space-y-12 sm:rounded-tl-[32px] sm:rounded-tr-[32px] sm:px-8 sm:py-10 lg:space-y-16.5 lg:rounded-tl-[45px] lg:rounded-tr-[45px] lg:px-15 lg:py-12.5">
      <div className="flex w-full flex-col gap-6 sm:gap-8 lg:flex-row lg:items-center lg:justify-between">
        <Link href="/" aria-label="Strona główna Vocare" className="shrink-0">
          <Image
            src={logo}
            alt="vocare"
            width={160}
            height={40}
            className="pointer-events-none h-8 w-auto sm:h-10"
          />
        </Link>

        <ul className="flex flex-row flex-wrap gap-x-4 gap-y-3 sm:gap-5">
          {FooterNavLinks.map(({ label, url }) => (
            <li key={url}>
              <Link
                className="inline-flex min-h-11 items-center text-[14px] font-light opacity-90 transition-opacity hover:opacity-100 sm:text-[16px]"
                href={url}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex shrink-0 flex-row gap-4 sm:gap-5">
          <Link
            href="https://www.linkedin.com/company/vocarepl/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
          >
            <Image
              src={social_linkedin}
              alt="linkedin"
              width={30}
              height={30}
              className="pointer-events-none h-7 w-7 sm:h-[30px] sm:w-[30px]"
            />
          </Link>
          <Link
            href="https://www.facebook.com/profile.php?id=61583477355189"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Facebook"
          >
            <Image
              src={social_fb}
              alt="facebook"
              width={30}
              height={30}
              className="pointer-events-none h-7 w-7 sm:h-[30px] sm:w-[30px]"
            />
          </Link>
          <Link
            href="https://www.instagram.com/vocare.pl/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
          >
            <Image
              src={social_instagram}
              alt="instagram"
              width={30}
              height={30}
              className="pointer-events-none h-7 w-7 sm:h-[30px] sm:w-[30px]"
            />
          </Link>
          <Link
            href="https://www.tiktok.com/@vocare.pl"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="TikTok"
          >
            <Image
              src={social_tiktok}
              alt="tiktok"
              width={30}
              height={30}
              className="pointer-events-none h-7 w-7 sm:h-[30px] sm:w-[30px]"
            />
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <p className="text-sm text-white/75">Kontakt</p>
        <a
          href={`mailto:${SERVICE_PROVIDER.email}`}
          className="inline-flex min-h-11 items-center text-base break-all underline underline-offset-4"
        >
          {SERVICE_PROVIDER.email}
        </a>
      </div>

      <Separator className="bg-white opacity-34" />

      <div className="flex flex-col items-start justify-start gap-2 sm:flex-row sm:gap-6">
        <p className="font-regular text-[14px] sm:text-[16px]">
          © 2026 Vocare. Wszelkie prawa zastrzeżone.
        </p>
        <Link
          href="/privacy-policy"
          className="font-regular inline-flex min-h-11 items-center text-[14px] underline sm:text-[16px]"
        >
          Polityka Prywatności
        </Link>
        <Link
          href="/terms-of-service"
          className="font-regular inline-flex min-h-11 items-center text-[14px] underline sm:text-[16px]"
        >
          Regulamin
        </Link>
        <Link
          href="/preferences"
          className="font-regular inline-flex min-h-11 items-center text-[14px] underline sm:text-[16px]"
        >
          Preferencje
        </Link>
      </div>

      <div
        aria-hidden
        className="relative -mt-6 -mb-8 flex h-auto w-full justify-center overflow-hidden select-none sm:-mt-8 sm:-mb-10 lg:-mt-10 lg:-mb-12.5 lg:block lg:h-[180px]"
      >
        <p className="bg-gradient-to-b from-white/50 via-white/20 via-40% to-[#16171B] to-65% bg-clip-text text-center text-[15vw] leading-none font-semibold whitespace-nowrap text-transparent lg:absolute lg:-bottom-[0.40em] lg:left-1/2 lg:-translate-x-1/2 lg:text-[260px]">
          VOCARE
        </p>
      </div>
    </footer>
  );
};

export default Footer;
