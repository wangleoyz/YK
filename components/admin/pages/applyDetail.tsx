"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, ClipboardList, ChevronLeft, ChevronRight, Download } from "lucide-react"
import {
  getApplyDetail,
  getOrderByApplyId,
  getAuditFilesByApplyId,
  getScores,
  submitAudit,
  getAuditFileUrl,
} from "@/lib/api"

const statusMap: Record<number, string> = {
  0: "待预审",
  1: "预审通过",
  2: "已付款",
  3: "审核通过",
  4: "预审失败/审核不通过",
}

function formatTime(t: unknown): string {
  if (t == null) return "—"
  if (typeof t === "object" && "toMillis" in t && typeof (t as { toMillis: () => number }).toMillis === "function")
    return new Date((t as { toMillis: () => number }).toMillis()).toLocaleString("zh-CN")
  if (typeof t === "number") return new Date(t).toLocaleString("zh-CN")
  return String(t)
}

interface ApplyDetailPageProps {
  applyId: string
  ids?: string
  onBack: () => void
}

export function ApplyDetailPage({ applyId, ids = "", onBack }: ApplyDetailPageProps) {
  const router = useRouter()
  const idList = ids ? ids.split(",").filter(Boolean) : []
  const currentIndex = idList.indexOf(applyId)
  const hasPrev = currentIndex > 0
  const hasNext = currentIndex >= 0 && currentIndex < idList.length - 1
  const goPrev = () => { if (hasPrev && idList[currentIndex - 1]) router.replace("/?view=applyDetail&id=" + encodeURIComponent(idList[currentIndex - 1]) + "&ids=" + encodeURIComponent(ids)) }
  const goNext = () => { if (hasNext && idList[currentIndex + 1]) router.replace("/?view=applyDetail&id=" + encodeURIComponent(idList[currentIndex + 1]) + "&ids=" + encodeURIComponent(ids)) }

  const [apply, setApply] = useState<Record<string, unknown> | null>(null)
  const [order, setOrder] = useState<Record<string, unknown> | null>(null)
  const [files, setFiles] = useState<Record<string, unknown>[]>([])
  const [scores, setScores] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    getApplyDetail(applyId).then((res) => {
      if (res.code === 200 && res.data) setApply(res.data as Record<string, unknown>)
      setLoading(false)
    })
  }, [applyId])
  useEffect(() => {
    if (!applyId) return
    getOrderByApplyId(applyId).then((res) => {
      if (res.code === 200) setOrder(res.data as Record<string, unknown> | null)
    })
  }, [applyId])
  useEffect(() => {
    if (!applyId) return
    getAuditFilesByApplyId(applyId).then((res) => {
      if (res.code === 200 && Array.isArray(res.data)) setFiles(res.data)
    })
  }, [applyId])
  useEffect(() => {
    if (!applyId) return
    getScores({ applyId }).then((res) => {
      if (res.code === 200 && res.data && res.data.list) setScores(res.data.list as Record<string, unknown>[])
    })
  }, [applyId])

  const handleAudit = async (result: "pass" | "reject", reason?: string) => {
    setActionLoading(true)
    const res = await submitAudit(applyId, result, reason)
    setActionLoading(false)
    if (res.code === 200) {
      getApplyDetail(applyId).then((r) => r.code === 200 && r.data && setApply(r.data as Record<string, unknown>))
      getAuditFilesByApplyId(applyId).then((r) => r.code === 200 && Array.isArray(r.data) && setFiles(r.data))
    }
  }

  const handleExport = useCallback(() => {
    if (!apply) return
    const rows: string[][] = [
      ["报名详情", ""],
      ["报名编号", String(apply._id ?? "").slice(-12)],
      ["学员", String(apply.studentName ?? "—")],
      ["手机", String(apply.studentPhone ?? "—")],
      ["属地", String(apply.region ?? "—")],
      ["考试类别/等级", String(apply.typeName ?? "") + " / " + String(apply.gradeName ?? "")],
      ["套餐", String(apply.packageName ?? "—")],
      ["金额", String(Number(apply.totalFee) ?? 0) + " 元"],
      ["鉴定类型", String(apply.checkType ?? "初考")],
      ["报名时间", formatTime(apply.applyTime)],
      ["状态", statusMap[Number(apply.status)] ?? ""],
      [],
    ]
    if (order) {
      rows.push(["支付信息", ""], ["订单号", String(order.orderNo ?? "—")], ["支付状态", Number(order.payStatus) === 1 ? "已支付" : "未支付"], ["支付时间", formatTime(order.payTime)], [])
    }
    if (files.length > 0) {
      rows.push(["上传资料", ""], ["类型", "审核结果"])
      files.forEach((f) => rows.push([String(f.fileType ?? "—"), Number(f.auditResult) === 1 ? "通过" : Number(f.auditResult) === 2 ? "不通过" : "待审核"]))
      rows.push([])
    }
    if (scores.length > 0) {
      const s = scores[0]
      rows.push(["成绩", ""], ["理论", String(s.theoryScore ?? "—")], ["实操", String(s.practiceScore ?? "—")], ["是否通过", Number(s.isPass) === 1 ? "合格" : "不合格"])
    }
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `报名详情_${String(apply._id).slice(-8)}_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }, [apply, order, files, scores])

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[200px]">
        <p className="text-sm text-muted-foreground">加载中...</p>
      </div>
    )
  }
  if (!apply) {
    return (
      <div className="p-6">
        <Button variant="ghost" size="sm" className="gap-1 mb-4" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" /> 返回
        </Button>
        <p className="text-sm text-muted-foreground">报名记录不存在</p>
      </div>
    )
  }

  const status = Number(apply.status)
  const canAudit = status === 2

  return (
    <div className="p-6 space-y-4 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" className="gap-1 -ml-1" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" /> 返回报名列表
        </Button>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {idList.length > 0 ? (
            <>
              <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" disabled={!hasPrev} onClick={goPrev}>
                <ChevronLeft className="w-3.5 h-3.5" /> 上一位
              </Button>
              <span>第 {currentIndex + 1} / 共 {idList.length} 条</span>
              <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" disabled={!hasNext} onClick={goNext}>
                下一位 <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </>
          ) : null}
          <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={handleExport}>
            <Download className="w-3.5 h-3.5" /> 导出
          </Button>
        </div>
      </div>

      <Card className="border-border shadow-none">
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-muted-foreground" />
            <CardTitle className="text-sm">报名详情</CardTitle>
          </div>
          <Badge variant="outline" className={status === 3 ? "bg-green-50 text-green-700" : status === 4 ? "bg-red-50 text-red-700" : "bg-gray-50"}>
            {statusMap[status] ?? String(status)}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div><span className="text-muted-foreground">报名编号</span><p className="font-mono mt-0.5">{String(apply._id).slice(-12)}</p></div>
            <div><span className="text-muted-foreground">学员</span><p className="mt-0.5">{String(apply.studentName ?? "—")}</p></div>
            <div><span className="text-muted-foreground">手机</span><p className="mt-0.5">{String(apply.studentPhone ?? "—")}</p></div>
            <div><span className="text-muted-foreground">属地</span><p className="mt-0.5">{String(apply.region ?? "—")}</p></div>
            <div><span className="text-muted-foreground">考试类别/等级</span><p className="mt-0.5">{String(apply.typeName ?? "")} / {String(apply.gradeName ?? "")}</p></div>
            <div><span className="text-muted-foreground">套餐</span><p className="mt-0.5">{String(apply.packageName ?? "—")}</p></div>
            <div><span className="text-muted-foreground">金额</span><p className="mt-0.5">{Number(apply.totalFee) ?? 0} 元</p></div>
            <div><span className="text-muted-foreground">鉴定类型</span><p className="mt-0.5">{String(apply.checkType ?? "初考")}</p></div>
            <div><span className="text-muted-foreground">报名时间</span><p className="mt-0.5">{formatTime(apply.applyTime)}</p></div>
          </div>

          {order && (
            <div className="border-t pt-3">
              <p className="text-xs font-medium text-muted-foreground mb-1">支付信息</p>
              <p className="text-xs">订单号：{String(order.orderNo ?? "—")} · 状态：{Number(order.payStatus) === 1 ? "已支付" : "未支付"} · 支付时间：{formatTime(order.payTime)}</p>
            </div>
          )}

          {files.length > 0 && (
            <div className="border-t pt-3">
              <p className="text-xs font-medium text-muted-foreground mb-2">上传资料</p>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">类型</TableHead>
                    <TableHead className="text-xs">审核结果</TableHead>
                    <TableHead className="text-xs w-20">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {files.map((f, i) => (
                    <TableRow key={String(f._id) || i} className="border-border">
                      <TableCell className="text-xs">{String(f.fileType ?? "—")}</TableCell>
                      <TableCell className="text-xs">{Number(f.auditResult) === 1 ? "通过" : Number(f.auditResult) === 2 ? "不通过" : "待审核"}</TableCell>
                      <TableCell>
                        <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => getAuditFileUrl(String(f._id)).then((r) => r.code === 200 && r.data && typeof r.data === "object" && "url" in r.data && window.open((r.data as { url: string }).url))}>预览</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {scores.length > 0 && (
            <div className="border-t pt-3">
              <p className="text-xs font-medium text-muted-foreground mb-2">成绩</p>
              <p className="text-xs">理论：{Number(scores[0].theoryScore) ?? "—"} · 实操：{Number(scores[0].practiceScore) ?? "—"} · {Number(scores[0].isPass) === 1 ? "合格" : "不合格"}</p>
            </div>
          )}

          {canAudit && (
            <div className="flex gap-2 pt-2 border-t">
              <Button size="sm" disabled={actionLoading} onClick={() => handleAudit("pass")}>审核通过</Button>
              <Button size="sm" variant="destructive" disabled={actionLoading} onClick={() => handleAudit("reject")}>审核不通过</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
