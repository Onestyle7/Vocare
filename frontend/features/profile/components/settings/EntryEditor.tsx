'use client';

import { Pencil, Plus, Trash2 } from 'lucide-react';
import { type FormEvent, type ReactNode, useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

import { PRIMARY_BUTTON_CLASS } from './styles';

export type EntryErrors<T> = Partial<Record<keyof T, string>>;

export type EntryFieldsProps<T> = {
  draft: T;
  update: (changes: Partial<T>) => void;
  errors: EntryErrors<T>;
};

type EntryEditorProps<T> = {
  entries: T[];
  onChange: (entries: T[]) => void;
  emptyEntry: T;
  addLabel: string;
  editLabel: string;
  description: string;
  validate: (entry: T) => EntryErrors<T>;
  /** Ostatnie porządki przed zapisaniem wpisu na liście. */
  normalize?: (entry: T) => T;
  summarize: (entry: T) => { title: string; subtitle?: string; meta?: string };
  renderFields: (props: EntryFieldsProps<T>) => ReactNode;
};

/** Lista wpisów profilu z oknem do dodawania i edycji. */
export function EntryEditor<T extends object>({
  entries,
  onChange,
  emptyEntry,
  addLabel,
  editLabel,
  description,
  validate,
  normalize = (entry) => entry,
  summarize,
  renderFields,
}: EntryEditorProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  // null = nowy wpis
  const [editedIndex, setEditedIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState(emptyEntry);
  const [errors, setErrors] = useState<EntryErrors<T>>({});

  const openEditor = (index: number | null) => {
    setEditedIndex(index);
    setDraft(index === null ? emptyEntry : entries[index]);
    setErrors({});
    setIsOpen(true);
  };

  const update = (changes: Partial<T>) => {
    setDraft((current) => ({ ...current, ...changes }));
    setErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(changes) as (keyof T)[]) delete next[key];
      return next;
    });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validate(draft);
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    const entry = normalize(draft);
    onChange(
      editedIndex === null
        ? [...entries, entry]
        : entries.map((item, index) => (index === editedIndex ? entry : item))
    );
    setIsOpen(false);
  };

  return (
    <div className="space-y-3">
      {entries.length > 0 && (
        <ul className="divide-y divide-white/10 rounded-lg border border-white/10">
          {entries.map((entry, index) => {
            const { title, subtitle, meta } = summarize(entry);
            return (
              <li key={index} className="flex items-start gap-2 py-3 pr-2 pl-4">
                <div className="min-w-0 flex-1 text-sm leading-5">
                  <p className="text-dashboard-primary-foreground font-medium break-words">
                    {title}
                  </p>
                  {subtitle && <p className="break-words">{subtitle}</p>}
                  {meta && <p className="text-dashboard-secondary-foreground">{meta}</p>}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Edytuj: ${title}`}
                  onClick={() => openEditor(index)}
                >
                  <Pencil />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Usuń: ${title}`}
                  className="hover:text-red-400"
                  onClick={() => onChange(entries.filter((_, itemIndex) => itemIndex !== index))}
                >
                  <Trash2 />
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="dark:bg-dashboard-accent rounded-lg border-white/10"
        onClick={() => openEditor(null)}
      >
        <Plus /> {addLabel}
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="font-poppins bg-dashboard text-dashboard-foreground max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl border-white/10 sm:max-w-lg">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <DialogHeader className="text-left">
              <DialogTitle className="text-dashboard-primary-foreground font-medium">
                {editedIndex === null ? addLabel : editLabel}
              </DialogTitle>
              <DialogDescription className="text-dashboard-secondary-foreground">
                {description}
              </DialogDescription>
            </DialogHeader>

            {renderFields({ draft, update, errors })}

            <DialogFooter className="border-t border-dotted border-white/15 pt-5">
              <Button
                type="button"
                variant="ghost"
                size="lg"
                className="rounded-lg"
                onClick={() => setIsOpen(false)}
              >
                Anuluj
              </Button>
              <Button type="submit" size="lg" className={PRIMARY_BUTTON_CLASS}>
                {editedIndex === null ? 'Dodaj' : 'Zastosuj'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type ControlProps = { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string };

/** Pole w oknie wpisu: etykieta nad kontrolką, błąd pod nią. */
export function EntryField({
  label,
  required = false,
  error,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  className?: string;
  children: (controlProps: ControlProps) => ReactNode;
}) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className={cn('min-w-0 space-y-2', className)}>
      <label htmlFor={id} className="text-dashboard-primary-foreground block text-sm font-medium">
        {label}
        {required && (
          <span aria-hidden="true" className="text-dashboard-primary ml-0.5">
            *
          </span>
        )}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? errorId : undefined,
      })}
      {error && (
        <p id={errorId} role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
