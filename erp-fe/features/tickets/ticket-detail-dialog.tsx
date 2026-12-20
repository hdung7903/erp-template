'use client';

import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { MessageSquare, Send, UserCheck, Paperclip } from 'lucide-react';
import { toast } from 'sonner';
import { ticketService, type UpdateTicketStatusRequest } from '@/services/ticket';
import type { Ticket } from '@/features/tickets/types';
import { mapDtoToTicket } from '@/features/tickets/mapper';
import { categoryMeta, priorityMeta, statusMeta } from '@/features/tickets/meta';
import { ConvertTicketPanel } from '@/features/tickets/convert-ticket-panel';
import { useI18n } from '@/lib/i18n';
import { apiDownload } from '@/lib/api-client';

interface TicketDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedTicket: Ticket | null;
  onTicketChange: (ticket: Ticket) => void;
  /** Called after any mutation so the list can refresh. */
  onChanged: () => void;
}

export function TicketDetailDialog({ open, onOpenChange, selectedTicket, onTicketChange, onChanged }: TicketDetailDialogProps) {
  const { t } = useI18n();
  const { currentRole } = useAuth();
  const isAdmin = currentRole === 'ADMIN';

  const [commentContent, setCommentContent] = useState('');
  const queryClient = useQueryClient();
  const refreshTickets = () => queryClient.invalidateQueries({ queryKey: queryKeys.tickets.all });
  const addCommentMutation = useMutation({
    mutationFn: async ({ id, content }: { id: string; content: string }) => {
      await ticketService.addComment(id, content);
      // Reload ticket detail to fetch real comments & timeline
      return ticketService.getTicketDetail(id);
    },
    onSuccess: refreshTickets,
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, request }: { id: string; request: UpdateTicketStatusRequest }) =>
      ticketService.updateTicketStatus(id, request),
    onSuccess: refreshTickets,
  });
  const isSubmitting = addCommentMutation.isPending || statusMutation.isPending;

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentContent.trim() || !selectedTicket) return;

    try {
      const detailed = await addCommentMutation.mutateAsync({ id: selectedTicket.id, content: commentContent.trim() });
      setCommentContent('');
      onTicketChange(mapDtoToTicket(detailed));
      toast.success(t('tickets.replyPostedSuccessfully'));
      onChanged();
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateStatus = async (newStatus: Ticket['status']) => {
    if (!selectedTicket) return;

    try {
      const res = await statusMutation.mutateAsync({ id: selectedTicket.id, request: {
        status: newStatus,
        comment: t('tickets.changeStatusTo', { newStatus })
      } });
      
      onTicketChange(mapDtoToTicket(res));
      toast.success(t('tickets.ticketStatusUpdatedTo', { newStatus }));
      onChanged();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAssignIT = async (itUser: string) => {
    if (!selectedTicket) return;

    const itUserId = itUser === 'MINH' 
      ? '33333333-3333-3333-3333-333333333333' 
      : '44444444-4444-4444-4444-444444444444'; // Dummy or actual user id

    try {
      const res = await statusMutation.mutateAsync({ id: selectedTicket.id, request: {
        status: selectedTicket.status,
        assigneeId: itUserId,
        comment: t('tickets.assignedToTheTechnician')
      } });
      
      onTicketChange(mapDtoToTicket(res));
      toast.success(t('tickets.aTechnicianHasBeen'));
      onChanged();
    } catch (err) {
      console.error(err);
    }
  };

  const handleApproveAccountTicket = async (ticket: Ticket) => {
    if (!ticket) return;

    try {
      // Auto-Provisioning / Locking is executed dynamically at backend when status changes to RESOLVED!
      const res = await statusMutation.mutateAsync({ id: ticket.id, request: {
        status: 'RESOLVED',
        comment: ticket.accountAction === 'CREATE' 
          ? t('tickets.adminApprovedTheAccount')
          : t('tickets.adminApprovedTheAccount2')
      } });
      
      onTicketChange(mapDtoToTicket(res));
      toast.success(t('tickets.ticketApprovedAndAutomation'));
      onChanged();
    } catch (error) {
      console.error(error);
    }
  };

  return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-4xl dark:bg-zinc-950 dark:border-zinc-900 rounded-2xl p-6 overflow-hidden flex flex-col max-h-[85vh] shadow-2xl border-zinc-800">
          {selectedTicket && (
            <>
              <DialogHeader className="mb-4 shrink-0 border-b border-zinc-900 pb-4">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="text-[10px] font-mono bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded text-zinc-400 font-bold">{selectedTicket.id}</span>
                  <Badge className={`border text-[9px] px-2 py-0.5 rounded-md font-bold ${categoryMeta[selectedTicket.category].color}`}>
                    {categoryMeta[selectedTicket.category].label}
                  </Badge>
                  <Badge className={`border text-[9px] px-2 py-0.5 rounded-md font-bold ${priorityMeta[selectedTicket.priority].color}`}>
                    {priorityMeta[selectedTicket.priority].label}
                  </Badge>
                </div>
                <DialogTitle className="text-base font-extrabold text-white leading-tight">{selectedTicket.title}</DialogTitle>
                <DialogDescription className="text-xxs text-zinc-400 flex items-center gap-1.5 mt-1">
                  {t('tickets.submittedBy')} <strong className="text-zinc-200">{selectedTicket.creatorName}</strong> ({selectedTicket.creatorRole})
                  <span className="text-zinc-600">•</span>
                  {t('tickets.at')} <span className="font-mono text-zinc-300">{new Date(selectedTicket.createdAt).toLocaleString('vi-VN')}</span>
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 overflow-y-auto pr-1 py-1 flex-1 min-h-0">
                {/* Left col: Detail Description & Comment Stream */}
                <div className="lg:col-span-2 space-y-6 flex flex-col min-h-0">
                  {/* Detailed Description content */}
                  <div className="bg-zinc-900/30 border border-zinc-900 p-4 rounded-xl space-y-2 shrink-0">
                    <h5 className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">{t('tickets.issueRequestDetails')}</h5>
                    <p className="text-xs text-zinc-200 leading-relaxed whitespace-pre-line">
                      {selectedTicket.description}
                    </p>
                    {selectedTicket.fileUrl && (
                      <div className="mt-3 pt-3 border-t border-zinc-900/80 flex flex-col gap-2">
                        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                          <Paperclip className="h-3 w-3 text-indigo-400" /> {t('tickets.attachment')}
                        </span>
                        <div className="flex items-center gap-2 bg-zinc-950/40 p-2 rounded-lg border border-zinc-800/80 w-fit max-w-full">
                          {/* Files now require the bearer token, so fetch as a blob instead of a plain link */}
                          <button
                            type="button"
                            onClick={() => void apiDownload(selectedTicket.fileUrl!, selectedTicket.fileName || 'attachment').catch(() => undefined)}
                            className="text-xs text-indigo-400 hover:text-indigo-300 font-bold truncate hover:underline"
                          >
                            {selectedTicket.fileName || t('tickets.downloadAttachment')}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {selectedTicket.category === 'CLIENT_REQUEST' && (
                    <ConvertTicketPanel
                      ticket={selectedTicket}
                      onConverted={(updated) => {
                        onTicketChange({ ...selectedTicket, status: updated.status, issueId: updated.issueId, issueKey: updated.issueKey });
                        void onChanged();
                      }}
                    />
                  )}

                  {selectedTicket.category === 'ACCOUNT_REQUEST' && (
                    <div className="bg-gradient-to-br from-indigo-500/10 via-emerald-500/5 to-zinc-900/40 border border-indigo-500/20 p-5 rounded-2xl space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                      <div className="flex items-center gap-2 border-b border-zinc-900 pb-2.5">
                        <UserCheck className="h-4.5 w-4.5 text-indigo-400" />
                        <h5 className="text-xs font-bold text-zinc-200">{t('tickets.accountPermissionRequestDetails')}</h5>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xxs">
                        <div className="space-y-1">
                          <span className="text-zinc-500 block uppercase font-bold tracking-wider">{t('tickets.actionType')}</span>
                          <span className={`inline-flex font-bold px-2 py-0.5 rounded ${
                            selectedTicket.accountAction === 'CREATE' 
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' 
                              : 'bg-rose-500/15 text-rose-400 border border-rose-500/25'
                          }`}>
                            {selectedTicket.accountAction === 'CREATE' ? t('tickets.createNewAccount') : t('tickets.lockAccess')}
                          </span>
                        </div>
                        
                        {selectedTicket.accountAction === 'CREATE' ? (
                          <>
                            <div className="space-y-1">
                              <span className="text-zinc-500 block uppercase font-bold tracking-wider">{t('tickets.employeeFullName')}</span>
                              <strong className="text-zinc-100 text-xs font-black">{selectedTicket.targetFullName}</strong>
                            </div>
                            <div className="space-y-1">
                              <span className="text-zinc-500 block uppercase font-bold tracking-wider">{t('tickets.contactEmailToReceive')}</span>
                              <span className="font-mono text-zinc-300">{selectedTicket.targetEmail}</span>
                            </div>
                            <div className="space-y-1">
                              <span className="text-zinc-500 block uppercase font-bold tracking-wider">{t('tickets.jobTitleProfessionalRole')}</span>
                              <span className="text-zinc-300 font-bold">{selectedTicket.targetRole}</span>
                            </div>
                            <div className="space-y-1">
                              <span className="text-zinc-500 block uppercase font-bold tracking-wider">{t('tickets.erpSystemRole')}</span>
                              <span className="bg-indigo-500/15 text-indigo-400 border border-indigo-500/25 px-1.5 py-0.5 rounded font-mono font-bold">
                                {selectedTicket.targetSystemRole}
                              </span>
                            </div>
                            <div className="space-y-1">
                              <span className="text-zinc-500 block uppercase font-bold tracking-wider">{t('tickets.professionalLevel')}</span>
                              <span className="bg-zinc-900 border border-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded font-bold">
                                {selectedTicket.targetLevel}
                              </span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="space-y-1">
                              <span className="text-zinc-500 block uppercase font-bold tracking-wider">{t('tickets.employeeToLock')}</span>
                              <strong className="text-zinc-100 text-xs font-black">{selectedTicket.targetFullName}</strong>
                            </div>
                            <div className="space-y-1">
                              <span className="text-zinc-500 block uppercase font-bold tracking-wider">{t('tickets.employeeId')}</span>
                              <span className="font-mono text-zinc-300 font-bold bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded">
                                {selectedTicket.targetUserId}
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Comment Stream */}
                  <div className="flex-1 flex flex-col space-y-3 min-h-0">
                    <h5 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 shrink-0">
                      <MessageSquare className="h-3.5 w-3.5" /> {t('tickets.discussionCount', { n: selectedTicket.comments.length })}
                    </h5>

                    {/* Messages scroll list */}
                    <div className="flex-1 border border-zinc-900 rounded-xl p-4 overflow-y-auto bg-zinc-950/40 space-y-4 max-h-[300px]">
                      {selectedTicket.comments.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500 py-10">
                          <MessageSquare className="h-7 w-7 text-zinc-700 mb-1.5" />
                          <p className="text-xxs max-w-xs leading-normal">{t('tickets.noDiscussionYetSend')}</p>
                        </div>
                      ) : (
                        selectedTicket.comments.map((comment) => {
                          const isSupport = comment.senderRole === 'IT SUPPORT' || comment.senderRole === 'IT SYSTEM ADMIN' || comment.senderRole === 'ADMIN';
                          return (
                            <div key={comment.id} className="flex gap-3 items-start text-xs animate-in fade-in slide-in-from-bottom-2 duration-200">
                              {/* eslint-disable-next-line @next/next/no-img-element -- user-supplied avatar/attachment URLs */}
                              <img 
                                src={comment.senderAvatar} 
                                alt={comment.senderName} 
                                className="h-7.5 w-7.5 rounded-full object-cover border border-zinc-800 shrink-0 mt-0.5"
                              />
                              <div className="space-y-1 bg-zinc-900/60 p-3.5 rounded-xl flex-1 border border-zinc-800/40">
                                <div className="flex justify-between items-center flex-wrap gap-2">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-zinc-200">{comment.senderName}</span>
                                    <Badge className={`text-[8px] px-2 py-0 rounded-md border-none ${
                                      isSupport 
                                        ? 'bg-violet-500/20 text-violet-400 font-bold' 
                                        : 'bg-zinc-800 text-zinc-400'
                                    }`}>
                                      {comment.senderRole}
                                    </Badge>
                                  </div>
                                  <span className="text-[9px] text-zinc-500 font-mono">
                                    {new Date(comment.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                </div>
                                <p className="text-zinc-300 leading-relaxed">{comment.content}</p>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Send box */}
                    <form onSubmit={handleAddComment} className="flex gap-2 shrink-0 pt-2 border-t border-zinc-900">
                      <Input
                        value={commentContent}
                        onChange={(e) => setCommentContent(e.target.value)}
                        placeholder={t('tickets.enterYourReplyAsk')}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs flex-1 focus-visible:ring-1 focus-visible:ring-indigo-500"
                      />
                      <Button 
                        type="submit" 
                        disabled={isSubmitting}
                        className="rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-600 px-4 py-2 text-xs font-bold gap-1 shrink-0"
                      >
                        <Send className="h-3.5 w-3.5" /> {t('tickets.sendReply')}
                      </Button>
                    </form>
                  </div>
                </div>

                {/* Right col: Assignee details, Actions & Timeline Events */}
                <div className="space-y-6">
                  {/* Status & Assignee Card */}
                  <Card className="dark:border-zinc-900 dark:bg-zinc-900/20 p-4.5 space-y-4 rounded-xl shadow-lg">
                    <div className="space-y-2">
                      <Label className="text-xxs font-bold text-zinc-400 uppercase tracking-wider block">{t('tickets.requestStatus')}</Label>
                      <div className="flex items-center justify-between">
                        <Badge className={`border text-xxs font-bold px-2.5 py-0.5 rounded-full ${statusMeta[selectedTicket.status].color}`}>
                          {statusMeta[selectedTicket.status].label}
                        </Badge>
                        
                        {/* Admin Action: Change status */}
                        {isAdmin && (
                          <Select 
                            value={selectedTicket.status} 
                            onValueChange={(val) => handleUpdateStatus(val as Ticket['status'])}
                            disabled={isSubmitting}
                          >
                            <SelectTrigger className="h-7.5 text-[10px] w-28 rounded-lg border-zinc-800 dark:bg-zinc-950">
                              <SelectValue placeholder={t('tickets.changeStatus')} />
                            </SelectTrigger>
                            <SelectContent className="dark:bg-zinc-950 dark:border-zinc-900 border-zinc-800 text-[10px]">
                              <SelectItem value="NEW">{t('tickets.newlyReceived')}</SelectItem>
                              <SelectItem value="IN_PROGRESS">{t('tickets.inProgress')}</SelectItem>
                              <SelectItem value="RESOLVED">{t('tickets.resolved')}</SelectItem>
                              <SelectItem value="CLOSED">{t('tickets.closed')}</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2.5 border-t border-zinc-900 pt-4">
                      <Label className="text-xxs font-bold text-zinc-400 uppercase tracking-wider block">{t('tickets.assignedHandler')}</Label>
                      <div className="flex items-center justify-between flex-wrap gap-2.5">
                        {selectedTicket.assigneeName ? (
                          <div className="flex items-center gap-2">
                            {/* eslint-disable-next-line @next/next/no-img-element -- user-supplied avatar/attachment URLs */}
                            <img 
                              src={selectedTicket.assigneeAvatar} 
                              alt={selectedTicket.assigneeName} 
                              className="h-7.5 w-7.5 rounded-full object-cover border border-zinc-800"
                            />
                            <div>
                              <div className="font-bold text-zinc-200 text-xxs">{selectedTicket.assigneeName}</div>
                              <div className="text-[8px] text-zinc-500 font-mono leading-none mt-0.5">SUPPORT SPECIALIST</div>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xxs text-zinc-500 font-medium">{t('tickets.noHandlerAssigned')}</span>
                        )}

                        {/* Admin Action: Assign Specialist */}
                        {isAdmin && (
                          <Select 
                            onValueChange={(val) => handleAssignIT(val)}
                            disabled={isSubmitting}
                          >
                            <SelectTrigger className="h-7.5 text-[10px] w-28 rounded-lg border-zinc-800 dark:bg-zinc-950">
                              <SelectValue placeholder={t('tickets.assignHandler')} />
                            </SelectTrigger>
                            <SelectContent className="dark:bg-zinc-950 dark:border-zinc-900 border-zinc-800 text-[10px]">
                              <SelectItem value="MINH">{t('tickets.phamVanMinhSupport')}</SelectItem>
                              <SelectItem value="NAM">{t('tickets.nguyenHoangNamSystem')}</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                    </div>
                  </Card>

                  {/* Vertical Timeline logs */}
                  <div className="space-y-3">
                    <h5 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">{t('tickets.eventTimeline')}</h5>
                    <div className="relative border-l border-zinc-900 pl-4 ml-2.5 space-y-4">
                      {selectedTicket.timeline.map((event) => {
                        return (
                          <div key={event.id} className="relative text-xxs">
                            {/* Point */}
                            <span className={`absolute -left-[21.5px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-zinc-950 ${
                              event.status === 'NEW' ? 'bg-blue-500' :
                              event.status === 'IN_PROGRESS' ? 'bg-amber-500 animate-pulse' :
                              event.status === 'RESOLVED' ? 'bg-emerald-500' : 'bg-zinc-500'
                            }`} />
                            
                            {/* Text */}
                            <div className="space-y-1">
                              <div className="font-bold text-zinc-200">{event.title}</div>
                              <p className="text-[10px] text-zinc-400 leading-relaxed">{event.description}</p>
                              <div className="text-[9px] text-zinc-500 font-mono">
                                {new Date(event.time).toLocaleDateString('vi-VN')} {new Date(event.time).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <DialogFooter className="mt-6 border-t border-zinc-900 pt-4 shrink-0 flex justify-end">
                {isAdmin && selectedTicket.category === 'ACCOUNT_REQUEST' && selectedTicket.status !== 'RESOLVED' && selectedTicket.status !== 'CLOSED' && (
                  <Button
                    onClick={() => handleApproveAccountTicket(selectedTicket)}
                    disabled={isSubmitting}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-2.5 px-5 text-xs mr-2 transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-950/20 animate-in fade-in zoom-in-95 duration-200"
                  >
                    <UserCheck className="h-4 w-4" /> 
                    {isSubmitting ? t('tickets.executingApproval') : (selectedTicket.accountAction === 'CREATE' ? t('tickets.approveCreateAccountNow') : t('tickets.approveLockAccountNow'))}
                  </Button>
                )}
                <Button 
                  onClick={() => onOpenChange(false)}
                  className="rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 transition-all font-bold py-2.5 px-4 text-xs"
                >
                  {t('tickets.closeWindow')}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
  );
}
