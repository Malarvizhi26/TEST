"use client"

import { usePathname, useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import Link from "next/link"
import {
  Landmark,
  LayoutDashboard,
  Wallet,
  IndianRupee,
  ClipboardList,
  History,
  LogOut,
  Bell,
  UserCircle,
  ChevronDown,
  Clock,
  TrendingUp,
  Zap,
  Settings,
  Users,
  MapPin,
} from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { getCurrentUser } from "@/lib/api-client"

const mainNavItems = [
  {
    title: "Dashboard",
    url: "/agent/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Loan Applications",
    url: "/agent/loan-applications",
    icon: ClipboardList,
  },
  {
    title: "Assigned Loans",
    url: "/agent/loans",
    icon: Wallet,
  },
  {
    title: "Collect Payment",
    url: "/agent/collect",
    icon: IndianRupee,
  },
  {
    title: "Today's Summary",
    url: "/agent/summary",
    icon: ClipboardList,
  },
  {
    title: "Pending Dues",
    url: "/agent/pending",
    icon: Clock,
  },
  {
    title: "History",
    url: "/agent/history",
    icon: History,
  },
  {
    title: "Performance",
    url: "/agent/performance",
    icon: TrendingUp,
  },
  {
    title: "Quick Actions",
    url: "/agent/actions",
    icon: Zap,
  },
]

const systemNavItems = [
  {
    title: "Notifications",
    url: "/agent/notifications",
    icon: Bell,
  },
  {
    title: "Settings",
    url: "/agent/settings",
    icon: Settings,
  },
]

export function AgentSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const [userName, setUserName] = useState("Agent")
  const [userInitials, setUserInitials] = useState("A")

  useEffect(() => {
    loadUser()
  }, [])

  const loadUser = async () => {
    const response = await getCurrentUser()
    if (response.success && response.data) {
      const name = response.data.username || response.data.name || "Agent"
      setUserName(name)
      setUserInitials(name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2))
    }
  }

  const handleLogout = async () => {
    try {
      await fetch("http://127.0.0.1:8000/api/logout/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Token ${localStorage.getItem("token")}`
        }
      })
    } catch (error) {
      console.error("Logout error:", error)
    } finally {
      localStorage.removeItem("token")
      localStorage.removeItem("user")
      localStorage.removeItem("isAuthenticated")
      router.push("/")
    }
  }

  return (
    <Sidebar className="border-r border-sidebar-border">
      <SidebarHeader className="p-4">
        <Link href="/agent/dashboard" className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-sidebar-primary flex items-center justify-center">
            <Landmark className="h-5 w-5 text-sidebar-primary-foreground" />
          </div>
          <span className="text-xl font-bold tracking-tight text-sidebar-foreground">
            LoanFlow
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Collection Agent</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.url}
                    tooltip={item.title}
                  >
                    <Link href={item.url}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel>System</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {systemNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.url}
                    tooltip={item.title}
                  >
                    <Link href={item.url}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild suppressHydrationWarning>
                <SidebarMenuButton className="h-auto py-2" suppressHydrationWarning>
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground text-xs">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col items-start text-left">
                    <span className="text-sm font-medium text-sidebar-foreground">{userName}</span>
                    <span className="text-xs text-sidebar-foreground/60">Collection Agent</span>
                  </div>
                  <ChevronDown className="ml-auto h-4 w-4 text-sidebar-foreground/60" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56" suppressHydrationWarning>
                <DropdownMenuItem>
                  <UserCircle className="mr-2 h-4 w-4" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Bell className="mr-2 h-4 w-4" />
                  Notifications
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive" onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
