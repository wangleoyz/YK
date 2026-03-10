"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { getLearnAdminOrderList } from "@/lib/api"

function formatTime(t: unknown): string {
  if (t == null) return "—"
  if (typeof t === "object" && "toMillis" in t && typeof (t as { toMillis: () => number }).toMillis === "function")
    return new Date((t as { toMillis: () => number }).toMillis()).toLocaleString("zh-CN")
  if (typeof t === "number") return new Date(t).toLocaleString("zh-CN")
  return String(t)
}

const statusMap: Record<number, string> = { 0: "未支付", 1: "已支付", 2: "已过期" }

export function LearnOrdersPage() {
  const [list, setList] = useState<Array<Record<string, unknown>>>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [page, setPage] = useState(1)

  const load = () => {
    setLoading(true)
    getLearnAdminOrderList({
      page,
      pageSize: 20,
      status: statusFilter === "all" ? undefined : statusFilter,
    })
      .then((res) => {
        if (res.code === 200 && res.data) {
          const d = res.data as { list?: Array<Record<string, unknown>>; total?: number }
          setList(d.list || [])
          setTotal(d.total ?? 0)
        }
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [page, statusFilter])

  return (
    <div className="p-6 space-y-4">
      <div className="flex gap-2 items-center">
        <select
          className="h-8 text-xs border rounded px-2 bg-background"
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
        >
          <option value="all">全部状态</option>
          <option value="0">未支付</option>
          <option value="1">已支付</option>
          <option value="2">已过期</option>
        </select>
      </div>
      <Card className="border-border shadow-none">
        <CardHeader className="px-5 py-3 border-b border-border">
          <p className="text-xs text-muted-foreground">共 <span className="font-semibold text-foreground">{total}</span> 条课程订单</p>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? <p className="p-4 text-xs text-muted-foreground">加载中…</p> : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-border">
                  <TableHead className="text-xs font-medium text-muted-foreground pl-5">订单ID</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">学员ID</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">课程ID</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">状态</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground pr-5">过期时间</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((row) => (
                  <TableRow key={String(row._id)} className="border-border hover:bg-muted/40">
                    <TableCell className="pl-5 text-xs font-mono text-muted-foreground">{String(row._id).slice(-8)}</TableCell>
                    <TableCell className="text-xs">{String(row.userId ?? "").slice(0, 12)}…</TableCell>
                    <TableCell className="text-xs">{String(row.courseId ?? "").slice(0, 12)}…</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-[11px] ${Number(row.status) === 1 ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-100 text-gray-600"}`}>
                        {statusMap[Number(row.status)] ?? row.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-5 text-xs text-muted-foreground">{formatTime(row.expireAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
