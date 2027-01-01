"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth } from "@/hooks/use-auth"
import { useI18n } from "@/lib/i18n"
import { useDemoLockdown } from "@/hooks/use-demo-lockdown"
import { NavUser } from "@/components/nav-user"
import { BuildInfo } from "@/components/build-info"
import { TeamSwitcher } from "@/components/team-switcher"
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
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import {
  Users,
  FolderKanban,
  CalendarCheck,
  Clock,
  Timer,
  FileText,
  Calendar,
  MessageSquare,
  LayoutDashboard,
  Shield,
  History,
  Briefcase,
  Ticket,
  Gauge,
  Receipt,
  Search,
  Wallet,
  SlidersHorizontal,
  FileSpreadsheet,
} from "lucide-react"
import {
} from "@/components/ui/select"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user } = useAuth()
  const { locked } = useDemoLockdown()
  const { t } = useI18n()
  const pathname = usePathname()

  const teams = [
    {
      name: "HDWorkspace",
      logo: <Briefcase className="h-4.5 w-4.5 text-indigo-500" />,
      plan: (["ADMIN", "HR_MANAGER", "PROJECT_MANAGER", "DEVELOPER"] as const).includes(user?.role?.name as never)
        ? t(`role.${user?.role?.name as "ADMIN"}`)
        : t("role.member"),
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
      label: t("nav.group.admin"),
      items: [
        {
          title: t("nav.overview"),
          url: "/dashboard",
          icon: <LayoutDashboard className="h-4 w-4" />,
          allowedPermissions: ["ADMIN_DASHBOARD"],
        },
        {
          title: t("nav.roles"),
          url: "/settings?tab=roles",
          icon: <Shield className="h-4 w-4" />,
          allowedRoles: ["ADMIN"],
        },
        {
          title: t("nav.auditLogs"),
          url: "/audit-logs",
          icon: <History className="h-4 w-4" />,
          allowedPermissions: ["ADMIN_DASHBOARD"],
        },
      ]
    },
    {
      label: t("nav.group.hr"),
      items: [
        {
          title: t("nav.employees"),
          url: "/hrm/employees",
          icon: <Users className="h-4 w-4" />,
          allowedPermissions: ["USER_VIEW"],
        },
        {
          title: t("nav.contracts"),
          url: "/hrm/contracts",
          icon: <FileText className="h-4 w-4" />,
          allowedPermissions: ["CONTRACT_VIEW"],
        },
        {
          title: t("nav.leaves"),
          url: "/hrm/leaves",
          icon: <CalendarCheck className="h-4 w-4" />,
        },
        {
          title: t("nav.timekeeping"),
          url: "/hrm/timekeeping",
          icon: <Clock className="h-4 w-4" />,
        },
        {
          title: t("nav.payroll"),
          url: "/hrm/payroll",
          icon: <Wallet className="h-4 w-4" />,
          allowedPermissions: ["PAYROLL_VIEW"],
        },
        {
          title: t("nav.payrollSettings"),
          url: "/hrm/payroll/settings",
          icon: <SlidersHorizontal className="h-4 w-4" />,
          allowedPermissions: ["PAYROLL_MANAGE"],
        },
        {
          title: t("nav.myPayslips"),
          url: "/profile/payslips",
          icon: <FileSpreadsheet className="h-4 w-4" />,
        },
      ]
    },
    {
      label: t("nav.group.projects"),
      items: [
        {
          title: t("nav.projects"),
          url: "/projects",
          icon: <FolderKanban className="h-4 w-4" />,
        },
        {
          title: t("nav.timesheet"),
          url: "/timesheet",
          icon: <Timer className="h-4 w-4" />,
          allowedPermissions: ["WORKLOG_LOG"],
        },
        {
          title: t("nav.issues"),
          url: "/issues",
          icon: <Search className="h-4 w-4" />,
        },
        {
          title: t("nav.resources"),
          url: "/resources",
          icon: <Gauge className="h-4 w-4" />,
          allowedPermissions: ["RESOURCE_VIEW"],
        },
        {
          title: t("nav.billing"),
          url: "/billing",
          icon: <Receipt className="h-4 w-4" />,
          allowedPermissions: ["BILLING_VIEW"],
        },
      ]
    },
    {
      label: t("nav.group.utilities"),
      items: [
        {
          title: t("nav.calendar"),
          url: "/calendar",
          icon: <Calendar className="h-4 w-4" />,
        },
        {
          title: t("nav.tickets"),
          url: "/tickets",
          icon: <Ticket className="h-4 w-4" />,
        },
      ]
    },
    {
      label: t("nav.group.work"),
      items: [
        {
          title: t("nav.chat"),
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
        {sidebarGroups
          // Public demo: realtime chat is disabled, so its nav entry (and any emptied group) is hidden
          .map((g) => ({ ...g, items: g.items.filter((i) => !(locked && i.url === "/chat")) }))
          .filter((g) => g.items.length > 0)
          .map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="text-zinc-500 dark:text-zinc-400 font-semibold uppercase tracking-wider text-xxs px-3">
              {group.label}
            </SidebarGroupLabel>
            <SidebarMenu>
              {group.items.map((item) => {
                // A more specific sibling (e.g. /hrm/payroll/settings) takes the highlight from its parent.
                const moreSpecific = group.items.some(
                  (o) => o.url !== item.url && o.url.startsWith(item.url) && pathname.startsWith(o.url)
                )
                const isActive = pathname === item.url || (item.url !== "/" && pathname.startsWith(item.url) && !moreSpecific)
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
        <BuildInfo />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
