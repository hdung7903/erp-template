"use client"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { ChevronsUpDownIcon, BadgeCheckIcon, BellIcon, LogOutIcon, SettingsIcon } from "lucide-react"
import { useAuth } from "@/hooks/use-auth"
import Link from "next/link"
import { useI18n } from '@/lib/i18n';

export function NavUser({
  user,
}: {
  user: {
    name: string
    email: string
    avatar: string
  }
}) {
  const { t } = useI18n();
  const { isMobile } = useSidebar()
  const { logout, presence, updateUserPresence } = useAuth()

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <div className="relative shrink-0">
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage src={user.avatar} alt={user.name} />
                  <AvatarFallback className="rounded-lg">CN</AvatarFallback>
                </Avatar>
                <span className={`absolute -bottom-0.5 -right-0.5 block h-2.5 w-2.5 rounded-full border-2 border-white dark:border-zinc-950 ring-0 ${
                  presence === 'online' ? 'bg-emerald-500' :
                  presence === 'busy' ? 'bg-rose-500' :
                  presence === 'away' ? 'bg-amber-500' : 'bg-zinc-400'
                }`} />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight pl-1">
                <span className="truncate font-medium">{user.name}</span>
                <span className="truncate text-xs">{user.email}</span>
              </div>
              <ChevronsUpDownIcon className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-56"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <div className="relative shrink-0">
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarImage src={user.avatar} alt={user.name} />
                    <AvatarFallback className="rounded-lg">CN</AvatarFallback>
                  </Avatar>
                  <span className={`absolute -bottom-0.5 -right-0.5 block h-2.5 w-2.5 rounded-full border-2 border-white dark:border-zinc-950 ring-0 ${
                    presence === 'online' ? 'bg-emerald-500' :
                    presence === 'busy' ? 'bg-rose-500' :
                    presence === 'away' ? 'bg-amber-500' : 'bg-zinc-400'
                  }`} />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight pl-1">
                  <span className="truncate font-medium">{user.name}</span>
                  <span className="truncate text-xs">{user.email}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <div className="px-2 py-1 text-[9px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">{t('common.availabilityStatus')}</div>
              <DropdownMenuItem onClick={() => updateUserPresence('online')} className="flex items-center gap-2.5 cursor-pointer text-xs h-8">
                <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                <span className={presence === 'online' ? 'font-bold text-zinc-900 dark:text-zinc-50' : 'text-zinc-600 dark:text-zinc-400'}>{t('common.online2')}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateUserPresence('busy')} className="flex items-center gap-2.5 cursor-pointer text-xs h-8">
                <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0" />
                <span className={presence === 'busy' ? 'font-bold text-zinc-900 dark:text-zinc-50' : 'text-zinc-600 dark:text-zinc-400'}>{t('common.busyDoNotDisturb')}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateUserPresence('away')} className="flex items-center gap-2.5 cursor-pointer text-xs h-8">
                <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                <span className={presence === 'away' ? 'font-bold text-zinc-900 dark:text-zinc-50' : 'text-zinc-600 dark:text-zinc-400'}>{t('common.absent')}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateUserPresence('offline')} className="flex items-center gap-2.5 cursor-pointer text-xs h-8">
                <span className="h-2 w-2 rounded-full bg-zinc-400 shrink-0" />
                <span className={presence === 'offline' ? 'font-bold text-zinc-900 dark:text-zinc-50' : 'text-zinc-600 dark:text-zinc-400'}>{t('common.offlineHidden')}</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem asChild className="cursor-pointer">
                <Link href="/profile" className="flex items-center gap-2 w-full">
                  <BadgeCheckIcon className="h-4 w-4" />
                  <span>{t('header.profile')}</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="cursor-pointer">
                <Link href="/settings" className="flex items-center gap-2 w-full">
                  <SettingsIcon className="h-4 w-4" />
                  <span>{t('common.systemSettings')}</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="cursor-pointer">
                <Link href="/dashboard" className="flex items-center gap-2 w-full">
                  <BellIcon className="h-4 w-4" />
                  <span>{t('common.personalNotifications')}</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout} className="text-rose-600 dark:text-rose-400 focus:bg-rose-50 dark:focus:bg-rose-950/20 cursor-pointer">
              <LogOutIcon />
              {t('common.signOut')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
