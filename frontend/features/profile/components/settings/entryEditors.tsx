'use client';

import { type ComponentProps, useState } from 'react';

import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { educationDegreeLabels, getEducationDegreeLabel } from '@/lib/types/profile';
import {
  normalizeResponsibilitiesForPayload,
  textToResponsibilityLines,
} from '@/lib/utils/workResponsibilities';

import {
  findCertificate,
  type KnownCertificate,
  searchCertificates,
} from '../../knownCertificates';
import type { CreateProfileFormType } from '../../profileSchema';
import { DateField } from './DateField';
import { EntryEditor, EntryField, type EntryFieldsProps } from './EntryEditor';
import { FIELD_CLASS, SELECT_CLASS } from './styles';
import { SuggestionInput } from './SuggestionInput';

type ListOf<K extends keyof CreateProfileFormType> = NonNullable<CreateProfileFormType[K]>;
type Language = ListOf<'languages'>[number];
type Work = ListOf<'workExperience'>[number];
type Education = ListOf<'education'>[number];
type Certificate = ListOf<'certificates'>[number];

type EditorProps<T> = { value: T[]; onChange: (value: T[]) => void };

const LANGUAGE_LEVELS: Record<string, string> = {
  Native: 'Ojczysty',
  Fluent: 'Biegły',
  Advanced: 'Zaawansowany',
  Intermediate: 'Średniozaawansowany',
  Basic: 'Podstawowy',
};

const REQUIRED = 'To pole jest wymagane';
const END_BEFORE_START = 'Data końcowa jest wcześniejsza niż początkowa';

const requiredError = (value?: string) => (value?.trim() ? undefined : REQUIRED);

// Daty mają format yyyy-MM-dd, więc można je porównać jako napisy
const rangeError = (start?: string, end?: string) =>
  start && end && end < start ? END_BEFORE_START : undefined;

