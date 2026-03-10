"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getLearnAdminStatOverview } from "@/lib/api"

export function LearnStatsPage() {
  const [byCourse, setByCourse] = useState<Array<Record<string, unknown>>>([])
  const [totalOrders, setTotalOrders] = useState(0)
  const [totalExamResults, setTotalExamResults] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    getLearnAdminStatOverview()
      .then((res) => {
        if (res.code === 200 && res.data) {
          const d = res.data as { byCourse?: Array<Record<string, unknown>>; totalOrders?: number; totalExamResults?: number }
          setByCourse(d.byCourse || [])
          setTotalOrders(d.totalOrders ?? 0)
          setTotalExamResults(d.totalExamResults ?? 0)
        }
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="p-6 space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border-border shadow-none">
          <CardHeader className="pb-1"><p className="text-xs text-muted-foreground">课程数</p></CardHeader>
          <CardContent><p className="text-xl font-semibold">{byCourse.length}</p></CardContent>
        </Card>
        <Card className="border-border shadow-none">
          <CardHeader className="pb-1"><p className="text-xs text-muted-foreground">课程订单总数</p></CardHeader>
          <CardContent><p className="text-xl font-semibold">{totalOrders}</p></CardContent>
        </Card>
        <Card className="border-border shadow-none">
          <CardHeader className="pb-1"><p className="text-xs text-muted-foreground">模拟考试次数</p></CardHeader>
          <CardContent><p className="text-xl font-semibold">{totalExamResults}</p></CardContent>
        </Card>
      </div>
      <Card className="border-border shadow-none">
        <CardHeader className="pb-2"><p className="text-sm font-semibold">按课程统计</p></CardHeader>
        <CardContent className="p-0">
          {loading ? <p className="p-4 text-xs text-muted-foreground">加载中…</p> : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-border">
                  <TableHead className="text-xs font-medium text-muted-foreground pl-5">课程名称</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">开通人数</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">章节总数</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">已完成章节数</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground pr-5">完成率</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {byCourse.map((row) => (
                  <TableRow key={String(row.courseId)} className="border-border hover:bg-muted/40">
                    <TableCell className="pl-5 text-xs font-medium">{String(row.courseName ?? "")}</TableCell>
                    <TableCell className="text-xs">{Number(row.orderCount) ?? 0}</TableCell>
                    <TableCell className="text-xs">{Number(row.totalChapters) ?? 0}</TableCell>
                    <TableCell className="text-xs">{Number(row.doneCount) ?? 0}</TableCell>
                    <TableCell className="pr-5 text-xs">{Number(row.completeRate) ?? 0}%</TableCell>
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
