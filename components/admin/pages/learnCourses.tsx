"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import { Badge } from "@/components/ui/badge"
import { Plus, Edit2, List } from "lucide-react"
import {
  getLearnAdminCourseList,
  saveLearnCourse,
  getLearnAdminClassList,
  saveLearnClass,
  getLearnAdminChapterList,
  saveLearnChapter,
} from "@/lib/api"

export function LearnCoursesPage() {
  const [list, setList] = useState<Array<Record<string, unknown>>>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editRow, setEditRow] = useState<Record<string, unknown> | null>(null)
  const [form, setForm] = useState({ name: "", typeCode: "", price: "0", validDays: "365", status: 1, coverUrl: "", intro: "", examTypeId: "", examPackageId: "" })
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState("")
  const [classDrawerOpen, setClassDrawerOpen] = useState(false)
  const [currentCourseId, setCurrentCourseId] = useState("")
  const [currentCourseName, setCurrentCourseName] = useState("")
  const [classes, setClasses] = useState<Array<Record<string, unknown>>>([])
  const [chaptersByClass, setChaptersByClass] = useState<Record<string, Array<Record<string, unknown>>>>({})
  const [classForm, setClassForm] = useState({ name: "", totalVideos: "0", sortOrder: "0", status: 1 })
  const [chapterForm, setChapterForm] = useState({ classId: "", chapterNo: "0", title: "", videoFileId: "", videoUrl: "", durationSec: "0", isPreview: 0, sortOrder: "0" })
  const [classSubmitting, setClassSubmitting] = useState(false)
  const [chapterSubmitting, setChapterSubmitting] = useState(false)

  const load = () => {
    setLoading(true)
    getLearnAdminCourseList()
      .then((res) => {
        if (res.code === 200 && res.data) {
          setList((res.data as { list?: Array<Record<string, unknown>> }).list || [])
          setTotal((res.data as { total?: number }).total ?? 0)
        }
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  useEffect(() => {
    if (classDrawerOpen && currentCourseId) {
      getLearnAdminClassList(currentCourseId).then((res) => {
        if (res.code === 200 && Array.isArray(res.data)) setClasses(res.data)
        else setClasses([])
      })
    }
  }, [classDrawerOpen, currentCourseId])

  const openClassDrawer = (course: Record<string, unknown>) => {
    setCurrentCourseId(String(course._id))
    setCurrentCourseName(String(course.name ?? ""))
    setClassDrawerOpen(true)
  }

  const loadChaptersForClass = (classId: string) => {
    getLearnAdminChapterList(classId).then((res) => {
      if (res.code === 200 && Array.isArray(res.data))
        setChaptersByClass((prev) => ({ ...prev, [classId]: res.data as Array<Record<string, unknown>> }))
    })
  }

  const handleSaveCourse = async () => {
    setFormError("")
    if (!form.name.trim()) { setFormError("课程名称为必填"); return }
    setSubmitting(true)
    try {
      const res = await saveLearnCourse({
        _id: editRow ? String(editRow._id) : undefined,
        name: form.name.trim(),
        typeCode: form.typeCode.trim(),
        price: Number(form.price) || 0,
        validDays: Number(form.validDays) || 365,
        status: form.status,
        coverUrl: form.coverUrl.trim(),
        intro: form.intro.trim(),
        examTypeId: form.examTypeId || undefined,
        examPackageId: form.examPackageId || undefined,
      })
      if (res.code === 200) {
        setOpen(false)
        setEditRow(null)
        load()
      } else setFormError((res as { msg?: string }).msg || "保存失败")
    } finally {
      setSubmitting(false)
    }
  }

  const handleSaveClass = async () => {
    if (!currentCourseId || !classForm.name.trim()) return
    setClassSubmitting(true)
    try {
      const res = await saveLearnClass({
        courseId: currentCourseId,
        name: classForm.name.trim(),
        totalVideos: Number(classForm.totalVideos) || 0,
        sortOrder: Number(classForm.sortOrder) || 0,
        status: classForm.status,
      })
      if (res.code === 200) {
        setClassForm({ name: "", totalVideos: "0", sortOrder: "0", status: 1 })
        getLearnAdminClassList(currentCourseId).then((r) => { if (r.code === 200 && Array.isArray(r.data)) setClasses(r.data) })
      }
    } finally {
      setClassSubmitting(false)
    }
  }

  const handleSaveChapter = async () => {
    if (!chapterForm.classId || !chapterForm.title.trim()) return
    setChapterSubmitting(true)
    try {
      const res = await saveLearnChapter({
        classId: chapterForm.classId,
        chapterNo: Number(chapterForm.chapterNo) || 0,
        title: chapterForm.title.trim(),
        videoFileId: chapterForm.videoFileId.trim(),
        videoUrl: chapterForm.videoUrl.trim(),
        durationSec: Number(chapterForm.durationSec) || 0,
        isPreview: chapterForm.isPreview,
        sortOrder: Number(chapterForm.sortOrder) || 0,
      })
      if (res.code === 200) {
        setChapterForm({ ...chapterForm, title: "", videoUrl: "", videoFileId: "", chapterNo: "0", durationSec: "0", sortOrder: "0" })
        loadChaptersForClass(chapterForm.classId)
      }
    } finally {
      setChapterSubmitting(false)
    }
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-xs text-muted-foreground">共 {total} 门课程</p>
        <Button size="sm" className="h-8 gap-1.5" onClick={() => { setEditRow(null); setForm({ name: "", typeCode: "", price: "0", validDays: "365", status: 1, coverUrl: "", intro: "", examTypeId: "", examPackageId: "" }); setOpen(true); setFormError(""); }}>
          <Plus className="w-3.5 h-3.5" /> 新增课程
        </Button>
      </div>
      <Card className="border-border shadow-none">
        <CardContent className="p-0">
          {loading ? <p className="p-4 text-xs text-muted-foreground">加载中…</p> : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-border">
                  <TableHead className="text-xs font-medium text-muted-foreground pl-5">课程名称</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">类型/价格</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">有效期(天)</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">状态</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground pr-5">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((row) => (
                  <TableRow key={String(row._id)} className="border-border hover:bg-muted/40">
                    <TableCell className="pl-5 text-xs font-medium">{String(row.name ?? "")}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{String(row.typeCode ?? "—")} / ¥{Number(row.price) || 0}</TableCell>
                    <TableCell className="text-xs">{Number(row.validDays) ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-[11px] ${Number(row.status) === 1 ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-100 text-gray-600"}`}>
                        {Number(row.status) === 1 ? "上架" : "下架"}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-5">
                      <Button variant="ghost" size="sm" className="h-7 text-xs mr-1" onClick={() => { setEditRow(row); setForm({ name: String(row.name ?? ""), typeCode: String(row.typeCode ?? ""), price: String(row.price ?? "0"), validDays: String(row.validDays ?? "365"), status: Number(row.status) ?? 1, coverUrl: String(row.coverUrl ?? ""), intro: String(row.intro ?? ""), examTypeId: String(row.examTypeId ?? ""), examPackageId: String(row.examPackageId ?? "") }); setOpen(true); setFormError(""); }}><Edit2 className="w-3 h-3" /> 编辑</Button>
                      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => openClassDrawer(row)}><List className="w-3 h-3" /> 班型/章节</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="text-sm">{editRow ? "编辑课程" : "新增课程"}</DialogTitle></DialogHeader>
          {formError && <p className="text-xs text-destructive">{formError}</p>}
          <div className="space-y-2">
            <Label className="text-xs">课程名称</Label>
            <Input className="h-8 text-xs" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="必填" />
            <Label className="text-xs">类型代码</Label>
            <Input className="h-8 text-xs" value={form.typeCode} onChange={(e) => setForm((f) => ({ ...f, typeCode: e.target.value }))} placeholder="如 course_01" />
            <Label className="text-xs">价格</Label>
            <Input type="number" className="h-8 text-xs" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} />
            <Label className="text-xs">有效期(天)</Label>
            <Input type="number" className="h-8 text-xs" value={form.validDays} onChange={(e) => setForm((f) => ({ ...f, validDays: e.target.value }))} />
            <Label className="text-xs">封面URL</Label>
            <Input className="h-8 text-xs" value={form.coverUrl} onChange={(e) => setForm((f) => ({ ...f, coverUrl: e.target.value }))} placeholder="选填" />
            <Label className="text-xs">简介</Label>
            <Input className="h-8 text-xs" value={form.intro} onChange={(e) => setForm((f) => ({ ...f, intro: e.target.value }))} placeholder="选填" />
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => setOpen(false)}>取消</Button>
            <Button size="sm" className="flex-1 text-xs" disabled={submitting} onClick={handleSaveCourse}>{submitting ? "保存中…" : "保存"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={classDrawerOpen} onOpenChange={setClassDrawerOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="text-sm">班型与章节 · {currentCourseName}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium mb-2">新增班型</p>
              <div className="flex flex-wrap gap-2 items-end">
                <Input className="h-8 w-40 text-xs" placeholder="班型名称" value={classForm.name} onChange={(e) => setClassForm((f) => ({ ...f, name: e.target.value }))} />
                <Input type="number" className="h-8 w-20 text-xs" placeholder="视频数" value={classForm.totalVideos} onChange={(e) => setClassForm((f) => ({ ...f, totalVideos: e.target.value }))} />
                <Input type="number" className="h-8 w-16 text-xs" placeholder="排序" value={classForm.sortOrder} onChange={(e) => setClassForm((f) => ({ ...f, sortOrder: e.target.value }))} />
                <Button size="sm" className="h-8 text-xs" disabled={classSubmitting} onClick={handleSaveClass}>添加班型</Button>
              </div>
            </div>
            <div>
              <p className="text-xs font-medium mb-2">班型列表</p>
              <ul className="space-y-2">
                {classes.map((cls) => (
                  <li key={String(cls._id)} className="text-xs border rounded p-2">
                    <span className="font-medium">{String(cls.name)}</span>
                    <Button variant="link" size="sm" className="h-6 text-xs ml-2" onClick={() => { loadChaptersForClass(String(cls._id)); setChapterForm((f) => ({ ...f, classId: String(cls._id) })); }}>管理章节</Button>
                    {(chaptersByClass[String(cls._id)] || []).length > 0 && (
                      <ul className="mt-1 pl-4 text-muted-foreground">
                        {(chaptersByClass[String(cls._id)] || []).map((ch) => (
                          <li key={String(ch._id)}>{String(ch.title)} · {Number(ch.durationSec) || 0}秒</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            {chapterForm.classId && (
              <div>
                <p className="text-xs font-medium mb-2">新增章节</p>
                <div className="grid grid-cols-2 gap-2">
                  <Input className="h-8 text-xs" placeholder="章节标题" value={chapterForm.title} onChange={(e) => setChapterForm((f) => ({ ...f, title: e.target.value }))} />
                  <Input className="h-8 text-xs" placeholder="视频URL" value={chapterForm.videoUrl} onChange={(e) => setChapterForm((f) => ({ ...f, videoUrl: e.target.value }))} />
                  <Input type="number" className="h-8 text-xs" placeholder="时长(秒)" value={chapterForm.durationSec} onChange={(e) => setChapterForm((f) => ({ ...f, durationSec: e.target.value }))} />
                  <Input type="number" className="h-8 text-xs" placeholder="排序" value={chapterForm.sortOrder} onChange={(e) => setChapterForm((f) => ({ ...f, sortOrder: e.target.value }))} />
                </div>
                <Button size="sm" className="h-8 text-xs mt-2" disabled={chapterSubmitting} onClick={handleSaveChapter}>添加章节</Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
