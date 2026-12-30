'use client';

import { Tabs } from '@base-ui/react/tabs';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { type FieldErrors, useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { PersonalityType } from '@/lib/types/personalityTypes';
import type { UserProfile } from '@/lib/types/profile';
import { Risk } from '@/lib/types/risk';

import { useProfileForm } from '../../hooks/useProfileForm';
import { type CreateProfileFormType, createProfileSchema } from '../../profileSchema';
import GenerateAfterSaveDialog from '../GenerateAfterSaveDialog';
import { useProfileContext } from '../ProfileProvider';
import UploadCvButton from '../UploadCvButton';
import AccountSection from './AccountSection';
import { AboutSection, ExperienceSection, FinanceSection, PersonalSection } from './sections';
import { PRIMARY_BUTTON_CLASS } from './styles';

const EMPTY_PROFILE: CreateProfileFormType = {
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
    riskAppetite: Risk.Unknown,
    willingToRelocate: false,
  },
};

const TABS = [
  {
    id: 'personal',
    label: 'Dane osobowe',
    fields: ['firstName', 'lastName', 'country', 'address', 'phoneNumber', 'personalityType'],
  },
  {
    id: 'experience',
    label: 'Doświadczenie',
    fields: ['skills', 'softSkills', 'workExperience', 'education', 'languages', 'certificates'],
  },
  { id: 'about', label: 'O mnie', fields: ['aboutMe', 'additionalInformation'] },
  { id: 'finance', label: 'Finanse', fields: ['financialSurvey', 'willingToRebrand'] },
  { id: 'account', label: 'Konto', fields: [] },
] as const satisfies readonly {
  id: string;
  label: string;
  fields: readonly (keyof CreateProfileFormType)[];
}[];

type TabId = (typeof TABS)[number]['id'];

const PANEL_CLASS = 'outline-none';

export default function ProfileSettings() {
  const { profile } = useProfileContext();
  const [previousProfile, setPreviousProfile] = useState(profile);
  const [formKey, setFormKey] = useState(0);

  // Po wyczyszczeniu profilu formularz startuje od nowa, w trybie tworzenia
  if (previousProfile !== profile) {
    setPreviousProfile(profile);
    if (previousProfile && !profile) setFormKey((key) => key + 1);
  }

  return <ProfileSettingsForm key={formKey} profile={profile} />;
}

