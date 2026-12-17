'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

import StepProgress from '@/components/SupportComponents/steps/ProgressBar';
import StepFive from '@/components/SupportComponents/steps/StepFive';
import StepFour from '@/components/SupportComponents/steps/StepFour';
import StepOne from '@/components/SupportComponents/steps/StepOne';
import ExperienceStep from '@/components/SupportComponents/steps/StepThree';
import ContactStep from '@/components/SupportComponents/steps/StepTwo';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { PersonalityType } from '@/lib/types/personalityTypes';
import { UserProfile } from '@/lib/types/profile';

import { useProfileForm } from '../hooks/useProfileForm';
import { CreateProfileFormType, createProfileSchema } from '../profileSchema';
import GenerateAfterSaveDialog from './GenerateAfterSaveDialog';

export default function ProfileForm({
  initialData,
  onCancel,
  setIsEditing,
}: {
  initialData?: UserProfile;
  onCancel?: () => void;
  setIsEditing: (isEditing: boolean) => void;
}) {
  const form = useForm<CreateProfileFormType>({
    resolver: zodResolver(createProfileSchema),
    mode: 'onTouched',
    defaultValues: {
      firstName: '',
      lastName: '',
      country: '',
      address: '',
      phoneNumber: '',
      education: [],
      workExperience: [],
      skills: [],
      softSkills: [],
      certificates: [],
      languages: [],
      additionalInformation: '',
      aboutMe: '',
      willingToRebrand: false,
      personalityType: PersonalityType.Unknown,
      financialSurvey: {
        currentSalary: undefined,
        desiredSalary: undefined,
        hasLoans: false,
        loanDetails: '',
        riskAppetite: 5,
        willingToRelocate: false,
      },
    },
  });

  const router = useRouter();

  const {
    isPending,
    isEditMode,
    currentStep,
    totalSteps,
    clearDraft,
    nextStep,
    prevStep,
    onSubmit,
    handleDelete,
    showRecommendDialog,
    closeRecommendDialog,
  } = useProfileForm(form, setIsEditing, initialData);

  const handleGenerateAndNavigate = () => {
    closeRecommendDialog();
    router.push('/dashboard/assistant?autoGenerate=1');
  };

  const [cancelOpen, setCancelOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { isDirty } = form.formState;
  const cancel = () => {
    clearDraft();
    onCancel?.();
  };
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.scrollTop = 0;
    const heading = container.querySelector('h2');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }, [currentStep]);

  const renderStep = () => {
    const sharedProps = { form, onNext: nextStep, onBack: prevStep };
    switch (currentStep) {
      case 2:
        return <ExperienceStep {...sharedProps} />;
      case 3:
        return <ContactStep {...sharedProps} />;
      case 4:
        return <StepFour {...sharedProps} />;
      case 5:
        return (
          <StepFive
            form={form}
            onBack={prevStep}
            onSubmit={onSubmit}
            isLoading={isPending}
            isEditMode={isEditMode}
            handleDelete={handleDelete}
          />
        );
      default:
        return <StepOne {...sharedProps} />;
    }
  };

  return (
    <>
      <div
        ref={containerRef}
        className="bg-card relative mx-2 mt-2 max-h-[calc(100dvh-6rem)] max-w-2xl scroll-pt-24 overflow-y-auto rounded-xl border sm:mx-auto lg:mt-6 lg:max-h-[calc(100dvh-8rem)]"
      >
        <div className="relative z-30">
          <div className="sticky top-0 z-40">
            <div className="bg-card px-4 pt-4 pb-2 sm:px-6">
              <StepProgress currentStep={currentStep} totalSteps={totalSteps} />
            </div>
          </div>

          <div className="px-4 pb-6 sm:px-6">
            <Form {...form}>{renderStep()}</Form>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <p className="text-muted-foreground min-w-40 flex-1 text-sm">
                Szkic jest dostępny do odświeżenia strony lub wyjścia z panelu.
              </p>
              {onCancel &&
                (isDirty ? (
                  <Popover open={cancelOpen} onOpenChange={setCancelOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        disabled={isPending}
                        type="button"
                        variant="outline"
                        className="min-h-11"
                      >
                        Anuluj
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="font-poppins w-[min(22rem,calc(100vw-2rem))] space-y-4 p-5">
                      <p>Porzucić niezapisane zmiany w profilu?</p>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => setCancelOpen(false)}
                        >
                          Wróć do edycji
                        </Button>
                        <Button type="button" variant="destructive" onClick={cancel}>
                          Porzuć zmiany
                        </Button>
                      </div>
                    </PopoverContent>
                  </Popover>
                ) : (
                  <Button
                    disabled={isPending}
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    onClick={cancel}
                  >
                    Anuluj
                  </Button>
                ))}
            </div>
          </div>
        </div>
      </div>

      <GenerateAfterSaveDialog
        open={showRecommendDialog}
        onGenerate={handleGenerateAndNavigate}
        onSkip={closeRecommendDialog}
      />
    </>
  );
}
