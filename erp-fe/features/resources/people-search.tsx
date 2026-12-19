'use client';

import React, { useState } from 'react';
import { Loader2, Search } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { resourceService, type PersonDto } from '@/services/resource';
import { useI18n } from '@/lib/i18n';

const LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'];

/** "Who knows X and has time?": people with a skill, most free capacity first. */
export function PeopleSearch() {
  const { t } = useI18n();
  const [skill, setSkill] = useState('');
  const [minLevel, setMinLevel] = useState('');
  const [weeks, setWeeks] = useState(4);
  const [people, setPeople] = useState<PersonDto[] | null>(null);
  const [loading, setLoading] = useState(false);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skill.trim()) return;
    setLoading(true);
    try {
      setPeople(await resourceService.findPeople(skill.trim(), minLevel || undefined, weeks));
    } catch {
      // toast shown by apiFetch
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('resources.findPeopleBySkill')}</CardTitle>
        <CardDescription>{t('resources.sortedByAverageFree')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={search} className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="pl-9" placeholder={t('resources.eGJavaReact')} value={skill} onChange={(e) => setSkill(e.target.value)} aria-label={t('resources.skills')} />
          </div>
          <NativeSelect value={minLevel} onChange={(e) => setMinLevel(e.target.value)} aria-label={t('resources.minimumLevel')}>
            <NativeSelectOption value="">{t('resources.anyLevel')}</NativeSelectOption>
            {LEVELS.map((l) => (
              <NativeSelectOption key={l} value={l}>≥ {l}</NativeSelectOption>
            ))}
          </NativeSelect>
          <NativeSelect value={String(weeks)} onChange={(e) => setWeeks(Number(e.target.value))} aria-label={t('resources.numberOfWeeks')}>
            {[2, 4, 8].map((w) => (
              <NativeSelectOption key={w} value={w}>{t('resources.nextWeeks', { n: w })}</NativeSelectOption>
            ))}
          </NativeSelect>
          <Button type="submit" disabled={loading || !skill.trim()}>
            {loading && <Loader2 className="mr-1 h-4 w-4 animate-spin" />} {t('common.find')}
          </Button>
        </form>

        {people && people.length === 0 && <p className="text-sm text-muted-foreground">{t('resources.noOneMatches')}</p>}
        <ul className="space-y-2">
          {people?.map((p) => (
            <li key={p.userId} className="flex flex-wrap items-center gap-3 rounded-lg border p-3 text-sm">
              <div className="min-w-40">
                <div className="font-medium">{p.userName}</div>
                <div className="text-xs text-muted-foreground">{[p.department, p.level].filter(Boolean).join(' · ') || '—'}</div>
              </div>
              <div className="flex flex-1 flex-wrap gap-1">
                {p.skills.map((s) => (
                  <Badge key={s.name} variant="outline" className="text-[10px]">{s.name} · {s.proficiency}</Badge>
                ))}
              </div>
              <div className="text-right text-xs">
                <div className="font-semibold">{t('resources.freePercent', { p: p.avgFreePercent })}</div>
                {p.overbooked && <div className="text-rose-500">{t('resources.overloaded2')}</div>}
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
