"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth, MockRoleName } from "@/hooks/use-auth"
import { NavUser } from "@/components/nav-user"
import { TeamSwitcher } from "@/components/team-switcher"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import {
  Users,
  FolderKanban,
  CalendarCheck,
  Clock,
  Sparkles,
  RefreshCw,
  FolderDot,
  FileText,
  Calendar,
  MessageSquare,
  LayoutDashboard,
  Shield,
  Briefcase,
  Terminal,
  Ticket,
} from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user, currentRole, switchRole, hasPermission, roles = [] } = useAuth()
  const pathname = usePathname()

  // MOCK TEAMS/DEPARTMENTS
  const teams = [
    {
      name: "Ban Giám Đốc",
      logo: <Shield className="h-4.5 w-4.5 text-amber-500" />,
      plan: "Director Board",
    },
    {
      name: "Phòng Phát triển",
      logo: <Terminal className="h-4.5 w-4.5 text-indigo-500" />,
      plan: "Development Dept",
    },
    {
      name: "Hành chính Nhân sự",
      logo: <Briefcase className="h-4.5 w-4.5 text-rose-500" />,
      plan: "HR Department",
    },
  ]

  // DYNAMIC NAVIGATION ITEMS IN SECTIONS
  const sidebarGroups = [
    {
      label: "Quản trị hệ thống",
      items: [
        {
          title: "Tổng quan hệ thống",
          url: "/dashboard",
          icon: <LayoutDashboard className="h-4 w-4" />,
        },
        {
          title: "Vai trò & Phân quyền",
          url: "/settings?tab=roles",
          icon: <Shield className="h-4 w-4" />,
        },
      ]
    },
    {
      label: "Quản lý nhân sự",
      items: [
        ...(hasPermission("USER_VIEW")
          ? [{ title: "Hồ sơ Nhân viên", url: "/hrm/employees", icon: <Users className="h-4 w-4" /> }]
          : []),
        ...(hasPermission("CONTRACT_VIEW")
          ? [{ title: "Hợp đồng & Lương", url: "/hrm/contracts", icon: <FileText className="h-4 w-4" /> }]
          : []),
        {
          title: "Đơn xin Nghỉ phép",
          url: "/hrm/leaves",
          icon: <CalendarCheck className="h-4 w-4" />,
        },
        {
          title: "Bảng chấm công",
          url: "/hrm/timekeeping",
          icon: <Clock className="h-4 w-4" />,
        },
      ]
    },
    {
      label: "Quản lý dự án",
      items: [
        {
          title: "Danh sách Dự án",
          url: "/projects",
          icon: <FolderKanban className="h-4 w-4" />,
        },
        {
          title: "Bảng Kanban Board",
          url: "/projects/ERP/board",
          icon: <FolderDot className="h-4 w-4 text-zinc-500" />,
        },
      ]
    },
    {
      label: "Tiện ích",
      items: [
        {
          title: "Lịch biểu & Phòng họp",
          url: "/calendar",
          icon: <Calendar className="h-4 w-4" />,
        },
        {
          title: "Hỗ trợ & Yêu cầu",
          url: "/tickets",
          icon: <Ticket className="h-4 w-4" />,
        },
      ]
    },
    {
      label: "Công tác",
      items: [
        {
          title: "Chat nội bộ trực tuyến",
          url: "/chat",
          icon: <MessageSquare className="h-4 w-4" />,
        },
      ]
    }
  ].filter(group => group.items.length > 0)

  // MOCK PERSONAL CHATS / DIRECT MESSAGES
  const recentMessages = [
    {
      id: "bich",
      name: "Trần Thị Bích",
      message: "Cảm ơn anh...",
      status: "online",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
    },
    {
      id: "minh",
      name: "Phạm Văn Minh",
      message: "Đơn đã duyệt chưa ạ?",
      status: "busy",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
    },
    {
      id: "nam",
      name: "Nguyễn Hoàng Nam",
      message: "Hôm nay em xin đi muộn",
      status: "offline",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
    },
  ]

  // ACTIVE DYNAMIC USER DATA
  const navUser = user
    ? {
        name: user.fullName,
        email: user.email,
        avatar: user.avatarUrl || "",
      }
    : {
        name: "Acme User",
        email: "user@erp.com",
        avatar: "",
      }

  return (
    <Sidebar collapsible="icon" {...props}>
      {/* 1. Header - Division switcher */}
      <SidebarHeader>
        <TeamSwitcher teams={teams} />
      </SidebarHeader>

      {/* 2. Content - Core Business Areas */}
      <SidebarContent>
        {sidebarGroups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="text-zinc-500 dark:text-zinc-400 font-semibold uppercase tracking-wider text-xxs px-3">
              {group.label}
            </SidebarGroupLabel>
            <SidebarMenu>
              {group.items.map((item) => {
                const isActive = pathname === item.url || (item.url !== "/" && pathname.startsWith(item.url))
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.title}
                      className="px-3 py-2 rounded-xl transition-all duration-200"
                    >
                      <Link
                        href={item.url}
                        className={cn(
                          "flex items-center gap-2.5 w-full font-medium transition-colors duration-200",
                          isActive
                            ? "text-zinc-900 dark:text-zinc-100 font-semibold"
                            : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                        )}
                      >
                        <span className={cn(
                          "transition-colors duration-200 flex items-center justify-center shrink-0",
                          isActive
                            ? "text-zinc-900 dark:text-zinc-100"
                            : "text-zinc-400 dark:text-zinc-500"
                        )}>
                          {item.icon}
                        </span>
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}

        {/* Recent Messages list replacing Projects section */}
        <SidebarGroup className="group-data-[collapsible=icon]:hidden border-t border-zinc-100 dark:border-zinc-800 pt-4 mt-2">
          <SidebarGroupLabel className="text-zinc-500 dark:text-zinc-400 font-semibold uppercase tracking-wider text-xxs px-3 mb-1">
            Tin nhắn gần đây
          </SidebarGroupLabel>
          <SidebarMenu>
            {recentMessages.map((msg) => (
              <SidebarMenuItem key={msg.id}>
                <SidebarMenuButton
                  asChild
                  className="h-12 hover:bg-zinc-50 dark:hover:bg-zinc-900/40 rounded-xl transition-all duration-200 px-3"
                >
                  <Link href={`/chat/dm/${msg.id}`} className="flex items-center gap-3 w-full py-1">
                    <div className="relative flex h-8 w-8 shrink-0">
                      <Avatar className="h-8 w-8 border border-zinc-100 dark:border-zinc-800">
                        <AvatarImage src={msg.avatar} alt={msg.name} />
                        <AvatarFallback className="text-xs font-bold bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {msg.name.split(" ").pop()?.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <span className={`absolute bottom-0 right-0 block h-2 w-2 rounded-full ring-1.5 ring-white dark:ring-zinc-950 ${
                        msg.status === "online" ? "bg-emerald-500" :
                        msg.status === "busy" ? "bg-amber-500" : "bg-zinc-400"
                      }`} />
                    </div>
                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-50 truncate leading-snug">
                        {msg.name}
                      </span>
                      <span className="text-xxs text-zinc-400 dark:text-zinc-500 truncate leading-normal">
                        {msg.message}
                      </span>
                    </div>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>

        {/* 3. Role Switcher for Dynamic Simulation Testing in the Sidebar! */}
        <SidebarGroup className="group-data-[collapsible=icon]:hidden mt-auto border-t border-zinc-100 dark:border-zinc-800 pt-4">
          <SidebarGroupLabel className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 mb-1 px-3">
            <RefreshCw className="h-3.5 w-3.5 animate-spin-slow text-amber-500" />
            GIẢ LẬP PHÂN QUYỀN
          </SidebarGroupLabel>
          <SidebarGroupContent className="px-3 py-1">
            <Select
              value={currentRole || "ADMIN"}
              onValueChange={(val) => switchRole(val)}
            >
              <SelectTrigger className="w-full h-8 text-xs font-semibold rounded-lg border-zinc-200 dark:border-zinc-800 dark:bg-zinc-950">
                <SelectValue placeholder="Chọn vai trò" />
              </SelectTrigger>
              <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800">
                {(roles && roles.length > 0 ? roles : [
                  { id: 'r-admin', name: 'ADMIN' },
                  { id: 'r-hr', name: 'HR_MANAGER' },
                  { id: 'r-pm', name: 'PROJECT_MANAGER' },
                  { id: 'r-dev', name: 'DEVELOPER' }
                ]).map((r) => (
                  <SelectItem key={r.id} value={r.name} className="text-xs font-medium">
                    {r.name === 'ADMIN' ? '🛡️ Admin BOD' :
                     r.name === 'HR_MANAGER' ? '💼 HR Manager' :
                     r.name === 'PROJECT_MANAGER' ? '📋 Project Manager' :
                     r.name === 'DEVELOPER' ? '💻 Team Member' :
                     `👤 ${r.name}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* 4. Footer - Profile Actions */}
      <SidebarFooter>
        <NavUser user={navUser} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
