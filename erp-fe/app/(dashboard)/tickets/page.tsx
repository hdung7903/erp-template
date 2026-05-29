'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Ticket as TicketIcon,
  Plus,
  Search,
  Filter,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  User,
  MessageSquare,
  Send,
  ChevronRight,
  UserCheck,
  Paperclip,
  Eye,
  EyeOff,
  Sparkles
} from 'lucide-react';
import { toast } from 'sonner';
import { CustomPagination } from '@/components/ui/custom-pagination';

// ==========================================
// INTERFACES DEFINITIONS
// ==========================================
interface Comment {
  id: string;
  senderName: string;
  senderAvatar?: string;
  senderRole: string;
  content: string;
  createdAt: string;
}

interface TimelineEvent {
  id: string;
  title: string;
  description: string;
  time: string;
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
}

interface Ticket {
  id: string;
  title: string;
  category: 'HARDWARE' | 'SOFTWARE' | 'ACCESS_REQUEST' | 'EQUIPMENT' | 'OTHER';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  description: string;
  creatorName: string;
  creatorAvatar?: string;
  creatorRole: string;
  creatorEmail: string;
  assigneeName?: string;
  assigneeAvatar?: string;
  createdAt: string;
  comments: Comment[];
  timeline: TimelineEvent[];
}

