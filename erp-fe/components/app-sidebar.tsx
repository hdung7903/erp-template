"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth, MockRoleName } from "@/hooks/use-auth"
import { NavUser } from "@/components/nav-user"
import { TeamSwitcher } from "@/components/team-switcher"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { PermissionGate } from "@/components/shared/permission-gate"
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
  Timer,
  FileText,
  Calendar,
  MessageSquare,
  LayoutDashboard,
  Shield,
  Briefcase,
  Terminal,
  Ticket,
  Gauge,
  Receipt,
  Search,
} from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user } = useAuth()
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
  interface SidebarItem {
    title: string;
    url: string;
    icon: React.ReactNode;
    allowedPermissions?: string[];
    allowedRoles?: string[];
  }

  interface SidebarGroupData {
    label: string;
    items: SidebarItem[];
  }

  const sidebarGroups: SidebarGroupData[] = [
    {
      label: "Quản trị hệ thống",
      items: [
        {
          title: "Tổng quan hệ thống",
          url: "/dashboard",
          icon: <LayoutDashboard className="h-4 w-4" />,
          allowedPermissions: ["ADMIN_DASHBOARD"],
        },
        {
          title: "Vai trò & Phân quyền",
          url: "/settings?tab=roles",
          icon: <Shield className="h-4 w-4" />,
          allowedRoles: ["ADMIN"],
        },
      ]
    },
    {
      label: "Quản lý nhân sự",
      items: [
        {
          title: "Hồ sơ Nhân viên",
          url: "/hrm/employees",
          icon: <Users className="h-4 w-4" />,
          allowedPermissions: ["USER_VIEW"],
        },
        {
          title: "Hợp đồng & Lương",
          url: "/hrm/contracts",
          icon: <FileText className="h-4 w-4" />,
          allowedPermissions: ["CONTRACT_VIEW"],
        },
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
          title: "Timesheet & Chi phí",
          url: "/timesheet",
          icon: <Timer className="h-4 w-4" />,
          allowedPermissions: ["WORKLOG_LOG"],
        },
        {
          title: "Tìm kiếm issue",
          url: "/issues",
          icon: <Search className="h-4 w-4" />,
        },
        {
          title: "Kế hoạch nguồn lực",
          url: "/resources",
          icon: <Gauge className="h-4 w-4" />,
          allowedPermissions: ["RESOURCE_VIEW"],
        },
        {
          title: "Khách hàng & Doanh thu",
          url: "/billing",
          icon: <Receipt className="h-4 w-4" />,
          allowedPermissions: ["BILLING_VIEW"],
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
          allowedPermissions: ["CHAT_WRITE"],
        },
      ]
    }
  ]


  // ACTIVE DYNAMIC USER DATA
  const navUser = user
    ? {
        name: user.fullName,
        email: user.email,
        avatar: user.avatarUrl || "",
      }
    : {
        name: "hdung7903 User",
        email: "user@hdung7903.id.vn",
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
                  <PermissionGate
                    key={item.title}
                    allowedPermissions={item.allowedPermissions}
                    allowedRoles={item.allowedRoles}
                  >
                    <SidebarMenuItem>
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
                  </PermissionGate>
                )
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}


      </SidebarContent>

      {/* 4. Footer - Profile Actions */}
      <SidebarFooter>
        <NavUser user={navUser} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
