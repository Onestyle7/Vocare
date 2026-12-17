'use client';

import { UploadCloud } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type ChangeEvent, useRef, useState } from 'react';
import { toast } from 'sonner';

import { cn } from '@/lib/utils';

import { Button } from '../../../components/ui/button';
import { useProfileActions } from '../hooks/useProfileActions';

const MAX_PDF_BYTES = 2 * 1024 * 1024;

type UploadCvButtonProps = {
  className?: string;
  openProfileAfterImport?: boolean;
};

export default function UploadCvButton({
  className,
  openProfileAfterImport = false,
}: UploadCvButtonProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const { handleCvImport } = useProfileActions();

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';
    if (!/\.pdf$/i.test(file.name)) {
      toast.error('Wybierz CV w formacie PDF.');
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      toast.error('Plik jest za duży. Wybierz PDF do 2 MB.');
      return;
    }
    if (!file.size) {
      toast.error('Plik jest pusty. Wybierz PDF z treścią CV.');
      return;
    }
    setIsUploading(true);
    try {
      const profile = await handleCvImport(file);
      if (profile && openProfileAfterImport) router.push('/dashboard/profile');
    } catch {
      toast.error('Import jest chwilowo niedostępny. Spróbuj ponownie lub wpisz dane ręcznie.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className={cn('w-full sm:w-auto', className)}>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileChange}
        className="hidden"
      />
      <Button
        type="button"
        variant="outline"
        size="lg"
        onClick={handleClick}
        disabled={isUploading}
        className="w-full justify-center gap-2 rounded-lg sm:w-auto"
      >
        <UploadCloud className="h-4 w-4" />
        {isUploading ? 'Wgrywanie CV...' : 'Uzupełnij profil z CV'}
      </Button>
      <p className="text-muted-foreground mt-1.5 max-w-64 text-xs">
        PDF do 2 MB, najlepiej z tekstem, który można zaznaczyć.
      </p>
    </div>
  );
}
