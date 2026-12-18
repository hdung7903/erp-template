'use client';

import React, { useState } from 'react';
import { Loader2, Search } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { resourceService, type PersonDto } from '@/services/resource';

const LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'];

/** "Who knows X and has time?": people with a skill, most free capacity first. */
export function PeopleSearch() {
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
        <CardTitle>Tìm người theo kỹ năng</CardTitle>
        <CardDescription>Sắp xếp theo năng lực còn trống trung bình trong các tuần tới (đã trừ phân bổ và nghỉ phép).</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={search} className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="pl-9" placeholder="Ví dụ: Java, React, Testing" value={skill} onChange={(e) => setSkill(e.target.value)} aria-label="Kỹ năng" />
          </div>
          <NativeSelect value={minLevel} onChange={(e) => setMinLevel(e.target.value)} aria-label="Mức tối thiểu">
            <NativeSelectOption value="">Mọi mức</NativeSelectOption>
            {LEVELS.map((l) => (
              <NativeSelectOption key={l} value={l}>≥ {l}</NativeSelectOption>
            ))}
          </NativeSelect>
          <NativeSelect value={String(weeks)} onChange={(e) => setWeeks(Number(e.target.value))} aria-label="Số tuần">
            {[2, 4, 8].map((w) => (
              <NativeSelectOption key={w} value={w}>{w} tuần tới</NativeSelectOption>
            ))}
          </NativeSelect>
          <Button type="submit" disabled={loading || !skill.trim()}>
            {loading && <Loader2 className="mr-1 h-4 w-4 animate-spin" />} Tìm
          </Button>
        </form>

        {people && people.length === 0 && <p className="text-sm text-muted-foreground">Không có ai khớp.</p>}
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
                <div className="font-semibold">Còn trống ~{p.avgFreePercent}%</div>
                {p.overbooked && <div className="text-rose-500">Đang quá tải</div>}
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
