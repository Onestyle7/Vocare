import Image from 'next/image';
import Link from 'next/link';
import React from 'react';

import { Button } from '../../../components/ui/button';

type OAuthButtonProps = {
  icon: string;
  label: string;
  url?: string;
  onClick?: () => void;
  bgColor?: string;
  className?: string;
};

const OAuthButton = ({ icon, label, url, onClick, bgColor, className }: OAuthButtonProps) => {
  const buttonContent = (
    <Button
      style={bgColor ? { backgroundColor: bgColor } : { backgroundColor: 'transparent' }}
      className={`group relative flex h-12.5 w-full items-center justify-center overflow-hidden border-2 transition-all duration-300 hover:pr-8 ${className || ''}`}
      onClick={onClick}
      type={onClick ? 'button' : undefined}
    >
      <Image src={icon} alt="" width={24} height={24} />
      <span className="text-foreground/90 group-hover:text-foreground ml-2 transition-colors duration-300">
        {label}
      </span>

      <svg
        aria-hidden="true"
        className="text-foreground/80 absolute right-4 h-4 w-4 translate-x-8 transform opacity-0 transition-all duration-300 ease-out group-hover:translate-x-0 group-hover:opacity-100"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
      </svg>
    </Button>
  );

  if (url && !onClick) {
    return (
      <Link href={url} className="h-full w-full">
        {buttonContent}
      </Link>
    );
  }

  return <div className="h-full w-full">{buttonContent}</div>;
};

export default OAuthButton;
