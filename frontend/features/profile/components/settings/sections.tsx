import type { UseFormReturn } from 'react-hook-form';

import { CountryCombobox } from '@/components/SupportComponents/CountryCombobox';
import { FormControl, FormField } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { personalityTypeLabels } from '@/lib/types/personalityTypes';
import { riskLabels } from '@/lib/types/risk';

import type { CreateProfileFormType } from '../../profileSchema';
import { TagInput } from '../TagInput';
import {
  CertificateEditor,
  EducationEditor,
  LanguageEditor,
  WorkExperienceEditor,
} from './entryEditors';
import { SettingsField } from './SettingsRow';
import { FIELD_CLASS, SELECT_CLASS } from './styles';

type SectionProps = { form: UseFormReturn<CreateProfileFormType> };

type TextFieldProps = SectionProps & {
  name: 'firstName' | 'lastName' | 'address' | 'phoneNumber';
  label: string;
  hint?: string;
  placeholder?: string;
  type?: string;
  autoComplete: string;
};

function TextField({ form, name, label, hint, ...inputProps }: TextFieldProps) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <SettingsField label={label} hint={hint} required>
          <FormControl>
            <Input {...inputProps} {...field} aria-required className={FIELD_CLASS} />
          </FormControl>
        </SettingsField>
      )}
    />
  );
}

function LongTextField({
  form,
  name,
  label,
  hint,
  placeholder,
}: SectionProps & {
  name: 'aboutMe' | 'additionalInformation' | 'financialSurvey.loanDetails';
  label: string;
  hint: string;
  placeholder: string;
}) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <SettingsField label={label} hint={hint}>
          <FormControl>
            <Textarea
              {...field}
              value={field.value ?? ''}
              placeholder={placeholder}
              className={`${FIELD_CLASS} min-h-32 px-4`}
            />
          </FormControl>
        </SettingsField>
      )}
    />
  );
}

function SalaryField({
  form,
  name,
  label,
  hint,
}: SectionProps & {
  name: 'financialSurvey.currentSalary' | 'financialSurvey.desiredSalary';
  label: string;
  hint: string;
}) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <SettingsField label={label} hint={hint}>
          <div className="relative">
            <FormControl>
              <Input
                {...field}
                type="number"
                inputMode="numeric"
                value={field.value ?? ''}
                className={`${FIELD_CLASS} pr-24`}
              />
            </FormControl>
            <span className="text-dashboard-secondary-foreground pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm">
              zł / mies.
            </span>
          </div>
        </SettingsField>
      )}
    />
  );
}

function SwitchField({
  form,
  name,
  label,
  hint,
}: SectionProps & {
  name: 'willingToRebrand' | 'financialSurvey.hasLoans' | 'financialSurvey.willingToRelocate';
  label: string;
  hint: string;
}) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <SettingsField label={label} hint={hint}>
          <div className="flex h-10 items-center gap-3 text-sm">
            <FormControl>
              <Switch
                ref={field.ref}
                checked={field.value ?? false}
                onCheckedChange={field.onChange}
                className="data-[state=checked]:bg-[#6466E6] dark:data-[state=checked]:[&>span]:bg-white"
              />
            </FormControl>
            <span aria-hidden="true">{field.value ? 'Tak' : 'Nie'}</span>
          </div>
        </SettingsField>
      )}
    />
  );
}

function OptionsField({
  form,
  name,
  label,
  hint,
  options,
}: SectionProps & {
  name: 'personalityType' | 'financialSurvey.riskAppetite';
  label: string;
  hint: string;
  options: Record<string, string>;
}) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <SettingsField label={label} hint={hint}>
          <Select
            value={field.value?.toString() ?? ''}
            onValueChange={(value) => field.onChange(Number(value))}
          >
            <FormControl>
              <SelectTrigger ref={field.ref} className={SELECT_CLASS}>
                <SelectValue placeholder="Wybierz" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {Object.entries(options).map(([value, optionLabel]) => (
                <SelectItem key={value} value={value}>
                  {optionLabel}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsField>
      )}
    />
  );
}

export function PersonalSection({ form }: SectionProps) {
  return (
    <>
      <TextField form={form} name="firstName" label="Imię" autoComplete="given-name" />
      <TextField form={form} name="lastName" label="Nazwisko" autoComplete="family-name" />
      <FormField
        control={form.control}
        name="country"
        render={() => (
          <SettingsField label="Kraj" required>
            <div
              role="group"
              aria-label="Kraj"
              className="[&_button]:rounded-lg [&_button]:px-4! [&_button]:font-normal"
            >
              <CountryCombobox form={form} name="country" />
            </div>
          </SettingsField>
        )}
      />
      <TextField
        form={form}
        name="address"
        label="Adres"
        hint="Trafi do danych kontaktowych w CV."
        placeholder="ul. Marszałkowska 1, 00-001 Warszawa"
        autoComplete="street-address"
      />
      <TextField
        form={form}
        name="phoneNumber"
        label="Telefon"
        hint="9 cyfr, bez numeru kierunkowego."
        placeholder="600 700 800"
        type="tel"
        autoComplete="tel-national"
      />
      <OptionsField
        form={form}
        name="personalityType"
        label="Typ osobowości"
        hint="Według testu MBTI. Jeśli go nie znasz, zostaw „Nie wiem”."
        options={personalityTypeLabels}
      />
    </>
  );
}

