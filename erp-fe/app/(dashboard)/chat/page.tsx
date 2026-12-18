'use client';

import type { WsChannelMessage, WsDirectMessage } from '@/types/realtime';
import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useParams } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Hash,
  Send,
  Paperclip,
  Smile,
  Search,
  Phone,
  Video,
  Info,
  MoreVertical,
  Pin,
  Image as ImageIcon,
  Mic,
  Settings,
  FolderOpen,
} from 'lucide-react';
import { toast } from 'sonner';

import { chatService, chatMemberService, chatPresenceService, ChatChannelDto, ChatMessageDto, type ChatMemberDto } from '@/services/chat';
import { useRealtimeEvent } from '@/hooks/use-realtime-event';
import { employeeService, EmployeeDto } from '@/services/hrm';
import { useWebSocket } from '@/hooks/use-websocket';

interface Message {
  id: string;
  sender: {
    name: string;
    avatar: string;
    email: string;
  };
  content: string;
  time: string;
  isSelf: boolean;
}

interface ChatRoom {
  id: string;
  name: string;
  type: 'CHANNEL' | 'DM';
  unreadCount?: number;
  presence?: 'online' | 'offline' | 'away' | 'busy';
  avatar?: string;
  subtext?: string;
  lastMessageTime?: string;
  roleDescription?: string;
  messages: Message[];
}

