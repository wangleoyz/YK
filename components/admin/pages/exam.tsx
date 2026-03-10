"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Calendar, MapPin, Users, FileText, Download, Plus, Bell, CheckCircle2, XCircle } from "lucide-react"
import {
  getExamNotices,
  saveExamNotice,
  publishExamNotice,
  getAdmissions,
  generateAdmissions,
  getScores,
  saveScore,
} from "@/lib/api"

function formatTime(t: unknown): string {
  if (t == null) return "—"
  if (typeof t === "object" && "toMillis" in t && typeof (t as { toMillis: () => number }).toMillis === "function")
    return new Date((t as { toMillis: () => number }).toMillis()).toLocaleString("zh-CN")
  if (typeof t === "number") return new Date(t).toLocaleString("zh-CN")
  return String(t)
}

export function ExamPage() {
  const [tab, setTab] = useState("notices")

  const [notices, setNotices] = useState<Array<Record<string, unknown>>>([])
  const [noticeLoading, setNoticeLoading] = useState(false)
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [editNotice, setEditNotice] = useState<Record<string, unknown> | null>(null)
  const [noticeForm, setNoticeForm] = useState({ title: "", examAddress: "" })
  const [noticeSubmitting, setNoticeSubmitting] = useState(false)

  const [admissions, setAdmissions] = useState<Array<Record<string, unknown>>>([])
  const [admissionTotal, setAdmissionTotal] = useState(0)
  const [admissionLoading, setAdmissionLoading] = useState(false)
  const [generateSubmitting, setGenerateSubmitting] = useState(false)

  const [scores, setScores] = useState<Array<Record<string, unknown>>>([])
  const [scoreTotal, setScoreTotal] = useState(0)
  const [scoreLoading, setScoreLoading] = useState(false)
  const [scoreDialogOpen, setScoreDialogOpen] = useState(false)
  const [scoreEdit, setScoreEdit] = useState<Record<string, unknown> | null>(null)
  const [scoreForm, setScoreForm] = useState({ applyId: "", theoryScore: "", practiceScore: "", isPass: 1 })
  const [scoreSubmitting, setScoreSubmitting] = useState(false)

  useEffect(() => {
    if (tab !== "notices") return
    setNoticeLoading(true)
    getExamNotices()
      .then((res) => {
        if (res.code === 200 && Array.isArray(res.data)) setNotices(res.data)
        else setNotices([])
      })
      .catch(() => setNotices([]))
      .finally(() => setNoticeLoading(false))
  }, [tab])

  useEffect(() => {
    if (tab !== "admissions") return
    setAdmissionLoading(true)
    getAdmissions({ page: 1, pageSize: 100 })
      .then((res) => {
        if (res.code === 200 && res.data) {
          setAdmissions(res.data.list || [])
          setAdmissionTotal(res.data.total ?? 0)
        } else {
          setAdmissions([])
        }
      })
      .catch(() => setAdmissions([]))
      .finally(() => setAdmissionLoading(false))
  }, [tab])

  useEffect(() => {
    if (tab !== "scores") return
    setScoreLoading(true)
    getScores({ page: 1, pageSize: 100 })
      .then((res) => {
        if (res.code === 200 && res.data) {
          setScores(res.data.list || [])
          setScoreTotal(res.data.total ?? 0)
        } else {
          setScores([])
        }
      })
      .catch(() => setScores([]))
      .finally(() => setScoreLoading(false))
  }, [tab])

  const openNoticeForm = (notice?: Record<string, unknown> | null) => {
    if (notice) {
      setEditNotice(notice)
      setNoticeForm({
        title: String(notice.title ?? ""),
        examAddress: String(notice.examAddress ?? ""),
      })
    } else {
      setEditNotice(null)
      setNoticeForm({ title: "", examAddress: "" })
    }
    setNoticeOpen(true)
  }

  const handleSaveNotice = async () => {
    if (!noticeForm.title.trim()) return
    setNoticeSubmitting(true)
    const res = await saveExamNotice({
      _id: editNotice ? String(editNotice._id) : undefined,
      title: noticeForm.title.trim(),
      examAddress: noticeForm.examAddress.trim() || undefined,
      publishStatus: editNotice ? Number(editNotice.publishStatus) : 0,
    })
    setNoticeSubmitting(false)
    if (res.code === 200) {
      setNoticeOpen(false)
      getExamNotices().then((r) => r.code === 200 && Array.isArray(r.data) && setNotices(r.data))
    }
  }

  const handlePublish = async (id: string) => {
    const res = await publishExamNotice(id)
    if (res.code === 200) getExamNotices().then((r) => r.code === 200 && Array.isArray(r.data) && setNotices(r.data))
  }

  const handleGenerateAdmissions = async () => {
    setGenerateSubmitting(true)
    const res = await generateAdmissions()
    setGenerateSubmitting(false)
    if (res.code === 200 && tab === "admissions")
      getAdmissions({ page: 1, pageSize: 100 }).then((r) => {
        if (r.code === 200 && r.data) {
          setAdmissions(r.data.list || [])
          setAdmissionTotal(r.data.total ?? 0)
        }
      })
  }

  const openScoreForm = (score?: Record<string, unknown> | null) => {
    if (score) {
      setScoreEdit(score)
      setScoreForm({
        applyId: String(score.applyId ?? ""),
        theoryScore: String(score.theoryScore ?? ""),
        practiceScore: String(score.practiceScore ?? ""),
        isPass: score.isPass ? 1 : 0,
      })
    } else {
      setScoreEdit(null)
      setScoreForm({ applyId: "", theoryScore: "", practiceScore: "", isPass: 0 })
    }
    setScoreDialogOpen(true)
  }

  const handleSaveScore = async () => {
    const applyId = scoreEdit ? String(scoreEdit.applyId) : scoreForm.applyId.trim()
    if (!applyId) return
    setScoreSubmitting(true)
    const res = await saveScore({
      _id: scoreEdit ? String(scoreEdit._id) : undefined,
      applyId,
      theoryScore: scoreForm.theoryScore ? Number(scoreForm.theoryScore) : undefined,
      practiceScore: scoreForm.practiceScore ? Number(scoreForm.practiceScore) : undefined,
      isPass: scoreForm.isPass,
    })
    setScoreSubmitting(false)
    if (res.code === 200) {
      setScoreDialogOpen(false)
      setScoreEdit(null)
      if (tab === "scores")
        getScores({ page: 1, pageSize: 100 }).then((r) => {
          if (r.code === 200 && r.data) {
            setScores(r.data.list || [])
            setScoreTotal(r.data.total ?? 0)
          }
        })
    }
  }

  return (
    <div className="p-6 space-y-4">
      <Tabs value={tab} onValueChange={setTab}>
        <div className="flex items-center justify-between">
          <TabsList className="h-8">
            <TabsTrigger value="notices" className="text-xs h-7">考试通知</TabsTrigger>
            <TabsTrigger value="admissions" className="text-xs h-7">准考证管理</TabsTrigger>
            <TabsTrigger value="scores" className="text-xs h-7">成绩录入</TabsTrigger>
          </TabsList>
          {tab === "notices" && (
            <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => openNoticeForm(null)}>
              <Plus className="w-3.5 h-3.5" /> 新建通知
            </Button>
          )}
        </div>

        <TabsContent value="notices" className="mt-4 space-y-3">
          {noticeLoading && <p className="text-xs text-muted-foreground">加载中…</p>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {notices.map((notice) => {
              const id = String(notice._id ?? "")
              const publishStatus = Number(notice.publishStatus) ?? 0
              const targetIds = (notice.targetApplyIds as string[]) || []
              return (
                <Card key={id} className="border-border shadow-none hover:border-primary/30 transition-colors">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-foreground leading-snug line-clamp-2 flex-1">{String(notice.title || "—")}</p>
                      <Badge
                        variant="outline"
                        className={`text-[10px] shrink-0 px-1.5 h-5 ${publishStatus === 1 ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-50 text-gray-600 border-gray-300"}`}
                      >
                        {publishStatus === 1 ? "已发布" : "草稿"}
                      </Badge>
                    </div>
                    <div className="space-y-1.5 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        <span>考试时间：{formatTime(notice.examTime)}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{String(notice.examAddress || "—")}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 shrink-0" />
                        <span>通知学员 {targetIds.length} 人</span>
                      </div>
                    </div>
                    <div className="flex gap-2 pt-1">
                      {publishStatus === 0 ? (
                        <Button size="sm" className="flex-1 h-7 text-xs gap-1" onClick={() => handlePublish(id)}>
                          <Bell className="w-3 h-3" /> 发布通知
                        </Button>
                      ) : (
                        <Button variant="outline" size="sm" className="flex-1 h-7 text-xs gap-1" onClick={() => handlePublish(id)}>
                          <Bell className="w-3 h-3" /> 再次推送
                        </Button>
                      )}
                      <Button variant="outline" size="sm" className="h-7 text-xs px-2" onClick={() => openNoticeForm(notice)}>编辑</Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </TabsContent>

        <TabsContent value="admissions" className="mt-4 space-y-3">
          <div className="flex gap-2 flex-wrap items-center">
            <div className="flex gap-2 ml-auto">
              <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" disabled={generateSubmitting} onClick={handleGenerateAdmissions}>
                <FileText className="w-3.5 h-3.5" /> 批量生成
              </Button>
            </div>
          </div>
          {admissionLoading && <p className="text-xs text-muted-foreground">加载中…</p>}
          <Card className="border-border shadow-none">
            <CardHeader className="px-5 py-3 border-b border-border">
              <p className="text-xs text-muted-foreground">共 <span className="font-semibold text-foreground">{admissionTotal}</span> 条准考证</p>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs font-medium text-muted-foreground pl-5">报名ID</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">准考证号</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">打印状态</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {admissions.map((adm) => (
                    <TableRow key={String(adm._id)} className="border-border hover:bg-muted/40">
                      <TableCell className="pl-5 text-xs font-mono text-muted-foreground">{String(adm.applyId ?? "—")}</TableCell>
                      <TableCell className="text-xs font-mono text-foreground">{String(adm.admissionNo ?? "—")}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[11px] px-1.5 py-0 h-5 ${adm.printStatus === 1 ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-50 text-gray-600 border-gray-300"}`}>
                          {adm.printStatus === 1 ? "已打印" : "未打印"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="scores" className="mt-4 space-y-3">
          <div className="flex gap-2 flex-wrap items-center">
            <div className="flex gap-2 ml-auto">
              <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => openScoreForm(null)}>
                <Plus className="w-3.5 h-3.5" /> 手动录入
              </Button>
            </div>
          </div>
          {scoreLoading && <p className="text-xs text-muted-foreground">加载中…</p>}
          <Card className="border-border shadow-none">
            <CardHeader className="px-5 py-3 border-b border-border">
              <p className="text-xs text-muted-foreground">共 <span className="font-semibold text-foreground">{scoreTotal}</span> 条成绩</p>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs font-medium text-muted-foreground pl-5">报名ID</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">理论成绩</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">实操成绩</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">综合结果</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">录入时间</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground pr-5">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scores.map((score) => (
                    <TableRow key={String(score._id)} className="border-border hover:bg-muted/40">
                      <TableCell className="pl-5 text-xs font-mono text-muted-foreground">{String(score.applyId ?? "—")}</TableCell>
                      <TableCell>
                        <span className={`text-xs font-semibold ${Number(score.theoryScore) >= 60 ? "text-green-600" : "text-red-500"}`}>
                          {Number(score.theoryScore) ?? "—"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={`text-xs font-semibold ${Number(score.practiceScore) >= 60 ? "text-green-600" : "text-red-500"}`}>
                          {Number(score.practiceScore) ?? "—"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {score.isPass ? (
                            <CheckCircle2 className="w-4 h-4 text-green-500" />
                          ) : (
                            <XCircle className="w-4 h-4 text-red-400" />
                          )}
                          <span className={`text-xs font-medium ${score.isPass ? "text-green-600" : "text-red-500"}`}>
                            {score.isPass ? "合格" : "不合格"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{formatTime(score.inputTime)}</TableCell>
                      <TableCell className="pr-5">
                        <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => openScoreForm(score)}>编辑</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={noticeOpen} onOpenChange={setNoticeOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm">{editNotice ? "编辑通知" : "新建通知"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label className="text-xs">标题</Label>
              <Input
                className="h-8 text-xs"
                value={noticeForm.title}
                onChange={(e) => setNoticeForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="请输入通知标题"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">考试地址</Label>
              <Input
                className="h-8 text-xs"
                value={noticeForm.examAddress}
                onChange={(e) => setNoticeForm((p) => ({ ...p, examAddress: e.target.value }))}
                placeholder="选填"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => setNoticeOpen(false)}>取消</Button>
              <Button size="sm" className="flex-1 text-xs" disabled={noticeSubmitting} onClick={handleSaveNotice}>{noticeSubmitting ? "保存中…" : "保存"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={scoreDialogOpen} onOpenChange={(o) => { setScoreDialogOpen(o); if (!o) setScoreEdit(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm">{scoreEdit ? "编辑成绩" : "手动录入成绩"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {scoreEdit ? (
              <p className="text-xs text-muted-foreground">报名ID：{String(scoreEdit.applyId)}</p>
            ) : (
              <div className="space-y-2">
                <Label className="text-xs">报名ID</Label>
                <Input
                  className="h-8 text-xs"
                  value={scoreForm.applyId}
                  onChange={(e) => setScoreForm((p) => ({ ...p, applyId: e.target.value }))}
                  placeholder="必填"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label className="text-xs">理论成绩</Label>
              <Input
                type="number"
                className="h-8 text-xs"
                value={scoreForm.theoryScore}
                onChange={(e) => setScoreForm((p) => ({ ...p, theoryScore: e.target.value }))}
                placeholder="0-100"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">实操成绩</Label>
              <Input
                type="number"
                className="h-8 text-xs"
                value={scoreForm.practiceScore}
                onChange={(e) => setScoreForm((p) => ({ ...p, practiceScore: e.target.value }))}
                placeholder="0-100"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">是否合格</Label>
              <Select value={String(scoreForm.isPass)} onValueChange={(v) => setScoreForm((p) => ({ ...p, isPass: Number(v) }))}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1" className="text-xs">合格</SelectItem>
                  <SelectItem value="0" className="text-xs">不合格</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => setScoreDialogOpen(false)}>取消</Button>
              <Button size="sm" className="flex-1 text-xs" disabled={scoreSubmitting} onClick={handleSaveScore}>{scoreSubmitting ? "保存中…" : "保存"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
