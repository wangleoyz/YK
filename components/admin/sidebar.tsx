"use client"

import { useState, useEffect, Fragment } from "react"
import { cn } from "@/lib/utils"
import { getDashboardStats } from "@/lib/api"
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  CreditCard,
  FileCheck,
  GraduationCap,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  BookOpen,
  Bell,
  LogOut,
  FolderTree,
  Shield,
  GitBranch,
  Building2,
  Truck,
  Video,
  FileQuestion,
  FileBarChart,
  ShoppingCart,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"

export type AdminPage =
  | "dashboard"
  | "master"
  | "students"
  | "enterpriseCustomers"
  | "suppliers"
  | "permission"
  | "applications"
  | "payments"
  | "audit"
  | "exam"
  | "workflow"
  | "statistics"
  | "settings"
  | "learnCourses"
  | "learnQuestions"
  | "learnPapers"
  | "learnStats"
  | "learnOrders"

interface NavItem {
  id: AdminPage
  label: string
  icon: React.ElementType
  badge?: number
}

interface NavGroup {
  id: string
  label: string
  icon: React.ElementType
  items: NavItem[]
}

const navItemMeta: NavItem[] = [
  { id: "master", label: "基础档案", icon: FolderTree },
  { id: "students", label: "学员管理", icon: Users },
  { id: "enterpriseCustomers", label: "企业客户档案", icon: Building2 },
  { id: "suppliers", label: "供应商档案", icon: Truck },
  { id: "applications", label: "报名管理", icon: ClipboardList, badge: 12 },
  { id: "payments", label: "支付管理", icon: CreditCard },
  { id: "audit", label: "资料审核", icon: FileCheck, badge: 8 },
  { id: "exam", label: "考务管理", icon: GraduationCap },
  { id: "learnCourses", label: "课程管理", icon: Video },
  { id: "learnQuestions", label: "题库管理", icon: FileQuestion },
  { id: "learnPapers", label: "试卷管理", icon: FileBarChart },
  { id: "learnStats", label: "学习统计", icon: BarChart3 },
  { id: "learnOrders", label: "课程订单", icon: ShoppingCart },
  { id: "permission", label: "权限管理", icon: Shield },
  { id: "workflow", label: "流程配置", icon: GitBranch },
]

const navGroups: NavGroup[] = [
  {
    id: "archive",
    label: "基础档案",
    icon: FolderTree,
    items: navItemMeta.filter((n) => ["master", "students", "enterpriseCustomers", "suppliers"].includes(n.id)),
  },
  {
    id: "apply",
    label: "报名考务",
    icon: ClipboardList,
    items: navItemMeta.filter((n) => ["applications", "payments", "audit", "exam"].includes(n.id)),
  },
  {
    id: "learn",
    label: "在线学习",
    icon: Video,
    items: navItemMeta.filter((n) => ["learnCourses", "learnQuestions", "learnPapers", "learnStats", "learnOrders"].includes(n.id)),
  },
  {
    id: "system",
    label: "系统配置",
    icon: Settings,
    items: navItemMeta.filter((n) => ["permission", "workflow"].includes(n.id)),
  },
]

interface SidebarProps {
  activePage: AdminPage
  onNavigate: (page: AdminPage) => void
}

const groupIdByPage: Record<AdminPage, string | null> = {
  dashboard: null,
  master: "archive",
  students: "archive",
  enterpriseCustomers: "archive",
  suppliers: "archive",
  applications: "apply",
  payments: "apply",
  audit: "apply",
  exam: "apply",
  learnCourses: "learn",
  learnQuestions: "learn",
  learnPapers: "learn",
  learnStats: "learn",
  learnOrders: "learn",
  permission: "system",
  workflow: "system",
  statistics: null,
  settings: null,
}

const defaultOpenGroups = (activePage: AdminPage): Record<string, boolean> => {
  const gid = groupIdByPage[activePage]
  return { archive: true, apply: true, learn: true, system: true, ...(gid ? { [gid]: true } : {}) }
}

