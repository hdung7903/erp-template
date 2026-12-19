'use client';

import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, ArrowRight, FolderDot, CalendarDays, Sparkles, User, Cpu } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { CustomPagination } from '@/components/ui/custom-pagination';
import { projectService } from '@/services/project';
import { employeeService } from '@/services/hrm';
import { useI18n } from '@/lib/i18n';
import { tr } from '@/lib/i18n/runtime';

interface ProjectItem {
  id: string;
  key: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  status: 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED';
  memberCount: number;
  scrumMaster: string;
  productOwner: string;
  sprintCycle: string;
  methodology: 'SCRUM' | 'KANBAN';
}

export default function ProjectsPage() {
  const { t } = useI18n();
  const { hasPermission } = useAuth();
  const [open, setOpen] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectKey, setProjectKey] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [scrumMasterId, setScrumMasterId] = useState('');
  const [productOwnerId, setProductOwnerId] = useState('');
  const [sprintCycle, setSprintCycle] = useState('2');
  const [methodology, setMethodology] = useState<'SCRUM' | 'KANBAN'>('SCRUM');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [employeesList, setEmployeesList] = useState<{ id: string; fullName: string }[]>([]);

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [totalProjectsCount, setTotalProjectsCount] = useState(0);
  const [, setIsLoading] = useState(false);

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(6); // Default to 6 projects per page

  const loadProjects = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await projectService.getProjects(currentPage - 1, pageSize);
      const mapped = (res.content || []).map((p) => ({
        id: p.id,
        key: p.projectKey,
        name: p.name,
        description: p.description || '',
        startDate: p.startDate,
        endDate: p.endDate || tr('projects.undefined2'),
        status: p.status,
        memberCount: p.memberCount || 1,
        scrumMaster: p.scrumMaster || tr('common.unassigned'),
        productOwner: p.productOwner || tr('common.unassigned'),
        sprintCycle: p.sprintCycle || tr('projects.2Weeks'),
        methodology: p.methodology || 'SCRUM',
      }));
      setProjects(mapped);
      setTotalProjectsCount(res.totalElements);
    } catch (err) {
      console.error('Không thể tải danh sách dự án', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize]);

  useAsyncEffect(() => {
    loadProjects();
  }, [loadProjects]);

  React.useEffect(() => {
    const fetchEmployeesList = async () => {
      try {
        const res = await employeeService.getEmployees(undefined, undefined, undefined, 0, 100);
        const mapped = (res.content || []).map(e => ({ id: e.id, fullName: e.fullName }));
        setEmployeesList(mapped);
        if (mapped.length > 0) {
          setScrumMasterId(mapped[0].id);
          if (mapped.length > 1) {
            setProductOwnerId(mapped[1].id);
          } else {
            setProductOwnerId(mapped[0].id);
          }
        }
      } catch (error) {
        console.error('Không thể tải danh sách nhân viên', error);
      }
    };
    if (open) {
      fetchEmployeesList();
    }
  }, [open]);

  // Reset page to 1 when total items count changes
  useAsyncEffect(() => {
    setCurrentPage(1);
  }, [totalProjectsCount]);

  const paginatedProjects = projects;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName || !projectKey || !description) {
      toast.error(t('projects.pleaseEnterTheProject'));
      return;
    }

    try {
      setIsSubmitting(true);
      await projectService.createProject({
        name: projectName,
        projectKey: projectKey,
        description,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        methodology,
        scrumMasterId: scrumMasterId || undefined,
        productOwnerId: productOwnerId || undefined,
        sprintCycle: sprintCycle,
      });

      setOpen(false);
      toast.success(t('projects.agileProjectCreatedSuccessfully', { projectName }));
      loadProjects();

      // Reset Form
      setProjectName('');
      setProjectKey('');
      setDescription('');
      setStartDate('');
      setEndDate('');
      setScrumMasterId('');
      setProductOwnerId('');
      setSprintCycle('2');
      setMethodology('SCRUM');
    } catch (err) {
      // already toasted by apiFetch
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: ProjectItem['status']) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 border-none shadow-none font-bold">{t('common.online')}</Badge>;
      case 'PLANNING':
        return <Badge className="bg-zinc-100 text-zinc-700 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-400 border-none shadow-none font-bold">{t('projects.planning')}</Badge>;
      case 'ON_HOLD':
        return <Badge className="bg-amber-50 text-amber-700 hover:bg-amber-50 dark:bg-amber-950/20 dark:text-amber-400 border-none shadow-none font-bold">{t('projects.onHold')}</Badge>;
      case 'COMPLETED':
        return <Badge className="bg-sky-50 text-sky-700 hover:bg-sky-50 dark:bg-sky-950/20 dark:text-sky-400 border-none shadow-none font-bold">{t('projects.done')}</Badge>;
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{t('nav.projects')}</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {t('projects.viewManageAndExplore')}
          </p>
        </div>

        {/* Create Project Button */}
        {hasPermission('PROJECT_CREATE') && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-2 py-5 px-5 text-xs tracking-wider uppercase">
                <Plus className="h-4 w-4" /> {t('projects.createNewProject')}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl rounded-2xl dark:border-zinc-800 dark:bg-zinc-950 p-0 gap-0">
              <form onSubmit={handleSubmit}>
                <div className="p-6 pb-4 border-b border-zinc-100 dark:border-zinc-900/60">
                  <DialogHeader>
                    <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50 font-sans">{t('projects.createNewProject')}</DialogTitle>
                    <DialogDescription className="text-xxs text-zinc-400">
                      {t('projects.fillInTheBasic')}
                    </DialogDescription>
                  </DialogHeader>
                </div>

                <div className="p-6 space-y-4">
                  {/* Grid 1: Basic Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="proj-name" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('projects.projectName')}</Label>
                      <Input
                        id="proj-name"
                        placeholder={t('projects.eGErpMobile')}
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        disabled={isSubmitting}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="proj-key" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('projects.key')}</Label>
                      <Input
                        id="proj-key"
                        placeholder={t('projects.eGMobile')}
                        value={projectKey}
                        onChange={(e) => setProjectKey(e.target.value)}
                        disabled={isSubmitting}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono uppercase"
                      />
                    </div>
                  </div>

                  {/* Grid 2: Agile/Scrum Roles */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
                    <div className="space-y-1.5">
                      <Label htmlFor="proj-sm" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Scrum Master</Label>
                      <Select value={scrumMasterId} onValueChange={setScrumMasterId} disabled={isSubmitting}>
                        <SelectTrigger id="proj-sm" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                          <SelectValue placeholder={t('projects.selectScrumMaster')} />
                        </SelectTrigger>
                        <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 text-xs w-[var(--radix-select-trigger-width)]">
                          {employeesList.map((emp) => (
                            <SelectItem key={emp.id} value={emp.id}>{emp.fullName}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="proj-po" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Product Owner</Label>
                      <Select value={productOwnerId} onValueChange={setProductOwnerId} disabled={isSubmitting}>
                        <SelectTrigger id="proj-po" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                          <SelectValue placeholder={t('projects.selectProductOwner')} />
                        </SelectTrigger>
                        <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 text-xs w-[var(--radix-select-trigger-width)]">
                          {employeesList.map((emp) => (
                            <SelectItem key={emp.id} value={emp.id}>{emp.fullName}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Grid 3: Dates */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
                    <div className="space-y-1.5">
                      <Label htmlFor="start-date" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('projects.startDate')}</Label>
                      <Input
                        id="start-date"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        disabled={isSubmitting}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="end-date" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('projects.expectedEndDate')}</Label>
                      <Input
                        id="end-date"
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        disabled={isSubmitting}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs"
                      />
                    </div>
                  </div>

                  {/* Grid 4: Sprints & Methodology */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
                    <div className="space-y-1.5">
                      <Label htmlFor="sprint-cycle" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('projects.sprintCycle')}</Label>
                      <Select value={sprintCycle} onValueChange={setSprintCycle} disabled={isSubmitting}>
                        <SelectTrigger id="sprint-cycle" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800 text-xs">
                          <SelectItem value="1">{t('projects.1WeekShortSprint')}</SelectItem>
                          <SelectItem value="2">{t('projects.2WeeksStandard')}</SelectItem>
                          <SelectItem value="3">{t('projects.3Weeks')}</SelectItem>
                          <SelectItem value="4">{t('projects.4WeeksMonthly')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="proj-method" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('projects.methodology')}</Label>
                      <Select value={methodology} onValueChange={(val) => setMethodology(val as 'SCRUM' | 'KANBAN')} disabled={isSubmitting}>
                        <SelectTrigger id="proj-method" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800 text-xs">
                          <SelectItem value="SCRUM">Agile Scrum (Sprint/Backlog)</SelectItem>
                          <SelectItem value="KANBAN">Kanban Flow (Continuous)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="space-y-1.5 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
                    <Label htmlFor="proj-desc" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('projects.projectGoalDescription')}</Label>
                    <Textarea
                      id="proj-desc"
                      placeholder={t('projects.shortDescription')}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      disabled={isSubmitting}
                      className="rounded-xl min-h-20 dark:border-zinc-800 dark:bg-zinc-950 text-xs"
                    />
                  </div>
                </div>

                <div className="p-6 border-t border-zinc-100 dark:border-zinc-900/60 bg-zinc-50/50 dark:bg-zinc-950/20 flex gap-3 justify-end rounded-b-2xl">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setOpen(false)}
                    disabled={isSubmitting}
                    className="rounded-xl px-4 text-xs font-semibold"
                  >
                    {t('common.cancel2')}
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-1.5 px-6 text-xs"
                  >
                    {isSubmitting ? (
                      <>{t('projects.creating')}</>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" /> {t('projects.createProject')}
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Projects Cards Grid */}
      <div className="space-y-6">
        <div className="grid gap-6 md:grid-cols-3">
          {paginatedProjects.map((proj) => (
            <Card
              key={proj.id}
              className="flex flex-col justify-between overflow-hidden border border-zinc-200 hover:shadow-lg transition-all duration-300 dark:border-zinc-800/80 dark:bg-zinc-950/40"
            >
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="font-mono font-bold text-xxs tracking-wider px-2 py-0.5 dark:border-zinc-800">
                    {proj.key}
                  </Badge>
                  {getStatusBadge(proj.status)}
                </div>
                <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50 mt-3">{proj.name}</CardTitle>
              </CardHeader>
              <CardContent className="pb-4 flex-1 space-y-4">
                <p className="text-xxs text-zinc-500 dark:text-zinc-400 leading-normal line-clamp-3">
                  {proj.description}
                </p>

                {/* Grid metadata for SM, PO, Sprint Cycle */}
                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-900/50 grid grid-cols-2 gap-y-2 gap-x-4 text-xxxxs text-zinc-400 dark:text-zinc-500 font-semibold">
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-zinc-400 font-normal">Scrum Master</span>
                    <span className="flex items-center gap-1 text-zinc-700 dark:text-zinc-300 font-bold">
                      <User className="h-3 w-3 text-indigo-500" /> {proj.scrumMaster}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-zinc-400 font-normal">Product Owner</span>
                    <span className="flex items-center gap-1 text-zinc-700 dark:text-zinc-300 font-bold">
                      <User className="h-3 w-3 text-amber-500" /> {proj.productOwner}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-zinc-400 font-normal">{t('projects.sprintCycle2')}</span>
                    <span className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-bold">
                      <Cpu className="h-3 w-3 text-indigo-500" /> {proj.sprintCycle}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-zinc-400 font-normal">{t('projects.methodology2')}</span>
                    <span className="flex items-center gap-1 text-zinc-700 dark:text-zinc-300 font-bold">
                      <Sparkles className="h-3 w-3 text-amber-500" /> {proj.methodology}
                    </span>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-3 border-t border-zinc-50 pt-3 dark:border-zinc-900/50">
                <div className="flex items-center justify-between w-full text-xxxxs text-zinc-400 dark:text-zinc-500 font-medium">
                  <span className="flex items-center gap-1">
                    <FolderDot className="h-3.5 w-3.5 text-zinc-400 animate-pulse" />
                    {t('projects.memberCount', { n: proj.memberCount })}
                  </span>
                  <span className="flex items-center gap-1">
                    <CalendarDays className="h-3.5 w-3.5 text-zinc-400" />
                    {t('projects.dateRange', { start: proj.startDate, end: proj.endDate })}
                  </span>
                </div>

                <Link href={`/projects/${proj.key}/members`} className="w-full -mb-1">
                  <Button variant="ghost" className="w-full rounded-xl text-xs font-semibold text-zinc-500">
                    {t('projects.projectMembers')}
                  </Button>
                </Link>
                <Link href={`/projects/${proj.key}/reports`} className="w-full -mb-1">
                  <Button variant="ghost" className="w-full rounded-xl text-xs font-semibold text-zinc-500">
                    {t('projects.flowReportCfdCycle')}
                  </Button>
                </Link>
                <Link href={`/projects/${proj.key}/releases`} className="w-full -mb-1">
                  <Button variant="ghost" className="w-full rounded-xl text-xs font-semibold text-zinc-500">
                    Releases & Release notes
                  </Button>
                </Link>
                <Link href={`/projects/${proj.key}/backlog`} className="w-full -mb-1">
                  <Button variant="ghost" className="w-full rounded-xl text-xs font-semibold text-zinc-500">
                    Backlog & Sprint planning
                  </Button>
                </Link>
                <Link href={`/projects/${proj.key}/board`} className="w-full">
                  <Button variant="outline" className="w-full rounded-xl border-zinc-200 text-xs font-semibold gap-1 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-900">
                    {t('projects.exploreAgileBoard')} <ArrowRight className="h-3.5 w-3.5 text-amber-500" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>

        <CustomPagination
          totalItems={projects.length}
          currentPage={currentPage}
          itemsPerPage={pageSize}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={setPageSize}
          pageSizeOptions={[6, 12, 24, 48, 96]}
          itemName={t('projects.projects')}
        />
      </div>
    </div>
  );
}
