"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { CheckCircle2, XCircle, ChevronRight, FileText, Image, User, Phone, MapPin, Clock } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import { getAuditList, submitAudit, batchAudit, getAuditFileUrl } from "@/lib/api"

type AuditItem = {
  id: string
  studentName: string
  examType: string
  region: string
  submitTime: string
  files: { fileId: string; name: string; type: string; status: string }[]
}

const auditQueueFallback: AuditItem[] = [
  {
    id: "AU001",
    studentName: "张伟",
    examType: "电工三级",
    region: "广州",
    submitTime: "2026-03-07 09:15",
    files: [
      { fileId: "f1", name: "身份证正面", type: "image", status: "ok" },
      { fileId: "f2", name: "身份证反面", type: "image", status: "ok" },
      { fileId: "f3", name: "证件照", type: "image", status: "warn" },
      { fileId: "f4", name: "学历证明", type: "file", status: "ok" },
    ],
  },
]

const rejectTemplates = [
  "证件照不清晰，请重新上传正面免冠照",
  "身份证照片模糊，请重新拍摄",
  "学历证明材料缺失，请补充上传",
  "工作证明盖章不清晰，请重新提交",
  "材料与报名信息不符，请核查后重新提交",
]

const fileStatusStyle: Record<string, string> = {
  ok: "text-green-600",
  warn: "text-orange-500",
  missing: "text-red-500",
}
const fileStatusLabel: Record<string, string> = {
  ok: "正常",
  warn: "待确认",
  missing: "缺失",
}

