'use client';

import React, { useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import {
  activeMentionQuery,
  filterCandidates,
  handleOf,
  insertMention,
  type MentionCandidate,
} from '@/lib/mentions';
import { useI18n } from '@/lib/i18n';

interface MentionInputProps {
  value: string;
  onChange: (value: string) => void;
  candidates: MentionCandidate[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

/** Text input with an @mention autocomplete restricted to the given (project member) candidates. */
export function MentionInput({ value, onChange, candidates, placeholder, disabled, className }: MentionInputProps) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [caret, setCaret] = useState(0);
  const [highlight, setHighlight] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  const active = dismissed ? null : activeMentionQuery(value, caret);
  const options = active ? filterCandidates(candidates, active.query) : [];
  const open = options.length > 0;

  const pick = (c: MentionCandidate) => {
    if (!active) return;
    const next = insertMention(value, active.start, caret, handleOf(c.email));
    onChange(next.text);
    setCaret(next.caret);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(next.caret, next.caret);
    });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => (h + 1) % options.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => (h - 1 + options.length) % options.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      pick(options[Math.min(highlight, options.length - 1)]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setDismissed(true);
    }
  };

  return (
    <div className="relative flex-1">
      <Input
        ref={inputRef}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        className={className}
        onChange={(e) => {
          onChange(e.target.value);
          setCaret(e.target.selectionStart ?? e.target.value.length);
          setHighlight(0);
          setDismissed(false);
        }}
        onKeyDown={onKeyDown}
        onSelect={(e) => setCaret(e.currentTarget.selectionStart ?? 0)}
      />
      {open && (
        <ul
          role="listbox"
          aria-label={t('projects.mentionSuggestions')}
          className="absolute bottom-full left-0 z-50 mb-1 w-64 overflow-hidden rounded-xl border border-zinc-200 bg-white text-xs shadow-lg dark:border-zinc-800 dark:bg-zinc-950"
        >
          {options.map((c, i) => (
            <li
              key={c.userId}
              role="option"
              aria-selected={i === highlight}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(c);
              }}
              className={`cursor-pointer px-3 py-1.5 ${i === highlight ? 'bg-zinc-100 dark:bg-zinc-900' : ''}`}
            >
              <span className="font-semibold">{c.fullName}</span>{' '}
              <span className="text-zinc-400">@{handleOf(c.email)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
