"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Download } from "lucide-react"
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
  LineChart,
  Line,
} from "recharts"
import { getDashboardStats, getMonthlyStats, getRegionStats, getTypeDist, getPassRate } from "@/lib/api"

const CHART_COLORS = ["var(--color-primary)", "var(--color-accent)", "#22c55e", "#eab308", "#ef4444"]

export function StatisticsPage() {
  const [year, setYear] = useState("2026")
  const [regionFilter, setRegionFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState("all")
  const [dashboard, setDashboard] = useState<{ pendingAudit?: number; todayApply?: number; unpaidCount?: number; trendData?: { date: string; registrations: number; payments: number }[] }>({})
  const [monthlyData, setMonthlyData] = useState<Array<{ month: string; registrations: number; payments: number; amount: number; audits: number }>>([])
  const [regionData, setRegionData] = useState<Array<{ region: string; count: number; amount: number }>>([])
  const [typeDistribution, setTypeDistribution] = useState<Array<{ name: string; value: number; color?: string }>>([])
  const [passRateData, setPassRateData] = useState<Array<{ month: string; rate: number }>>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getDashboardStats().then((res) => {
      if (res.code === 200 && res.data) setDashboard(res.data)
    })
  }, [])

  useEffect(() => {
    setLoading(true)
    Promise.all([
      getMonthlyStats({ year, region: regionFilter === "all" ? undefined : regionFilter, typeId: typeFilter === "all" ? undefined : typeFilter }),
      getRegionStats(),
      getTypeDist(),
      getPassRate({ year }),
    ])
      .then(([monthlyRes, regionRes, typeRes, passRes]) => {
        if (monthlyRes.code === 200 && Array.isArray(monthlyRes.data)) setMonthlyData(monthlyRes.data)
        if (regionRes.code === 200 && Array.isArray(regionRes.data)) setRegionData(regionRes.data)
        if (typeRes.code === 200 && Array.isArray(typeRes.data)) {
          setTypeDistribution(
            (typeRes.data as Array<{ name: string; value: number }>).map((d, i) => ({ ...d, color: CHART_COLORS[i % CHART_COLORS.length] }))
          )
        }
        if (passRes.code === 200 && Array.isArray(passRes.data)) setPassRateData((passRes.data as Array<{ month: string; rate: number }>).map((d) => ({ month: d.month, rate: d.rate })))
      })
      .finally(() => setLoading(false))
  }, [year, regionFilter, typeFilter])

  const totalReg = monthlyData.reduce((s, d) => s + d.registrations, 0)
  const totalPay = monthlyData.reduce((s, d) => s + d.amount, 0)
  const totalAudit = monthlyData.reduce((s, d) => s + d.audits, 0)
  const avgPass = passRateData.length ? Math.round(passRateData.reduce((s, d) => s + d.rate, 0) / passRateData.length) : 0

  const summaryCards = [
    { label: "累计报名", value: String(totalReg), change: "", desc: "当前筛选" },
    { label: "累计收款", value: "¥" + totalPay.toLocaleString(), change: "", desc: "当前筛选" },
    { label: "审核通过", value: String(totalAudit), change: "", desc: "当前筛选" },
    { label: "平均合格率", value: avgPass + "%", change: "", desc: "当前年" },
  ]

  return (
    <div className="p-6 space-y-5">
      {loading && <p className="text-xs text-muted-foreground">加载统计中…</p>}
      <div className="flex items-center gap-3 flex-wrap">
        <Select value={year} onValueChange={setYear}>
          <SelectTrigger className="h-8 w-24 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="2026">2026年</SelectItem>
            <SelectItem value="2025">2025年</SelectItem>
          </SelectContent>
        </Select>
        <Select value={regionFilter} onValueChange={setRegionFilter}>
          <SelectTrigger className="h-8 w-28 text-xs">
            <SelectValue placeholder="属地" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部属地</SelectItem>
            <SelectItem value="广州">广州</SelectItem>
            <SelectItem value="深圳">深圳</SelectItem>
            <SelectItem value="佛山">佛山</SelectItem>
            <SelectItem value="东莞">东莞</SelectItem>
            <SelectItem value="中山">中山</SelectItem>
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="h-8 w-28 text-xs">
            <SelectValue placeholder="工种" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部工种</SelectItem>
            <SelectItem value="electric">电工</SelectItem>
            <SelectItem value="welding">焊工</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5 ml-auto">
          <Download className="w-3.5 h-3.5" /> 导出报告
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {summaryCards.map((c) => (
          <Card key={c.label} className="border-border shadow-none">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground mb-1">{c.label}</p>
              <p className="text-2xl font-bold text-foreground">{c.value}</p>
              {c.desc && (
                <p className="text-xs text-muted-foreground mt-1">{c.desc}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Monthly trend */}
      <Card className="border-border shadow-none">
        <CardHeader className="pb-2 px-5 pt-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold">月度报名与收款趋势</CardTitle>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><span className="inline-block w-3 h-0.5 bg-primary rounded" />报名</span>
              <span className="flex items-center gap-1"><span className="inline-block w-3 h-0.5 bg-accent rounded" />支付</span>
              <span className="flex items-center gap-1"><span className="inline-block w-3 h-0.5 bg-green-500 rounded" />审核</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-2 pb-4">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={monthlyData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="regG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.12} />
                  <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="payG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-accent)" stopOpacity={0.12} />
                  <stop offset="95%" stopColor="var(--color-accent)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--color-border)" }} />
              <Area type="monotone" dataKey="registrations" stroke="var(--color-primary)" strokeWidth={2} fill="url(#regG)" name="报名人数" />
              <Area type="monotone" dataKey="payments" stroke="var(--color-accent)" strokeWidth={2} fill="url(#payG)" name="支付人数" />
              <Line type="monotone" dataKey="audits" stroke="#22c55e" strokeWidth={2} dot={false} name="审核通过" />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Region bar */}
        <Card className="lg:col-span-2 border-border shadow-none">
          <CardHeader className="pb-2 px-5 pt-4">
            <CardTitle className="text-sm font-semibold">属地报名与收款分布</CardTitle>
          </CardHeader>
          <CardContent className="px-2 pb-4">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={regionData} margin={{ top: 5, right: 20, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="region" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--color-border)" }} />
                <Bar yAxisId="left" dataKey="count" fill="var(--color-primary)" radius={[4, 4, 0, 0]} name="报名人数" />
                <Bar yAxisId="right" dataKey="amount" fill="var(--color-accent)" radius={[4, 4, 0, 0]} name="收款(元)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Pie chart */}
        <Card className="border-border shadow-none">
          <CardHeader className="pb-2 px-5 pt-4">
            <CardTitle className="text-sm font-semibold">工种报名占比</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <ResponsiveContainer width="100%" height={150}>
              <PieChart>
                <Pie data={typeDistribution} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} dataKey="value">
                  {typeDistribution.map((entry, index) => (
                    <Cell key={index} fill={entry.color || CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--color-border)" }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1.5 mt-1">
              {typeDistribution.map((item) => {
                const total = typeDistribution.reduce((s, d) => s + d.value, 0) || 1
                return (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="text-muted-foreground">{item.name}</span>
                    </div>
                    <span className="font-medium text-foreground">{((item.value / total) * 100).toFixed(1)}%</span>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pass rate line chart */}
      <Card className="border-border shadow-none">
        <CardHeader className="pb-2 px-5 pt-4">
          <CardTitle className="text-sm font-semibold">月度考试合格率趋势</CardTitle>
        </CardHeader>
        <CardContent className="px-2 pb-4">
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={passRateData} margin={{ top: 5, right: 20, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} />
              <YAxis domain={[60, 100]} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => [`${v}%`, "合格率"]} contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--color-border)" }} />
              <Line type="monotone" dataKey="rate" stroke="var(--color-primary)" strokeWidth={2.5} dot={{ r: 4, fill: "var(--color-primary)", strokeWidth: 0 }} name="合格率" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
