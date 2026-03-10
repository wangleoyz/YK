"use client"

import { Bell, Search, ChevronDown, User } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const pageTitles: Record<string, { title: string; desc: string }> = {
  dashboard: { title: "首页看板", desc: "系统概览与核心指标" },
  master: { title: "基础档案", desc: "考试类别、工种、等级、价格、属地与资料模板" },
  permission: { title: "权限管理", desc: "角色、管理员账号与操作日志" },
  students: { title: "学员管理", desc: "管理学员信息与档案" },
  enterpriseCustomers: { title: "企业客户档案", desc: "企业客户信息管理" },
  suppliers: { title: "供应商档案", desc: "供应商信息管理" },
  applications: { title: "报名管理", desc: "管理考试报名与套餐配置" },
  payments: { title: "支付管理", desc: "订单、退款与支付账号管理" },
  audit: { title: "资料审核", desc: "学员上传资料的审核工作台" },
  exam: { title: "考务管理", desc: "考试通知、准考证与成绩管理" },
  workflow: { title: "流程配置", desc: "流程模板、节点配置与流程监控" },
  statistics: { title: "统计分析", desc: "多维度数据可视化分析" },
  learnCourses: { title: "课程管理", desc: "在线学习课程、班型与章节管理" },
  learnQuestions: { title: "题库管理", desc: "练习与模拟考试题目维护" },
  learnPapers: { title: "试卷管理", desc: "模拟试卷配置与组卷" },
  learnStats: { title: "学习统计", desc: "课程完成率与学习数据看板" },
  learnOrders: { title: "课程订单", desc: "课程购买与开通记录" },
  settings: { title: "系统设置", desc: "账号、权限与属地配置" },
}

interface TopbarProps {
  activePage: string
}

export function Topbar({ activePage }: TopbarProps) {
  const pageInfo = pageTitles[activePage] ?? { title: "管理后台", desc: "" }

  return (
    <header className="h-14 bg-card border-b border-border flex items-center justify-between px-6 shrink-0">
      {/* Left: Page title */}
      <div className="flex items-center gap-3">
        <div>
          <h1 className="text-sm font-semibold text-foreground leading-tight">{pageInfo.title}</h1>
          <p className="text-xs text-muted-foreground leading-tight">{pageInfo.desc}</p>
        </div>
      </div>

      {/* Right: Search + actions */}
      <div className="flex items-center gap-3">
        <div className="relative hidden md:block">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            placeholder="搜索学员、订单..."
            className="pl-8 h-8 w-52 text-xs bg-muted border-0 focus-visible:ring-1 focus-visible:ring-primary"
          />
        </div>

        {/* Notifications */}
        <Button variant="ghost" size="icon" className="relative h-8 w-8 text-muted-foreground hover:text-foreground">
          <Bell className="w-4 h-4" />
          <Badge className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-0.5 text-[10px] bg-red-500 text-white border-0 rounded-full flex items-center justify-center">
            3
          </Badge>
        </Button>

        {/* User dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 gap-2 px-2 text-sm text-foreground hover:bg-muted">
              <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                <User className="w-3.5 h-3.5 text-primary-foreground" />
              </div>
              <span className="hidden sm:inline text-xs font-medium">超级管理员</span>
              <ChevronDown className="w-3 h-3 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuLabel className="text-xs">
              <p className="font-semibold">admin@yikang.com</p>
              <p className="text-muted-foreground font-normal">超级管理员</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-xs">个人设置</DropdownMenuItem>
            <DropdownMenuItem className="text-xs">操作日志</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-xs text-destructive">退出登录</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