// ==========================================
// MOCK INITIAL DATA
// ==========================================
const INITIAL_TICKETS: Ticket[] = [
  {
    id: "TCK-8921",
    title: "Màn hình Dell U2419H bị sọc xanh dọc màn hình",
    category: "HARDWARE",
    priority: "HIGH",
    status: "NEW",
    description: "Sáng nay khi bật máy tính lên làm việc, tôi phát hiện màn hình Dell U2419H (màn phụ số 2) xuất hiện một đường kẻ sọc màu xanh lá cây chạy dọc màn hình từ trên xuống dưới. Đã thử cắm lại dây HDMI và đổi cổng nhưng lỗi kẻ sọc vẫn xuất hiện. Đề nghị bộ phận IT qua kiểm tra và đổi màn hình thay thế để tôi kịp làm dự án.",
    creatorName: "Nguyễn Văn Hùng",
    creatorAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
    creatorRole: "DEVELOPER",
    creatorEmail: "hung.nguyen@acme.com",
    createdAt: "2026-05-29T08:15:00Z",
    comments: [],
    timeline: [
      {
        id: "tl-1",
        title: "Khởi tạo yêu cầu hỗ trợ",
        description: "Yêu cầu hỗ trợ lỗi phần cứng đã được gửi tới hệ thống IT Helpdesk.",
        time: "2026-05-29T08:15:00Z",
        status: "NEW"
      }
    ]
  },
  {
    id: "TCK-8812",
    title: "Yêu cầu cài đặt bản quyền Docker Desktop Enterprise",
    category: "SOFTWARE",
    priority: "MEDIUM",
    status: "IN_PROGRESS",
    description: "Để chuẩn bị môi trường chạy thử nghiệm hệ thống ERP Dockerized cục bộ, tôi cần cài đặt Docker Desktop Enterprise bản quyền. Hiện máy tính Windows 11 của tôi chưa có cấu hình WSL2 và Docker. Nhờ IT hỗ trợ phân bổ bản quyền và cài đặt giúp.",
    creatorName: "Trần Thị Bích",
    creatorAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
    creatorRole: "DEVELOPER",
    creatorEmail: "bich.tran@acme.com",
    assigneeName: "Phạm Văn Minh",
    assigneeAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
    createdAt: "2026-05-28T09:30:00Z",
    comments: [
      {
        id: "c-1",
        senderName: "Phạm Văn Minh",
        senderAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
        senderRole: "IT SUPPORT",
        content: "Chào chị Bích, tôi đã tiếp nhận yêu cầu. Chiều nay tầm 14:00 tôi sẽ Ultraview qua máy chị để cấu hình và kích hoạt bản quyền Docker Enterprise nhé.",
        createdAt: "2026-05-28T10:15:00Z"
      },
      {
        id: "c-2",
        senderName: "Trần Thị Bích",
        senderAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
        senderRole: "DEVELOPER",
        content: "Vâng ok Minh nhé, 14:00 mình sẽ mở Ultraview đợi bạn.",
        createdAt: "2026-05-28T10:30:00Z"
      }
    ],
    timeline: [
      {
        id: "tl-2",
        title: "Khởi tạo yêu cầu hỗ trợ",
        description: "Yêu cầu đã được gửi thành công lên IT Helpdesk.",
        time: "2026-05-28T09:30:00Z",
        status: "NEW"
      },
      {
        id: "tl-3",
        title: "IT tiếp nhận & phân công",
        description: "Kỹ thuật viên Phạm Văn Minh đã tiếp nhận yêu cầu và chuyển trạng thái sang Đang xử lý.",
        time: "2026-05-28T10:15:00Z",
        status: "IN_PROGRESS"
      }
    ]
  },
  {
    id: "TCK-8754",
    title: "Cấp quyền truy cập hệ quản trị CSDL Staging PostgreSQL",
    category: "ACCESS_REQUEST",
    priority: "URGENT",
    status: "RESOLVED",
    description: "Tôi cần quyền truy cập SELECT và UPDATE trên Database Staging của phân hệ HRM (`pg_staging_hrm`) để thực hiện kiểm thử import dữ liệu nhân viên mới. IP văn phòng của tôi hiện tại là 192.168.1.12. Mong IT cấp tài khoản kết nối và mở firewall port 5432.",
    creatorName: "Lê Tuấn Anh",
    creatorAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
    creatorRole: "DEVELOPER",
    creatorEmail: "anh.le@acme.com",
    assigneeName: "Nguyễn Hoàng Nam",
    assigneeAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
    createdAt: "2026-05-27T14:00:00Z",
    comments: [
      {
        id: "c-3",
        senderName: "Nguyễn Hoàng Nam",
        senderAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
        senderRole: "IT SYSTEM ADMIN",
        content: "Đã tạo tài khoản read-write `dev_tuananh` và gán quyền truy cập Database Staging HRM. Đồng thời đã mở cổng firewall port 5432 cho IP văn phòng 192.168.1.12. Bạn có thể kết nối thử xem được chưa nhé.",
        createdAt: "2026-05-27T16:00:00Z"
      },
      {
        id: "c-4",
        senderName: "Lê Tuấn Anh",
        senderAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
        senderRole: "DEVELOPER",
        content: "Cảm ơn IT nhé, tôi đã kết nối DBeaver thành công rồi. Chúc các bạn một ngày tốt lành.",
        createdAt: "2026-05-27T16:15:00Z"
      }
    ],
    timeline: [
      {
        id: "tl-4",
        title: "Khởi tạo yêu cầu",
        description: "Yêu cầu cấp quyền truy cập khẩn cấp đã được gửi.",
        time: "2026-05-27T14:00:00Z",
        status: "NEW"
      },
      {
        id: "tl-5",
        title: "Tiếp nhận yêu cầu",
        description: "Admin Nguyễn Hoàng Nam tiếp nhận phân công và tiến hành cấu hình hệ thống.",
        time: "2026-05-27T14:30:00Z",
        status: "IN_PROGRESS"
      },
      {
        id: "tl-6",
        title: "Đã xử lý thành công",
        description: "CSDL đã được cấp quyền, tài khoản kích hoạt và firewall mở. Trạng thái chuyển sang Đã giải quyết.",
        time: "2026-05-27T16:00:00Z",
        status: "RESOLVED"
      }
    ]
  },
  {
    id: "TCK-8601",
    title: "Đăng ký cấp bổ sung chuột không dây Logitech Silent",
    category: "EQUIPMENT",
    priority: "LOW",
    status: "CLOSED",
    description: "Hiện chuột có dây cũ đi kèm bộ PC văn phòng của tôi đã bị hỏng nút cuộn (scroll wheel), làm chậm tiến độ nhập liệu hồ sơ nhân sự mới. Tôi xin đăng ký cấp bổ sung 01 chuột không dây Logitech Silent để làm việc tiện lợi và không phát tiếng ồn trong phòng hành chính.",
    creatorName: "Hoàng Thanh Tâm",
    creatorAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
    creatorRole: "HR_SPECIALIST",
    creatorEmail: "tam.hoang@acme.com",
    assigneeName: "Phạm Văn Minh",
    assigneeAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
    createdAt: "2026-05-26T08:30:00Z",
    comments: [
      {
        id: "c-5",
        senderName: "Phạm Văn Minh",
        senderAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
        senderRole: "IT SUPPORT",
        content: "Chuột Logitech M330 Silent màu đen đã được bàn giao cho chị Tâm tại phòng Nhân sự lúc 10:30 sáng nay. Chị kiểm tra và ký nhận phiếu giao thiết bị nhé.",
        createdAt: "2026-05-26T11:00:00Z"
      },
      {
        id: "c-6",
        senderName: "Hoàng Thanh Tâm",
        senderAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
        senderRole: "HR_SPECIALIST",
        content: "Đã nhận chuột và dùng thử rất êm, cảm ơn bộ phận IT nhiều.",
        createdAt: "2026-05-26T11:15:00Z"
      }
    ],
    timeline: [
      {
        id: "tl-7",
        title: "Đăng ký thiết bị",
        description: "Yêu cầu đăng ký cấp thiết bị chuột không dây.",
        time: "2026-05-26T08:30:00Z",
        status: "NEW"
      },
      {
        id: "tl-8",
        title: "Bàn giao thiết bị",
        description: "Đã chuẩn bị kho và bàn giao trực tiếp tại bàn làm việc.",
        time: "2026-05-26T10:30:00Z",
        status: "RESOLVED"
      },
      {
        id: "tl-9",
        title: "Đã đóng yêu cầu",
        description: "Nhân viên xác nhận hoạt động ổn định và ký biên bản. Đóng ticket.",
        time: "2026-05-26T11:20:00Z",
        status: "CLOSED"
      }
    ]
  },
  {
    id: "TCK-8544",
    title: "Sóng mạng Wifi văn phòng 'Acme_5G' chập chờn mất kết nối",
    category: "OTHER",
    priority: "HIGH",
    status: "NEW",
    description: "Khu vực bàn làm việc của phòng Phát triển (dọc cửa sổ hướng Đông) sóng wifi Acme_5G bắt rất chập chờn, thường xuyên bị rớt kết nối đột ngột gây gián đoạn các buổi họp online Daily Standup. Điện thoại và laptop cá nhân đều gặp hiện tượng tương tự. Nhờ IT kiểm tra lại bộ phát Access Point ở góc cột.",
    creatorName: "Nguyễn Văn Hùng",
    creatorAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
    creatorRole: "DEVELOPER",
    creatorEmail: "hung.nguyen@acme.com",
    createdAt: "2026-05-29T09:00:00Z",
    comments: [],
    timeline: [
      {
        id: "tl-10",
        title: "Khởi tạo yêu cầu hỗ trợ",
        description: "Gửi báo cáo lỗi chập chờn sóng Wifi khu vực.",
        time: "2026-05-29T09:00:00Z",
        status: "NEW"
      }
    ]
  },
  {
    id: "TCK-8411",
    title: "VPN kết nối mạng nội bộ bị ngắt kết nối (Disconnection) liên tục",
    category: "SOFTWARE",
    priority: "HIGH",
    status: "IN_PROGRESS",
    description: "Khi tôi làm việc từ xa (Work from home) kết nối qua OpenVPN của công ty, cứ khoảng 15 phút lại bị ngắt kết nối một lần và báo lỗi TLS Key Negotiation Timeout. Điều này khiến tôi không thể push code hoặc kết nối SSH vào server dev một cách ổn định.",
    creatorName: "Phạm Văn Minh",
    creatorAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
    creatorRole: "DEVELOPER",
    creatorEmail: "minh.pham@acme.com",
    assigneeName: "Nguyễn Hoàng Nam",
    assigneeAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
    createdAt: "2026-05-28T16:45:00Z",
    comments: [],
    timeline: [
      {
        id: "tl-11",
        title: "Khởi tạo yêu cầu",
        description: "Yêu cầu xử lý lỗi phần mềm VPN VPN Connect.",
        time: "2026-05-28T16:45:00Z",
        status: "NEW"
      },
      {
        id: "tl-12",
        title: "Đang kiểm tra logs VPN",
        description: "IT Admin kiểm tra Logs trên VPN Gateway, nghi ngờ do cấu hình Keepalive timeout quá ngắn.",
        time: "2026-05-29T08:30:00Z",
        status: "IN_PROGRESS"
      }
    ]
  }
];

