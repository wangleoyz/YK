"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Users,
  ClipboardList,
  FileCheck,
  CreditCard,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
} from "lucide-react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import { getDashboardStats } from "@/lib/api"

const trendDataFallback = [
  { date: "2/28", registrations: 24, payments: 20 },
  { date: "3/1", registrations: 38, payments: 30 },
  { date: "3/2", registrations: 32, payments: 28 },
  { date: "3/3", registrations: 45, payments: 40 },
  { date: "3/4", registrations: 28, payments: 22 },
  { date: "3/5", registrations: 52, payments: 48 },
  { date: "3/6", registrations: 60, payments: 55 },
  { date: "3/7", registrations: 47, payments: 42 },
]

const regionData = [
  { region: "广州", count: 320 },
  { region: "深圳", count: 280 },
  { region: "佛山", count: 185 },
  { region: "东莞", count: 162 },
  { region: "中山", count: 98 },
  { region: "其他", count: 125 },
]

const examTypeData = [
  { name: "电工", value: 380, color: "var(--color-chart-1)" },
  { name: "焊工", value: 256, color: "var(--color-chart-2)" },
  { name: "电梯工", value: 180, color: "var(--color-chart-3)" },
  { name: "叉车工", value: 145, color: "var(--color-chart-4)" },
  { name: "其他", value: 209, color: "var(--color-chart-5)" },
]

const recentActivities = [
  { id: 1, type: "audit", status: "pending", text: "张伟 提交了电工三级资料审核", time: "5 分钟前" },
  { id: 2, type: "payment", status: "success", text: "李敏 完成支付 ¥680，电工四级", time: "12 分钟前" },
  { id: 3, type: "audit", status: "rejected", text: "王强 资料审核不通过，证件照模糊", time: "28 分钟前" },
  { id: 4, type: "registration", status: "pending", text: "赵丽 新注册并报名焊工三级", time: "35 分钟前" },
  { id: 5, type: "audit", status: "success", text: "陈飞 通过资料审核，已安排考试", time: "1 小时前" },
  { id: 6, type: "payment", status: "refund", text: "周磊 申请退款 ¥580，已进入审批", time: "2 小时前" },
]

const statsCardsFallback = [
  { title: "今日报名", value: "47", change: "+18%", up: true, sub: "较昨日 39 人", icon: ClipboardList, color: "text-primary", bg: "bg-primary/10" },
  { title: "待审核", value: "8", change: "-3", up: false, sub: "需尽快处理", icon: FileCheck, color: "text-orange-500", bg: "bg-orange-50" },
  { title: "今日收款", value: "¥32,680", change: "+12%", up: true, sub: "55 笔订单", icon: CreditCard, color: "text-green-600", bg: "bg-green-50" },
  { title: "在册学员", value: "1,170", change: "+47", up: true, sub: "本月新增 214", icon: Users, color: "text-accent", bg: "bg-accent/10" },
]

const statusActivityIcon: Record<string, React.ReactNode> = {
  success: <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />,
  pending: <Clock className="w-4 h-4 text-orange-500 shrink-0" />,
  rejected: <XCircle className="w-4 h-4 text-red-500 shrink-0" />,
  refund: <AlertCircle className="w-4 h-4 text-yellow-500 shrink-0" />,
}