export function Sidebar({ activePage, onNavigate }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [badgeCounts, setBadgeCounts] = useState<{ applications?: number; audit?: number } | null>(null)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => defaultOpenGroups(activePage))

  useEffect(() => {
    getDashboardStats().then((res) => {
      if (res.code === 200 && res.data) {
        const d = res.data as { unpaidCount?: number; pendingAudit?: number; todayApply?: number }
        setBadgeCounts({
          applications: d.unpaidCount ?? d.todayApply ?? 0,
          audit: d.pendingAudit ?? 0,
        })
      } else {
        setBadgeCounts({})
      }
    }).catch(() => setBadgeCounts({}))
  }, [])

  useEffect(() => {
    const gid = groupIdByPage[activePage]
    if (gid) setOpenGroups((prev) => (prev[gid] ? prev : { ...prev, [gid]: true }))
  }, [activePage])

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const getBadge = (item: NavItem): number => {
    if (item.id === "applications") return badgeCounts?.applications ?? item.badge ?? 0
    if (item.id === "audit") return badgeCounts?.audit ?? item.badge ?? 0
    return item.badge ?? 0
  }

  const renderItem = (item: NavItem, indent = false) => {
    const Icon = item.icon
    const isActive = activePage === item.id
    return (
      <button
        onClick={() => onNavigate(item.id)}
        className={cn(
          "w-full flex items-center gap-3 rounded-lg text-sm font-medium transition-all duration-150 group relative",
          indent ? "pl-9 pr-3 py-2" : "px-3 py-2.5",
          isActive
            ? "bg-primary text-primary-foreground"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
        )}
        title={collapsed ? item.label : undefined}
      >
        <Icon className={cn("w-[18px] h-[18px] shrink-0", isActive ? "text-primary-foreground" : "text-sidebar-foreground/60 group-hover:text-sidebar-foreground")} />
        {!collapsed && (
          <>
            <span className="flex-1 text-left">{item.label}</span>
            {(item.id === "applications" || item.id === "audit") && (
              <Badge className="h-5 min-w-5 px-1 text-xs bg-red-500 text-white border-0 rounded-full">
                {getBadge(item)}
              </Badge>
            )}
            {item.id !== "applications" && item.id !== "audit" && (item.badge ?? 0) > 0 && (
              <Badge className="h-5 min-w-5 px-1 text-xs bg-red-500 text-white border-0 rounded-full">
                {item.badge}
              </Badge>
            )}
          </>
        )}
        {collapsed && ((item.id === "applications" || item.id === "audit") ? getBadge(item) > 0 : (item.badge ?? 0) > 0) && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500" />
        )}
      </button>
    )
  }

  return (
    <aside
      className={cn(
        "relative flex flex-col h-screen bg-sidebar text-sidebar-foreground transition-all duration-300 shrink-0",
        collapsed ? "w-16" : "w-60"
      )}
    >
      {/* Logo */}
      <div className={cn(
        "flex items-center gap-3 px-4 py-5 border-b border-sidebar-border",
        collapsed && "justify-center px-0"
      )}>
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary shrink-0">
          <BookOpen className="w-5 h-5 text-primary-foreground" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="text-sm font-bold text-sidebar-foreground leading-tight">益康管理系统</p>
            <p className="text-xs text-sidebar-foreground/50 leading-tight">V1.0 · 2026</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3 overflow-y-auto">
        <ul className="space-y-0.5 px-2">
          {/* 首页看板 */}
          <li>{renderItem({ id: "dashboard", label: "首页看板", icon: LayoutDashboard })}</li>

          {/* 折叠分组 */}
          {navGroups.map((group) => {
            const GroupIcon = group.icon
            const isOpen = !!openGroups[group.id]
            const hasActive = group.items.some((i) => i.id === activePage)
            if (collapsed) {
              return (
                <Fragment key={group.id}>
                  {group.items.map((item) => (
                    <li key={item.id}>{renderItem(item, false)}</li>
                  ))}
                </Fragment>
              )
            }
            return (
              <li key={group.id}>
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150",
                    hasActive ? "text-primary bg-primary/10" : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  )}
                >
                  <GroupIcon className="w-[18px] h-[18px] shrink-0 text-sidebar-foreground/60" />
                  <span className="flex-1 text-left">{group.label}</span>
                  <ChevronDown className={cn("w-4 h-4 shrink-0 transition-transform", isOpen && "rotate-180")} />
                </button>
                {isOpen && (
                  <ul className="mt-0.5 space-y-0.5">
                    {group.items.map((item) => (
                      <li key={item.id}>{renderItem(item, true)}</li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}

          {/* 统计分析、系统设置 */}
          <li>{renderItem({ id: "statistics", label: "统计分析", icon: BarChart3 })}</li>
          <li>{renderItem({ id: "settings", label: "系统设置", icon: Settings })}</li>
        </ul>
      </nav>

      {/* Bottom */}
      <div className="border-t border-sidebar-border p-2 space-y-0.5">
        <button
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-all",
            collapsed && "justify-center"
          )}
          title={collapsed ? "通知" : undefined}
        >
          <Bell className="w-[18px] h-[18px] shrink-0" />
          {!collapsed && <span>消息通知</span>}
        </button>
        <button
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-all",
            collapsed && "justify-center"
          )}
          title={collapsed ? "退出" : undefined}
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          {!collapsed && <span>退出登录</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-card border border-border flex items-center justify-center shadow-sm hover:bg-muted transition-colors z-10"
        aria-label={collapsed ? "展开侧边栏" : "收起侧边栏"}
      >
        {collapsed ? (
          <ChevronRight className="w-3 h-3 text-muted-foreground" />
        ) : (
          <ChevronLeft className="w-3 h-3 text-muted-foreground" />
        )}
      </button>
    </aside>
  )
}
