'use client';

import { type ComponentProps, type KeyboardEvent, useId, useRef, useState } from 'react';

import { Input } from '@/components/ui/input';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

import { FIELD_CLASS } from './styles';

type Suggestion = { name: string; description?: string };

type SuggestionInputProps<T extends Suggestion> = Omit<
  ComponentProps<'input'>,
  'value' | 'onChange' | 'onSelect' | 'className'
> & {
  value: string;
  onChange: (value: string) => void;
  suggestions: T[];
  onSelect: (suggestion: T) => void;
  listLabel: string;
};

/** Zwykłe pole tekstowe z listą podpowiedzi. Można wpisać też coś spoza listy. */
export function SuggestionInput<T extends Suggestion>({
  value,
  onChange,
  suggestions,
  onSelect,
  listLabel,
  ...inputProps
}: SuggestionInputProps<T>) {
  const [isTyping, setIsTyping] = useState(false);
  // -1 = nic nie zaznaczono, wtedy Enter zatwierdza okno, a nie podpowiedź
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const optionId = (index: number) => `${listId}-${index}`;
  const isOpen = isTyping && suggestions.length > 0;

  const close = () => {
    setIsTyping(false);
    setActiveIndex(-1);
  };

  const select = (suggestion: T) => {
    onSelect(suggestion);
    close();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!isOpen) {
      if (event.key === 'ArrowDown' && suggestions.length > 0) {
        event.preventDefault();
        setIsTyping(true);
        setActiveIndex(0);
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((activeIndex + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex(activeIndex <= 0 ? suggestions.length - 1 : activeIndex - 1);
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      select(suggestions[activeIndex]);
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={(open) => !open && close()}>
      <PopoverAnchor asChild>
        <Input
          {...inputProps}
          ref={inputRef}
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listId : undefined}
          aria-activedescendant={isOpen && activeIndex >= 0 ? optionId(activeIndex) : undefined}
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            setIsTyping(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          onBlur={close}
          className={FIELD_CLASS}
        />
      </PopoverAnchor>
      <PopoverContent
        id={listId}
        role="listbox"
        aria-label={listLabel}
        align="start"
        // Fokus zostaje w polu, żeby dało się pisać dalej
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          if (event.target === inputRef.current) event.preventDefault();
        }}
        className="bg-dashboard-accent text-dashboard-primary-foreground w-(--radix-popover-trigger-width) rounded-xl border-white/10 p-1"
      >
        {suggestions.map((suggestion, index) => (
          <div
            key={suggestion.name}
            id={optionId(index)}
            role="option"
            aria-selected={index === activeIndex}
            // Bez tego pole straciłoby fokus, a lista zniknęła przed kliknięciem
            onPointerDown={(event) => event.preventDefault()}
            onMouseDown={(event) => event.preventDefault()}
            onPointerMove={() => setActiveIndex(index)}
            onClick={() => select(suggestion)}
            className={cn(
              'cursor-pointer rounded-lg px-3 py-2 text-sm leading-5',
              index === activeIndex && 'bg-white/10'
            )}
          >
            <span className="block break-words">{suggestion.name}</span>
            {suggestion.description && (
              <span className="text-dashboard-secondary-foreground block text-xs">
                {suggestion.description}
              </span>
            )}
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}
