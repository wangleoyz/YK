"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import { Search, Upload, Download, Eye, Edit2, MoreHorizontal, Phone, MapPin, User, ChevronLeft, ChevronRight } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { getStudentList, addStudent, updateStudent, getMasterStudentCategories, getStaffList } from "@/lib/api"

export type StudentRow = {
  id: string
  name: string
  phone: string
  idCard: string
  region: string
  examType: string
  status: string
  registerDate: string
  gender: string
  education: string
  major: string
  age: string
  company: string
  code?: string
  categoryId?: string
  categoryName?: string
  salesId?: string
  salesName?: string
  advisorId?: string
  advisorName?: string
}

const statusMap: Record<number, string> = {
  0: "待预审",
  1: "预审通过",
  2: "已付款",
  3: "审核通过",
  4: "已拒绝",
}

const EDU_OPTIONS = ["初中", "高中", "中专", "大专", "本科", "研究生", "其他"]

const studentsFallback: StudentRow[] = [
  { id: "YK2026001", name: "张伟", phone: "138****8801", idCard: "440***********5678", region: "广州", examType: "电工三级", status: "审核中", registerDate: "2026-03-01", gender: "男", education: "大专", major: "机电", age: "28", company: "某制造公司" },
  { id: "YK2026002", name: "李敏", phone: "139****2233", idCard: "440***********1234", region: "深圳", examType: "焊工四级", status: "已通过", registerDate: "2026-03-02", gender: "女", education: "高中", major: "", age: "32", company: "" },
  { id: "YK2026003", name: "王强", phone: "136****5566", idCard: "440***********9012", region: "佛山", examType: "电工四级", status: "已拒绝", registerDate: "2026-02-28", gender: "男", education: "", major: "", age: "", company: "" },
  { id: "YK2026004", name: "赵丽", phone: "137****7788", idCard: "440***********3456", region: "广州", examType: "叉车工五级", status: "待付款", registerDate: "2026-03-03", gender: "女", education: "本科", major: "物流", age: "25", company: "" },
  { id: "YK2026005", name: "陈飞", phone: "135****9900", idCard: "440***********7890", region: "东莞", examType: "电梯工三级", status: "已通过", registerDate: "2026-03-04", gender: "男", education: "", major: "", age: "", company: "" },
  { id: "YK2026006", name: "周磊", phone: "133****1122", idCard: "440***********2345", region: "中山", examType: "焊工三级", status: "待审核", registerDate: "2026-03-05", gender: "男", education: "", major: "", age: "", company: "" },
  { id: "YK2026007", name: "吴娜", phone: "131****3344", idCard: "440***********6789", region: "深圳", examType: "电工五级", status: "已通过", registerDate: "2026-03-05", gender: "女", education: "", major: "", age: "", company: "" },
  { id: "YK2026008", name: "郑浩", phone: "182****5566", idCard: "440***********0123", region: "广州", examType: "叉车工四级", status: "审核中", registerDate: "2026-03-06", gender: "男", education: "", major: "", age: "", company: "" },
  { id: "YK2026009", name: "孙莉", phone: "185****7788", idCard: "440***********4567", region: "佛山", examType: "电工三级", status: "待付款", registerDate: "2026-03-06", gender: "女", education: "", major: "", age: "", company: "" },
  { id: "YK2026010", name: "刘杰", phone: "187****9900", idCard: "440***********8901", region: "东莞", examType: "焊工五级", status: "已通过", registerDate: "2026-03-07", gender: "男", education: "", major: "", age: "", company: "" },
]

const statusConfig: Record<string, { label: string; className: string }> = {
  "待付款": { label: "待付款", className: "bg-yellow-50 text-yellow-700 border-yellow-200" },
  "审核中": { label: "审核中", className: "bg-blue-50 text-blue-700 border-blue-200" },
  "待审核": { label: "待审核", className: "bg-orange-50 text-orange-700 border-orange-200" },
  "预审通过": { label: "预审通过", className: "bg-sky-50 text-sky-700 border-sky-200" },
  "已通过": { label: "已通过", className: "bg-green-50 text-green-700 border-green-200" },
  "已拒绝": { label: "已拒绝", className: "bg-red-50 text-red-700 border-red-200" },
  "待预审": { label: "待预审", className: "bg-gray-50 text-gray-700 border-gray-200" },
  "审核通过": { label: "审核通过", className: "bg-green-50 text-green-700 border-green-200" },
}