export default function TicketsPage() {
  const { currentRole, user } = useAuth();
  const isAdmin = currentRole === 'ADMIN';

  // 1. STATE DEFINITIONS
  const [tickets, setTickets] = useState<Ticket[]>([]);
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

  // Form states for creating a ticket
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<'HARDWARE' | 'SOFTWARE' | 'ACCESS_REQUEST' | 'EQUIPMENT' | 'OTHER'>('SOFTWARE');
  const [newPriority, setNewPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  const [newDescription, setNewDescription] = useState('');
  const [newAssignee, setNewAssignee] = useState('UNASSIGNED');

  // Comment state inside Detail view
  const [commentContent, setCommentContent] = useState('');

  // 2. LOAD/SAVE FROM LOCALSTORAGE
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('erp_system_tickets');
      if (stored) {
        try {
          setTickets(JSON.parse(stored));
        } catch (e) {
          console.error(e);
          setTickets(INITIAL_TICKETS);
        }
      } else {
        localStorage.setItem('erp_system_tickets', JSON.stringify(INITIAL_TICKETS));
        setTickets(INITIAL_TICKETS);
      }
    }
  }, []);

  const saveTickets = (updatedTickets: Ticket[]) => {
    setTickets(updatedTickets);
    localStorage.setItem('erp_system_tickets', JSON.stringify(updatedTickets));
  };

  // 3. ROLE-BASED FILTERING FOR TICKETS VIEW
  const getRoleFilteredTickets = () => {
    if (isAdmin) return tickets;
    return tickets.filter(t => t.creatorEmail === (user?.email || 'hung.nguyen@acme.com'));
  };

  // 4. APPLY SEARCH AND FILTER
  const getFilteredTickets = () => {
    const roleFiltered = getRoleFilteredTickets();
    return roleFiltered.filter((ticket) => {
      const matchesSearch = ticket.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            ticket.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            ticket.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory = categoryFilter === 'ALL' || ticket.category === categoryFilter;
      const matchesPriority = priorityFilter === 'ALL' || ticket.priority === priorityFilter;

      return matchesSearch && matchesCategory && matchesPriority;
    });
  };

  const filteredTickets = getFilteredTickets();

  const paginatedTickets = filteredTickets.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // 5. EVENT HANDLERS
  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDescription.trim()) {
      toast.error('Vui lòng điền đầy đủ tiêu đề và mô tả chi tiết lỗi.');
      return;
    }

    const newTicketId = `TCK-${Math.floor(1000 + Math.random() * 9000)}`;
    const assigneeDetails = newAssignee !== 'UNASSIGNED' ? {
      assigneeName: newAssignee === 'MINH' ? 'Phạm Văn Minh' : 'Nguyễn Hoàng Nam',
      assigneeAvatar: newAssignee === 'MINH' 
        ? "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150"
        : "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150"
    } : {};

    const newTicketItem: Ticket = {
      id: newTicketId,
      title: newTitle.trim(),
      category: newCategory,
      priority: newPriority,
      status: 'NEW',
      description: newDescription.trim(),
      creatorName: user?.fullName || 'Nguyễn Văn Hùng',
      creatorAvatar: user?.avatarUrl || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
      creatorRole: currentRole || 'DEVELOPER',
      creatorEmail: user?.email || 'hung.nguyen@acme.com',
      ...assigneeDetails,
      createdAt: new Date().toISOString(),
      comments: [],
      timeline: [
        {
          id: `tl-new-${Date.now()}`,
          title: "Khởi tạo yêu cầu hỗ trợ",
          description: `Yêu cầu hỗ trợ đã được tạo thành công bởi ${user?.fullName || 'Nguyễn Văn Hùng'}.`,
          time: new Date().toISOString(),
          status: "NEW"
        }
      ]
    };

    const updated = [newTicketItem, ...tickets];
    saveTickets(updated);
    
    setNewTitle('');
    setNewCategory('SOFTWARE');
    setNewPriority('MEDIUM');
    setNewDescription('');
    setNewAssignee('UNASSIGNED');
    setIsCreateOpen(false);

    toast.success(`Khởi tạo Ticket ${newTicketId} thành công! Kỹ thuật viên IT đã được thông báo.`);
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentContent.trim() || !selectedTicket) return;

    const newComment: Comment = {
      id: `c-new-${Date.now()}`,
      senderName: user?.fullName || 'Nguyễn Văn Hùng',
      senderAvatar: user?.avatarUrl || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
      senderRole: isAdmin ? 'IT SUPPORT' : (currentRole || 'MEMBER'),
      content: commentContent.trim(),
      createdAt: new Date().toISOString()
    };

    const updatedTickets = tickets.map((t) => {
      if (t.id === selectedTicket.id) {
        const newComments = [...t.comments, newComment];
        const newTimelineEvent: TimelineEvent = {
          id: `tl-c-${Date.now()}`,
          title: "Gửi phản hồi mới",
          description: `${newComment.senderName} (${newComment.senderRole}) đã bình luận thảo luận lỗi.`,
          time: new Date().toISOString(),
          status: t.status
        };
        const updatedTicket = {
          ...t,
          comments: newComments,
          timeline: [...t.timeline, newTimelineEvent]
        };
        setSelectedTicket(updatedTicket);
        return updatedTicket;
      }
      return t;
    });

    saveTickets(updatedTickets);
    setCommentContent('');
    toast.success('Gửi phản hồi trao đổi lỗi thành công.');
  };

  const handleUpdateStatus = (newStatus: Ticket['status']) => {
    if (!selectedTicket) return;

    const statusTranslations = {
      NEW: 'Mới tiếp nhận',
      IN_PROGRESS: 'Đang xử lý',
      RESOLVED: 'Đã giải quyết',
      CLOSED: 'Đã đóng yêu cầu'
    };

    const updatedTickets = tickets.map((t) => {
      if (t.id === selectedTicket.id) {
        const newTimelineEvent: TimelineEvent = {
          id: `tl-s-${Date.now()}`,
          title: `Chuyển trạng thái: ${statusTranslations[newStatus]}`,
          description: `Trạng thái yêu cầu đã được thay đổi bởi Admin/Kỹ thuật viên sang ${statusTranslations[newStatus]}.`,
          time: new Date().toISOString(),
          status: newStatus
        };
        const updatedTicket = {
          ...t,
          status: newStatus,
          timeline: [...t.timeline, newTimelineEvent]
        };
        setSelectedTicket(updatedTicket);
        return updatedTicket;
      }
      return t;
    });

    saveTickets(updatedTickets);
    toast.success(`Đã cập nhật trạng thái Ticket sang: ${statusTranslations[newStatus]}.`);
  };

  const handleAssignIT = (itUser: string) => {
    if (!selectedTicket) return;

    const name = itUser === 'MINH' ? 'Phạm Văn Minh' : 'Nguyễn Hoàng Nam';
    const avatar = itUser === 'MINH'
      ? "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150"
      : "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150";

    const updatedTickets = tickets.map((t) => {
      if (t.id === selectedTicket.id) {
        const newTimelineEvent: TimelineEvent = {
          id: `tl-a-${Date.now()}`,
          title: "Phân công kỹ thuật viên",
          description: `Kỹ thuật viên ${name} được chỉ định phụ trách hỗ trợ chính lỗi này.`,
          time: new Date().toISOString(),
          status: t.status
        };
        const updatedTicket = {
          ...t,
          assigneeName: name,
          assigneeAvatar: avatar,
          timeline: [...t.timeline, newTimelineEvent]
        };
        setSelectedTicket(updatedTicket);
        return updatedTicket;
      }
      return t;
    });

    saveTickets(updatedTickets);
    toast.success(`Đã gán kỹ thuật viên ${name} xử lý lỗi này.`);
  };

  const openTicketDetails = (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setIsDetailOpen(true);
  };

  const getTicketStats = () => {
    const roleFiltered = getRoleFilteredTickets();
    const active = roleFiltered.filter(t => t.status === 'NEW' || t.status === 'IN_PROGRESS').length;
    const resolved = roleFiltered.filter(t => t.status === 'RESOLVED').length;
    const total = roleFiltered.length;
    return { active, resolved, total };
  };

  const stats = getTicketStats();

  const categoryMeta = {
    HARDWARE: { label: 'Phần cứng', color: 'bg-rose-500/15 border-rose-500/35 text-rose-400 dark:bg-rose-950/40' },
    SOFTWARE: { label: 'Phần mềm', color: 'bg-indigo-500/15 border-indigo-500/35 text-indigo-400 dark:bg-indigo-950/40' },
    ACCESS_REQUEST: { label: 'Quyền truy cập', color: 'bg-violet-500/15 border-violet-500/35 text-violet-400 dark:bg-violet-950/40' },
    EQUIPMENT: { label: 'Thiết bị văn phòng', color: 'bg-amber-500/15 border-amber-500/35 text-amber-400 dark:bg-amber-950/40' },
    OTHER: { label: 'Yêu cầu khác', color: 'bg-zinc-500/15 border-zinc-500/35 text-zinc-400 dark:bg-zinc-950/40' },
  };

  const priorityMeta = {
    LOW: { label: 'Thấp', color: 'bg-zinc-900/50 text-zinc-400 border-zinc-800/80' },
    MEDIUM: { label: 'Trung bình', color: 'bg-blue-950/30 text-blue-400 border-blue-900/50' },
    HIGH: { label: 'Cao', color: 'bg-amber-950/40 text-amber-400 border-amber-900/50' },
    URGENT: { label: 'Khẩn cấp', color: 'bg-rose-950/50 text-rose-400 border-rose-900/50 animate-pulse' },
  };

  const statusMeta = {
    NEW: { label: 'Mới tiếp nhận', color: 'bg-blue-500/10 border-blue-500/30 text-blue-400', icon: <AlertCircle className="h-3.5 w-3.5" /> },
    IN_PROGRESS: { label: 'Đang xử lý', color: 'bg-amber-500/10 border-amber-500/30 text-amber-400', icon: <Clock className="h-3.5 w-3.5" /> },
    RESOLVED: { label: 'Đã giải quyết', color: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400', icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
    CLOSED: { label: 'Đã đóng', color: 'bg-zinc-500/10 border-zinc-500/30 text-zinc-400', icon: <XCircle className="h-3.5 w-3.5" /> },
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400">
              <Sparkles className="h-5 w-5" />
            </span>
            <h2 className="text-2xl font-black tracking-tight text-white">IT Helpdesk Support</h2>
          </div>
          <p className="text-xs text-zinc-400 max-w-xl">
            {isAdmin 
              ? 'Phân quyền Admin/IT: Tiếp nhận, gán kỹ thuật viên, trao đổi trực tuyến và theo dõi lịch sử xử lý ticket của doanh nghiệp.'
              : 'Gửi các yêu cầu sửa chữa phần cứng, cài đặt phần mềm hoặc đăng ký cấp thiết bị kỹ thuật.'}
          </p>
        </div>
        <Button 
          onClick={() => setIsCreateOpen(true)}
          className="rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 transition-all font-bold gap-1.5 py-3.5 px-5 text-xs shrink-0 self-start sm:self-auto shadow-lg shadow-white/5"
        >
          <Plus className="h-4 w-4" /> Tạo yêu cầu hỗ trợ
        </Button>
      </div>

      {/* Stats row - Highly refined Premium Glassmorphism Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {/* Card 1 */}
        <Card className="relative overflow-hidden bg-gradient-to-br from-zinc-900/60 to-zinc-950/80 border-zinc-800/80 hover:border-zinc-700/80 shadow-md transition-all duration-300 group rounded-2xl">
          <div className="absolute -right-10 -bottom-10 h-32 w-32 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/15 transition-all duration-300" />
          <CardContent className="p-6 flex items-center justify-between">
            <div className="space-y-2">
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Tổng số yêu cầu</p>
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
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Đang chờ & Đang xử lý</p>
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
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Đã giải quyết hoàn tất</p>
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
            placeholder="Tìm kiếm mã, tiêu đề, mô tả ticket..."
            className="pl-10 rounded-xl border-zinc-900 dark:bg-zinc-950 text-xs w-full focus-visible:ring-1 focus-visible:ring-indigo-500"
          />
        </div>
        {/* Priority filter */}
        <div className="w-full sm:w-44 shrink-0">
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="rounded-xl border-zinc-900 dark:bg-zinc-950 text-xs w-full">
              <SelectValue placeholder="Độ ưu tiên" />
            </SelectTrigger>
            <SelectContent className="dark:bg-zinc-950 dark:border-zinc-900 text-xs">
              <SelectItem value="ALL">Độ ưu tiên: Tất cả</SelectItem>
              <SelectItem value="LOW">Độ ưu tiên: Thấp</SelectItem>
              <SelectItem value="MEDIUM">Độ ưu tiên: Trung bình</SelectItem>
              <SelectItem value="HIGH">Độ ưu tiên: Cao</SelectItem>
              <SelectItem value="URGENT">Độ ưu tiên: Khẩn cấp</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {/* Category filter */}
        <div className="w-full sm:w-44 shrink-0">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="rounded-xl border-zinc-900 dark:bg-zinc-950 text-xs w-full">
              <SelectValue placeholder="Phân loại yêu cầu" />
            </SelectTrigger>
            <SelectContent className="dark:bg-zinc-950 dark:border-zinc-900 text-xs">
              <SelectItem value="ALL">Phân loại: Tất cả</SelectItem>
              <SelectItem value="HARDWARE">Phần cứng</SelectItem>
              <SelectItem value="SOFTWARE">Phần mềm</SelectItem>
              <SelectItem value="ACCESS_REQUEST">Quyền truy cập</SelectItem>
              <SelectItem value="EQUIPMENT">Thiết bị văn phòng</SelectItem>
              <SelectItem value="OTHER">Khác</SelectItem>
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
                <th className="py-4 px-6 w-24">Mã</th>
                <th className="py-4 px-4">Yêu cầu hỗ trợ / Phân loại</th>
                <th className="py-4 px-4">Người khởi tạo</th>
                <th className="py-4 px-4">Độ ưu tiên</th>
                <th className="py-4 px-4">Trạng thái</th>
                <th className="py-4 px-4">IT Phụ trách</th>
                <th className="py-4 px-4">Thời gian gửi</th>
                <th className="py-4 px-4 text-right">Tác vụ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900/60">
              {paginatedTickets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-zinc-500">
                    Không tìm thấy yêu cầu hỗ trợ nào khớp với bộ lọc tìm kiếm.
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
                            <img 
                              src={ticket.assigneeAvatar} 
                              alt={ticket.assigneeName} 
                              className="h-5 w-5 rounded-full object-cover border border-zinc-850"
                            />
                            <span className="font-bold text-zinc-300 text-xxs">{ticket.assigneeName}</span>
                          </div>
                        ) : (
                          <span className="text-xxs text-zinc-500 font-medium">Chưa phân công</span>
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
                          Xem chi tiết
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
              itemName="yêu cầu"
            />
          </div>
        )}
      </Card>

      {/* ==========================================
          MODAL: CREATE NEW SUPPORT TICKET
         ========================================== */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-xl dark:bg-zinc-950 dark:border-zinc-900 rounded-2xl p-6 shadow-2xl border-zinc-800">
          <form onSubmit={handleCreateTicket}>
            <DialogHeader className="mb-4">
              <DialogTitle className="text-base font-extrabold text-zinc-100 flex items-center gap-2">
                <TicketIcon className="h-4.5 w-4.5 text-indigo-400" />
                Gửi Yêu Cầu Hỗ Trợ Kỹ Thuật (IT Helpdesk)
              </DialogTitle>
              <DialogDescription className="text-xxs text-zinc-400">
                Hãy mô tả chi tiết lỗi phần cứng, phần mềm hoặc thiết bị văn phòng để bộ phận IT tiếp nhận xử lý nhanh nhất.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="tTitle" className="text-xs font-semibold text-zinc-300">Tiêu đề yêu cầu lỗi / Hỗ trợ</Label>
                <Input
                  id="tTitle"
                  placeholder="Ví dụ: Lỗi không thể kết nối mạng Wifi Acme_5G"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full focus-visible:ring-1 focus-visible:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="tCategory" className="text-xs font-semibold text-zinc-300">Phân loại lỗi</Label>
                  <Select 
                    value={newCategory} 
                    onValueChange={(val: any) => setNewCategory(val)}
                  >
                    <SelectTrigger id="tCategory" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800">
                      <SelectItem value="HARDWARE">Lỗi phần cứng (Màn hình, PC, dây cáp)</SelectItem>
                      <SelectItem value="SOFTWARE">Lỗi phần mềm (Hệ điều hành, Docker, VPN)</SelectItem>
                      <SelectItem value="ACCESS_REQUEST">Cấp quyền truy cập hệ thống</SelectItem>
                      <SelectItem value="EQUIPMENT">Đăng ký thiết bị văn phòng</SelectItem>
                      <SelectItem value="OTHER">Lỗi nghiệp vụ khác</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tPriority" className="text-xs font-semibold text-zinc-300">Độ ưu tiên</Label>
                  <Select 
                    value={newPriority} 
                    onValueChange={(val: any) => setNewPriority(val)}
                  >
                    <SelectTrigger id="tPriority" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800">
                      <SelectItem value="LOW">Thấp (Xử lý khi rảnh)</SelectItem>
                      <SelectItem value="MEDIUM">Trung bình (Bình thường)</SelectItem>
                      <SelectItem value="HIGH">Cao (Gián đoạn công việc cá nhân)</SelectItem>
                      <SelectItem value="URGENT">Khẩn cấp (Gián đoạn hệ thống lớn)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {isAdmin && (
                <div className="space-y-2">
                  <Label htmlFor="tAssign" className="text-xs font-semibold text-zinc-300">Chỉ định kỹ thuật viên phụ trách (Admin Only)</Label>
                  <Select value={newAssignee} onValueChange={setNewAssignee}>
                    <SelectTrigger id="tAssign" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800">
                      <SelectItem value="UNASSIGNED">Chưa phân công (IT tiếp nhận sau)</SelectItem>
                      <SelectItem value="MINH">Phạm Văn Minh (IT Support)</SelectItem>
                      <SelectItem value="NAM">Nguyễn Hoàng Nam (IT SysAdmin)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="tDesc" className="text-xs font-semibold text-zinc-300">Mô tả lỗi chi tiết</Label>
                <Textarea
                  id="tDesc"
                  placeholder="Hãy cung cấp mã lỗi, ảnh chụp màn hình đính kèm hoặc tình trạng thiết bị hiện tại để IT chuẩn bị thiết bị thay thế phù hợp..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs min-h-[100px] focus-visible:ring-1 focus-visible:ring-indigo-500"
                />
              </div>

              <div className="border border-dashed border-zinc-800 p-4 rounded-xl flex items-center justify-center gap-2 text-xxs text-zinc-500 cursor-pointer hover:bg-zinc-900/30 hover:border-zinc-700 transition-all">
                <Paperclip className="h-3.5 w-3.5 text-zinc-400" />
                <span>Kéo thả hoặc nhấn để chọn tệp tin đính kèm (Ảnh chụp lỗi màn hình, logs, file cấu hình)</span>
              </div>
            </div>

            <DialogFooter className="mt-6 flex justify-end gap-2">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsCreateOpen(false)}
                className="rounded-xl px-4 py-2.5 text-xs border-zinc-800"
              >
                Hủy bỏ
              </Button>
              <Button 
                type="submit" 
                className="rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-600 px-5 py-2.5 text-xs font-bold gap-1.5"
              >
                <Send className="h-3.5 w-3.5" /> Gửi yêu cầu hỗ trợ
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ==========================================
          MODAL: TICKET DETAILS & COMMENTS & TIMELINE
         ========================================== */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-4xl dark:bg-zinc-950 dark:border-zinc-900 rounded-2xl p-6 overflow-hidden flex flex-col max-h-[85vh] shadow-2xl border-zinc-800">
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
                  Gửi bởi: <strong className="text-zinc-200">{selectedTicket.creatorName}</strong> ({selectedTicket.creatorRole})
                  <span className="text-zinc-600">•</span>
                  Vào lúc: <span className="font-mono text-zinc-300">{new Date(selectedTicket.createdAt).toLocaleString('vi-VN')}</span>
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 overflow-y-auto pr-1 py-1 flex-1 min-h-0">
                {/* Left col: Detail Description & Comment Stream */}
                <div className="lg:col-span-2 space-y-6 flex flex-col min-h-0">
                  {/* Detailed Description content */}
                  <div className="bg-zinc-900/30 border border-zinc-900 p-4 rounded-xl space-y-2 shrink-0">
                    <h5 className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Nội dung chi tiết lỗi / Yêu cầu:</h5>
                    <p className="text-xs text-zinc-200 leading-relaxed whitespace-pre-line">
                      {selectedTicket.description}
                    </p>
                  </div>

                  {/* Comment Stream */}
                  <div className="flex-1 flex flex-col space-y-3 min-h-0">
                    <h5 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 shrink-0">
                      <MessageSquare className="h-3.5 w-3.5" /> Thảo luận lỗi trực tuyến ({selectedTicket.comments.length})
                    </h5>

                    {/* Messages scroll list */}
                    <div className="flex-1 border border-zinc-900 rounded-xl p-4 overflow-y-auto bg-zinc-950/40 space-y-4 max-h-[300px]">
                      {selectedTicket.comments.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500 py-10">
                          <MessageSquare className="h-7 w-7 text-zinc-700 mb-1.5" />
                          <p className="text-xxs max-w-xs leading-normal">Chưa có thảo luận nào. Hãy gửi phản hồi đầu tiên của bạn để trao đổi trực tiếp với bộ phận IT.</p>
                        </div>
                      ) : (
                        selectedTicket.comments.map((comment) => {
                          const isSupport = comment.senderRole === 'IT SUPPORT' || comment.senderRole === 'IT SYSTEM ADMIN' || comment.senderRole === 'ADMIN';
                          return (
                            <div key={comment.id} className="flex gap-3 items-start text-xs animate-in fade-in slide-in-from-bottom-2 duration-200">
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
                        placeholder="Nhập nội dung phản hồi, đặt câu hỏi hoặc gửi mã lỗi bổ sung..."
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs flex-1 focus-visible:ring-1 focus-visible:ring-indigo-500"
                      />
                      <Button 
                        type="submit" 
                        className="rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-600 px-4 py-2 text-xs font-bold gap-1 shrink-0"
                      >
                        <Send className="h-3.5 w-3.5" /> Gửi phản hồi
                      </Button>
                    </form>
                  </div>
                </div>

                {/* Right col: Assignee details, Actions & Timeline Events */}
                <div className="space-y-6">
                  {/* Status & Assignee Card */}
                  <Card className="dark:border-zinc-900 dark:bg-zinc-900/20 p-4.5 space-y-4 rounded-xl shadow-lg">
                    <div className="space-y-2">
                      <Label className="text-xxs font-bold text-zinc-400 uppercase tracking-wider block">Trạng thái yêu cầu</Label>
                      <div className="flex items-center justify-between">
                        <Badge className={`border text-xxs font-bold px-2.5 py-0.5 rounded-full ${statusMeta[selectedTicket.status].color}`}>
                          {statusMeta[selectedTicket.status].label}
                        </Badge>
                        
                        {/* Admin Action: Change status */}
                        {isAdmin && (
                          <Select 
                            value={selectedTicket.status} 
                            onValueChange={(val: any) => handleUpdateStatus(val)}
                          >
                            <SelectTrigger className="h-7.5 text-[10px] w-28 rounded-lg border-zinc-800 dark:bg-zinc-950">
                              <SelectValue placeholder="Đổi trạng thái" />
                            </SelectTrigger>
                            <SelectContent className="dark:bg-zinc-950 dark:border-zinc-900 border-zinc-800 text-[10px]">
                              <SelectItem value="NEW">Mới tiếp nhận</SelectItem>
                              <SelectItem value="IN_PROGRESS">Đang xử lý</SelectItem>
                              <SelectItem value="RESOLVED">Đã giải quyết</SelectItem>
                              <SelectItem value="CLOSED">Đã đóng</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2.5 border-t border-zinc-900 pt-4">
                      <Label className="text-xxs font-bold text-zinc-400 uppercase tracking-wider block">Kỹ thuật viên hỗ trợ</Label>
                      <div className="flex items-center justify-between flex-wrap gap-2.5">
                        {selectedTicket.assigneeName ? (
                          <div className="flex items-center gap-2">
                            <img 
                              src={selectedTicket.assigneeAvatar} 
                              alt={selectedTicket.assigneeName} 
                              className="h-7.5 w-7.5 rounded-full object-cover border border-zinc-800"
                            />
                            <div>
                              <div className="font-bold text-zinc-200 text-xxs">{selectedTicket.assigneeName}</div>
                              <div className="text-[8px] text-zinc-500 font-mono leading-none mt-0.5">IT SPECIALIST</div>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xxs text-zinc-500 font-medium">Chưa gán kỹ thuật viên</span>
                        )}

                        {/* Admin Action: Assign IT Specialist */}
                        {isAdmin && (
                          <Select 
                            onValueChange={(val) => handleAssignIT(val)}
                          >
                            <SelectTrigger className="h-7.5 text-[10px] w-28 rounded-lg border-zinc-800 dark:bg-zinc-950">
                              <SelectValue placeholder="Phân công IT" />
                            </SelectTrigger>
                            <SelectContent className="dark:bg-zinc-950 dark:border-zinc-900 border-zinc-800 text-[10px]">
                              <SelectItem value="MINH">Phạm Văn Minh (IT Support)</SelectItem>
                              <SelectItem value="NAM">Nguyễn Hoàng Nam (IT SysAdmin)</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                    </div>
                  </Card>

                  {/* Vertical Timeline logs */}
                  <div className="space-y-3">
                    <h5 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Dòng thời gian xử lý (Timeline):</h5>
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
                <Button 
                  onClick={() => setIsDetailOpen(false)}
                  className="rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 transition-all font-bold py-2.5 px-4 text-xs"
                >
                  Đóng cửa sổ
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