export function ExperienceSection({ form }: SectionProps) {
  return (
    <>
      <FormField
        control={form.control}
        name="skills"
        render={({ field }) => (
          <SettingsField label="Umiejętności" hint="Narzędzia, technologie i wiedza branżowa.">
            <FormControl>
              <TagInput
                value={field.value ?? []}
                onChange={field.onChange}
                placeholder="np. Excel, JavaScript"
              />
            </FormControl>
          </SettingsField>
        )}
      />
      <FormField
        control={form.control}
        name="softSkills"
        render={({ field }) => (
          <SettingsField label="Umiejętności miękkie" hint="Jak pracujesz z ludźmi i zadaniami.">
            <FormControl>
              <TagInput
                value={field.value ?? []}
                onChange={field.onChange}
                placeholder="np. praca zespołowa"
              />
            </FormControl>
          </SettingsField>
        )}
      />
      <FormField
        control={form.control}
        name="workExperience"
        render={({ field }) => (
          <SettingsField
            label="Doświadczenie zawodowe"
            hint="Najmocniej wpływa na trafność rekomendacji."
          >
            <WorkExperienceEditor value={field.value ?? []} onChange={field.onChange} />
          </SettingsField>
        )}
      />
      <FormField
        control={form.control}
        name="education"
        render={({ field }) => (
          <SettingsField label="Wykształcenie" hint="Szkoły, studia i studia podyplomowe.">
            <EducationEditor value={field.value ?? []} onChange={field.onChange} />
          </SettingsField>
        )}
      />
      <FormField
        control={form.control}
        name="languages"
        render={({ field }) => (
          <SettingsField label="Języki" hint="Również ojczysty.">
            <LanguageEditor value={field.value ?? []} onChange={field.onChange} />
          </SettingsField>
        )}
      />
      <FormField
        control={form.control}
        name="certificates"
        render={({ field }) => (
          <SettingsField label="Certyfikaty" hint="Ukończone kursy i uprawnienia.">
            <CertificateEditor value={field.value ?? []} onChange={field.onChange} />
          </SettingsField>
        )}
      />
    </>
  );
}

export function AboutSection({ form }: SectionProps) {
  return (
    <>
      <LongTextField
        form={form}
        name="aboutMe"
        label="O mnie"
        hint="Kilka zdań o tym, co robisz i czego szukasz."
        placeholder="Od 4 lat pracuję w obsłudze klienta..."
      />
      <LongTextField
        form={form}
        name="additionalInformation"
        label="Dodatkowe informacje"
        hint="Wszystko, co doradca AI powinien wiedzieć."
        placeholder="np. szukam pracy zdalnej, mogę zacząć od marca"
      />
    </>
  );
}

export function FinanceSection({ form }: SectionProps) {
  const hasLoans = form.watch('financialSurvey.hasLoans');

  return (
    <>
      <SalaryField
        form={form}
        name="financialSurvey.currentSalary"
        label="Obecne wynagrodzenie"
        hint="Punkt odniesienia dla postępu w wynagrodzeniu."
      />
      <SalaryField
        form={form}
        name="financialSurvey.desiredSalary"
        label="Oczekiwane wynagrodzenie"
        hint="Kwota, do której chcesz dojść."
      />
      <SwitchField
        form={form}
        name="financialSurvey.hasLoans"
        label="Mam kredyt"
        hint="Pomaga ocenić, na ile bezpieczna jest zmiana pracy."
      />
      {hasLoans && (
        <LongTextField
          form={form}
          name="financialSurvey.loanDetails"
          label="Szczegóły kredytu"
          hint="np. wysokość raty i czas spłaty."
          placeholder="Rata 1800 zł, jeszcze 12 lat"
        />
      )}
      <SwitchField
        form={form}
        name="financialSurvey.willingToRelocate"
        label="Mogę się przeprowadzić"
        hint="Uwzględnimy oferty z innych miast."
      />
      <SwitchField
        form={form}
        name="willingToRebrand"
        label="Mogę się przebranżowić"
        hint="Zaproponujemy też ścieżki w nowych zawodach."
      />
      <OptionsField
        form={form}
        name="financialSurvey.riskAppetite"
        label="Skłonność do ryzyka"
        hint="Jak odważne zmiany mamy proponować."
        options={riskLabels}
      />
    </>
  );
}