const REGIONS = ["广州", "深圳", "佛山", "东莞", "中山"]

function formatApplyTime(t: unknown): string {
  if (t == null) return "—"
  if (typeof t === "object" && "toMillis" in t && typeof (t as { toMillis: () => number }).toMillis === "function")
    return new Date((t as { toMillis: () => number }).toMillis()).toLocaleDateString("zh-CN")
  if (typeof t === "number") return new Date(t).toLocaleDateString("zh-CN")
  return String(t)
}

export function StudentsPage({ editId: editIdFromUrl }: { editId?: string } = {}) {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [searchDebounced, setSearchDebounced] = useState("")
  const [regionFilter, setRegionFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [students, setStudents] = useState<StudentRow[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [fromApi, setFromApi] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [selectedStudent, setSelectedStudent] = useState<StudentRow | null>(null)
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set())
  const [addOpen, setAddOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editStudent, setEditStudent] = useState<StudentRow | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [formSubmitting, setFormSubmitting] = useState(false)
  const [formError, setFormError] = useState("")
  const [addRegion, setAddRegion] = useState("")
  const [addGender, setAddGender] = useState("")
  const [addEducation, setAddEducation] = useState("")
  const [addMajor, setAddMajor] = useState("")
  const [addAge, setAddAge] = useState("")
  const [addCompany, setAddCompany] = useState("")
  const [editRegion, setEditRegion] = useState("")
  const [editGender, setEditGender] = useState("")
  const [editEducation, setEditEducation] = useState("")
  const [editMajor, setEditMajor] = useState("")
  const [editAge, setEditAge] = useState("")
  const [editCompany, setEditCompany] = useState("")
  const [editCategoryId, setEditCategoryId] = useState("")
  const [editCode, setEditCode] = useState("")
  const [editSalesId, setEditSalesId] = useState("")
  const [editAdvisorId, setEditAdvisorId] = useState("")
  const [studentCategories, setStudentCategories] = useState<Array<{ _id: string; name?: string }>>([])
  const [staffSales, setStaffSales] = useState<Array<{ _id: string; name: string }>>([])
  const [staffAdvisor, setStaffAdvisor] = useState<Array<{ _id: string; name: string }>>([])
  const [addCategoryId, setAddCategoryId] = useState("")
  const [addSalesId, setAddSalesId] = useState("")
  const [addAdvisorId, setAddAdvisorId] = useState("")

  useEffect(() => {
    const t = setTimeout(() => setSearchDebounced(search), 300)
    return () => clearTimeout(t)
  }, [search])

  const loadStudents = useCallback(() => {
    setApiError(null)
    setLoading(true)
    getStudentList({
      page: 1,
      pageSize: 100,
      region: regionFilter === "all" ? undefined : regionFilter,
      keyword: searchDebounced.trim() || undefined,
    })
      .then((res) => {
        if (res.code === 200 && res.data) {
          setFromApi(true)
          const list = (res.data.list || []).map((u: Record<string, unknown>) => {
            const lastApply = u.lastApply as { applyTime?: unknown; status?: number; typeId?: string; gradeId?: string } | undefined
            const statusNum = lastApply?.status
            const statusText = statusNum !== undefined ? statusMap[statusNum] ?? "—" : "未报名"
            return {
              id: String(u._id ?? u.userNo ?? ""),
              name: String(u.name ?? "—"),
              phone: String(u.phone ?? "—"),
              idCard: String(u.idCard ?? ""),
              region: String(u.region ?? ""),
              examType: lastApply ? `${lastApply.typeId || ""} ${lastApply.gradeId || ""}`.trim() || "—" : "—",
              status: statusText,
              registerDate: lastApply ? formatApplyTime(lastApply.applyTime) : "—",
              gender: String(u.gender ?? ""),
              education: String(u.education ?? ""),
              major: String(u.major ?? ""),
              age: u.age != null ? String(u.age) : "",
              company: String(u.company ?? ""),
              code: u.code != null ? String(u.code) : undefined,
              categoryId: u.categoryId != null ? String(u.categoryId) : undefined,
              salesId: u.salesId != null ? String(u.salesId) : undefined,
              salesName: u.salesName != null ? String(u.salesName) : undefined,
              advisorId: u.advisorId != null ? String(u.advisorId) : undefined,
              advisorName: u.advisorName != null ? String(u.advisorName) : undefined,
            } as StudentRow
          })
          setStudents(list)
          setTotal(res.data.total ?? 0)
        } else {
          setApiError(res.msg || "接口异常")
          setFromApi(false)
          setStudents(studentsFallback)
          setTotal(studentsFallback.length)
        }
      })
      .catch(() => {
        setApiError("请求失败，请检查网络与云函数")
        setFromApi(false)
        setStudents(studentsFallback)
        setTotal(studentsFallback.length)
      })
      .finally(() => setLoading(false))
  }, [regionFilter, searchDebounced])

  useEffect(() => {
    loadStudents()
  }, [loadStudents])

  useEffect(() => {
    getMasterStudentCategories({}).then((r) => {
      if (r.code === 200 && Array.isArray(r.data)) setStudentCategories(r.data as Array<{ _id: string; name?: string }>)
    })
    getStaffList().then((r) => {
      if (r.code === 200 && r.data) {
        setStaffSales(r.data.sales || [])
        setStaffAdvisor(r.data.advisor || [])
      }
    })
  }, [])

  const filtered = students.filter((s) => {
    const matchSearch = search === "" || s.name.includes(search) || s.phone.includes(search) || s.id.includes(search) || (s.code != null && s.code.includes(search))
    const matchRegion = regionFilter === "all" || s.region === regionFilter
    const matchStatus = statusFilter === "all" || s.status === statusFilter
    return matchSearch && matchRegion && matchStatus
  })

  useEffect(() => {
    if (!editIdFromUrl || students.length === 0) return
    const s = students.find((x) => x.id === editIdFromUrl)
    if (s) {
      openEdit(s)
      router.replace("/", { scroll: false })
    }
  }, [editIdFromUrl, students.length])

  const toggleRow = (id: string) => {
    setSelectedRows((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleExport = useCallback(() => {
    const headers = ["姓名", "手机号", "编号", "属地", "性别", "学历", "专业", "年龄", "单位", "报考工种/等级", "报名时间", "状态"]
    const rows = filtered.map((s) => [s.name, s.phone, s.id, s.region, s.gender, s.education, s.major, s.age, s.company, s.examType, s.registerDate, s.status])
    const csv = [headers.join(","), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `学员列表_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }, [filtered])

  const openEdit = (s: StudentRow) => {
    setEditStudent(s)
    setEditRegion(s.region)
    setEditGender(s.gender)
    setEditEducation(s.education)
    setEditMajor(s.major)
    setEditAge(s.age)
    setEditCompany(s.company)
    setEditCategoryId(s.categoryId ?? "")
    setEditCode(s.code ?? "")
    setEditSalesId(s.salesId ?? "")
    setEditAdvisorId(s.advisorId ?? "")
    setEditOpen(true)
    setFormError("")
  }

  return (
    <div className="p-6 space-y-4">
      {apiError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">
          学员列表接口异常：{apiError}，当前显示为示例数据。
        </div>
      )}
      {/* Toolbar */}
      <Card className="border-border shadow-none">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <div className="flex flex-wrap gap-2 flex-1 min-w-0">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input
                  placeholder="搜索姓名、手机号、编号..."
                  className="pl-8 h-8 w-56 text-xs"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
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
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-8 w-28 text-xs">
                  <SelectValue placeholder="状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部状态</SelectItem>
                  <SelectItem value="待付款">待付款</SelectItem>
                  <SelectItem value="审核中">审核中</SelectItem>
                  <SelectItem value="待审核">待审核</SelectItem>
                  <SelectItem value="已通过">已通过</SelectItem>
                  <SelectItem value="已拒绝">已拒绝</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              {selectedRows.size > 0 && (
                <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5">
                  已选 {selectedRows.size} 人
                  <Badge className="h-4 min-w-4 px-1 text-[10px] bg-primary text-primary-foreground border-0 rounded-full">
                    批量操作
                  </Badge>
                </Button>
              )}
              <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={() => setImportOpen(true)}>
                <Upload className="w-3.5 h-3.5" /> 批量导入
              </Button>
              <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={handleExport}>
                <Download className="w-3.5 h-3.5" /> 导出
              </Button>
              <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => { setAddOpen(true); setFormError(""); }}>
                + 添加学员
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="border-border shadow-none">
        <CardHeader className="px-5 py-3 border-b border-border">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              共 <span className="font-semibold text-foreground">{statusFilter === "all" && fromApi ? total : filtered.length}</span> 条记录
              {!fromApi && students.length === studentsFallback.length && "（示例）"}
            </p>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-border">
                <TableHead className="w-8 pl-5">
                  <input type="checkbox" className="w-3.5 h-3.5 rounded border-border" />
                </TableHead>
                <TableHead className="text-xs font-medium text-muted-foreground">学员信息</TableHead>
                <TableHead className="text-xs font-medium text-muted-foreground">联系方式</TableHead>
                <TableHead className="text-xs font-medium text-muted-foreground">属地</TableHead>
                <TableHead className="text-xs font-medium text-muted-foreground">报考工种/等级</TableHead>
                <TableHead className="text-xs font-medium text-muted-foreground">报名时间</TableHead>
                <TableHead className="text-xs font-medium text-muted-foreground">状态</TableHead>
                <TableHead className="text-xs font-medium text-muted-foreground pr-5">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((student) => (
                <TableRow key={student.id} className="border-border hover:bg-muted/40 cursor-pointer" onClick={() => setSelectedStudent(student)}>
                  <TableCell className="pl-5" onClick={(e) => { e.stopPropagation(); toggleRow(student.id) }}>
                    <input
                      type="checkbox"
                      className="w-3.5 h-3.5 rounded border-border"
                      checked={selectedRows.has(student.id)}
                      onChange={() => toggleRow(student.id)}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <Avatar className="w-7 h-7">
                        <AvatarFallback className="text-[11px] bg-primary/10 text-primary font-semibold">
                          {student.name[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-xs font-medium text-foreground">{student.name}</p>
                        <p className="text-[11px] text-muted-foreground">{student.id}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Phone className="w-3 h-3" />
                      {student.phone}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="w-3 h-3" />
                      {student.region}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-foreground">{student.examType}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{student.registerDate}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`text-[11px] px-1.5 py-0 h-5 ${statusConfig[student.status]?.className}`}>
                      {student.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="pr-5" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" className="h-6 w-6" title="360° 档案" onClick={() => router.push("/?view=student360&id=" + encodeURIComponent(student.id) + "&ids=" + encodeURIComponent(filtered.map((s) => s.id).join(",")))}>
                        <span className="text-xs font-medium text-primary">360°</span>
                      </Button>
                      <Button variant="ghost" size="icon" className="h-6 w-6" title="查看" onClick={() => setSelectedStudent(student)}>
                        <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-6 w-6" title="编辑" onClick={() => openEdit(student)}>
                        <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-6 w-6" title="更多">
                            <MoreHorizontal className="w-3.5 h-3.5 text-muted-foreground" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="text-xs">
                          <DropdownMenuItem className="text-xs" onClick={() => router.push("/?view=student360&id=" + encodeURIComponent(student.id) + "&ids=" + encodeURIComponent(filtered.map((s) => s.id).join(",")))}>
                            学员档案（360°）
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-xs" onClick={() => router.push("/admin/applications?userId=" + encodeURIComponent(student.id))}>
                            查看报名记录
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-xs" onClick={() => alert("功能开发中")}>发送通知</DropdownMenuItem>
                          <DropdownMenuItem className="text-xs text-destructive" onClick={() => alert("功能开发中")}>禁用账号</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {loading && <p className="text-xs text-muted-foreground">加载中…</p>}

      {/* Add Student Dialog */}
      <Dialog open={addOpen} onOpenChange={(open) => { setAddOpen(open); setFormError(""); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm">添加学员</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault()
              setFormError("")
              const form = e.currentTarget
              const name = (form.querySelector('[name="name"]') as HTMLInputElement)?.value?.trim()
              const phone = (form.querySelector('[name="phone"]') as HTMLInputElement)?.value?.trim()
              const idCard = (form.querySelector('[name="idCard"]') as HTMLInputElement)?.value?.trim()
              const region = addRegion
              const gender = addGender
              const education = addEducation
              const major = addMajor
              const age = addAge
              const company = addCompany
              const code = (form.querySelector('[name="addCode"]') as HTMLInputElement)?.value?.trim()
              if (!name || !phone) { setFormError("姓名、手机号为必填"); return }
              setFormSubmitting(true)
              try {
                const res = await addStudent({
                  name,
                  phone,
                  idCard,
                  region,
                  gender,
                  education: education || undefined,
                  major: major || undefined,
                  age: age ? Number(age) : undefined,
                  company: company || undefined,
                  categoryId: addCategoryId || undefined,
                  code: code || undefined,
                  salesId: addSalesId || undefined,
                  salesName: staffSales.find((x) => x._id === addSalesId)?.name,
                  advisorId: addAdvisorId || undefined,
                  advisorName: staffAdvisor.find((x) => x._id === addAdvisorId)?.name,
                })
                if (res.code === 200) {
                  setAddOpen(false)
                  // 重新拉取列表，确保新学员的 _id 与详情接口一致，360° 可正常打开
                  loadStudents()
                } else setFormError(res.msg || "添加失败")
              } catch {
                setFormError("请求失败")
              } finally {
                setFormSubmitting(false)
              }
            }}
          >
            {formError && <p className="text-xs text-destructive">{formError}</p>}
            <div className="space-y-2">
              <Label className="text-xs">姓名</Label>
              <Input name="name" className="h-8 text-xs" placeholder="请输入姓名" required />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">手机号</Label>
              <Input name="phone" type="tel" className="h-8 text-xs" placeholder="请输入手机号" required />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">身份证</Label>
              <Input name="idCard" className="h-8 text-xs" placeholder="选填" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">属地</Label>
              <Select value={addRegion} onValueChange={setAddRegion}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="请选择属地" />
                </SelectTrigger>
                <SelectContent>
                  {REGIONS.map((r) => (
                    <SelectItem key={r} value={r} className="text-xs">{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">学员类别</Label>
              <Select value={addCategoryId} onValueChange={setAddCategoryId}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="选填" />
                </SelectTrigger>
                <SelectContent>
                  {studentCategories.map((c) => (
                    <SelectItem key={c._id} value={c._id} className="text-xs">{c.name ?? c._id}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">编码（选填，不填自动生成）</Label>
              <Input name="addCode" className="h-8 text-xs" placeholder="选填" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">所属销售人员</Label>
              <Select value={addSalesId} onValueChange={setAddSalesId}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="选填" />
                </SelectTrigger>
                <SelectContent>
                  {staffSales.map((s) => (
                    <SelectItem key={s._id} value={s._id} className="text-xs">{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">专属教务老师</Label>
              <Select value={addAdvisorId} onValueChange={setAddAdvisorId}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="选填" />
                </SelectTrigger>
                <SelectContent>
                  {staffAdvisor.map((a) => (
                    <SelectItem key={a._id} value={a._id} className="text-xs">{a.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">性别</Label>
              <Select value={addGender} onValueChange={setAddGender}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="选填" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="男" className="text-xs">男</SelectItem>
                  <SelectItem value="女" className="text-xs">女</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">学历</Label>
              <Select value={addEducation} onValueChange={setAddEducation}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="选填" />
                </SelectTrigger>
                <SelectContent>
                  {EDU_OPTIONS.map((e) => (
                    <SelectItem key={e} value={e} className="text-xs">{e}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">专业</Label>
              <Input value={addMajor} onChange={(e) => setAddMajor(e.target.value)} className="h-8 text-xs" placeholder="选填" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">年龄</Label>
              <Input type="number" min={1} max={120} value={addAge} onChange={(e) => setAddAge(e.target.value)} className="h-8 text-xs" placeholder="选填" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">单位</Label>
              <Input value={addCompany} onChange={(e) => setAddCompany(e.target.value)} className="h-8 text-xs" placeholder="选填" />
            </div>
            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" className="flex-1 text-xs" onClick={() => setAddOpen(false)}>取消</Button>
              <Button type="submit" size="sm" className="flex-1 text-xs" disabled={formSubmitting}>{formSubmitting ? "提交中…" : "确定"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Student Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); setEditStudent(null); setFormError(""); }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between w-full">
              <DialogTitle className="text-sm">编辑学员</DialogTitle>
              {editStudent && (() => {
                const idx = filtered.findIndex((s) => s.id === editStudent.id)
                const hasPrev = idx > 0
                const hasNext = idx >= 0 && idx < filtered.length - 1
                return (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" disabled={!hasPrev} onClick={() => hasPrev && openEdit(filtered[idx - 1])}>
                      <ChevronLeft className="w-3.5 h-3.5" /> 上一位
                    </Button>
                    <span>第 {idx + 1} / 共 {filtered.length} 人</span>
                    <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" disabled={!hasNext} onClick={() => hasNext && openEdit(filtered[idx + 1])}>
                      下一位 <ChevronRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                )
              })()}
            </div>
          </DialogHeader>
          {editStudent && (
            <form
              key={editStudent.id}
              className="space-y-3"
              onSubmit={async (e) => {
                e.preventDefault()
                setFormError("")
                const form = e.currentTarget
                const name = (form.querySelector('[name="editName"]') as HTMLInputElement)?.value?.trim()
                const phone = (form.querySelector('[name="editPhone"]') as HTMLInputElement)?.value?.trim()
                const idCard = (form.querySelector('[name="editIdCard"]') as HTMLInputElement)?.value?.trim()
                const region = editRegion
                const gender = editGender
                const education = editEducation
                const major = editMajor
                const age = editAge
                const company = editCompany
                setFormSubmitting(true)
                try {
                  const res = await updateStudent({
                    _id: editStudent.id,
                    name,
                    phone,
                    idCard,
                    region,
                    gender,
                    education: education || undefined,
                    major: major || undefined,
                    age: age ? Number(age) : undefined,
                    company: company || undefined,
                    categoryId: editCategoryId || undefined,
                    code: editCode || undefined,
                    salesId: editSalesId || undefined,
                    salesName: staffSales.find((x) => x._id === editSalesId)?.name,
                    advisorId: editAdvisorId || undefined,
                    advisorName: staffAdvisor.find((x) => x._id === editAdvisorId)?.name,
                  })
                  if (res.code === 200) {
                    setEditOpen(false)
                    const catName = studentCategories.find((c) => c._id === editCategoryId)?.name
                    setStudents((prev) => prev.map((s) => (s.id === editStudent.id ? { ...s, name: name ?? s.name, phone: phone ?? s.phone, idCard: idCard ?? s.idCard, region: region || s.region, gender: gender || s.gender, education, major, age, company, categoryId: editCategoryId || undefined, code: editCode || undefined, salesId: editSalesId || undefined, salesName: staffSales.find((x) => x._id === editSalesId)?.name, advisorId: editAdvisorId || undefined, advisorName: staffAdvisor.find((x) => x._id === editAdvisorId)?.name } : s)))
                    if (selectedStudent?.id === editStudent.id) setSelectedStudent({ ...selectedStudent, name: name ?? selectedStudent.name, phone: phone ?? selectedStudent.phone, idCard: idCard ?? selectedStudent.idCard, region: region || selectedStudent.region, gender: gender || selectedStudent.gender, education, major, age, company, categoryId: editCategoryId || undefined, code: editCode || undefined, salesId: editSalesId || undefined, salesName: staffSales.find((x) => x._id === editSalesId)?.name, advisorId: editAdvisorId || undefined, advisorName: staffAdvisor.find((x) => x._id === editAdvisorId)?.name })
                  } else setFormError(res.msg || "更新失败")
                } catch {
                  setFormError("请求失败")
                } finally {
                  setFormSubmitting(false)
                }
              }}
            >
              {formError && <p className="text-xs text-destructive">{formError}</p>}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label className="text-xs">姓名</Label>
                  <Input name="editName" className="h-8 text-xs" defaultValue={editStudent.name} required />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">手机号</Label>
                  <Input name="editPhone" type="tel" className="h-8 text-xs" defaultValue={editStudent.phone} required />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">身份证</Label>
                  <Input name="editIdCard" className="h-8 text-xs" defaultValue={editStudent.idCard} />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">属地</Label>
                  <Select value={editRegion} onValueChange={setEditRegion}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="请选择属地" />
                    </SelectTrigger>
                    <SelectContent>
                      {REGIONS.map((r) => (
                        <SelectItem key={r} value={r} className="text-xs">{r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">学员类别</Label>
                  <Select value={editCategoryId} onValueChange={setEditCategoryId}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="选填" />
                    </SelectTrigger>
                    <SelectContent>
                      {studentCategories.map((c) => (
                        <SelectItem key={c._id} value={c._id} className="text-xs">{c.name ?? c._id}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">编码</Label>
                  <Input value={editCode} onChange={(e) => setEditCode(e.target.value)} className="h-8 text-xs" placeholder="选填" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">所属销售人员</Label>
                  <Select value={editSalesId} onValueChange={setEditSalesId}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="选填" />
                    </SelectTrigger>
                    <SelectContent>
                      {staffSales.map((s) => (
                        <SelectItem key={s._id} value={s._id} className="text-xs">{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">专属教务老师</Label>
                  <Select value={editAdvisorId} onValueChange={setEditAdvisorId}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="选填" />
                    </SelectTrigger>
                    <SelectContent>
                      {staffAdvisor.map((a) => (
                        <SelectItem key={a._id} value={a._id} className="text-xs">{a.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">性别</Label>
                  <Select value={editGender} onValueChange={setEditGender}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="选填" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="男" className="text-xs">男</SelectItem>
                      <SelectItem value="女" className="text-xs">女</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">学历</Label>
                  <Select value={editEducation} onValueChange={setEditEducation}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="选填" />
                    </SelectTrigger>
                    <SelectContent>
                      {EDU_OPTIONS.map((e) => (
                        <SelectItem key={e} value={e} className="text-xs">{e}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label className="text-xs">专业</Label>
                  <Input value={editMajor} onChange={(e) => setEditMajor(e.target.value)} className="h-8 text-xs" placeholder="选填" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">年龄</Label>
                  <Input type="number" min={1} max={120} value={editAge} onChange={(e) => setEditAge(e.target.value)} className="h-8 text-xs" placeholder="选填" />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label className="text-xs">单位</Label>
                  <Input value={editCompany} onChange={(e) => setEditCompany(e.target.value)} className="h-8 text-xs" placeholder="选填" />
                </div>
              </div>
              <div className="flex gap-2 pt-4">
                <Button type="button" variant="outline" size="sm" className="flex-1 text-xs" onClick={() => setEditOpen(false)}>取消</Button>
                <Button type="submit" size="sm" className="flex-1 text-xs" disabled={formSubmitting}>{formSubmitting ? "提交中…" : "保存"}</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Batch Import Dialog */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm">批量导入</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">请上传 CSV，格式：姓名,手机,身份证,属地（表头可选）</p>
          <Input
            type="file"
            accept=".csv"
            className="text-xs"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              const text = await file.text()
              const lines = text.split(/\r?\n/).filter((l) => l.trim())
              let okCount = 0
              let errCount = 0
              for (let i = 0; i < lines.length; i++) {
                const row = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""))
                if (row.length < 2) continue
                if (row[0] === "姓名" || row[0] === "name") continue
                const [name, phone, idCard = "", region = ""] = row
                if (!name || !phone) { errCount++; continue }
                try {
                  const res = await addStudent({ name, phone, idCard, region })
                  if (res.code === 200) okCount++
                  else errCount++
                } catch {
                  errCount++
                }
              }
              alert(`导入完成：成功 ${okCount} 条，失败 ${errCount} 条`)
              setImportOpen(false)
              if (okCount > 0) {
                setSearchDebounced("")
                getStudentList({ page: 1, pageSize: 100, region: regionFilter === "all" ? undefined : regionFilter }).then((res) => {
                  if (res.code === 200 && res.data) {
                    setStudents((res.data.list || []).map((u: Record<string, unknown>) => {
                      const la = u.lastApply as { applyTime?: unknown; status?: number; typeId?: string; gradeId?: string } | undefined
                      return {
                        id: String(u._id ?? ""),
                        name: String(u.name ?? "—"),
                        phone: String(u.phone ?? "—"),
                        idCard: String(u.idCard ?? ""),
                        region: String(u.region ?? ""),
                        examType: la ? "—" : "—",
                        status: la?.status !== undefined ? statusMap[la.status] ?? "—" : "未报名",
                        registerDate: la ? formatApplyTime(la.applyTime) : "—",
                        gender: String(u.gender ?? ""),
                        education: String(u.education ?? ""),
                        major: String(u.major ?? ""),
                        age: u.age != null ? String(u.age) : "",
                        company: String(u.company ?? ""),
                      } as StudentRow
                    }))
                    setTotal(res.data.total ?? 0)
                  }
                })
              }
              e.target.value = ""
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Student detail drawer */}
      <Dialog open={!!selectedStudent} onOpenChange={() => setSelectedStudent(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between w-full">
              <DialogTitle className="text-sm">学员详情</DialogTitle>
              {selectedStudent && (() => {
                const idx = filtered.findIndex((s) => s.id === selectedStudent.id)
                const hasPrev = idx > 0
                const hasNext = idx >= 0 && idx < filtered.length - 1
                return (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" disabled={!hasPrev} onClick={() => hasPrev && setSelectedStudent(filtered[idx - 1])}>
                      <ChevronLeft className="w-3.5 h-3.5" /> 上一位
                    </Button>
                    <span>第 {idx + 1} / 共 {filtered.length} 人</span>
                    <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" disabled={!hasNext} onClick={() => hasNext && setSelectedStudent(filtered[idx + 1])}>
                      下一位 <ChevronRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                )
              })()}
            </div>
          </DialogHeader>
          {selectedStudent && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <Avatar className="w-12 h-12">
                  <AvatarFallback className="text-lg bg-primary/10 text-primary font-bold">
                    {selectedStudent.name[0]}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold text-foreground">{selectedStudent.name}</p>
                  <p className="text-xs text-muted-foreground">{selectedStudent.id}</p>
                  <Badge variant="outline" className={`text-[11px] mt-1 ${statusConfig[selectedStudent.status]?.className}`}>
                    {selectedStudent.status}
                  </Badge>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                {[
                  { label: "学员类别", value: selectedStudent.categoryId ? (studentCategories.find((c) => c._id === selectedStudent.categoryId)?.name ?? selectedStudent.categoryId) : (selectedStudent.categoryName ?? "—"), icon: User },
                  { label: "编码", value: selectedStudent.code ?? "—", icon: User },
                  { label: "所属销售人员", value: selectedStudent.salesName ?? "—", icon: User },
                  { label: "专属教务老师", value: selectedStudent.advisorName ?? "—", icon: User },
                  { label: "性别", value: selectedStudent.gender, icon: User },
                  { label: "手机号", value: selectedStudent.phone, icon: Phone },
                  { label: "属地", value: selectedStudent.region, icon: MapPin },
                  { label: "身份证", value: selectedStudent.idCard, icon: User },
                  { label: "学历", value: selectedStudent.education, icon: User },
                  { label: "专业", value: selectedStudent.major, icon: User },
                  { label: "年龄", value: selectedStudent.age, icon: User },
                  { label: "单位", value: selectedStudent.company, icon: User },
                  { label: "报考工种", value: selectedStudent.examType, icon: User },
                  { label: "报名日期", value: selectedStudent.registerDate, icon: User },
                ].map((item) => (
                  <div key={item.label} className="bg-muted/50 rounded-lg p-2.5">
                    <p className="text-xs text-muted-foreground mb-0.5">{item.label}</p>
                    <p className="text-xs font-medium text-foreground">{item.value || "—"}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Button size="sm" className="flex-1 text-xs">查看资料</Button>
                <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => { setSelectedStudent(null); openEdit(selectedStudent); }}>编辑信息</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
