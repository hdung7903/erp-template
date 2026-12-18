'use client';

import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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
import {
  ArrowRight,
  TrendingUp,
  AlertCircle,
  FileText,
  User,
  Plus,
  RotateCcw,
  LineChart as LineChartIcon,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { toast } from 'sonner';
import { projectService, SprintDto, BurndownResponse, type ProjectDto } from '@/services/project';
import { issueService, type IssueDto } from '@/services/issue';
import { SprintActions } from '@/features/projects/sprint-actions';
import { IssueWorklogPanel } from '@/features/worklog/issue-worklog-panel';
import { IssueLinksPanel } from '@/features/projects/issue-links-panel';
import { IssueRelationsPanel } from '@/features/projects/issue-relations-panel';
import { useRealtimeEvent } from '@/hooks/use-realtime-event';

interface KanbanIssue {
  id: string;
  key: string;
  title: string;
  type: 'EPIC' | 'STORY' | 'TASK' | 'BUG';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
  points: number;
  sprintId?: string;
  assignee: {
    name: string;
    avatar: string;
  };
}

interface SprintInfo {
  name: string;
  goal: string;
  startDate: string;
  endDate: string;
  status: string;
}

export default function KanbanBoardPage({ params }: { params: Promise<{ projectId: string }> }) {
  const resolvedParams = React.use(params);
  
  // State for project and board details
  const [project, setProject] = useState<ProjectDto | null>(null);
  const [sprint, setSprint] = useState<SprintInfo>({
    name: 'Sprint 1 (Hiện tại)',
    goal: 'Mục tiêu khởi tạo dự án và triển khai giao diện bộ khung phần mềm.',
    startDate: '-',
    endDate: '-',
    status: 'ACTIVE',
  });
  const [issues, setIssues] = useState<KanbanIssue[]>([]);
  const [, setIsLoading] = useState(false);

  // States for creating a new issue
  const [isCreateIssueOpen, setIsCreateIssueOpen] = useState(false);
  const [issueTitle, setIssueTitle] = useState('');
  const [issueDesc, setIssueDesc] = useState('');
  const [issueType, setIssueType] = useState<'STORY' | 'TASK' | 'BUG'>('STORY');
  const [issuePriority, setIssuePriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('MEDIUM');
  const [issuePoints, setIssuePoints] = useState('3');
  const [issueAssigneeId, setIssueAssigneeId] = useState('');
  const [isSubmittingIssue, setIsSubmittingIssue] = useState(false);

  // States for issue details and comments
  const [selectedIssue, setSelectedIssue] = useState<IssueDto | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  // States for drag and drop
  const [draggedIssueId, setDraggedIssueId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<KanbanIssue['status'] | null>(null);

  // States for sprint & burndown report
  const [activeSprint, setActiveSprint] = useState<SprintDto | null>(null);
  const [allSprints, setAllSprints] = useState<SprintDto[]>([]);
  const [isBurndownOpen, setIsBurndownOpen] = useState(false);
  const [burndown, setBurndown] = useState<BurndownResponse | null>(null);
  const [isLoadingBurndown, setIsLoadingBurndown] = useState(false);

  const loadBoardData = React.useCallback(async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      const projDto = await projectService.getProjectDetailByKey(resolvedParams.projectId);
      setProject(projDto);

      const issuesDto = await issueService.getIssuesByProject(projDto.id);
      const mapped = issuesDto.map((iss): KanbanIssue => ({
        id: iss.id,
        key: iss.issueKey,
        title: iss.title,
        type: iss.issueType,
        priority: iss.priority,
        status: iss.status,
        points: iss.storyPoints || 0,
        sprintId: iss.sprintId,
        assignee: {
          name: iss.assigneeName || 'Chưa phân công',
          avatar: iss.assigneeAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100',
        },
      }));
      setIssues(mapped);

      if (projDto.methodology === 'SCRUM') {
        // Load real sprint data from backend
        try {
          const sprints = await projectService.getSprints(projDto.id);
          setAllSprints(sprints);
          const running = sprints.find((s) => s.status === 'ACTIVE') || null;
          const current = running || sprints[sprints.length - 1] || null;
          // Scrum board shows only the running sprint; without one, show everything not yet done
          setIssues(running
            ? mapped.filter((i: KanbanIssue) => i.sprintId === running.id)
            : mapped.filter((i: KanbanIssue) => i.status !== 'DONE'));
          setActiveSprint(current);
          if (current) {
            setSprint({
              name: current.name,
              goal: current.goal || 'Chưa thiết lập mục tiêu Sprint.',
              startDate: current.startDate ? new Date(current.startDate).toLocaleDateString('vi-VN') : '-',
              endDate: current.endDate ? new Date(current.endDate).toLocaleDateString('vi-VN') : 'Chưa xác định',
              status: current.status,
            });
          }
        } catch (e) {
          console.error('Không thể tải dữ liệu Sprint', e);
        }
      } else {
        setActiveSprint(null);
        setSprint({
          name: 'Continuous Delivery (Kanban)',
          goal: 'Phát triển và phân phối tính năng liên tục không giới hạn Sprint.',
          startDate: projDto.startDate,
          endDate: 'Vô hạn',
          status: 'ACTIVE',
        });
      }
    } catch (err) {
      console.error('Không thể tải bảng Kanban', err);
    } finally {
      setIsLoading(false);
    }
  }, [resolvedParams.projectId]);

  useAsyncEffect(() => {
    loadBoardData();
  }, [loadBoardData]);

  // Live updates: another user moved/edited an issue or started/completed a sprint
  const reloadTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  useRealtimeEvent(['ISSUE_CHANGED', 'SPRINT_CHANGED'], (ev) => {
    if (project && ev.projectId && ev.projectId !== project.id) return;
    if (reloadTimer.current) clearTimeout(reloadTimer.current);
    reloadTimer.current = setTimeout(() => {
      if (!draggedIssueId) void loadBoardData(true);
    }, 400);
  });
  React.useEffect(() => () => {
    if (reloadTimer.current) clearTimeout(reloadTimer.current);
  }, []);

  const moveStatus = async (id: string, nextStatus: KanbanIssue['status']) => {
    try {
      const updated = await issueService.updateIssueStatus(id, nextStatus);
      toast.success(`Đã di chuyển ${updated.issueKey} sang cột ${getStatusColumnTitle(nextStatus)}`);
      loadBoardData();
    } catch (err) {
      console.error('Lỗi di chuyển thẻ', err);
    }
  };

  const handleCreateIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueTitle.trim()) {
      toast.error('Vui lòng điền tiêu đề công việc.');
      return;
    }
    if (!project) return;

    try {
      setIsSubmittingIssue(true);
      await issueService.createIssue({
        projectId: project.id,
        title: issueTitle.trim(),
        description: issueDesc.trim(),
        issueType: issueType,
        priority: issuePriority,
        storyPoints: issueType === 'STORY' ? parseInt(issuePoints) || 0 : undefined,
        assigneeId: (issueAssigneeId && issueAssigneeId !== 'unassigned') ? issueAssigneeId : undefined,
      });

      toast.success(`Khởi tạo thẻ ${issueType} thành công!`);
      setIsCreateIssueOpen(false);
      setIssueTitle('');
      setIssueDesc('');
      setIssueType('STORY');
      setIssuePriority('MEDIUM');
      setIssuePoints('3');
      setIssueAssigneeId('');
      loadBoardData();
    } catch (err) {
      // toasted
    } finally {
      setIsSubmittingIssue(false);
    }
  };

  const handleOpenBurndown = async () => {
    if (!activeSprint) {
      toast.error('Dự án chưa có Sprint nào để hiển thị biểu đồ Burndown.');
      return;
    }
    setIsBurndownOpen(true);
    try {
      setIsLoadingBurndown(true);
      const data = await projectService.getBurndown(activeSprint.id);
      setBurndown(data);
    } catch (err) {
      console.error('Không thể tải biểu đồ Burndown', err);
    } finally {
      setIsLoadingBurndown(false);
    }
  };

  const handleOpenDetail = async (issueId: string) => {
    try {
      const detail = await issueService.getIssueDetail(issueId);
      setSelectedIssue(detail);
      setIsDetailOpen(true);
    } catch (err) {
      console.error('Không thể tải chi tiết công việc', err);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !selectedIssue) return;

    try {
      setIsSubmittingComment(true);
      await issueService.addComment(selectedIssue.id, newComment.trim());
      toast.success('Đã gửi bình luận thảo luận thành công.');
      setNewComment('');
      // Reload issue detail to fetch new comments list
      const updatedDetail = await issueService.getIssueDetail(selectedIssue.id);
      setSelectedIssue(updatedDetail);
    } catch (err) {
      console.error('Không thể thêm bình luận', err);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const getIssueTypeIcon = (type: KanbanIssue['type']) => {
    switch (type) {
      case 'EPIC':
        return <Badge className="bg-purple-100 text-purple-800 border-none shadow-none font-bold text-xxxxs py-0 px-1 dark:bg-purple-950/30 dark:text-purple-400">EPIC</Badge>;
      case 'STORY':
        return <Badge className="bg-sky-100 text-sky-800 border-none shadow-none font-bold text-xxxxs py-0 px-1 dark:bg-sky-950/30 dark:text-sky-400">STORY</Badge>;
      case 'TASK':
        return <Badge className="bg-emerald-100 text-emerald-800 border-none shadow-none font-bold text-xxxxs py-0 px-1 dark:bg-emerald-950/30 dark:text-emerald-400">TASK</Badge>;
      case 'BUG':
        return <Badge className="bg-rose-100 text-rose-800 border-none shadow-none font-bold text-xxxxs py-0 px-1 dark:bg-rose-950/30 dark:text-rose-400">BUG</Badge>;
    }
  };

  const getPriorityBadge = (prio: KanbanIssue['priority']) => {
    switch (prio) {
      case 'CRITICAL':
        return <span className="text-xxxxs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider flex items-center gap-0.5"><AlertCircle className="h-3 w-3" /> Nguy cấp</span>;
      case 'HIGH':
        return <span className="text-xxxxs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-0.5"><TrendingUp className="h-3 w-3" /> Cao</span>;
      case 'MEDIUM':
        return <span className="text-xxxxs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-0.5"><FileText className="h-3 w-3" /> Trung bình</span>;
      case 'LOW':
      default:
        return <span className="text-xxxxs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wider flex items-center gap-0.5"><User className="h-3 w-3" /> Thấp</span>;
    }
  };

  const getStatusColumnTitle = (col: KanbanIssue['status']) => {
    switch (col) {
      case 'TODO': return 'Cần thực hiện';
      case 'IN_PROGRESS': return 'Đang triển khai';
      case 'IN_REVIEW': return 'Đang kiểm thử';
      case 'DONE': return 'Hoàn thành';
    }
  };

  const renderColumn = (colStatus: KanbanIssue['status'], bgColor: string) => {
    const colIssues = issues.filter((iss) => iss.status === colStatus);
    const getNextStatuses = (current: KanbanIssue['status']): KanbanIssue['status'][] => {
      if (current === 'TODO') return ['IN_PROGRESS'];
      if (current === 'IN_PROGRESS') return ['IN_REVIEW'];
      if (current === 'IN_REVIEW') return ['TODO', 'DONE'];
      return ['IN_PROGRESS'];
    };

    return (
      <div 
        className={`flex flex-col h-[650px] w-full rounded-2xl bg-zinc-100/50 p-4 dark:bg-zinc-900/30 dark:border dark:border-zinc-800/40 transition-all duration-200 ${
          dragOverColumn === colStatus 
            ? 'border-2 border-dashed border-sky-500/80 bg-sky-50/10 dark:bg-sky-950/10 scale-[1.01]' 
            : ''
        }`}
        onDragOver={(e) => e.preventDefault()}
        onDragEnter={() => setDragOverColumn(colStatus)}
        onDragLeave={() => setDragOverColumn(null)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOverColumn(null);
          const issueId = e.dataTransfer.getData('text/plain');
          if (issueId) {
            moveStatus(issueId, colStatus);
          }
        }}
      >
        {/* Column Title */}
        <div className="flex items-center justify-between mb-4 px-2">
          <div className="flex items-center gap-2">
            <div className={`h-2.5 w-2.5 rounded-full ${bgColor}`} />
            <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
              {getStatusColumnTitle(colStatus)}
            </h4>
          </div>
          <Badge className="bg-zinc-200 hover:bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 font-bold border-none text-xxxxs py-0 px-1.5">
            {colIssues.length}
          </Badge>
        </div>

        {/* Column Cards */}
        <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
          {colIssues.map((issue) => (
            <Card
              key={issue.id}
              className={`border border-zinc-200/80 bg-white hover:shadow-md transition-all duration-300 dark:border-zinc-800/60 dark:bg-zinc-950 cursor-pointer ${
                draggedIssueId === issue.id ? 'opacity-40 border-dashed border-zinc-300' : ''
              }`}
              onClick={() => handleOpenDetail(issue.id)}
              draggable={true}
              onDragStart={(e) => {
                setDraggedIssueId(issue.id);
                e.dataTransfer.setData('text/plain', issue.id);
              }}
              onDragEnd={() => setDraggedIssueId(null)}
            >
              <CardContent className="p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    {getIssueTypeIcon(issue.type)}
                    <span className="font-mono text-xxxxs font-bold text-zinc-400 dark:text-zinc-500">{issue.key}</span>
                  </div>
                  {getPriorityBadge(issue.priority)}
                </div>

                <p className="text-xs font-semibold leading-relaxed text-zinc-900 dark:text-zinc-100">
                  {issue.title}
                </p>

                <div className="flex items-center justify-between border-t border-zinc-50 pt-3 dark:border-zinc-900/50">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-5.5 w-5.5 border border-zinc-100 dark:border-zinc-800">
                      <AvatarImage src={issue.assignee.avatar} />
                      <AvatarFallback className="text-xxxxs bg-zinc-100 font-bold dark:bg-zinc-900">
                        {issue.assignee.name.split(' ').pop()?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xxxxs text-zinc-400 dark:text-zinc-500 font-medium truncate max-w-20">
                      {issue.assignee.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {issue.points && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-100 font-mono text-xxxxs font-bold text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
                        {issue.points}
                      </span>
                    )}

                    {/* Move Status Controls */}
                    <div className="flex gap-1">
                      {getNextStatuses(issue.status).map((nxt) => (
                        <Button
                          key={nxt}
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveStatus(issue.id, nxt);
                          }}
                          className="h-5 w-5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-900"
                          title={`Chuyển sang ${getStatusColumnTitle(nxt)}`}
                        >
                          {nxt === 'TODO' ? (
                            <RotateCcw className="h-3 w-3 text-amber-500" />
                          ) : (
                            <ArrowRight className="h-3 w-3 text-emerald-500" />
                          )}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {colIssues.length === 0 && (
            <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-zinc-200 p-4 text-center dark:border-zinc-800">
              <span className="text-xxs text-zinc-400 dark:text-zinc-500">Trống</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Bảng Kanban Sprint</h2>
            <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/50 font-bold text-xxxxs">
              Sprint Active
            </Badge>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Dự án: <span className="font-semibold text-zinc-800 dark:text-zinc-200">{resolvedParams.projectId}</span> | Sprint: {sprint.name}
          </p>
        </div>

        <div className="flex gap-2">
          <Link href={`/projects/${resolvedParams.projectId}/backlog`}>
            <Button variant="outline" className="rounded-xl border-zinc-200 text-xs dark:border-zinc-800 dark:bg-zinc-950">
              Backlog
            </Button>
          </Link>
          <Button variant="outline" className="rounded-xl border-zinc-200 text-xs dark:border-zinc-800 dark:bg-zinc-950">
            Biểu đồ Burndown
          </Button>
          
          <Dialog open={isCreateIssueOpen} onOpenChange={setIsCreateIssueOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-xs font-semibold gap-1.5 py-4 px-4">
                <Plus className="h-4 w-4" /> Tạo Issue mới
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl rounded-2xl dark:border-zinc-800 dark:bg-zinc-950 p-0 gap-0">
              <form onSubmit={handleCreateIssue}>
                <div className="p-6 pb-4 border-b border-zinc-100 dark:border-zinc-900/60">
                  <DialogHeader>
                    <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50 font-sans">Khởi tạo Issue mới</DialogTitle>
                    <DialogDescription className="text-xxs text-zinc-400">
                      Điền các thông tin để khởi tạo một đầu việc mới. Mã số công việc (Issue Key) sẽ được tự động đánh số tăng dần theo dạng mã dự án.
                    </DialogDescription>
                  </DialogHeader>
                </div>

                <div className="p-6 space-y-4">
                  {/* Grid 1: Title */}
                  <div className="space-y-1.5">
                    <Label htmlFor="issue-title" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Tiêu đề công việc</Label>
                    <Input
                      id="issue-title"
                      placeholder="Ví dụ: Thiết kế giao diện Dashboard"
                      value={issueTitle}
                      onChange={(e) => setIssueTitle(e.target.value)}
                      disabled={isSubmittingIssue}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs"
                    />
                  </div>

                  {/* Grid 2: Type & Priority */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
                    <div className="space-y-1.5">
                      <Label htmlFor="issue-type" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Loại công việc</Label>
                      <Select value={issueType} onValueChange={(val) => setIssueType(val as typeof issueType)} disabled={isSubmittingIssue}>
                        <SelectTrigger id="issue-type" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 text-xs w-[var(--radix-select-trigger-width)]">
                          <SelectItem value="STORY">User Story (Tính năng mới)</SelectItem>
                          <SelectItem value="TASK">Technical Task (Công việc kỹ thuật)</SelectItem>
                          <SelectItem value="BUG">System Bug (Lỗi hệ thống)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="issue-priority" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Độ ưu tiên</Label>
                      <Select value={issuePriority} onValueChange={(val) => setIssuePriority(val as typeof issuePriority)} disabled={isSubmittingIssue}>
                        <SelectTrigger id="issue-priority" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 text-xs w-[var(--radix-select-trigger-width)]">
                          <SelectItem value="LOW">Thấp (Low)</SelectItem>
                          <SelectItem value="MEDIUM">Trung bình (Medium)</SelectItem>
                          <SelectItem value="HIGH">Cao (High)</SelectItem>
                          <SelectItem value="CRITICAL">Khẩn cấp (Critical)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Grid 3: Assignee & Story Points */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
                    <div className="space-y-1.5">
                      <Label htmlFor="issue-assignee" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Người thực hiện</Label>
                      <Select value={issueAssigneeId} onValueChange={setIssueAssigneeId} disabled={isSubmittingIssue}>
                        <SelectTrigger id="issue-assignee" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                          <SelectValue placeholder="Chọn người thực hiện..." />
                        </SelectTrigger>
                        <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 text-xs w-[var(--radix-select-trigger-width)]">
                          <SelectItem value="unassigned">Chưa phân công</SelectItem>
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

                  {/* Textarea: Description */}
                  <div className="space-y-1.5 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
                    <Label htmlFor="issue-desc" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Mô tả công việc</Label>
                    <Textarea
                      id="issue-desc"
                      placeholder="Mô tả các yêu cầu kỹ thuật hoặc tiêu chí nghiệm thu (Acceptance Criteria)..."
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
                    onClick={() => setIsCreateIssueOpen(false)}
                    disabled={isSubmittingIssue}
                    className="rounded-xl px-4 text-xs font-semibold"
                  >
                    Hủy bỏ
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmittingIssue}
                    className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold px-6 text-xs"
                  >
                    {isSubmittingIssue ? 'Đang tạo...' : 'Tạo Issue mới'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Sprint Info */}
      <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
        <CardContent className="p-5 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
          <div className="space-y-1.5 max-w-2xl">
            <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              🎯 Mục tiêu Sprint:
            </h4>
            <p className="text-xxs text-zinc-500 dark:text-zinc-400 leading-normal">{sprint.goal}</p>
          </div>
          <div className="text-right shrink-0 flex items-center gap-4">
            <div>
              <p className="text-xxs text-zinc-400 dark:text-zinc-500">Chu kỳ thời gian:</p>
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                {sprint.startDate} đến {sprint.endDate}
              </p>
            </div>
            {project?.methodology === 'SCRUM' && project?.id && (
              <SprintActions projectId={project.id} sprints={allSprints} onChanged={loadBoardData} />
            )}
            <Button
              type="button"
              variant="outline"
              onClick={handleOpenBurndown}
              className="rounded-xl text-xs font-semibold gap-1.5 shrink-0"
            >
              <LineChartIcon className="h-3.5 w-3.5 text-indigo-500" />
              Biểu đồ Burndown
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Burndown Chart Dialog */}
      <Dialog open={isBurndownOpen} onOpenChange={setIsBurndownOpen}>
        <DialogContent className="sm:max-w-3xl rounded-2xl dark:border-zinc-800 dark:bg-zinc-950">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <LineChartIcon className="h-5 w-5 text-indigo-500" />
              Biểu đồ Burndown {burndown ? `— ${burndown.sprintName}` : ''}
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              So sánh tiến độ Story Point còn lại thực tế với đường lý tưởng. Tổng điểm Sprint: {burndown?.totalPoints ?? 0}.
            </DialogDescription>
          </DialogHeader>
          <div className="h-80 w-full">
            {isLoadingBurndown ? (
              <div className="h-full flex items-center justify-center text-xs text-zinc-400">Đang tải dữ liệu...</div>
            ) : burndown && burndown.points.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={burndown.points} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" opacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#a1a1aa" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#a1a1aa" allowDecimals={false} />
                  <RechartsTooltip
                    contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: 12, fontSize: 12 }}
                    labelStyle={{ color: '#e4e4e7' }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="ideal" name="Lý tưởng" stroke="#a1a1aa" strokeDasharray="5 5" dot={false} />
                  <Line type="monotone" dataKey="actual" name="Thực tế" stroke="#6366f1" strokeWidth={2} connectNulls dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-zinc-400">Chưa có dữ liệu Story Point cho Sprint này.</div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Kanban Board Grid */}
      <div className="grid gap-5 md:grid-cols-4 items-start">
        {renderColumn('TODO', 'bg-zinc-400')}
        {renderColumn('IN_PROGRESS', 'bg-sky-500')}
        {renderColumn('IN_REVIEW', 'bg-amber-500')}
        {renderColumn('DONE', 'bg-emerald-500')}
      </div>

      {/* Detail Issue & Discussion Dialog */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="sm:max-w-4xl rounded-2xl dark:border-zinc-800 dark:bg-zinc-950 p-0 gap-0 overflow-hidden">
          {selectedIssue && (
            <div className="flex flex-col md:flex-row h-[600px]">
              {/* Left Side: Detail & Discussion */}
              <div className="flex-1 p-6 overflow-y-auto border-r border-zinc-100 dark:border-zinc-900/60 space-y-5">
                <div className="flex items-center gap-2">
                  {getIssueTypeIcon(selectedIssue.issueType)}
                  <span className="font-mono text-xs font-bold text-zinc-400 dark:text-zinc-500">
                    {selectedIssue.issueKey}
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 leading-snug">
                    {selectedIssue.title}
                  </h3>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Mô tả công việc
                  </h4>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400 bg-zinc-50/80 dark:bg-zinc-900/40 p-4 rounded-xl border border-zinc-100 dark:border-zinc-900/60 leading-relaxed whitespace-pre-wrap">
                    {selectedIssue.description || 'Không có mô tả chi tiết.'}
                  </div>
                </div>

                {/* Comments Section */}
                <div className="space-y-4 pt-4 border-t border-zinc-100 dark:border-zinc-900/60">
                  <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Thảo luận ({selectedIssue.comments?.length || 0})
                  </h4>

                  <div className="space-y-3.5 max-h-[220px] overflow-y-auto pr-1">
                    {selectedIssue.comments && selectedIssue.comments.length > 0 ? (
                      selectedIssue.comments.map((comment) => (
                        <div key={comment.id} className="flex gap-2.5 items-start text-xs">
                          <Avatar className="h-6 w-6 shrink-0 border border-zinc-100 dark:border-zinc-800">
                            <AvatarImage src={comment.senderAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'} />
                            <AvatarFallback className="text-[10px] bg-zinc-100 font-bold dark:bg-zinc-900">
                              {comment.senderName.split(' ').pop()?.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 bg-zinc-50 dark:bg-zinc-900/60 p-3 rounded-xl border border-zinc-100 dark:border-zinc-900/60">
                            <div className="flex justify-between items-center mb-1">
                              <span className="font-semibold text-zinc-800 dark:text-zinc-200 text-xxs">
                                {comment.senderName}
                              </span>
                              <span className="text-[10px] text-zinc-400 font-normal">
                                {new Date(comment.createdAt).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}
                              </span>
                            </div>
                            <p className="text-zinc-600 dark:text-zinc-400 text-xxs leading-relaxed whitespace-pre-wrap">
                              {comment.content}
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xxs text-zinc-400 dark:text-zinc-500 italic">Chưa có bình luận nào.</p>
                    )}
                  </div>

                  {/* Add comment Form */}
                  <form onSubmit={handleCommentSubmit} className="flex gap-2 pt-2">
                    <Input
                      placeholder="Viết bình luận thảo luận..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      disabled={isSubmittingComment}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs flex-1"
                    />
                    <Button
                      type="submit"
                      disabled={isSubmittingComment || !newComment.trim()}
                      className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-xs px-4 font-semibold"
                    >
                      {isSubmittingComment ? 'Gửi...' : 'Gửi'}
                    </Button>
                  </form>
                </div>
              </div>

              {/* Right Side: Attributes */}
              <div className="w-full md:w-[280px] bg-zinc-50/50 dark:bg-zinc-950/20 p-6 overflow-y-auto space-y-5 text-xs">
                <div className="space-y-4">
                  {/* Status */}
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Trạng thái</Label>
                    <Select
                      value={selectedIssue.status}
                      onValueChange={async (val) => {
                        await moveStatus(selectedIssue.id, val as KanbanIssue['status']);
                        const updatedDetail = await issueService.getIssueDetail(selectedIssue.id);
                        setSelectedIssue(updatedDetail);
                      }}
                    >
                      <SelectTrigger className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 text-xs w-[var(--radix-select-trigger-width)]">
                        <SelectItem value="TODO">Cần thực hiện</SelectItem>
                        <SelectItem value="IN_PROGRESS">Đang triển khai</SelectItem>
                        <SelectItem value="IN_REVIEW">Đang kiểm thử</SelectItem>
                        <SelectItem value="DONE">Hoàn thành</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Priority */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Độ ưu tiên</span>
                    <div className="flex items-center gap-1.5 py-1">
                      {getPriorityBadge(selectedIssue.priority)}
                    </div>
                  </div>

                  {/* Story Points */}
                  {selectedIssue.storyPoints !== undefined && selectedIssue.storyPoints !== null && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Story Points</span>
                      <span className="inline-flex h-6 px-2.5 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-900 font-mono text-xs font-bold text-zinc-700 dark:text-zinc-300">
                        {selectedIssue.storyPoints} Points
                      </span>
                    </div>
                  )}

                  {/* Assignee */}
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Người thực hiện</Label>
                    <div className="flex items-center gap-2 bg-white dark:bg-zinc-950 p-2.5 rounded-xl border border-zinc-100 dark:border-zinc-900/60">
                      <Avatar className="h-6.5 w-6.5 border border-zinc-100 dark:border-zinc-800">
                        <AvatarImage src={selectedIssue.assigneeAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'} />
                        <AvatarFallback className="text-xxxxs font-bold">
                          {selectedIssue.assigneeName ? selectedIssue.assigneeName.split(' ').pop()?.charAt(0) : '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="truncate">
                        <p className="font-semibold text-zinc-800 dark:text-zinc-200 text-xxs truncate">
                          {selectedIssue.assigneeName || 'Chưa phân công'}
                        </p>
                        <p className="text-[9px] text-zinc-400 truncate">
                          {selectedIssue.assigneeEmail || '-'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Reporter */}
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Người báo cáo</Label>
                    <div className="flex items-center gap-2 bg-white dark:bg-zinc-950 p-2.5 rounded-xl border border-zinc-100 dark:border-zinc-900/60">
                      <Avatar className="h-6.5 w-6.5 border border-zinc-100 dark:border-zinc-800">
                        <AvatarFallback className="text-xxxxs font-bold">
                          {selectedIssue.reporterName ? selectedIssue.reporterName.split(' ').pop()?.charAt(0) : '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="truncate">
                        <p className="font-semibold text-zinc-800 dark:text-zinc-200 text-xxs truncate">
                          {selectedIssue.reporterName || 'Hệ thống'}
                        </p>
                        <p className="text-[9px] text-zinc-400 truncate">
                          {selectedIssue.reporterEmail || '-'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <IssueRelationsPanel key={`rel-${selectedIssue.id}`} issue={selectedIssue} candidates={issues} />

                  <IssueLinksPanel key={`links-${selectedIssue.id}`} issueId={selectedIssue.id} />

                  {/* Time tracking */}
                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
                    <IssueWorklogPanel
                      key={selectedIssue.id}
                      issueId={selectedIssue.id}
                      estimatedHours={selectedIssue.estimatedHours}
                    />
                  </div>

                  {/* Dates */}
                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-900/60 space-y-2 text-[10px] text-zinc-400 font-semibold">
                    <div className="flex justify-between">
                      <span>Ngày tạo:</span>
                      <span className="text-zinc-600 dark:text-zinc-300">
                        {new Date(selectedIssue.createdAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Cập nhật:</span>
                      <span className="text-zinc-600 dark:text-zinc-300">
                        {new Date(selectedIssue.updatedAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-4">
                  <Button
                    onClick={() => setIsDetailOpen(false)}
                    variant="outline"
                    className="w-full rounded-xl text-xs font-semibold"
                  >
                    Đóng chi tiết
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