const monthFormatter = new Intl.DateTimeFormat('pl-PL', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const formatMonth = (date?: string) => {
  const parsed = new Date(date ?? '');
  return Number.isNaN(parsed.getTime()) ? undefined : monthFormatter.format(parsed);
};

const formatRange = (start?: string, end?: string, current?: boolean) => {
  const endLabel = current ? 'obecnie' : formatMonth(end);
  return [formatMonth(start), endLabel].filter(Boolean).join(' – ') || undefined;
};

function TextControl(props: ComponentProps<typeof Input>) {
  return <Input {...props} value={props.value ?? ''} className={FIELD_CLASS} />;
}

function SelectControl({
  value,
  onChange,
  options,
  placeholder,
  ...triggerProps
}: {
  id: string;
  value?: string;
  onChange: (value: string) => void;
  options: Record<string, string>;
  placeholder: string;
}) {
  // Import z CV może zapisać wartość spoza listy, np. „B2”
  const allOptions = value && !(value in options) ? { [value]: value, ...options } : options;

  return (
    <Select value={value ?? ''} onValueChange={onChange}>
      <SelectTrigger {...triggerProps} className={SELECT_CLASS}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(allOptions).map(([optionValue, label]) => (
          <SelectItem key={optionValue} value={optionValue}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function CheckboxControl({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex w-fit cursor-pointer items-center gap-3 text-sm">
      <Checkbox
        checked={checked}
        onCheckedChange={(state) => onChange(state === true)}
        className="border-white/25 data-[state=checked]:border-[#6466E6] dark:data-[state=checked]:bg-[#6466E6] dark:data-[state=checked]:text-white"
      />
      {label}
    </label>
  );
}

const DATES_CLASS = 'grid gap-4 sm:grid-cols-2';

export function WorkExperienceEditor({ value, onChange }: EditorProps<Work>) {
  return (
    <EntryEditor<Work>
      entries={value}
      onChange={onChange}
      emptyEntry={{
        company: '',
        position: '',
        responsibilities: [],
        startDate: '',
        endDate: '',
        current: false,
      }}
      addLabel="Dodaj doświadczenie"
      editLabel="Edytuj doświadczenie"
      description="Praca, staż, praktyki lub własna działalność."
      validate={(entry) => ({
        position: requiredError(entry.position),
        company: requiredError(entry.company),
        startDate: requiredError(entry.startDate),
        endDate: rangeError(entry.startDate, entry.endDate),
      })}
      normalize={(entry) => ({
        ...entry,
        responsibilities: normalizeResponsibilitiesForPayload(entry.responsibilities),
      })}
      summarize={(entry) => ({
        title: entry.position,
        subtitle: entry.company,
        meta: formatRange(entry.startDate, entry.endDate, entry.current),
      })}
      renderFields={({ draft, update, errors }) => (
        <div className="space-y-4">
          <EntryField label="Stanowisko" required error={errors.position}>
            {(control) => (
              <TextControl
                {...control}
                value={draft.position}
                onChange={(event) => update({ position: event.target.value })}
                placeholder="np. Specjalista ds. obsługi klienta"
              />
            )}
          </EntryField>
          <EntryField label="Firma" required error={errors.company}>
            {(control) => (
              <TextControl
                {...control}
                value={draft.company}
                onChange={(event) => update({ company: event.target.value })}
                placeholder="np. Allegro"
              />
            )}
          </EntryField>
          <div className={DATES_CLASS}>
            <EntryField label="Data rozpoczęcia" required error={errors.startDate}>
              {(control) => (
                <DateField
                  {...control}
                  value={draft.startDate}
                  onChange={(startDate) => update({ startDate })}
                />
              )}
            </EntryField>
            <EntryField label="Data zakończenia" error={errors.endDate}>
              {(control) => (
                <DateField
                  {...control}
                  value={draft.endDate}
                  onChange={(endDate) => update({ endDate })}
                  min={draft.startDate}
                  clearable
                  disabled={draft.current}
                />
              )}
            </EntryField>
          </div>
          <CheckboxControl
            label="Obecnie tu pracuję"
            checked={draft.current}
            onChange={(current) => update(current ? { current, endDate: '' } : { current })}
          />
          <EntryField label="Obowiązki">
            {(control) => (
              <Textarea
                {...control}
                value={draft.responsibilities.join('\n')}
                onChange={(event) =>
                  update({ responsibilities: textToResponsibilityLines(event.target.value) })
                }
                placeholder="Każdy obowiązek w osobnej linii"
                className={`${FIELD_CLASS} min-h-28 px-4`}
              />
            )}
          </EntryField>
        </div>
      )}
    />
  );
}

export function EducationEditor({ value, onChange }: EditorProps<Education>) {
  return (
    <EntryEditor<Education>
      entries={value}
      onChange={onChange}
      emptyEntry={{
        institution: '',
        degree: '',
        field: '',
        startDate: '',
        endDate: '',
        current: false,
      }}
      addLabel="Dodaj wykształcenie"
      editLabel="Edytuj wykształcenie"
      description="Szkoła, studia lub studia podyplomowe."
      validate={(entry) => ({
        institution: requiredError(entry.institution),
        degree: requiredError(entry.degree),
        field: requiredError(entry.field),
        endDate: rangeError(entry.startDate, entry.endDate),
      })}
      summarize={(entry) => ({
        title: entry.institution,
        subtitle: [getEducationDegreeLabel(entry.degree), entry.field].filter(Boolean).join(', '),
        meta: formatRange(entry.startDate, entry.endDate, entry.current),
      })}
      renderFields={({ draft, update, errors }) => (
        <div className="space-y-4">
          <EntryField label="Szkoła lub uczelnia" required error={errors.institution}>
            {(control) => (
              <TextControl
                {...control}
                value={draft.institution}
                onChange={(event) => update({ institution: event.target.value })}
              />
            )}
          </EntryField>
          <EntryField label="Stopień" required error={errors.degree}>
            {(control) => (
              <SelectControl
                {...control}
                value={draft.degree}
                onChange={(degree) => update({ degree })}
                options={educationDegreeLabels}
                placeholder="Wybierz stopień"
              />
            )}
          </EntryField>
          <EntryField label="Kierunek" required error={errors.field}>
            {(control) => (
              <TextControl
                {...control}
                value={draft.field}
                onChange={(event) => update({ field: event.target.value })}
                placeholder="np. Informatyka stosowana"
              />
            )}
          </EntryField>
          <div className={DATES_CLASS}>
            <EntryField label="Data rozpoczęcia">
              {(control) => (
                <DateField
                  {...control}
                  value={draft.startDate}
                  onChange={(startDate) => update({ startDate })}
                  clearable
                />
              )}
            </EntryField>
            <EntryField label="Data zakończenia" error={errors.endDate}>
              {(control) => (
                <DateField
                  {...control}
                  value={draft.endDate}
                  onChange={(endDate) => update({ endDate })}
                  min={draft.startDate}
                  clearable
                  disabled={draft.current}
                />
              )}
            </EntryField>
          </div>
          <CheckboxControl
            label="Obecnie się tu uczę"
            checked={draft.current}
            onChange={(current) => update(current ? { current, endDate: '' } : { current })}
          />
        </div>
      )}
    />
  );
}

export function LanguageEditor({ value, onChange }: EditorProps<Language>) {
  return (
    <EntryEditor<Language>
      entries={value}
      onChange={onChange}
      emptyEntry={{ language: '', level: '' }}
      addLabel="Dodaj język"
      editLabel="Edytuj język"
      description="Język i poziom, na którym się nim posługujesz."
      validate={(entry) => ({
        language: requiredError(entry.language),
        level: requiredError(entry.level),
      })}
      summarize={(entry) => ({
        title: entry.language,
        meta: LANGUAGE_LEVELS[entry.level ?? ''] ?? entry.level,
      })}
      renderFields={({ draft, update, errors }) => (
        <div className="space-y-4">
          <EntryField label="Język" required error={errors.language}>
            {(control) => (
              <TextControl
                {...control}
                value={draft.language}
                onChange={(event) => update({ language: event.target.value })}
                placeholder="np. angielski"
              />
            )}
          </EntryField>
          <EntryField label="Poziom" required error={errors.level}>
            {(control) => (
              <SelectControl
                {...control}
                value={draft.level}
                onChange={(level) => update({ level })}
                options={LANGUAGE_LEVELS}
                placeholder="Wybierz poziom"
              />
            )}
          </EntryField>
        </div>
      )}
    />
  );
}

function CertificateFields({ draft, update, errors }: EntryFieldsProps<Certificate>) {
  // Wydawca wstawiony z podpowiedzi. Tylko jego wolno zastąpić, wpisany ręcznie zostaje.
  const [suggestedIssuer, setSuggestedIssuer] = useState(findCertificate(draft.name)?.issuer);

  const suggestions = findCertificate(draft.name)
    ? []
    : searchCertificates(draft.name).map((certificate) => ({
        ...certificate,
        description: certificate.issuer,
      }));

  const applySuggestion = ({ name, issuer }: KnownCertificate) => {
    const isIssuerFree = !draft.issuer?.trim() || draft.issuer === suggestedIssuer;
    update(isIssuerFree ? { name, issuer: issuer ?? '' } : { name });
    if (isIssuerFree) setSuggestedIssuer(issuer);
  };

  return (
    <div className="space-y-4">
      <EntryField label="Nazwa" required error={errors.name}>
        {(control) => (
          <SuggestionInput
            {...control}
            value={draft.name}
            onChange={(name) => update({ name })}
            suggestions={suggestions}
            onSelect={applySuggestion}
            listLabel="Podpowiedzi certyfikatów"
            placeholder="np. ISTQB, FCE, prawo jazdy"
          />
        )}
      </EntryField>
      <EntryField label="Wystawca">
        {(control) => (
          <TextControl
            {...control}
            value={draft.issuer}
            onChange={(event) => update({ issuer: event.target.value })}
          />
        )}
      </EntryField>
      <EntryField label="Data wydania">
        {(control) => (
          <DateField
            {...control}
            value={draft.date}
            onChange={(date) => update({ date })}
            clearable
          />
        )}
      </EntryField>
    </div>
  );
}

export function CertificateEditor({ value, onChange }: EditorProps<Certificate>) {
  return (
    <EntryEditor<Certificate>
      entries={value}
      onChange={onChange}
      emptyEntry={{ name: '', issuer: '', date: '' }}
      addLabel="Dodaj certyfikat"
      editLabel="Edytuj certyfikat"
      description="Certyfikat, kurs lub uprawnienia."
      validate={(entry) => ({
        name: requiredError(entry.name),
      })}
      summarize={(entry) => ({
        title: entry.name,
        subtitle: entry.issuer,
        meta: formatMonth(entry.date),
      })}
      renderFields={(props) => <CertificateFields {...props} />}
    />
  );
}
