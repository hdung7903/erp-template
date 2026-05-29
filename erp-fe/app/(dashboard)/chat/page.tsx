'use client';

import React, { useState, useRef, useEffect } from 'react';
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
  Sparkles,
  Paperclip,
  Smile,
  Circle,
  Code,
  Search,
  Phone,
  Video,
  Info,
  MoreVertical,
  ChevronRight,
  Pin,
  Image as ImageIcon,
  Mic,
  Settings,
  FolderOpen,
} from 'lucide-react';
import { toast } from 'sonner';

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

  // Mock Active Rooms
  const [rooms, setRooms] = useState<ChatRoom[]>([
    {
      id: 'general',
      name: 'general',
      type: 'CHANNEL',
      unreadCount: 2,
      subtext: 'Trần Thị Bích: Chào cả nhà! Lịch...',
      lastMessageTime: '09:15',
      messages: [
        {
          id: 'm1',
          sender: {
            name: 'Trần Thị Bích',
            avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
            email: 'hr@company.com',
          },
          content: 'Chào cả nhà! Lịch nghỉ lễ Quốc Khánh mùng 2 tháng 9 đã có rồi nhé. Mọi người kiểm tra email để nắm chi tiết nha.',
          time: '09:15',
          isSelf: false,
        },
        {
          id: 'm2',
          sender: {
            name: 'Lê Hoàng Nam',
            avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80',
            email: 'pm@company.com',
          },
          content: 'Cảm ơn HR. Sprint 6 của chúng ta cũng đã khởi chạy thành công. Anh em DEV tập trung làm việc nhé!',
          time: '09:30',
          isSelf: false,
        },
      ],
    },
    {
      id: 'proj-erp',
      name: 'proj-erp',
      type: 'CHANNEL',
      subtext: 'Phạm Văn Minh: Dạ, em đã làm...',
      lastMessageTime: 'Hôm qua',
      messages: [
        {
          id: 'm3',
          sender: {
            name: 'Lê Hoàng Nam',
            avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80',
            email: 'pm@company.com',
          },
          content: 'Phạm Văn Minh ơi, tiến độ Task "ERP-101" thế nào rồi? Đã code review xong chưa em?',
          time: 'Hôm qua',
          isSelf: false,
        },
        {
          id: 'm4',
          sender: {
            name: 'Phạm Văn Minh',
            avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
            email: 'dev@company.com',
          },
          content: 'Dạ, em đã làm xong và chuyển sang DONE rồi anh. Đã tích hợp cấu trúc DB PostgreSQL rất đẹp ạ.',
          time: 'Hôm qua',
          isSelf: false,
        },
      ],
    },
    {
      id: 'bich',
      name: 'Trần Thị Bích',
      type: 'DM',
      presence: 'online',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
      subtext: 'Bích: Đơn xin nghỉ phép của...',
      lastMessageTime: '2 ngày trước',
      roleDescription: 'Trưởng phòng Nhân sự (HRM)',
      messages: [
        {
          id: 'm5',
          sender: {
            name: 'Trần Thị Bích',
            avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
            email: 'hr@company.com',
          },
          content: 'Đơn xin nghỉ phép của bạn đã được duyệt rồi nhé. Nhớ hoàn thành nốt công việc bàn giao trước khi nghỉ nha.',
          time: '2 ngày trước',
          isSelf: false,
        },
      ],
    },
    {
      id: 'minh',
      name: 'Phạm Văn Minh',
      type: 'DM',
      presence: 'busy',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
      subtext: 'Minh: Đơn đã duyệt chưa ạ?',
      lastMessageTime: '1 giờ trước',
      roleDescription: 'Lập trình viên Backend (Developer)',
      messages: [
        {
          id: 'm-minh-1',
          sender: {
            name: 'Phạm Văn Minh',
            avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
            email: 'dev@company.com',
          },
          content: 'Đơn đã duyệt chưa ạ? Em gửi từ hôm kia nhưng chưa thấy HR phản hồi.',
          time: '1 giờ trước',
          isSelf: false,
        },
      ],
    },
    {
      id: 'nam',
      name: 'Nguyễn Hoàng Nam',
      type: 'DM',
      presence: 'offline',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
      subtext: 'Nam: Hôm nay em xin đi muộn',
      lastMessageTime: '3 giờ trước',
      roleDescription: 'Kiểm thử viên phần mềm (QA)',
      messages: [
        {
          id: 'm-nam-1',
          sender: {
            name: 'Nguyễn Hoàng Nam',
            avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
            email: 'qa@company.com',
          },
          content: 'Hôm nay em xin đi muộn chút nhé anh, em có lịch hẹn nha sĩ lúc 8:30 ạ.',
          time: '3 giờ trước',
          isSelf: false,
        },
      ],
    },
  ]);

  const initialRoomId = channelId || userId || 'general';
  const [activeRoomId, setActiveRoomId] = useState(initialRoomId);

  // Sync route param change
  useEffect(() => {
    if (userId) {
      setActiveRoomId(userId);
    } else if (channelId) {
      setActiveRoomId(channelId);
    }
  }, [userId, channelId]);

  // Scroll chat window to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeRoomId, rooms]);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0];

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedMessage.trim()) return;

    const currentLocalTime = new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newMsg: Message = {
      id: `m-${Math.random().toString(36).substr(2, 9)}`,
      sender: {
        name: user?.fullName || 'Me',
        avatar: user?.avatarUrl || '',
        email: user?.email || '',
      },
      content: typedMessage,
      time: currentLocalTime,
      isSelf: true,
    };

    // Update messages & last message preview inside room list
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id === activeRoomId) {
          return {
            ...r,
            subtext: `Bạn: ${typedMessage.substring(0, 15)}${typedMessage.length > 15 ? '...' : ''}`,
            lastMessageTime: currentLocalTime,
            messages: [...r.messages, newMsg],
          };
        }
        return r;
      })
    );

    setTypedMessage('');
    toast.success('Gửi tin nhắn thành công qua Socket real-time (Giả lập)');
  };

  const getPresenceColor = (presence?: string) => {
    switch (presence) {
      case 'online': return 'bg-emerald-500 ring-2 ring-white dark:ring-zinc-950';
      case 'busy': return 'bg-rose-500 ring-2 ring-white dark:ring-zinc-950';
      case 'away': return 'bg-amber-500 ring-2 ring-white dark:ring-zinc-950';
      case 'offline':
      default: return 'bg-zinc-400 ring-2 ring-white dark:ring-zinc-950';
    }
  };

  return (
    <Card className="overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex h-[760px] rounded-2xl shadow-2xl transition-all duration-300">
      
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
                  : (activeRoom.presence === 'online' ? 'Đang hoạt động' : 'Bận / Không làm phiền')}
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
          {activeRoom.messages.map((msg, idx) => {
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

            {/* Members section in Channels */}
            {activeRoom.type === 'CHANNEL' && (
              <div className="space-y-3">
                <h5 className="font-bold text-zinc-400 dark:text-zinc-500 uppercase text-[9px] tracking-wider px-2">Thành viên kênh ({rooms.length + 2})</h5>
                
                <div className="space-y-2">
                  <div className="flex items-center gap-2 px-2.5 py-1">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src="https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=50&auto=format&fit=crop&q=80" />
                      <AvatarFallback>H</AvatarFallback>
                    </Avatar>
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">Nguyễn Minh Hoàng (Admin)</span>
                  </div>
                  <div className="flex items-center gap-2 px-2.5 py-1">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=50&auto=format&fit=crop&q=80" />
                      <AvatarFallback>B</AvatarFallback>
                    </Avatar>
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">Trần Thị Bích (HR)</span>
                  </div>
                  <div className="flex items-center gap-2 px-2.5 py-1">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=50&auto=format&fit=crop&q=80" />
                      <AvatarFallback>N</AvatarFallback>
                    </Avatar>
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">Lê Hoàng Nam (PM)</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
