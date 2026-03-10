"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Plus, Edit2 } from "lucide-react"
import { getLearnAdminPaperList, saveLearnPaper, getLearnAdminCourseList } from "@/lib/api"

export function LearnPapersPage() {
  const [list, setList] = useState<Array<Record<string, unknown>>>([])
  const [loading, setLoading] = useState(true)
  const [courseFilter, setCourseFilter] = useState("")
  const [courses, setCourses] = useState<Array<Record<string, unknown>>>([])
  const [open, setOpen] = useState(false)
  const [editRow, setEditRow] = useState<Record<string, unknown> | null>(null)
  const [form, setForm] = useState({ courseId: "", name: "", questionCount: "10", durationMin: "60", strategyJSON: "{}", status: 1 })
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState("")

  const load = () => {
    setLoading(true)
    getLearnAdminPaperList(courseFilter ? { courseId: courseFilter } : undefined)
      .then((res) => {
        if (res.code === 200 && Array.isArray(res.data)) setList(res.data)
        else setList([])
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
    if (!form.courseId || !form.name.trim()) { setFormError("课程与试卷名为必填"); return }
    setSubmitting(true)
    try {
      const res = await saveLearnPaper({
        _id: editRow ? String(editRow._id) : undefined,
        courseId: form.courseId,
        name: form.name.trim(),
        questionCount: Number(form.questionCount) || 10,
        durationMin: Number(form.durationMin) || 60,
        strategyJSON: form.strategyJSON.trim() || "{}",
        status: form.status,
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
        <Button size="sm" className="h-8 gap-1.5" onClick={() => { setEditRow(null); setForm({ courseId: courseFilter || "", name: "", questionCount: "10", durationMin: "60", strategyJSON: "{}", status: 1 }); setOpen(true); setFormError(""); }}>
          <Plus className="w-3.5 h-3.5" /> 新增试卷
        </Button>
      </div>
      <Card className="border-border shadow-none">
        <CardContent className="p-0">
          {loading ? <p className="p-4 text-xs text-muted-foreground">加载中…</p> : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-border">
                  <TableHead className="text-xs font-medium text-muted-foreground pl-5">试卷名称</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">题量</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">时长(分钟)</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">状态</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground pr-5">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((row) => (
                  <TableRow key={String(row._id)} className="border-border hover:bg-muted/40">
                    <TableCell className="pl-5 text-xs font-medium">{String(row.name ?? "")}</TableCell>
                    <TableCell className="text-xs">{Number(row.questionCount) ?? "—"}</TableCell>
                    <TableCell className="text-xs">{Number(row.durationMin) ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={"text-[11px] " + (Number(row.status) === 1 ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-100 text-gray-600")}>
                        {Number(row.status) === 1 ? "启用" : "停用"}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-5">
                      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => { setEditRow(row); setForm({ courseId: String(row.courseId ?? ""), name: String(row.name ?? ""), questionCount: String(row.questionCount ?? "10"), durationMin: String(row.durationMin ?? "60"), strategyJSON: typeof row.strategyJSON === "string" ? row.strategyJSON : JSON.stringify(row.strategyJSON || {}), status: Number(row.status) ?? 1 }); setOpen(true); setFormError(""); }}><Edit2 className="w-3 h-3" /> 编辑</Button>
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
          <DialogHeader><DialogTitle className="text-sm">{editRow ? "编辑试卷" : "新增试卷"}</DialogTitle></DialogHeader>
          {formError && <p className="text-xs text-destructive">{formError}</p>}
          <div className="space-y-2">
            <Label className="text-xs">课程</Label>
            <select className="w-full h-8 text-xs border rounded px-2 bg-background" value={form.courseId} onChange={(e) => setForm((f) => ({ ...f, courseId: e.target.value }))} required>
              <option value="">请选择</option>
              {courses.map((c) => <option key={String(c._id)} value={String(c._id)}>{String(c.name)}</option>)}
            </select>
            <Label className="text-xs">试卷名称</Label>
            <Input className="h-8 text-xs" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="必填" />
            <Label className="text-xs">题量</Label>
            <Input type="number" className="h-8 text-xs" value={form.questionCount} onChange={(e) => setForm((f) => ({ ...f, questionCount: e.target.value }))} />
            <Label className="text-xs">时长(分钟)</Label>
            <Input type="number" className="h-8 text-xs" value={form.durationMin} onChange={(e) => setForm((f) => ({ ...f, durationMin: e.target.value }))} />
            <Label className="text-xs">组卷策略 JSON</Label>
            <Input className="h-8 text-xs font-mono" value={form.strategyJSON} onChange={(e) => setForm((f) => ({ ...f, strategyJSON: e.target.value }))} placeholder="{}" />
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
