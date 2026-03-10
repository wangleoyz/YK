"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Plus, Edit2 } from "lucide-react"
import { getLearnAdminQuestionList, saveLearnQuestion, getLearnAdminCourseList } from "@/lib/api"

const typeLabel: Record<string, string> = { single: "单选", multi: "多选", judge: "判断" }

export function LearnQuestionsPage() {
  const [list, setList] = useState<Array<Record<string, unknown>>>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [courseFilter, setCourseFilter] = useState("")
  const [courses, setCourses] = useState<Array<Record<string, unknown>>>([])
  const [open, setOpen] = useState(false)
  const [editRow, setEditRow] = useState<Record<string, unknown> | null>(null)
  const [form, setForm] = useState({ courseId: "", chapterId: "", type: "single", stem: "", options: "[]", answer: "", analysis: "", difficulty: "1" })
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState("")

  const load = () => {
    setLoading(true)
    getLearnAdminQuestionList({ courseId: courseFilter || undefined, page: 1, pageSize: 100 })
      .then((res) => {
        if (res.code === 200 && res.data) {
          const d = res.data as { list?: Array<Record<string, unknown>>; total?: number }
          setList(d.list || [])
          setTotal(d.total ?? 0)
        }
      })
      .finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [courseFilter])
  useEffect(() => {
    getLearnAdminCourseList().then((res) => {
      if (res.code === 200 && res.data) setCourses((res.data as { list?: Array<Record<string, unknown>> }).list || [])
    })
  }, [])

  const handleSave = async () => {
    setFormError("")
    if (!form.courseId || !form.stem.trim()) { setFormError("课程与题干为必填"); return }
    let optionsArr: string[] = []
    try { optionsArr = JSON.parse(form.options || "[]"); } catch { setFormError("选项需为 JSON 数组"); return }
    setSubmitting(true)
    try {
      const res = await saveLearnQuestion({
        _id: editRow ? String(editRow._id) : undefined,
        courseId: form.courseId,
        chapterId: form.chapterId || undefined,
        type: form.type,
        stem: form.stem.trim(),
        options: optionsArr,
        answer: form.answer.trim(),
        analysis: form.analysis.trim(),
        difficulty: Number(form.difficulty) || 1,
      })
      if (res.code === 200) { setOpen(false); setEditRow(null); load(); }
      else setFormError((res as { msg?: string }).msg || "保存失败")
    } finally { setSubmitting(false) }
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex gap-2 items-center">
        <select className="h-8 text-xs border rounded px-2 bg-background" value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
          <option value="">全部课程</option>
          {courses.map((c) => <option key={String(c._id)} value={String(c._id)}>{String(c.name)}</option>)}
        </select>
        <Button size="sm" className="h-8 gap-1.5" onClick={() => { setEditRow(null); setForm({ courseId: courseFilter || "", chapterId: "", type: "single", stem: "", options: "[]", answer: "", analysis: "", difficulty: "1" }); setOpen(true); setFormError(""); }}>
          <Plus className="w-3.5 h-3.5" /> 新增题目
        </Button>
      </div>
      <Card className="border-border shadow-none">
        <CardContent className="p-0">
          {loading ? <p className="p-4 text-xs text-muted-foreground">加载中…</p> : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-border">
                  <TableHead className="text-xs font-medium text-muted-foreground pl-5">题型</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">题干</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">答案</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground pr-5">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((row) => (
                  <TableRow key={String(row._id)} className="border-border hover:bg-muted/40">
                    <TableCell className="pl-5 text-xs">{typeLabel[String(row.type)] || String(row.type)}</TableCell>
                    <TableCell className="text-xs max-w-[300px] truncate">{String(row.stem ?? "")}</TableCell>
                    <TableCell className="text-xs">{String(row.answer ?? "—")}</TableCell>
                    <TableCell className="pr-5">
                      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => { setEditRow(row); setForm({ courseId: String(row.courseId ?? ""), chapterId: String(row.chapterId ?? ""), type: String(row.type ?? "single"), stem: String(row.stem ?? ""), options: JSON.stringify(row.options || []), answer: String(row.answer ?? ""), analysis: String(row.analysis ?? ""), difficulty: String(row.difficulty ?? "1") }); setOpen(true); setFormError(""); }}><Edit2 className="w-3 h-3" /> 编辑</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">共 {total} 题</p>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="text-sm">{editRow ? "编辑题目" : "新增题目"}</DialogTitle></DialogHeader>
          {formError && <p className="text-xs text-destructive">{formError}</p>}
          <div className="space-y-2">
            <Label className="text-xs">课程</Label>
            <select className="w-full h-8 text-xs border rounded px-2 bg-background" value={form.courseId} onChange={(e) => setForm((f) => ({ ...f, courseId: e.target.value }))} required>
              <option value="">请选择</option>
              {courses.map((c) => <option key={String(c._id)} value={String(c._id)}>{String(c.name)}</option>)}
            </select>
            <Label className="text-xs">题型</Label>
            <select className="w-full h-8 text-xs border rounded px-2 bg-background" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
              <option value="single">单选</option>
              <option value="multi">多选</option>
              <option value="judge">判断</option>
            </select>
            <Label className="text-xs">题干</Label>
            <Input className="h-8 text-xs" value={form.stem} onChange={(e) => setForm((f) => ({ ...f, stem: e.target.value }))} placeholder="必填" />
            <Label className="text-xs">选项 JSON</Label>
            <Input className="h-8 text-xs font-mono" value={form.options} onChange={(e) => setForm((f) => ({ ...f, options: e.target.value }))} placeholder='["A","B","C","D"]' />
            <Label className="text-xs">答案</Label>
            <Input className="h-8 text-xs" value={form.answer} onChange={(e) => setForm((f) => ({ ...f, answer: e.target.value }))} placeholder="如 A" />
            <Label className="text-xs">解析</Label>
            <Input className="h-8 text-xs" value={form.analysis} onChange={(e) => setForm((f) => ({ ...f, analysis: e.target.value }))} />
            <Label className="text-xs">难度 1-5</Label>
            <Input type="number" min={1} max={5} className="h-8 text-xs" value={form.difficulty} onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value }))} />
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => setOpen(false)}>取消</Button>
            <Button size="sm" className="flex-1 text-xs" disabled={submitting} onClick={handleSave}>{submitting ? "保存中…" : "保存"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
