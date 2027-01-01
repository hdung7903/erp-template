'use client';

import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { EpicSelect } from '@/features/epics/epic-select';
import { issueService, type IssueDto, type UpdateIssueRequest } from '@/services/issue';
import type { ProjectMemberDto } from '@/services/project';
import { useI18n } from '@/lib/i18n';

interface EditIssueDialogProps {
  issue: IssueDto | null;
  members: ProjectMemberDto[];
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}

const UNASSIGNED = '';
const selectClass = 'w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm dark:bg-zinc-950';

export function EditIssueDialog({ issue, members, onClose, onSaved }: EditIssueDialogProps) {
  const { t } = useI18n();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [issueType, setIssueType] = useState<IssueDto['issueType']>('TASK');
  const [priority, setPriority] = useState<IssueDto['priority']>('MEDIUM');
  const [points, setPoints] = useState('');
  const [estimate, setEstimate] = useState('');
  const [assigneeId, setAssigneeId] = useState(UNASSIGNED);
  const [epicId, setEpicId] = useState('');
  const [saving, setSaving] = useState(false);

  // Re-seed the form whenever a different issue is opened (adjusting state during render,
  // the pattern React recommends over an effect that sets state).
  const [seededFor, setSeededFor] = useState<IssueDto | null>(null);
  if (issue !== seededFor) {
    setSeededFor(issue);
    if (issue) {
      setTitle(issue.title);
      setDescription(issue.description ?? '');
      setIssueType(issue.issueType);
      setPriority(issue.priority);
      setPoints(issue.storyPoints != null ? String(issue.storyPoints) : '');
      setEstimate(issue.estimatedHours != null ? String(issue.estimatedHours) : '');
      setAssigneeId(issue.assigneeId ?? UNASSIGNED);
      setEpicId(issue.epicId ?? '');
    }
  }

  if (!issue) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issue) return;
    const request: UpdateIssueRequest = {
      title: title.trim(),
      description,
      issueType,
      priority,
    };
    if (points !== '') request.storyPoints = Number(points);
    if (estimate !== '') request.estimatedHours = Number(estimate);
    if (assigneeId === UNASSIGNED) {
      if (issue.assigneeId) request.clearAssignee = true;
    } else {
      request.assigneeId = assigneeId;
    }

    if (epicId === '') {
      if (issue.epicId) request.clearEpic = true;
    } else if (epicId !== issue.epicId) {
      request.epicId = epicId;
    }

    setSaving(true);
    try {
      await issueService.updateIssue(issue.id, request);
      toast.success(t('projects.updated2', { issueKey: issue.issueKey }));
      await onSaved();
      onClose();
    } catch {
      // apiFetch shows the error
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl rounded-2xl dark:border-zinc-800 dark:bg-zinc-950">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">{t('projects.edit', { issueKey: issue.issueKey })}</DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">{t('projects.updateInformationAssigneeAnd')}</DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="ei-title" className="text-xs">{t('common.title')}</Label>
            <Input id="ei-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={255} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ei-desc" className="text-xs">{t('common.description')}</Label>
            <Textarea id="ei-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ei-type" className="text-xs">{t('common.type')}</Label>
              <select id="ei-type" className={selectClass} value={issueType} onChange={(e) => setIssueType(e.target.value as IssueDto['issueType'])}>
                <option value="EPIC">Epic</option>
                <option value="STORY">Story</option>
                <option value="TASK">Task</option>
                <option value="BUG">Bug</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ei-prio" className="text-xs">{t('common.priority')}</Label>
              <select id="ei-prio" className={selectClass} value={priority} onChange={(e) => setPriority(e.target.value as IssueDto['priority'])}>
                <option value="LOW">{t('projects.low2')}</option>
                <option value="MEDIUM">{t('projects.average')}</option>
                <option value="HIGH">{t('label.priority.HIGH')}</option>
                <option value="CRITICAL">{t('projects.critical3')}</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ei-points" className="text-xs">{t('projects.storyPoints')}</Label>
              <Input id="ei-points" type="number" min={0} max={100} value={points} onChange={(e) => setPoints(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ei-est" className="text-xs">{t('projects.estimateHours')}</Label>
              <Input id="ei-est" type="number" min={0} step={0.5} value={estimate} onChange={(e) => setEstimate(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ei-assignee" className="text-xs">{t('common.actor')}</Label>
            <select id="ei-assignee" className={selectClass} value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
              <option value={UNASSIGNED}>{t('common.unassigned')}</option>
              {members.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.fullName} ({m.role})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ei-epic" className="text-xs">{t('epics.field')}</Label>
            <EpicSelect id="ei-epic" projectId={issue.projectId} value={epicId} onChange={setEpicId} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{t('projects.cancel')}</Button>
            <Button type="submit" disabled={saving || !title.trim()}>
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {t('projects.saveChanges')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
