'use client';

import { Plus, X } from 'lucide-react';
import { type ComponentProps, type KeyboardEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { FIELD_CLASS } from './settings/styles';

type TagInputProps = Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'className'> & {
  value: string[];
  onChange: (value: string[]) => void;
};

export function TagInput({ value, onChange, ...inputProps }: TagInputProps) {
  const [draft, setDraft] = useState('');

  const addTag = () => {
    const tag = draft.trim();
    setDraft('');
    const isDuplicate = value.some((item) => item.toLowerCase() === tag.toLowerCase());
    if (tag && !isDuplicate) onChange([...value, tag]);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    addTag();
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {/* onBlur: wpisany, ale niezatwierdzony tekst nie ginie przy zapisie */}
        <Input
          {...inputProps}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={addTag}
          className={FIELD_CLASS}
        />
        <Button
          type="button"
          variant="outline"
          onClick={addTag}
          aria-label="Dodaj"
          className="dark:bg-dashboard-accent size-11.5 rounded-lg border-white/10"
        >
          <Plus />
        </Button>
      </div>

      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((tag, index) => (
            <li
              key={`${tag}-${index}`}
              className="bg-dashboard-accent text-dashboard-primary-foreground flex max-w-full items-center gap-1 rounded-lg border border-white/10 py-1 pr-1 pl-3 text-sm"
            >
              <span className="min-w-0 break-words">{tag}</span>
              <button
                type="button"
                onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}
                aria-label={`Usuń: ${tag}`}
                className="text-dashboard-secondary-foreground hover:text-dashboard-primary-foreground focus-visible:ring-dashboard-primary/60 grid size-6 shrink-0 cursor-pointer place-items-center rounded-md transition-colors outline-none hover:bg-white/10 focus-visible:ring-2"
              >
                <X aria-hidden="true" size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
