'use client';

import React, { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  ArrowRight,
  TrendingUp,
  AlertCircle,
  FileText,
  User,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';

interface KanbanIssue {
  id: string;
  key: string;
  title: string;
  type: 'EPIC' | 'STORY' | 'TASK' | 'BUG';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
  points: number;
  assignee: {
    name: string;
    avatar: string;
  };
}

export default function KanbanBoardPage({ params }: { params: Promise<{ projectId: string }> }) {
  const resolvedParams = React.use(params);
  const { user } = useAuth();
  
  // State for sprint details
  const [sprint] = useState({
    name: 'Sprint 6 (Hiện tại)',
    goal: 'Tích hợp mô-đun Real-time Chat và phân quyền vai trò người dùng nâng cao.',
    startDate: '2026-05-20',
    endDate: '2026-06-03',
    status: 'ACTIVE',
  });

  // State for Kanban Board columns
  const [issues, setIssues] = useState<KanbanIssue[]>([
    {
      id: '1',
      key: 'ERP-101',
      title: 'Thiết kế cơ sở dữ liệu cho Chat nhóm và Direct Messages',
      type: 'TASK',
      priority: 'HIGH',
      status: 'DONE',
      points: 5,
      assignee: {
        name: 'Phạm Văn Minh',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
      },
    },
    {
      id: '2',
      key: 'ERP-102',
      title: 'Tích hợp cơ chế Web Push API gửi thông báo khi có tin nhắn hoặc cuộc hẹn mới',
      type: 'STORY',
      priority: 'CRITICAL',
      status: 'IN_REVIEW',
      points: 8,
      assignee: {
        name: 'Lê Hoàng Nam',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80',
      },
    },
    {
      id: '3',
      key: 'ERP-103',
      title: 'Lỗi không hiển thị chấm công IP đối với kết nối Wifi phụ của công ty',
      type: 'BUG',
      priority: 'MEDIUM',
      status: 'IN_PROGRESS',
      points: 3,
      assignee: {
        name: 'Phạm Văn Minh',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
      },
    },
    {
      id: '4',
      key: 'ERP-104',
      title: 'Tối ưu hiệu suất hiển thị của bảng lịch biểu Calendar khi có hàng trăm cuộc họp trùng lặp',
      type: 'TASK',
      priority: 'LOW',
      status: 'TODO',
      points: 2,
      assignee: {
        name: 'Nguyễn Minh Hoàng',
        avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=100&auto=format&fit=crop&q=80',
      },
    },
    {
      id: '5',
      key: 'ERP-105',
      title: 'Lập trình Giao diện đính kèm File và Markdown trong khung chat',
      type: 'STORY',
      priority: 'HIGH',
      status: 'TODO',
      points: 5,
      assignee: {
        name: 'Trần Thị Bích',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
      },
    },
  ]);

  const moveStatus = (id: string, nextStatus: KanbanIssue['status']) => {
    setIssues((prev) =>
      prev.map((issue) => {
        if (issue.id === id) {
          toast.info(`Di chuyển ${issue.key} sang trạng thái ${nextStatus}`);
          return { ...issue, status: nextStatus };
        }
        return issue;
      })
    );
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
      case 'IN_REVIEW': return 'Đang đánh giá / Test';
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
      <div className="flex flex-col h-[650px] w-full rounded-2xl bg-zinc-100/50 p-4 dark:bg-zinc-900/30 dark:border dark:border-zinc-800/40">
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
              className="border border-zinc-200/80 bg-white hover:shadow-md transition-all duration-300 dark:border-zinc-800/60 dark:bg-zinc-950"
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
                          onClick={() => moveStatus(issue.id, nxt)}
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
          <Button variant="outline" className="rounded-xl border-zinc-200 text-xs dark:border-zinc-800 dark:bg-zinc-950">
            Biểu đồ Burndown
          </Button>
          <Button className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-xs font-semibold gap-1.5 py-4 px-4">
            <Plus className="h-4 w-4" /> Tạo Issue mới
          </Button>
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
          <div className="text-right shrink-0">
            <p className="text-xxs text-zinc-400 dark:text-zinc-500">Chu kỳ thời gian:</p>
            <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {sprint.startDate} đến {sprint.endDate}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Kanban Board Grid */}
      <div className="grid gap-5 md:grid-cols-4 items-start">
        {renderColumn('TODO', 'bg-zinc-400')}
        {renderColumn('IN_PROGRESS', 'bg-sky-500')}
        {renderColumn('IN_REVIEW', 'bg-amber-500')}
        {renderColumn('DONE', 'bg-emerald-500')}
      </div>
    </div>
  );
}