function ProfileSettingsForm({ profile }: { profile: UserProfile | null }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>('personal');

  const form = useForm<CreateProfileFormType>({
    resolver: zodResolver(createProfileSchema),
    defaultValues: EMPTY_PROFILE,
  });

  // API zwraca null dla nieuzupełnionych pól tekstowych, a formularz potrzebuje pustych napisów
  const initialData = useMemo<UserProfile | undefined>(
    () =>
      profile
        ? {
            ...profile,
            firstName: profile.firstName ?? '',
            lastName: profile.lastName ?? '',
            country: profile.country ?? '',
            address: profile.address ?? '',
          }
        : undefined,
    [profile]
  );

  const { isPending, onSubmit, handleDelete, showRecommendDialog, closeRecommendDialog } =
    useProfileForm(form, initialData);

  const { isDirty, errors } = form.formState;
  const hasErrors = Object.keys(errors).length > 0;

  const handleInvalid = (invalid: FieldErrors<CreateProfileFormType>) => {
    const tab = TABS.find(({ fields }) => fields.some((field) => invalid[field]));
    if (!tab) return;

    setActiveTab(tab.id);
    const firstInvalid = tab.fields.find((field) => invalid[field]);
    // Pole może być na zakładce, która dopiero się wyrenderuje
    if (firstInvalid) requestAnimationFrame(() => form.setFocus(firstInvalid));
  };

  const fullName = [profile?.firstName, profile?.lastName].filter(Boolean).join(' ');

  return (
    <div className="font-poppins text-dashboard-foreground bg-dashboard relative h-[calc(100svh-var(--header-h-sm))] lg:h-[calc(100svh-var(--header-h-lg))]">
      <div className="h-full overflow-y-auto px-4 pt-6 pb-32 sm:px-6 lg:px-10 lg:pt-8">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-dashboard-primary-foreground text-xl font-medium break-words">
                {fullName || 'Uzupełnij swój profil'}
              </h1>
              <p className="text-dashboard-secondary-foreground mt-1 text-sm">
                Na tych danych opieramy rekomendacje, analizy i CV.
              </p>
            </div>
            <UploadCvButton className="shrink-0" />
          </div>

          <Form {...form}>
            <Tabs.Root value={activeTab} onValueChange={(value) => setActiveTab(value as TabId)}>
              <div className="bg-dashboard sticky -top-6 z-10 -mx-4 overflow-x-auto px-4 py-6 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:-top-8">
                <Tabs.List
                  aria-label="Sekcje profilu"
                  className="flex w-max gap-1 rounded-xl border border-white/10"
                >
                  {TABS.map(({ id, label, fields }) => {
                    const hasError = fields.some((field) => errors[field]);
                    return (
                      <Tabs.Tab
                        key={id}
                        value={id}
                        className="text-dashboard-secondary-foreground hover:text-dashboard-primary-foreground data-active:text-dashboard-primary-foreground data-active:bg-dashboard-accent focus-visible:ring-dashboard-primary/60 -m-px flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-transparent px-4 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-2 data-active:border-white/15"
                      >
                        {label}
                        {hasError && (
                          <>
                            <span aria-hidden="true" className="size-1.5 rounded-full bg-red-400" />
                            <span className="sr-only">(zawiera błędy)</span>
                          </>
                        )}
                      </Tabs.Tab>
                    );
                  })}
                </Tabs.List>
              </div>

              <Tabs.Panel value="personal" className={PANEL_CLASS}>
                <PersonalSection form={form} />
              </Tabs.Panel>
              <Tabs.Panel value="experience" className={PANEL_CLASS}>
                <ExperienceSection form={form} />
              </Tabs.Panel>
              <Tabs.Panel value="about" className={PANEL_CLASS}>
                <AboutSection form={form} />
              </Tabs.Panel>
              <Tabs.Panel value="finance" className={PANEL_CLASS}>
                <FinanceSection form={form} />
              </Tabs.Panel>
              <Tabs.Panel value="account" className={PANEL_CLASS}>
                <AccountSection
                  canClear={Boolean(profile)}
                  isClearing={isPending}
                  onClear={handleDelete}
                />
              </Tabs.Panel>
            </Tabs.Root>
          </Form>
        </div>
      </div>

      {isDirty && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 px-4 sm:px-6 lg:px-10">
          <div className="bg-dashboard-accent animate-in fade-in slide-in-from-bottom-2 pointer-events-auto mx-auto flex max-w-5xl flex-col gap-3 rounded-xl border border-white/15 p-4 shadow-2xl shadow-black/50 duration-200 motion-reduce:animate-none sm:flex-row sm:items-center sm:justify-between">
            <p role="status" className="text-dashboard-primary-foreground text-sm font-medium">
              {hasErrors ? 'Popraw zaznaczone pola, aby zapisać' : 'Masz niezapisane zmiany'}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                size="lg"
                className="flex-1 rounded-lg sm:flex-none"
                onClick={() => form.reset()}
                disabled={isPending}
              >
                Odrzuć
              </Button>
              <Button
                type="button"
                size="lg"
                className={`${PRIMARY_BUTTON_CLASS} flex-1 sm:flex-none`}
                onClick={form.handleSubmit(onSubmit, handleInvalid)}
                disabled={isPending}
              >
                {isPending ? 'Zapisywanie...' : 'Zapisz zmiany'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <GenerateAfterSaveDialog
        open={showRecommendDialog}
        onGenerate={() => {
          closeRecommendDialog();
          router.push('/dashboard/assistant?autoGenerate=1');
        }}
        onSkip={closeRecommendDialog}
      />
    </div>
  );
}
