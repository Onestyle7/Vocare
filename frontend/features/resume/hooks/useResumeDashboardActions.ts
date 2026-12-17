import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { checkMatchedCvOfferCommand } from '@/features/assistant/dal/commands';

import {
  createCvCommand,
  deleteCvCommand,
  GenerateCvFromProfileCommand,
  getCvDetailsCommand,
} from '../dal/commands';
import { useResumeDetailsActions } from './useResumeDetailsActions';

export type GenerateResumeResult =
  | 'success'
  | 'insufficient-tokens'
  | 'limit-reached'
  | 'offer-unavailable'
  | 'offer-check-failed'
  | 'source-unavailable'
  | 'error';

export function useResumeDashboardActions() {
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const router = useRouter();
  const { handleCreateTailoredCopy } = useResumeDetailsActions();

  const handleCreateResume = () => {
    setIsCreating(true);
    startTransition(async () => {
      const [error, data] = await createCvCommand({ name: 'Nowe CV', createFromProfile: false });
      if (error) {
        toast.error('Nie udało się utworzyć CV');
        setIsCreating(false);
      } else if (data) {
        toast.success('Utworzono nowe CV');
        router.push(`/resume/${data.id}`);
      }
    });
  };

  const handleDeleteResume = (cvId: string) => {
    setDeletingId(cvId);
    startTransition(async () => {
      const [error] = await deleteCvCommand(cvId);
      if (error) {
        toast.error('Nie udało się usunąć CV');
      } else {
        toast.success('CV zostało usunięte');
      }
      setDeletingId(null);
    });
  };

  const handleGenerateResume = async ({
    targetPosition,
    jobDescription,
    sourceCvId,
    offerId,
  }: {
    offerId?: string;
    sourceCvId?: string;
    targetPosition: string;
    jobDescription: string;
  }): Promise<GenerateResumeResult> => {
    const position = targetPosition.trim();
    const description = jobDescription.trim();

    setIsGenerating(true);

    try {
      if (offerId) {
        const [error] = await checkMatchedCvOfferCommand(offerId);
        if (error?.type === 'Unauthorized') router.refresh();
        if (error)
          return error.type === 'OfferUnavailable' ? 'offer-unavailable' : 'offer-check-failed';
      }
      if (sourceCvId) {
        const [readError, source] = await getCvDetailsCommand(sourceCvId);
        if (readError || !source || source.id !== sourceCvId) {
          router.refresh();
          return 'source-unavailable';
        }
        const copy = await handleCreateTailoredCopy({
          sourceCv: source.cvData,
          targetPosition: position,
          jobDescription: description,
        });
        if (copy.status !== 'success') {
          if ('cleanupFailed' in copy && copy.cleanupFailed) {
            toast.error('Na liście mogła pozostać niedokończona kopia. Oryginał jest bez zmian.');
          }
          router.refresh();
          return copy.status;
        }
        toast.success('Dopasowana kopia CV jest gotowa.');
        router.push(`/resume/${copy.cv.id}`);
        return 'success';
      }

      const [error, data] = await GenerateCvFromProfileCommand({
        name: position,
        jobDescription: [`Stanowisko ${position}`, '', description].join('\n'),
      });

      if (error) {
        router.refresh();

        if (error.type === 'InsufficientTokens') return 'insufficient-tokens';
        if (error.type === 'CvLimitReached') return 'limit-reached';
        return 'error';
      }

      if (data) {
        toast.success('Wygenerowano CV');
        router.push(`/resume/${data.id}`);
        return 'success';
      }

      router.refresh();
      return 'error';
    } catch {
      router.refresh();
      return 'error';
    } finally {
      setIsGenerating(false);
    }
  };

  return {
    handleCreateResume,
    handleGenerateResume,
    handleDeleteResume,
    isPending,
    deletingId,
    isCreating,
    isGenerating,
  };
}