export function DashboardPage() {
  const [trendData, setTrendData] = useState(trendDataFallback)
  const [statsCards, setStatsCards] = useState(statsCardsFallback)
  const [loading, setLoading] = useState(true)

  const [apiError, setApiError] = useState<string | null>(null)

  useEffect(() => {
    setApiError(null)
    getDashboardStats()
      .then((res) => {
        if (res.code === 200 && res.data) {
          const d = res.data
          if (d.trendData && d.trendData.length > 0) setTrendData(d.trendData)
          setStatsCards([
            { title: "今日报名", value: String(d.todayApply ?? 0), change: "", up: true, sub: "今日报名数", icon: ClipboardList, color: "text-primary", bg: "bg-primary/10" },
            { title: "待审核", value: String(d.pendingAudit ?? 0), change: "", up: false, sub: "需尽快处理", icon: FileCheck, color: "text-orange-500", bg: "bg-orange-50" },
            { title: "未付款订单", value: String(d.unpaidCount ?? 0), change: "", up: false, sub: "待支付", icon: CreditCard, color: "text-green-600", bg: "bg-green-50" },
            { title: "在册学员", value: "—", change: "", up: true, sub: "统计接口可扩展", icon: Users, color: "text-accent", bg: "bg-accent/10" },
          ])
        } else {
          setApiError(res.msg || "接口返回异常")
          console.warn("[Dashboard] getDashboardStats:", res.code, res.msg)
        }
      })
      .catch((err) => {
        setApiError("请求失败，请查看控制台与跨域配置")
        console.error("[Dashboard] getDashboardStats 请求失败:", err)
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="p-6 space-y-5">
      {apiError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">
          看板接口异常：{apiError}。请打开 F12 → Network 查看 fn-stat 请求状态，并确认 CloudBase HTTP 访问服务中已放行本地域名（跨域）。
        </div>
      )}
      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statsCards.map((card) => {
          const Icon = card.icon
          return (
            <Card key={card.title} className="border-border shadow-none">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground mb-1">{card.title}</p>
                    <p className="text-2xl font-bold text-foreground leading-tight">{card.value}</p>
                    <div className="flex items-center gap-1 mt-1">
                      {card.change ? (
                        <>
                          {card.up ? <TrendingUp className="w-3 h-3 text-green-500" /> : <TrendingDown className="w-3 h-3 text-red-400" />}
                          <span className={`text-xs font-medium ${card.up ? "text-green-600" : "text-red-500"}`}>{card.change}</span>
                        </>
                      ) : null}
                      <span className="text-xs text-muted-foreground">{card.sub}</span>
                    </div>
                  </div>
                  <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center shrink-0`}>
                    <Icon className={`w-5 h-5 ${card.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Area chart */}
        <Card className="lg:col-span-2 border-border shadow-none">
          <CardHeader className="pb-2 px-5 pt-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">近 8 日报名趋势</CardTitle>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <span className="inline-block w-3 h-0.5 bg-primary rounded" />
                  报名人数
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block w-3 h-0.5 bg-accent rounded" />
                  支付人数
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-2 pb-4">
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={trendData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="regGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="payGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-accent)" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="var(--color-accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--color-border)", boxShadow: "0 2px 8px rgba(0,0,0,.08)" }}
                />
                <Area type="monotone" dataKey="registrations" stroke="var(--color-primary)" strokeWidth={2} fill="url(#regGrad)" name="报名" />
                <Area type="monotone" dataKey="payments" stroke="var(--color-accent)" strokeWidth={2} fill="url(#payGrad)" name="支付" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Pie chart */}
        <Card className="border-border shadow-none">
          <CardHeader className="pb-2 px-5 pt-4">
            <CardTitle className="text-sm font-semibold">工种分布</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <ResponsiveContainer width="100%" height={140}>
              <PieChart>
                <Pie data={examTypeData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} dataKey="value">
                  {examTypeData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--color-border)" }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1.5 mt-1">
              {examTypeData.map((item) => (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="text-muted-foreground">{item.name}</span>
                  </div>
                  <span className="font-medium text-foreground">{item.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Region bar chart */}
        <Card className="border-border shadow-none">
          <CardHeader className="pb-2 px-5 pt-4">
            <CardTitle className="text-sm font-semibold">属地报名分布</CardTitle>
          </CardHeader>
          <CardContent className="px-2 pb-4">
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={regionData} layout="vertical" margin={{ top: 0, right: 20, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-border)" />
                <XAxis type="number" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="region" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} width={32} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--color-border)" }} />
                <Bar dataKey="count" fill="var(--color-primary)" radius={[0, 4, 4, 0]} name="人数" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Recent activities */}
        <Card className="border-border shadow-none">
          <CardHeader className="pb-2 px-5 pt-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">最新动态</CardTitle>
              <Button variant="ghost" size="sm" className="h-6 text-xs text-primary px-1 gap-1">
                查看全部 <ArrowRight className="w-3 h-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-4">
            <ul className="space-y-3">
              {recentActivities.map((activity) => (
                <li key={activity.id} className="flex items-start gap-2.5">
                  {statusActivityIcon[activity.status]}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-foreground leading-snug">{activity.text}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{activity.time}</p>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Quick action shortcuts */}
      <Card className="border-border shadow-none">
        <CardHeader className="pb-2 px-5 pt-4">
          <CardTitle className="text-sm font-semibold">快捷入口</CardTitle>
        </CardHeader>
        <CardContent className="px-5 pb-4">
          <div className="flex flex-wrap gap-2">
            {[
              { label: "批量审核资料", badge: 8, variant: "default" as const },
              { label: "发布考试通知", variant: "outline" as const },
              { label: "导出报名数据", variant: "outline" as const },
              { label: "退款审批", badge: 3, variant: "outline" as const },
              { label: "生成准考证", variant: "outline" as const },
              { label: "录入成绩", variant: "outline" as const },
            ].map((btn) => (
              <Button key={btn.label} variant={btn.variant} size="sm" className="h-8 text-xs gap-1.5">
                {btn.label}
                {btn.badge && (
                  <Badge className="h-4 min-w-4 px-1 text-[10px] bg-red-500 text-white border-0 rounded-full">
                    {btn.badge}
                  </Badge>
                )}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
