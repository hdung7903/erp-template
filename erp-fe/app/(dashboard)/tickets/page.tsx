'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Ticket as TicketIcon, Plus, Search, Clock, CheckCircle2, Sparkles } from 'lucide-react';
import { CustomPagination } from '@/components/ui/custom-pagination';
import { ticketService } from '@/services/ticket';
import type { Ticket } from '@/features/tickets/types';
import { categoryMeta, priorityMeta, statusMeta } from '@/features/tickets/meta';
import { mapDtoToTicket } from '@/features/tickets/mapper';
import { CreateTicketDialog } from '@/features/tickets/create-ticket-dialog';
import { TicketDetailDialog } from '@/features/tickets/ticket-detail-dialog';
import { useI18n } from '@/lib/i18n';

// ==========================================
// INTERFACES DEFINITIONS
// ==========================================
export default function TicketsPage() {
  const { t: tl } = useI18n();
  const { currentRole } = useAuth();
  const isAdmin = currentRole === 'ADMIN';

  // 1. STATE DEFINITIONS
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');

  // Pagination for List View
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  // Dialog Modals States
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);

  const queryClient = useQueryClient();
  const { data: ticketsPage } = useQuery({
    queryKey: queryKeys.tickets.list(categoryFilter, currentPage - 1, pageSize),
    queryFn: () =>
      ticketService.getTickets(undefined, categoryFilter === 'ALL' ? undefined : categoryFilter, currentPage - 1, pageSize),
    placeholderData: (prev) => prev,
    refetchOnMount: 'always',
  });
  const tickets: Ticket[] = React.useMemo(() => (ticketsPage?.content ?? []).map(mapDtoToTicket), [ticketsPage]);
  const totalTicketsCount = ticketsPage?.totalElements ?? 0;
  const loadTickets = React.useCallback(
    () => queryClient.invalidateQueries({ queryKey: queryKeys.tickets.all }),
    [queryClient],
  );

  const filteredTickets = tickets;
  const paginatedTickets = tickets;
  const openTicketDetails = async (ticket: Ticket) => {
    try {
      const detailed = await queryClient.fetchQuery({
        queryKey: queryKeys.tickets.detail(ticket.id),
        queryFn: () => ticketService.getTicketDetail(ticket.id),
        staleTime: 0,
      });
      setSelectedTicket(mapDtoToTicket(detailed));
      setIsDetailOpen(true);
    } catch (err) {
      console.error(err);
    }
  };

  const getTicketStats = () => {
    const active = tickets.filter(t => t.status === 'NEW' || t.status === 'IN_PROGRESS').length;
    const resolved = tickets.filter(t => t.status === 'RESOLVED').length;
    const total = totalTicketsCount;
    return { active, resolved, total };
  };

  const stats = getTicketStats();

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400">
              <Sparkles className="h-5 w-5" />
            </span>
            <h2 className="text-2xl font-black tracking-tight text-white">{tl('tickets.requestsTasksSystemEnterprise')}</h2>
          </div>
          <p className="text-xs text-zinc-400 max-w-xl">
            {isAdmin 
              ? tl('tickets.systemAdministrationApproveHr')
              : tl('tickets.submitAndTrackTechnical')}
          </p>
        </div>
        <Button 
          onClick={() => setIsCreateOpen(true)}
          className="rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 transition-all font-bold gap-1.5 py-3.5 px-5 text-xs shrink-0 self-start sm:self-auto shadow-lg shadow-white/5"
        >
          <Plus className="h-4 w-4" /> {tl('tickets.createNewRequestTicket')}
        </Button>
      </div>

      {/* Stats row - Highly refined Premium Glassmorphism Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {/* Card 1 */}
        <Card className="relative overflow-hidden bg-gradient-to-br from-zinc-900/60 to-zinc-950/80 border-zinc-800/80 hover:border-zinc-700/80 shadow-md transition-all duration-300 group rounded-2xl">
          <div className="absolute -right-10 -bottom-10 h-32 w-32 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/15 transition-all duration-300" />
          <CardContent className="p-6 flex items-center justify-between">
            <div className="space-y-2">
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">{tl('tickets.totalRequests')}</p>
              <p className="text-3xl font-extrabold text-white font-mono leading-none tracking-tight">{stats.total}</p>
            </div>
            <div className="p-3 bg-zinc-900/80 border border-zinc-800 text-zinc-400 rounded-xl shadow-inner group-hover:scale-105 transition-all duration-300">
              <TicketIcon className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {/* Card 2 */}
        <Card className="relative overflow-hidden bg-gradient-to-br from-zinc-900/60 to-zinc-950/80 border-zinc-800/80 hover:border-zinc-700/80 shadow-md transition-all duration-300 group rounded-2xl">
          <div className="absolute -right-10 -bottom-10 h-32 w-32 bg-amber-500/10 rounded-full blur-2xl group-hover:bg-amber-500/15 transition-all duration-300" />
          <CardContent className="p-6 flex items-center justify-between">
            <div className="space-y-2">
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">{tl('tickets.pendingInProgress')}</p>
              <p className="text-3xl font-extrabold text-amber-400 font-mono leading-none tracking-tight">{stats.active}</p>
            </div>
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl shadow-inner group-hover:scale-105 transition-all duration-300">
              <Clock className="h-5 w-5 animate-pulse" />
            </div>
          </CardContent>
        </Card>

        {/* Card 3 */}
        <Card className="relative overflow-hidden bg-gradient-to-br from-zinc-900/60 to-zinc-950/80 border-zinc-800/80 hover:border-zinc-700/80 shadow-md transition-all duration-300 group rounded-2xl">
          <div className="absolute -right-10 -bottom-10 h-32 w-32 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/15 transition-all duration-300" />
          <CardContent className="p-6 flex items-center justify-between">
            <div className="space-y-2">
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">{tl('tickets.fullyResolved')}</p>
              <p className="text-3xl font-extrabold text-emerald-400 font-mono leading-none tracking-tight">{stats.resolved}</p>
            </div>
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl shadow-inner group-hover:scale-105 transition-all duration-300">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Toolbar / Filters - Sleek dark glass panel */}
      <div className="flex flex-col sm:flex-row items-center gap-4 bg-zinc-950/40 backdrop-blur-md border border-zinc-900 p-4 rounded-2xl shadow-lg">
        {/* Search bar */}
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-3.5 h-3.5 w-3.5 text-zinc-500" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tl('tickets.searchByKeyTitle')}
            className="pl-10 rounded-xl border-zinc-900 dark:bg-zinc-950 text-xs w-full focus-visible:ring-1 focus-visible:ring-indigo-500"
          />
        </div>
        {/* Priority filter */}
        <div className="w-full sm:w-44 shrink-0">
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="rounded-xl border-zinc-900 dark:bg-zinc-950 text-xs w-full">
              <SelectValue placeholder={tl('common.priority')} />
            </SelectTrigger>
            <SelectContent className="dark:bg-zinc-950 dark:border-zinc-900 text-xs">
              <SelectItem value="ALL">{tl('tickets.priorityAll')}</SelectItem>
              <SelectItem value="LOW">{tl('tickets.priorityLow')}</SelectItem>
              <SelectItem value="MEDIUM">{tl('tickets.priorityMedium')}</SelectItem>
              <SelectItem value="HIGH">{tl('tickets.priorityHigh')}</SelectItem>
              <SelectItem value="URGENT">{tl('tickets.priorityCritical')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {/* Category filter */}
        <div className="w-full sm:w-44 shrink-0">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="rounded-xl border-zinc-900 dark:bg-zinc-950 text-xs w-full">
              <SelectValue placeholder={tl('tickets.requestCategory')} />
            </SelectTrigger>
            <SelectContent className="dark:bg-zinc-950 dark:border-zinc-900 text-xs">
              <SelectItem value="ALL">{tl('tickets.categoryAll')}</SelectItem>
              <SelectItem value="HARDWARE">{tl('tickets.hardware')}</SelectItem>
              <SelectItem value="SOFTWARE">{tl('tickets.software')}</SelectItem>
              <SelectItem value="ACCESS_REQUEST">{tl('tickets.accessRights')}</SelectItem>
              <SelectItem value="ACCOUNT_REQUEST">{tl('tickets.accountsPermissions')}</SelectItem>
              <SelectItem value="EQUIPMENT">{tl('tickets.officeEquipment')}</SelectItem>
              <SelectItem value="CLIENT_REQUEST">{tl('tickets.serviceDeskCustomer')}</SelectItem>
              <SelectItem value="OTHER">{tl('tickets.other')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* ==========================================
          VIEW MODE: TABLE LIST ONLY
         ========================================== */}
      <Card className="dark:border-zinc-900 dark:bg-zinc-950/40 shadow-xl rounded-2xl overflow-hidden">
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full min-w-[800px] text-xs border-collapse text-left">
            <thead>
              <tr className="border-b border-zinc-900 font-bold text-zinc-400 bg-zinc-900/10">
                <th className="py-4 px-6 w-24">{tl('common.key')}</th>
                <th className="py-4 px-4">{tl('tickets.requestCategory2')}</th>
                <th className="py-4 px-4">{tl('tickets.createdBy')}</th>
                <th className="py-4 px-4">{tl('common.priority')}</th>
                <th className="py-4 px-4">{tl('common.status')}</th>
                <th className="py-4 px-4">{tl('tickets.assignee')}</th>
                <th className="py-4 px-4">{tl('tickets.submittedAt')}</th>
                <th className="py-4 px-4 text-right">{tl('tickets.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900/60">
              {paginatedTickets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-zinc-500">
                    {tl('tickets.noSupportRequestsMatch')}
                  </td>
                </tr>
              ) : (
                paginatedTickets.map((ticket) => {
                  const cat = categoryMeta[ticket.category];
                  const prio = priorityMeta[ticket.priority];
                  const stat = statusMeta[ticket.status];
                  return (
                    <tr key={ticket.id} className="hover:bg-zinc-900/20 transition-colors group">
                      <td className="py-4 px-6 font-mono font-semibold text-zinc-500">{ticket.id}</td>
                      <td className="py-4 px-4 max-w-[280px]">
                        <div className="font-bold text-zinc-200 truncate group-hover:text-white transition-colors">{ticket.title}</div>
                        <Badge className={`border text-[8px] px-1.5 py-0 rounded mt-1 font-bold ${cat.color}`}>
                          {cat.label}
                        </Badge>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          {/* eslint-disable-next-line @next/next/no-img-element -- user-supplied avatar/attachment URLs */}
                          <img 
                            src={ticket.creatorAvatar} 
                            alt={ticket.creatorName} 
                            className="h-6 w-6 rounded-full object-cover border border-zinc-800"
                          />
                          <div>
                            <div className="font-bold text-zinc-300">{ticket.creatorName}</div>
                            <div className="text-[9px] text-zinc-500 font-mono leading-none mt-0.5">{ticket.creatorRole}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <Badge className={`border text-[9px] px-2 py-0.5 rounded-md font-bold ${prio.color}`}>
                          {prio.label}
                        </Badge>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold py-0.5 px-2 rounded-full border ${stat.color}`}>
                          {stat.icon}
                          {stat.label}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        {ticket.assigneeName ? (
                          <div className="flex items-center gap-1.5">
                            {/* eslint-disable-next-line @next/next/no-img-element -- user-supplied avatar/attachment URLs */}
                            <img 
                              src={ticket.assigneeAvatar} 
                              alt={ticket.assigneeName} 
                              className="h-5 w-5 rounded-full object-cover border border-zinc-850"
                            />
                            <span className="font-bold text-zinc-300 text-xxs">{ticket.assigneeName}</span>
                          </div>
                        ) : (
                          <span className="text-xxs text-zinc-500 font-medium">{tl('common.unassigned')}</span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-zinc-500 font-mono text-[10px]">
                        {new Date(ticket.createdAt).toLocaleDateString('vi-VN')} {new Date(ticket.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <Button
                          variant="ghost"
                          onClick={() => openTicketDetails(ticket)}
                          className="h-7.5 rounded-lg hover:bg-zinc-900 text-indigo-400 hover:text-indigo-300 font-bold px-3 text-xxs transition-all"
                        >
                          {tl('tickets.viewDetails')}
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </CardContent>
        {filteredTickets.length > 0 && (
          <div className="p-4 border-t border-zinc-900">
            <CustomPagination
              totalItems={filteredTickets.length}
              currentPage={currentPage}
              itemsPerPage={pageSize}
              onPageChange={setCurrentPage}
              onItemsPerPageChange={(val: number) => {
                setPageSize(val);
                setCurrentPage(1);
              }}
              itemName={tl('tickets.requests')}
            />
          </div>
        )}
      </Card>

      {/* ==========================================
          MODAL: CREATE NEW SUPPORT TICKET
         ========================================== */}
      <CreateTicketDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} onCreated={loadTickets} />

      {/* ==========================================
          MODAL: TICKET DETAILS & COMMENTS & TIMELINE
         ========================================== */}
      <TicketDetailDialog
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        selectedTicket={selectedTicket}
        onTicketChange={setSelectedTicket}
        onChanged={loadTickets}
      />
    </div>
  );
}