export default function ChatPage() {
  const { user } = useAuth();
  const params = useParams();
  const userId = params?.userId as string;
  const channelId = params?.channelId as string;
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Toggle Right Info Panel
  const [showInfoPanel, setShowInfoPanel] = useState(true);

  // Form State
  const [typedMessage, setTypedMessage] = useState('');

  const [rawRooms, setRooms] = useState<ChatRoom[]>([]);
  const [onlineIds, setOnlineIds] = useState<Set<string>>(new Set());
  // DM presence comes from live WebSocket sessions, not from stored data
  const rooms = useMemo<ChatRoom[]>(
    () => rawRooms.map((r) => (r.type === 'DM' ? { ...r, presence: onlineIds.has(r.id) ? 'online' : 'offline' } : r)),
    [rawRooms, onlineIds],
  );
  const [activeRoomId, setActiveRoomId] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [, setMessagesLoading] = useState(false);
  const [members, setMembers] = useState<ChatMemberDto[]>([]);

  const loadRooms = useCallback(async () => {
    setIsLoading(true);
    try {
      const [channelsData, employeesPage] = await Promise.all([
        chatService.getChannels().catch(() => [] as ChatChannelDto[]),
        employeeService.getEmployees(undefined, undefined, undefined, 0, 100).catch(() => ({ content: [] as EmployeeDto[] }))
      ]);

      // Map channels to ChatRoom
      const channelRooms: ChatRoom[] = (channelsData || []).map(ch => ({
        id: ch.id,
        name: ch.name,
        type: 'CHANNEL',
        unreadCount: 0,
        subtext: 'Kênh chat nhóm',
        lastMessageTime: '',
        messages: []
      }));

      // Map employees to ChatRoom (excluding current user)
      const dmRooms: ChatRoom[] = (employeesPage.content || [])
        .filter((emp: EmployeeDto) => emp.id !== user?.id && emp.email !== user?.email)
        .map((emp: EmployeeDto) => {
          return {
            id: emp.id,
            name: emp.fullName,
            type: 'DM',
            subtext: 'Nhấp để chat trực tiếp...',
            lastMessageTime: '',
            roleDescription: emp.role || 'Thành viên',
            messages: []
          };
        });

      const combinedRooms = [...channelRooms, ...dmRooms];
      setRooms(combinedRooms);

      // Select activeRoomId
      if (combinedRooms.length > 0) {
        const initialRoomId = channelId || userId || combinedRooms[0].id;
        setActiveRoomId(initialRoomId);
      }
    } catch (error) {
      console.error('Failed to load chat rooms:', error);
      toast.error('Không thể tải danh sách cuộc trò chuyện.');
    } finally {
      setIsLoading(false);
    }
  }, [user, channelId, userId]);

  useAsyncEffect(() => {
    if (user) {
      loadRooms();
    }
  }, [user, loadRooms]);

  const loadMessages = useCallback(async (roomId: string, roomType: 'CHANNEL' | 'DM') => {
    setMessagesLoading(true);
    try {
      let rawMessages: ChatMessageDto[] = [];
      if (roomType === 'CHANNEL') {
        rawMessages = await chatService.getChannelMessages(roomId);
      } else {
        rawMessages = await chatService.getDirectMessages(roomId);
      }

      const mapped: Message[] = (rawMessages || []).map((msg) => {
        const msgTime = new Date(msg.createdAt).toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit'
        });
        const isSelf = msg.senderId === user?.id;
        return {
          id: msg.id,
          sender: {
            name: msg.senderName || 'User',
            avatar: msg.senderAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
            email: ''
          },
          content: msg.content,
          time: msgTime,
          isSelf
        };
      });
      setMessages(mapped);
    } catch (error) {
      console.error('Failed to load messages:', error);
    } finally {
      setMessagesLoading(false);
    }
  }, [user?.id]);

  useAsyncEffect(() => {
    const active = rooms.find(r => r.id === activeRoomId);
    if (active) {
      loadMessages(active.id, active.type);
    }
  }, [activeRoomId, rooms, loadMessages]);

  const onChannelMessage = useCallback((msg: WsChannelMessage) => {
    if (activeRoomId === msg.channelId) {
      const msgTime = new Date(msg.createdAt).toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit'
      });
      const isSelf = msg.senderId === user?.id;
      setMessages(prev => [
        ...prev,
        {
          id: msg.id,
          sender: {
            name: msg.senderName,
            avatar: msg.senderAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
            email: ''
          },
          content: msg.content,
          time: msgTime,
          isSelf
        }
      ]);
    }

    setRooms(prevRooms =>
      prevRooms.map(r => {
        if (r.id === msg.channelId) {
          const msgTime = new Date(msg.createdAt).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit'
          });
          const isSelf = msg.senderId === user?.id;
          const senderPrefix = isSelf ? 'Bạn: ' : `${msg.senderName}: `;
          return {
            ...r,
            subtext: `${senderPrefix}${msg.content.substring(0, 15)}${msg.content.length > 15 ? '...' : ''}`,
            lastMessageTime: msgTime,
            unreadCount: activeRoomId === msg.channelId ? 0 : (r.unreadCount || 0) + 1
          };
        }
        return r;
      })
    );
  }, [activeRoomId, user?.id]);

  const onDirectMessage = useCallback((msg: WsDirectMessage) => {
    const isSelf = msg.senderId === user?.id;
    const targetId = isSelf ? msg.recipientId : msg.senderId;

    if (activeRoomId === targetId) {
      const msgTime = new Date(msg.createdAt).toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit'
      });
      setMessages(prev => [
        ...prev,
        {
          id: msg.id,
          sender: {
            name: msg.senderName,
            avatar: msg.senderAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
            email: ''
          },
          content: msg.content,
          time: msgTime,
          isSelf
        }
      ]);
    }

    setRooms(prevRooms =>
      prevRooms.map(r => {
        if (r.id === targetId) {
          const msgTime = new Date(msg.createdAt).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit'
          });
          const senderPrefix = isSelf ? 'Bạn: ' : '';
          return {
            ...r,
            subtext: `${senderPrefix}${msg.content.substring(0, 15)}${msg.content.length > 15 ? '...' : ''}`,
            lastMessageTime: msgTime,
            unreadCount: activeRoomId === targetId ? 0 : (r.unreadCount || 0) + 1
          };
        }
        return r;
      })
    );
  }, [activeRoomId, user?.id]);

  const { isConnected, send } = useWebSocket({
    onChannelMessage,
    onDirectMessage
  });

  // Scroll chat window to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeRoomId, messages]);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0] || {
    id: '',
    name: 'Không có phòng',
    type: 'CHANNEL',
    messages: []
  };

  useEffect(() => {
    chatPresenceService.getOnlineUserIds().then((ids) => setOnlineIds(new Set(ids))).catch(() => {});
  }, []);
  useRealtimeEvent(['PRESENCE'], (ev) => {
    const id = String(ev.userId);
    setOnlineIds((prev) => {
      const next = new Set(prev);
      if (String(ev.online) === 'true') next.add(id);
      else next.delete(id);
      return next;
    });
  });

  const activeChannelId = activeRoom.type === 'CHANNEL' ? activeRoom.id : '';
  useEffect(() => {
    if (!activeChannelId) return;
    let cancelled = false;
    chatMemberService
      .getChannelMembers(activeChannelId)
      .then((m) => !cancelled && setMembers(m))
      .catch(() => !cancelled && setMembers([]));
    return () => {
      cancelled = true;
    };
  }, [activeChannelId]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedMessage.trim()) return;

    if (!isConnected) {
      toast.error('Kết nối WebSocket đang gián đoạn, vui lòng thử lại sau.');
      return;
    }

    const active = rooms.find(r => r.id === activeRoomId);
    if (!active) return;

    if (active.type === 'CHANNEL') {
      send({
        type: 'SEND_CHANNEL_MSG',
        channelId: active.id,
        content: typedMessage
      });
    } else {
      send({
        type: 'SEND_DM_MSG',
        recipientId: active.id,
        content: typedMessage
      });
    }

    setTypedMessage('');
  };

  const getPresenceColor = (presence?: string) => {
    switch (presence) {
      case 'online': return 'bg-emerald-500 ring-2 ring-white dark:ring-zinc-950';
      case 'busy': return 'bg-rose-500 ring-2 ring-white dark:ring-zinc-950';
      case 'away': return 'bg-amber-500 ring-2 ring-white dark:ring-zinc-950';
      case 'offline': return 'bg-zinc-400 ring-2 ring-white dark:ring-zinc-950';
      default: return 'hidden';
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] w-full items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <div className="flex flex-col items-center space-y-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-600 border-t-transparent" />
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Đang tải cuộc trò chuyện...</p>
        </div>
      </div>
    );
  }

  return (
    <Card className="overflow-hidden bg-white dark:bg-zinc-950 flex flex-row gap-0 w-full h-full border-none rounded-none shadow-none">
      
      {/* 1. Sidebar - Messenger/Slack style */}
      <div className="w-80 border-r border-zinc-200 dark:border-zinc-800 flex flex-col shrink-0 bg-zinc-50/40 dark:bg-zinc-950/20">
        
        {/* Header Sidebar */}
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">Hội thoại</h3>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl dark:hover:bg-zinc-900">
              <Settings className="h-4.5 w-4.5 text-zinc-500" />
            </Button>
          </div>
          
          {/* Active Search */}
          <div className="relative">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
            <Input
              placeholder="Tìm kiếm người nhắn, Kênh nhóm..."
              className="pl-9 text-xs rounded-xl h-9 dark:border-zinc-800 dark:bg-zinc-950 border-zinc-200"
            />
          </div>
        </div>

        {/* Channels list and DMs list beautifully arranged like Messenger threads */}
        <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-5">
          
          {/* Channels category */}
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 flex items-center justify-between">
              Kênh nhóm dự án (#)
              <Badge className="bg-amber-400 hover:bg-amber-400 text-zinc-950 border-none font-bold text-[9px] py-0 px-1 font-mono rounded">SPRINT 6</Badge>
            </p>
            
            {rooms
              .filter((r) => r.type === 'CHANNEL')
              .map((room) => {
                const isActive = room.id === activeRoomId;
                return (
                  <button
                    key={room.id}
                    onClick={() => {
                      setActiveRoomId(room.id);
                      room.unreadCount = 0;
                    }}
                    className={`w-full flex items-center gap-3.5 px-3 py-3 rounded-xl transition-all duration-200 group text-left ${
                      isActive
                        ? 'bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-950 shadow-md'
                        : 'text-zinc-700 hover:bg-zinc-100/70 dark:text-zinc-400 dark:hover:bg-zinc-900/40'
                    }`}
                  >
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all ${
                      isActive 
                        ? 'bg-white/10 dark:bg-black/10 text-white dark:text-zinc-950' 
                        : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-500'
                    }`}>
                      <Hash className="h-5 w-5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline mb-0.5">
                        <p className={`text-xs truncate font-bold ${
                          isActive ? 'text-white dark:text-zinc-950' : 'text-zinc-900 dark:text-zinc-100'
                        }`}>
                          #{room.name}
                        </p>
                        <span className={`text-[10px] shrink-0 font-medium ${
                          isActive ? 'text-zinc-300 dark:text-zinc-500' : 'text-zinc-400 dark:text-zinc-500'
                        }`}>
                          {room.lastMessageTime}
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <p className={`text-[11px] truncate ${
                          isActive ? 'text-zinc-300 dark:text-zinc-600' : 'text-zinc-500 dark:text-zinc-400'
                        } ${room.unreadCount ? 'font-bold text-zinc-900 dark:text-zinc-100' : 'font-normal'}`}>
                          {room.subtext || 'Nhấp vào để chat...'}
                        </p>
                        {room.unreadCount ? (
                          <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white font-mono animate-pulse">
                            {room.unreadCount}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                );
              })}
          </div>

          {/* DMs category */}
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Hội thoại cá nhân (DM)
            </p>
            
            {rooms
              .filter((r) => r.type === 'DM')
              .map((room) => {
                const isActive = room.id === activeRoomId;
                return (
                  <button
                    key={room.id}
                    onClick={() => {
                      setActiveRoomId(room.id);
                      room.unreadCount = 0;
                    }}
                    className={`w-full flex items-center gap-3.5 px-3 py-3 rounded-xl transition-all duration-200 group text-left ${
                      isActive
                        ? 'bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-950 shadow-md'
                        : 'text-zinc-700 hover:bg-zinc-100/70 dark:text-zinc-400 dark:hover:bg-zinc-900/40'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <Avatar className="h-10 w-10 border border-zinc-200/80 dark:border-zinc-800">
                        <AvatarImage src={room.avatar} />
                        <AvatarFallback className="text-xs bg-zinc-200 dark:bg-zinc-800 font-bold">
                          {room.name.split(' ').pop()?.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <span className={`absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full ${getPresenceColor(room.presence)}`} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline mb-0.5">
                        <p className={`text-xs truncate font-bold ${
                          isActive ? 'text-white dark:text-zinc-950' : 'text-zinc-900 dark:text-zinc-100'
                        }`}>
                          {room.name}
                        </p>
                        <span className={`text-[10px] shrink-0 font-medium ${
                          isActive ? 'text-zinc-300 dark:text-zinc-500' : 'text-zinc-400 dark:text-zinc-500'
                        }`}>
                          {room.lastMessageTime}
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <p className={`text-[11px] truncate ${
                          isActive ? 'text-zinc-300 dark:text-zinc-600' : 'text-zinc-500 dark:text-zinc-400'
                        } ${room.unreadCount ? 'font-bold text-zinc-900 dark:text-zinc-100' : 'font-normal'}`}>
                          {room.subtext || 'Nhấp để chat trực tiếp...'}
                        </p>
                        {room.unreadCount ? (
                          <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white font-mono animate-pulse">
                            {room.unreadCount}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                );
              })}
          </div>
        </div>
      </div>

      {/* 2. Main Chat Thread Viewport */}
      <div className="flex-1 flex flex-col h-full bg-zinc-50/10 dark:bg-zinc-950/20">
        
        {/* Chat Header (Messenger Style) */}
        <div className="h-16 px-6 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-white dark:bg-zinc-950 z-10 shadow-sm shrink-0">
          <div className="flex items-center gap-3">
            {activeRoom.type === 'CHANNEL' ? (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300">
                <Hash className="h-5 w-5" />
              </div>
            ) : (
              <div className="relative">
                <Avatar className="h-10 w-10 border border-zinc-200 dark:border-zinc-800">
                  <AvatarImage src={activeRoom.avatar} />
                  <AvatarFallback className="text-xs bg-zinc-200 dark:bg-zinc-800 font-bold">
                    {activeRoom.name.split(' ').pop()?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <span className={`absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full ${getPresenceColor(activeRoom.presence)}`} />
              </div>
            )}
            
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-50 truncate flex items-center gap-1.5">
                {activeRoom.type === 'CHANNEL' ? '#' : ''}{activeRoom.name}
              </h4>
              <p className="text-[10px] text-zinc-400 dark:text-zinc-500 font-medium">
                {activeRoom.type === 'CHANNEL' 
                  ? 'Kênh chung trao đổi nghiệp vụ' 
                  : (activeRoom.presence === 'online' ? 'Đang hoạt động' : (activeRoom.roleDescription || 'Ngoại tuyến'))}
              </p>
            </div>
          </div>

          {/* Action buttons on header bar */}
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-900">
              <Phone className="h-4.5 w-4.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-900">
              <Video className="h-4.5 w-4.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowInfoPanel(!showInfoPanel)}
              className={`h-9 w-9 rounded-xl text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-900 ${showInfoPanel ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-white' : ''}`}
            >
              <Info className="h-4.5 w-4.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-900">
              <MoreVertical className="h-4.5 w-4.5" />
            </Button>
          </div>
        </div>

        {/* Messages Body Scroll Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-zinc-50/50 dark:bg-zinc-950/10">
          {messages.map((msg) => {
            const isSelf = msg.isSelf;
            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[70%] group ${isSelf ? 'ml-auto flex-row-reverse' : ''}`}
              >
                {/* Avatar (Left side) for others */}
                {!isSelf && (
                  <Avatar className="h-8.5 w-8.5 border border-zinc-100 dark:border-zinc-800 shrink-0 self-end mb-1">
                    <AvatarImage src={msg.sender.avatar} />
                    <AvatarFallback className="text-xs bg-zinc-200 dark:bg-zinc-800">
                      {msg.sender.name.split(' ').pop()?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                )}

                <div className="space-y-1">
                  {/* Sender Name above message bubble for others (only in channel mode) */}
                  {!isSelf && activeRoom.type === 'CHANNEL' && (
                    <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 pl-1">
                      {msg.sender.name}
                    </span>
                  )}

                  {/* Message bubble itself */}
                  <div
                    className={`relative rounded-2xl px-4 py-2.5 text-xs leading-relaxed transition-all shadow-sm ${
                      isSelf
                        ? 'bg-gradient-to-tr from-violet-600 to-indigo-600 text-white rounded-tr-none'
                        : 'bg-white border border-zinc-200/60 text-zinc-900 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-100 rounded-tl-none'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Time stamps */}
                  <p className={`text-[9px] font-medium font-mono text-zinc-400 dark:text-zinc-500 opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${
                    isSelf ? 'text-right pr-1' : 'pl-1'
                  }`}>
                    {msg.time}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input Box (Floating style) */}
        <div className="p-4 bg-white border-t border-zinc-200 dark:bg-zinc-950 dark:border-zinc-800 shrink-0">
          <form onSubmit={handleSendMessage} className="flex items-center gap-3">
            <div className="flex gap-1 shrink-0">
              <Button
                variant="ghost"
                size="icon"
                type="button"
                className="h-9 w-9 rounded-xl text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-900"
              >
                <Paperclip className="h-4.5 w-4.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                type="button"
                className="h-9 w-9 rounded-xl text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-900"
              >
                <ImageIcon className="h-4.5 w-4.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                type="button"
                className="h-9 w-9 rounded-xl text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-900"
              >
                <Mic className="h-4.5 w-4.5" />
              </Button>
            </div>

            <div className="relative flex-1">
              <Input
                placeholder={`Nhập tin nhắn...`}
                value={typedMessage}
                onChange={(e) => setTypedMessage(e.target.value)}
                className="rounded-2xl border-zinc-200 dark:border-zinc-800 dark:bg-zinc-900/50 text-xs h-10 pr-10"
              />
              <Button
                variant="ghost"
                size="icon"
                type="button"
                className="absolute right-1 top-1 h-8 w-8 rounded-lg text-zinc-400 hover:text-zinc-600"
              >
                <Smile className="h-4.5 w-4.5" />
              </Button>
            </div>

            <Button
              type="submit"
              disabled={!typedMessage.trim()}
              className="rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white hover:opacity-90 font-bold shrink-0 h-10 w-10 flex items-center justify-center p-0 transition-all duration-300"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>

      {/* 3. Right Sidebar - Thread/User Details (wow factor Slack style) */}
      {showInfoPanel && (
        <div className="w-72 border-l border-zinc-200 dark:border-zinc-800 flex flex-col shrink-0 h-full bg-white dark:bg-zinc-950 animate-slide-left duration-300 z-10">
          <div className="p-6 flex flex-col items-center justify-center text-center space-y-4 border-b border-zinc-100 dark:border-zinc-800">
            {activeRoom.type === 'CHANNEL' ? (
              <div className="h-16 w-16 flex items-center justify-center rounded-2xl bg-zinc-100 dark:bg-zinc-900 text-zinc-500">
                <Hash className="h-8 w-8" />
              </div>
            ) : (
              <div className="relative">
                <Avatar className="h-16 w-16 border-2 border-zinc-200 dark:border-zinc-800">
                  <AvatarImage src={activeRoom.avatar} />
                  <AvatarFallback className="text-xl bg-zinc-200 dark:bg-zinc-800 font-bold">
                    {activeRoom.name.split(' ').pop()?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <span className={`absolute bottom-0.5 right-0.5 block h-3.5 w-3.5 rounded-full ${getPresenceColor(activeRoom.presence)}`} />
              </div>
            )}
            
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                {activeRoom.type === 'CHANNEL' ? '#' : ''}{activeRoom.name}
              </h4>
              <p className="text-[10px] text-zinc-400 dark:text-zinc-500 font-medium">
                {activeRoom.type === 'CHANNEL' ? 'Kênh dự án' : activeRoom.roleDescription}
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-6 text-xs">
            {/* Options list */}
            <div className="space-y-3">
              <h5 className="font-bold text-zinc-400 dark:text-zinc-500 uppercase text-[9px] tracking-wider px-2">Cấu hình cuộc trò chuyện</h5>
              
              <div className="space-y-1">
                <Button variant="ghost" className="w-full justify-between text-zinc-700 dark:text-zinc-300 font-medium h-9 px-2.5 rounded-lg dark:hover:bg-zinc-900">
                  <span>Tìm kiếm tin nhắn</span>
                  <Search className="h-3.5 w-3.5 text-zinc-400" />
                </Button>
                <Button variant="ghost" className="w-full justify-between text-zinc-700 dark:text-zinc-300 font-medium h-9 px-2.5 rounded-lg dark:hover:bg-zinc-900">
                  <span>Tin nhắn đã ghim</span>
                  <Pin className="h-3.5 w-3.5 text-zinc-400" />
                </Button>
                <Button variant="ghost" className="w-full justify-between text-zinc-700 dark:text-zinc-300 font-medium h-9 px-2.5 rounded-lg dark:hover:bg-zinc-900">
                  <span>Tài liệu đã chia sẻ</span>
                  <FolderOpen className="h-3.5 w-3.5 text-zinc-400" />
                </Button>
              </div>
            </div>

            {/* Members section in Channels (real data) */}
            {activeRoom.type === 'CHANNEL' && (
              <div className="space-y-3">
                <h5 className="font-bold text-zinc-400 dark:text-zinc-500 uppercase text-[9px] tracking-wider px-2">Thành viên kênh ({members.length})</h5>
                <div className="space-y-2">
                  {members.map((m) => (
                    <div key={m.userId} className="flex items-center gap-2 px-2.5 py-1">
                      <Avatar className="h-6 w-6">
                        <AvatarFallback>{m.fullName.split(' ').pop()?.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                        {m.fullName}{m.role ? ` (${m.role})` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
