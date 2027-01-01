'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { type ProjectDto } from '@/services/project';
import { issueService } from '@/services/issue';
import { EpicSelect } from '@/features/epics/epic-select';
import { useI18n } from '@/lib/i18n';

interface CreateIssueDialogProps {
  project: ProjectDto | null;
  onCreated: () => void;
}

export function CreateIssueDialog({ project, onCreated }: CreateIssueDialogProps) {
  const { t } = useI18n();
  const projectId = project?.id;
  const [open, setOpen] = useState(false);
  const [issueTitle, setIssueTitle] = useState('');
  const [issueDesc, setIssueDesc] = useState('');
  const [issueType, setIssueType] = useState<'STORY' | 'TASK' | 'BUG'>('STORY');
  const [issuePriority, setIssuePriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('MEDIUM');
  const [issuePoints, setIssuePoints] = useState('3');
  const [issueAssigneeId, setIssueAssigneeId] = useState('');
  const [issueEpicId, setIssueEpicId] = useState('');
  const [isSubmittingIssue, setIsSubmittingIssue] = useState(false);
  const handleCreateIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueTitle.trim()) {
      toast.error(t('projects.pleaseEnterTheTask'));
      return;
    }

    if (!projectId) return;

    try {
      setIsSubmittingIssue(true);
      await issueService.createIssue({
        projectId: projectId,
        title: issueTitle.trim(),
        description: issueDesc.trim(),
        issueType: issueType,
        priority: issuePriority,
        storyPoints: issueType === 'STORY' ? parseInt(issuePoints) || 0 : undefined,
        assigneeId: (issueAssigneeId && issueAssigneeId !== 'unassigned') ? issueAssigneeId : undefined,
        epicId: issueEpicId || undefined,
      });

      toast.success(t('projects.cardCreatedSuccessfully', { issueType }));
      setOpen(false);
      setIssueTitle('');
      setIssueDesc('');
      setIssueType('STORY');
      setIssuePriority('MEDIUM');
      setIssuePoints('3');
      setIssueAssigneeId('');
      setIssueEpicId('');
      onCreated();
    } catch (err) {
      // toasted
    } finally {
      setIsSubmittingIssue(false);
    }
  };

  return (
  <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild>
      <Button className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-xs font-semibold gap-1.5 py-4 px-4">
        <Plus className="h-4 w-4" /> {t('projects.newIssue')}
      </Button>
    </DialogTrigger>
    <DialogContent className="sm:max-w-3xl rounded-2xl dark:border-zinc-800 dark:bg-zinc-950 p-0 gap-0">
      <form onSubmit={handleCreateIssue}>
        <div className="p-6 pb-4 border-b border-zinc-100 dark:border-zinc-900/60">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50 font-sans">{t('projects.createNewIssue')}</DialogTitle>
            <DialogDescription className="text-xxs text-zinc-400">
              {t('projects.fillInTheDetails')}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-6 space-y-4">
          {/* Grid 1: Title */}
          <div className="space-y-1.5">
            <Label htmlFor="issue-title" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('projects.taskTitle')}</Label>
            <Input
              id="issue-title"
              placeholder={t('projects.eGDesignThe')}
              value={issueTitle}
              onChange={(e) => setIssueTitle(e.target.value)}
              disabled={isSubmittingIssue}
              className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs"
            />
          </div>

          {/* Grid 2: Type & Priority */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
            <div className="space-y-1.5">
              <Label htmlFor="issue-type" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('projects.taskType')}</Label>
              <Select value={issueType} onValueChange={(val) => setIssueType(val as typeof issueType)} disabled={isSubmittingIssue}>
                <SelectTrigger id="issue-type" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 text-xs w-[var(--radix-select-trigger-width)]">
                  <SelectItem value="STORY">{t('projects.userStoryNewFeature')}</SelectItem>
                  <SelectItem value="TASK">{t('projects.technicalTaskEngineeringWork')}</SelectItem>
                  <SelectItem value="BUG">{t('projects.systemBugSystemDefect')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="issue-priority" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('common.priority')}</Label>
              <Select value={issuePriority} onValueChange={(val) => setIssuePriority(val as typeof issuePriority)} disabled={isSubmittingIssue}>
                <SelectTrigger id="issue-priority" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 text-xs w-[var(--radix-select-trigger-width)]">
                  <SelectItem value="LOW">{t('projects.low')}</SelectItem>
                  <SelectItem value="MEDIUM">{t('projects.medium')}</SelectItem>
                  <SelectItem value="HIGH">{t('projects.highOption')}</SelectItem>
                  <SelectItem value="CRITICAL">{t('projects.critical')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Grid 3: Assignee & Story Points */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
            <div className="space-y-1.5">
              <Label htmlFor="issue-assignee" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('common.actor')}</Label>
              <Select value={issueAssigneeId} onValueChange={setIssueAssigneeId} disabled={isSubmittingIssue}>
                <SelectTrigger id="issue-assignee" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                  <SelectValue placeholder={t('projects.selectAssignee')} />
                </SelectTrigger>
                <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 text-xs w-[var(--radix-select-trigger-width)]">
                  <SelectItem value="unassigned">{t('common.unassigned')}</SelectItem>
                  {project?.members?.map((member) => (
                    <SelectItem key={member.userId} value={member.userId}>
                      {member.fullName} ({member.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {issueType === 'STORY' && (
              <div className="space-y-1.5">
                <Label htmlFor="issue-points" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Story Points</Label>
                <Select value={issuePoints} onValueChange={setIssuePoints} disabled={isSubmittingIssue}>
                  <SelectTrigger id="issue-points" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 text-xs w-[var(--radix-select-trigger-width)]">
                    <SelectItem value="1">1 Point</SelectItem>
                    <SelectItem value="2">2 Points</SelectItem>
                    <SelectItem value="3">3 Points</SelectItem>
                    <SelectItem value="5">5 Points</SelectItem>
                    <SelectItem value="8">8 Points</SelectItem>
                    <SelectItem value="13">13 Points</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {/* Epic */}
          <div className="space-y-1.5 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
            <Label htmlFor="issue-epic" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('epics.field')}</Label>
            <EpicSelect id="issue-epic" projectId={projectId} value={issueEpicId} onChange={setIssueEpicId} disabled={isSubmittingIssue} className="w-full h-9 rounded-xl border border-input bg-transparent px-3 text-xs dark:border-zinc-800 dark:bg-zinc-950" />
          </div>

          {/* Textarea: Description */}
          <div className="space-y-1.5 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
            <Label htmlFor="issue-desc" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('projects.taskDescription')}</Label>
            <Textarea
              id="issue-desc"
              placeholder={t('projects.describeTheTechnicalRequirements')}
              value={issueDesc}
              onChange={(e) => setIssueDesc(e.target.value)}
              disabled={isSubmittingIssue}
              className="rounded-xl min-h-24 dark:border-zinc-800 dark:bg-zinc-950 text-xs"
            />
          </div>
        </div>

        <div className="p-6 border-t border-zinc-100 dark:border-zinc-900/60 bg-zinc-50/50 dark:bg-zinc-950/20 flex gap-3 justify-end rounded-b-2xl">
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isSubmittingIssue}
            className="rounded-xl px-4 text-xs font-semibold"
          >
            {t('common.cancel2')}
          </Button>
          <Button
            type="submit"
            disabled={isSubmittingIssue}
            className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold px-6 text-xs"
          >
            {isSubmittingIssue ? t('projects.creating2') : t('projects.newIssue')}
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
  );
}