export function AuditPage() {
  const [auditQueue, setAuditQueue] = useState<AuditItem[]>(auditQueueFallback)
  const [selectedAudit, setSelectedAudit] = useState<AuditItem | null>(auditQueueFallback[0] ?? null)
  const [rejectReason, setRejectReason] = useState("")
  const [auditedIds, setAuditedIds] = useState<Set<string>>(new Set())
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    getAuditList({ page: 1, pageSize: 50 })
      .then((res) => {
        if (res.code === 200 && res.data && res.data.list?.length) {
          const list: AuditItem[] = res.data.list.map((a: Record<string, unknown> & { studentName?: string; files?: Array<{ _id: string; fileType: string; fileUrl: string; auditResult?: number }> }) => ({
            id: (a._id as string) ?? "",
            studentName: (a.studentName as string) ?? (a.userId as string) ?? "—",
            examType: (a.typeId as string) ?? "—",
            region: (a.region as string) ?? "",
            submitTime: typeof a.applyTime === "object" && (a.applyTime as { toMillis?: () => number })?.toMillis
              ? new Date((a.applyTime as { toMillis: () => number }).toMillis()).toLocaleString("zh-CN")
              : String(a.applyTime ?? ""),
            files: (a.files ?? []).map((f) => ({
              fileId: f._id ?? "",
              name: f.fileType ?? "文件",
              type: "file",
              status: f.auditResult === 1 ? "ok" : "warn",
            })),
          }))
          setAuditQueue(list)
          setSelectedAudit(list[0])
        }
      })
      .catch(() => setAuditQueue(auditQueueFallback))
      .finally(() => setLoading(false))
  }, [])

  const handlePass = async (id: string) => {
    setSubmitting(true)
    const res = await submitAudit(id, "pass")
    setSubmitting(false)
    if (res.code === 200) setAuditedIds((prev) => new Set(prev).add(id))
  }

  const handleReject = async (id: string) => {
    setSubmitting(true)
    const res = await submitAudit(id, "reject", rejectReason)
    setSubmitting(false)
    if (res.code === 200) {
      setAuditedIds((prev) => new Set(prev).add(id))
      setSelectedIds((prev) => { const n = new Set(prev); n.delete(id); return n })
    }
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  const handleBatchPass = async () => {
    const ids = Array.from(selectedIds).filter((id) => !auditedIds.has(id))
    if (ids.length === 0) return
    setSubmitting(true)
    const res = await batchAudit(ids, "pass")
    setSubmitting(false)
    if (res.code === 200) {
      setAuditedIds((prev) => { const n = new Set(prev); ids.forEach((i) => n.add(i)); return n })
      setSelectedIds((prev) => { const n = new Set(prev); ids.forEach((i) => n.delete(i)); return n })
    }
  }

  const handleBatchReject = async () => {
    const ids = Array.from(selectedIds).filter((id) => !auditedIds.has(id))
    if (ids.length === 0) return
    setSubmitting(true)
    const res = await batchAudit(ids, "reject", rejectReason)
    setSubmitting(false)
    if (res.code === 200) {
      setAuditedIds((prev) => { const n = new Set(prev); ids.forEach((i) => n.add(i)); return n })
      setSelectedIds((prev) => { const n = new Set(prev); ids.forEach((i) => n.delete(i)); return n })
    }
  }

  const handlePreview = async (fileId: string) => {
    if (!fileId) return
    const res = await getAuditFileUrl(fileId)
    if (res.code === 200 && res.data?.url) window.open(res.data.url, "_blank")
  }

  const queue = auditQueue.length ? auditQueue : auditQueueFallback
  const selected = selectedAudit ?? queue[0] ?? null

  return (
    <div className="p-6">
      {loading && <p className="text-xs text-muted-foreground mb-2">加载中…</p>}
      <div className="flex gap-4 h-[calc(100vh-8rem)]">
        {/* Left list */}
        <div className="w-72 shrink-0 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-foreground">待审核队列</p>
            <Badge className="bg-orange-100 text-orange-700 border-orange-200 text-[11px] px-1.5">
              {queue.filter((a) => !auditedIds.has(a.id)).length} 待处理
            </Badge>
          </div>
          {selectedIds.size > 0 && (
            <div className="flex gap-2">
              <Button size="sm" className="h-7 text-xs flex-1 gap-1 bg-green-600 hover:bg-green-700" onClick={handleBatchPass} disabled={submitting}>
                <CheckCircle2 className="w-3 h-3" /> 批量通过
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-xs flex-1 gap-1 border-red-300 text-red-600" onClick={handleBatchReject} disabled={submitting}>
                <XCircle className="w-3 h-3" /> 批量拒绝
              </Button>
            </div>
          )}
          <div className="flex flex-col gap-1.5 overflow-y-auto flex-1 pr-1">
            {queue.map((item) => {
              const hasProblem = item.files.some((f) => f.status !== "ok")
              const isDone = auditedIds.has(item.id)
              const isSelected = selectedIds.has(item.id)
              return (
                <div key={item.id} className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-3 w-3.5 h-3.5 rounded border-border"
                    checked={isSelected}
                    onChange={() => toggleSelect(item.id)}
                    disabled={isDone}
                    onClick={(e) => e.stopPropagation()}
                  />
                  <button
                    onClick={() => setSelectedAudit(item)}
                    className={cn(
                      "flex-1 text-left w-full p-3 rounded-lg border transition-all",
                    "text-left w-full p-3 rounded-lg border transition-all",
                    selected?.id === item.id
                      ? "border-primary bg-primary/5"
                      : "border-border bg-card hover:bg-muted/50",
                    isDone && "opacity-50"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Avatar className="w-7 h-7">
                        <AvatarFallback className="text-[11px] bg-primary/10 text-primary font-semibold">
                          {item.studentName[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-xs font-semibold text-foreground">{item.studentName}</p>
                        <p className="text-[11px] text-muted-foreground">{item.examType}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <MapPin className="w-3 h-3 text-muted-foreground" />
                    <span className="text-[11px] text-muted-foreground">{item.region}</span>
                    {hasProblem && !isDone && (
                      <Badge className="ml-auto h-4 px-1 text-[10px] bg-orange-100 text-orange-700 border-orange-200">
                        待确认
                      </Badge>
                    )}
                    {isDone && (
                      <Badge className="ml-auto h-4 px-1 text-[10px] bg-green-100 text-green-700 border-green-200">
                        已审核
                      </Badge>
                    )}
                  </div>
                </button>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right detail */}
        <div className="flex-1 min-w-0 flex flex-col gap-4 overflow-y-auto">
          {!selected ? (
            <p className="text-sm text-muted-foreground">请从左侧选择一条待审核记录</p>
          ) : (
            <>
          {/* Student info header */}
          <Card className="border-border shadow-none">
            <CardContent className="px-5 py-4">
              <div className="flex items-center gap-4">
                <Avatar className="w-12 h-12">
                  <AvatarFallback className="text-lg bg-primary/10 text-primary font-bold">
                    {(selected.studentName && selected.studentName[0] !== "—") ? selected.studentName[0] : "?"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="text-base font-bold text-foreground">{selected.studentName}</h2>
                    <Badge variant="outline" className="text-[11px] bg-blue-50 text-blue-700 border-blue-200">{selected.examType}</Badge>
                    <Badge variant="outline" className="text-[11px] bg-gray-50 text-gray-600 border-gray-200">{selected.id}</Badge>
                  </div>
                  <div className="flex items-center gap-4 mt-1.5 text-xs text-muted-foreground flex-wrap">
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{selected.region}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{selected.submitTime}</span>
                    <span className="flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      {selected.files.length} 份材料
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Files grid */}
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2 px-5 pt-4">
              <CardTitle className="text-sm font-semibold">上传材料</CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {selected.files.map((file, i) => (
                  <div
                    key={i}
                    className={cn(
                      "border rounded-lg p-3 flex flex-col items-center gap-2 transition-colors",
                      file.status === "ok" ? "border-border" : file.status === "warn" ? "border-orange-300 bg-orange-50/50" : "border-red-300 bg-red-50/50"
                    )}
                  >
                    <div className={cn(
                      "w-16 h-16 rounded-lg flex items-center justify-center",
                      file.type === "image" ? "bg-blue-50" : "bg-gray-100"
                    )}>
                      {file.type === "image" ? (
                        <Image className="w-8 h-8 text-blue-400" />
                      ) : (
                        <FileText className="w-8 h-8 text-gray-400" />
                      )}
                    </div>
                    <p className="text-xs font-medium text-foreground text-center">{file.name}</p>
                    <Badge variant="outline" className={`text-[10px] h-4 px-1 ${file.status === "ok" ? "bg-green-50 text-green-700 border-green-200" : file.status === "warn" ? "bg-orange-50 text-orange-700 border-orange-200" : "bg-red-50 text-red-700 border-red-200"}`}>
                      {fileStatusLabel[file.status]}
                    </Badge>
                    {file.fileId && (
                      <Button variant="ghost" size="sm" className="h-6 text-[10px] mt-1" onClick={() => handlePreview(file.fileId)}>
                        预览
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Audit actions */}
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2 px-5 pt-4">
              <CardTitle className="text-sm font-semibold">审核操作</CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-4 space-y-3">
              <div>
                <p className="text-xs text-muted-foreground mb-2">不通过原因（选填）</p>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {rejectTemplates.map((t) => (
                    <button
                      key={t}
                      onClick={() => setRejectReason(t)}
                      className={cn(
                        "text-[11px] px-2 py-1 rounded border transition-colors",
                        rejectReason === t
                          ? "bg-primary/10 border-primary text-primary"
                          : "bg-muted border-border text-muted-foreground hover:border-primary/50"
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <Textarea
                  placeholder="或输入自定义审核意见..."
                  className="text-xs h-16 resize-none"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                />
              </div>
              <div className="flex gap-3">
                <Button
                  className="flex-1 gap-2 bg-green-600 hover:bg-green-700 text-white"
                  onClick={() => selected && handlePass(selected.id)}
                  disabled={!selected || auditedIds.has(selected.id) || submitting}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  审核通过
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 gap-2 border-red-300 text-red-600 hover:bg-red-50"
                  onClick={() => selected && handleReject(selected.id)}
                  disabled={!selected || auditedIds.has(selected.id) || submitting}
                >
                  <XCircle className="w-4 h-4" />
                  审核不通过
                </Button>
              </div>
            </CardContent>
          </Card>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
