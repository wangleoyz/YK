"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Switch } from "@/components/ui/switch"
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
import { Plus, Edit2, FolderTree, BookOpen, Layers, DollarSign, MapPin, FileText, Building2 } from "lucide-react"
import {
  getMasterCategories,
  saveMasterCategory,
  toggleMasterCategory,
  getMasterJobs,
  saveMasterJob,
  toggleMasterJob,
  getMasterGrades,
  saveMasterGrade,
  toggleMasterGrade,
  getMasterPrices,
  saveMasterPrice,
  toggleMasterPrice,
  getMasterRegions,
  saveMasterRegion,
  toggleMasterRegion,
  getMasterOrganizations,
  saveMasterOrganization,
  toggleMasterOrganization,
  getMasterDepartments,
  saveMasterDepartment,
  toggleMasterDepartment,
  getMasterFileTemplates,
  saveMasterFileTemplate,
  getMasterStudentCategories,
  saveMasterStudentCategory,
  toggleMasterStudentCategory,
} from "@/lib/api"

type RecordWithId = Record<string, unknown> & { _id: string }

function useMasterList<T>(
  tab: string,
  loadKey: string,
  fetchFn: () => Promise<{ code: number; data: T }>,
  deps: unknown[] = []
) {
  const [list, setList] = useState<T[]>([])
  const [loading, setLoading] = useState(false)
  const load = useCallback(() => {
    setLoading(true)
    fetchFn().then((res) => {
      setLoading(false)
      if (res.code === 200 && Array.isArray(res.data)) setList(res.data as T[])
    })
  }, deps)
  useEffect(() => {
    if (tab === loadKey) load()
  }, [tab, loadKey, load])
  return { list, loading, load }
}

export function MasterPage() {
  const [tab, setTab] = useState("categories")
  const [loading, setLoading] = useState(false)

  const { list: categories, load: loadCategories } = useMasterList(
    tab,
    "categories",
    () => getMasterCategories({}) as Promise<{ code: number; data: RecordWithId[] }>
  )
  const { list: jobs, load: loadJobs } = useMasterList(
    tab,
    "jobs",
    () => getMasterJobs({}) as Promise<{ code: number; data: RecordWithId[] }>
  )
  const { list: grades, load: loadGrades } = useMasterList(
    tab,
    "grades",
    () => getMasterGrades({}) as Promise<{ code: number; data: RecordWithId[] }>
  )
  const { list: prices, load: loadPrices } = useMasterList(
    tab,
    "prices",
    () => getMasterPrices({}) as Promise<{ code: number; data: RecordWithId[] }>
  )
  const { list: regions, load: loadRegions } = useMasterList(
    tab,
    "regions",
    () => getMasterRegions({}) as Promise<{ code: number; data: RecordWithId[] }>
  )
  const { list: organizations, load: loadOrganizations } = useMasterList(
    tab,
    "organizations",
    () => getMasterOrganizations({}) as Promise<{ code: number; data: RecordWithId[] }>
  )
  const { list: departments, load: loadDepartments } = useMasterList(
    tab,
    "departments",
    () => getMasterDepartments({}) as Promise<{ code: number; data: RecordWithId[] }>
  )
  const { list: templates, load: loadTemplates } = useMasterList(
    tab,
    "templates",
    () => getMasterFileTemplates({}) as Promise<{ code: number; data: RecordWithId[] }>
  )
  const { list: studentCategories, load: loadStudentCategories } = useMasterList(
    tab,
    "studentCategories",
    () => getMasterStudentCategories({}) as Promise<{ code: number; data: RecordWithId[] }>
  )

  const [categoryOpen, setCategoryOpen] = useState(false)
  const [editCategory, setEditCategory] = useState<RecordWithId | null>(null)
  const [categoryForm, setCategoryForm] = useState({ name: "", code: "", mainDept: "", certType: "国家证书", validYears: 0, status: 1 })

  const [jobOpen, setJobOpen] = useState(false)
  const [editJob, setEditJob] = useState<RecordWithId | null>(null)
  const [jobForm, setJobForm] = useState({ name: "", code: "", categoryId: "", availableGrades: [] as string[], sortOrder: 0, status: 1 })

  const [gradeOpen, setGradeOpen] = useState(false)
  const [editGrade, setEditGrade] = useState<RecordWithId | null>(null)
  const [gradeForm, setGradeForm] = useState({ name: "", code: "", weight: 0, status: 1 })

  const [priceOpen, setPriceOpen] = useState(false)
  const [editPrice, setEditPrice] = useState<RecordWithId | null>(null)
  const [priceForm, setPriceForm] = useState({ name: "", jobId: "", gradeId: "", checkType: "初考", fee: 0, serviceFee: 0, validFrom: "", validTo: "", status: 1 })

  const [regionOpen, setRegionOpen] = useState(false)
  const [editRegion, setEditRegion] = useState<RecordWithId | null>(null)
  const [regionForm, setRegionForm] = useState({ name: "", code: "", parentId: "", contact: "", contactPhone: "", status: 1 })

  const [templateOpen, setTemplateOpen] = useState(false)
  const [editTemplate, setEditTemplate] = useState<RecordWithId | null>(null)
  const [templateForm, setTemplateForm] = useState({ name: "", jobId: "", gradeId: "", forRetake: false, status: 1 })

  const [orgOpen, setOrgOpen] = useState(false)
  const [editOrg, setEditOrg] = useState<RecordWithId | null>(null)
  const [orgForm, setOrgForm] = useState({ name: "", code: "", contact: "", contactPhone: "", status: 1 })

  const [deptOpen, setDeptOpen] = useState(false)
  const [editDept, setEditDept] = useState<RecordWithId | null>(null)
  const [deptForm, setDeptForm] = useState({ name: "", parentId: "", organizationId: "", leaderId: "", sortOrder: 0, status: 1 })

  const [studentCategoryOpen, setStudentCategoryOpen] = useState(false)
  const [editStudentCategory, setEditStudentCategory] = useState<RecordWithId | null>(null)
  const [studentCategoryForm, setStudentCategoryForm] = useState({ name: "", code: "", sortOrder: 0, status: 1 })

  const saveCategory = async () => {
    if (!categoryForm.name.trim()) return
    setLoading(true)
    const res = await saveMasterCategory({
      _id: editCategory?._id,
      ...categoryForm,
      validYears: Number(categoryForm.validYears) || 0,
    })
    setLoading(false)
    if (res.code === 200) {
      setCategoryOpen(false)
      loadCategories()
    }
  }
  const saveJob = async () => {
    if (!jobForm.name.trim()) return
    setLoading(true)
    const res = await saveMasterJob({
      _id: editJob?._id,
      ...jobForm,
      sortOrder: Number(jobForm.sortOrder) || 0,
    })
    setLoading(false)
    if (res.code === 200) {
      setJobOpen(false)
      loadJobs()
    }
  }
  const saveGrade = async () => {
    if (!gradeForm.name.trim()) return
    setLoading(true)
    const res = await saveMasterGrade({ _id: editGrade?._id, ...gradeForm, weight: Number(gradeForm.weight) ?? 0 })
    setLoading(false)
    if (res.code === 200) {
      setGradeOpen(false)
      loadGrades()
    }
  }
  const savePrice = async () => {
    if (!priceForm.jobId) return
    setLoading(true)
    const res = await saveMasterPrice({
      _id: editPrice?._id,
      ...priceForm,
      fee: Number(priceForm.fee) || 0,
      serviceFee: Number(priceForm.serviceFee) || 0,
    })
    setLoading(false)
    if (res.code === 200) {
      setPriceOpen(false)
      loadPrices()
    }
  }
  const saveRegion = async () => {
    if (!regionForm.name.trim()) return
    setLoading(true)
    const res = await saveMasterRegion({ _id: editRegion?._id, ...regionForm })
    setLoading(false)
    if (res.code === 200) {
      setRegionOpen(false)
      loadRegions()
    }
  }
  const saveOrganization = async () => {
    if (!orgForm.name.trim()) return
    setLoading(true)
    const res = await saveMasterOrganization({ _id: editOrg?._id, ...orgForm })
    setLoading(false)
    if (res.code === 200) {
      setOrgOpen(false)
      loadOrganizations()
    }
  }
  const saveDepartment = async () => {
    if (!deptForm.name.trim()) return
    setLoading(true)
    const res = await saveMasterDepartment({ _id: editDept?._id, ...deptForm, sortOrder: Number(deptForm.sortOrder) || 0 })
    setLoading(false)
    if (res.code === 200) {
      setDeptOpen(false)
      loadDepartments()
    }
  }
  const saveTemplate = async () => {
    if (!templateForm.jobId) return
    setLoading(true)
    const res = await saveMasterFileTemplate({ _id: editTemplate?._id, ...templateForm, items: (editTemplate ?? templateForm) && "items" in (editTemplate ?? templateForm) ? (editTemplate ?? templateForm).items : [] })
    setLoading(false)
    if (res.code === 200) {
      setTemplateOpen(false)
      loadTemplates()
    }
  }
  const saveStudentCategory = async () => {
    if (!studentCategoryForm.name.trim()) return
    setLoading(true)
    const res = await saveMasterStudentCategory({
      _id: editStudentCategory?._id,
      ...studentCategoryForm,
      sortOrder: Number(studentCategoryForm.sortOrder) || 0,
    })
    setLoading(false)
    if (res.code === 200) {
      setStudentCategoryOpen(false)
      loadStudentCategories()
    }
  }

  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-foreground">基础档案管理</h1>
        <p className="text-xs text-muted-foreground mt-0.5">主数据配置，供报名、价格、审核等模块引用</p>
      </div>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-9">
          <TabsTrigger value="categories" className="text-xs h-8 gap-1">
            <BookOpen className="w-3.5 h-3.5" /> 考试类别
          </TabsTrigger>
          <TabsTrigger value="jobs" className="text-xs h-8">
            <Layers className="w-3.5 h-3.5" /> 工种档案
          </TabsTrigger>
          <TabsTrigger value="grades" className="text-xs h-8">等级档案</TabsTrigger>
          <TabsTrigger value="prices" className="text-xs h-8">
            <DollarSign className="w-3.5 h-3.5" /> 价格标准
          </TabsTrigger>
          <TabsTrigger value="regions" className="text-xs h-8">
            <MapPin className="w-3.5 h-3.5" /> 属地档案
          </TabsTrigger>
          <TabsTrigger value="studentCategories" className="text-xs h-8">学员类别</TabsTrigger>
          <TabsTrigger value="organizations" className="text-xs h-8">
            <Building2 className="w-3.5 h-3.5" /> 机构管理
          </TabsTrigger>
          <TabsTrigger value="departments" className="text-xs h-8">部门管理</TabsTrigger>
          <TabsTrigger value="templates" className="text-xs h-8">
            <FileText className="w-3.5 h-3.5" /> 资料模板
          </TabsTrigger>
        </TabsList>

        <TabsContent value="categories" className="mt-4">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">考试类别</CardTitle>
              <Button size="sm" className="h-8 text-xs gap-1" onClick={() => { setEditCategory(null); setCategoryForm({ name: "", code: "", mainDept: "", certType: "国家证书", validYears: 0, status: 1 }); setCategoryOpen(true) }}>
                <Plus className="w-3.5 h-3.5" /> 新增
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">类别名称</TableHead>
                    <TableHead className="text-xs">编码</TableHead>
                    <TableHead className="text-xs">主管部门</TableHead>
                    <TableHead className="text-xs">有效期(年)</TableHead>
                    <TableHead className="text-xs">状态</TableHead>
                    <TableHead className="text-xs w-20">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.map((r) => (
                    <TableRow key={r._id} className="border-border">
                      <TableCell className="text-xs">{String(r.name ?? "")}</TableCell>
                      <TableCell className="text-xs">{String(r.code ?? "—")}</TableCell>
                      <TableCell className="text-xs">{String(r.mainDept ?? "—")}</TableCell>
                      <TableCell className="text-xs">{Number(r.validYears) ?? 0}</TableCell>
                      <TableCell>
                        <Switch
                          checked={Number(r.status) === 1}
                          onCheckedChange={(v) => toggleMasterCategory(r._id, v).then((res) => res.code === 200 && loadCategories())}
                        />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditCategory(r); setCategoryForm({ name: String(r.name ?? ""), code: String(r.code ?? ""), mainDept: String(r.mainDept ?? ""), certType: String(r.certType ?? "国家证书"), validYears: Number(r.validYears) ?? 0, status: Number(r.status) ?? 1 }); setCategoryOpen(true) }}>
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="jobs" className="mt-4">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">工种档案</CardTitle>
              <Button size="sm" className="h-8 text-xs gap-1" onClick={() => { setEditJob(null); setJobForm({ name: "", code: "", categoryId: "", availableGrades: [], sortOrder: 0, status: 1 }); setJobOpen(true) }}>
                <Plus className="w-3.5 h-3.5" /> 新增
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">工种名称</TableHead>
                    <TableHead className="text-xs">编码</TableHead>
                    <TableHead className="text-xs">可报等级</TableHead>
                    <TableHead className="text-xs">排序</TableHead>
                    <TableHead className="text-xs">状态</TableHead>
                    <TableHead className="text-xs w-20">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {jobs.map((r) => (
                    <TableRow key={r._id} className="border-border">
                      <TableCell className="text-xs">{String(r.name ?? "")}</TableCell>
                      <TableCell className="text-xs">{String(r.code ?? "—")}</TableCell>
                      <TableCell className="text-xs">{(Array.isArray(r.availableGrades) ? r.availableGrades : []).join("、") || "—"}</TableCell>
                      <TableCell className="text-xs">{Number(r.sortOrder) ?? 0}</TableCell>
                      <TableCell>
                        <Switch
                          checked={Number(r.status) === 1}
                          onCheckedChange={(v) => toggleMasterJob(r._id, v).then((res) => res.code === 200 && loadJobs())}
                        />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditJob(r); setJobForm({ name: String(r.name ?? ""), code: String(r.code ?? ""), categoryId: String(r.categoryId ?? ""), availableGrades: Array.isArray(r.availableGrades) ? r.availableGrades : [], sortOrder: Number(r.sortOrder) ?? 0, status: Number(r.status) ?? 1 }); setJobOpen(true) }}>
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="grades" className="mt-4">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">等级档案</CardTitle>
              <Button size="sm" className="h-8 text-xs gap-1" onClick={() => { setEditGrade(null); setGradeForm({ name: "", code: "", weight: 0, status: 1 }); setGradeOpen(true) }}>
                <Plus className="w-3.5 h-3.5" /> 新增
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">等级名称</TableHead>
                    <TableHead className="text-xs">编码</TableHead>
                    <TableHead className="text-xs">权重</TableHead>
                    <TableHead className="text-xs">状态</TableHead>
                    <TableHead className="text-xs w-20">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {grades.map((r) => (
                    <TableRow key={r._id} className="border-border">
                      <TableCell className="text-xs">{String(r.name ?? "")}</TableCell>
                      <TableCell className="text-xs">{String(r.code ?? "—")}</TableCell>
                      <TableCell className="text-xs">{Number(r.weight) ?? 0}</TableCell>
                      <TableCell>
                        <Switch
                          checked={Number(r.status) === 1}
                          onCheckedChange={(v) => toggleMasterGrade(r._id, v).then((res) => res.code === 200 && loadGrades())}
                        />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditGrade(r); setGradeForm({ name: String(r.name ?? ""), code: String(r.code ?? ""), weight: Number(r.weight) ?? 0, status: Number(r.status) ?? 1 }); setGradeOpen(true) }}>
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="prices" className="mt-4">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">价格标准</CardTitle>
              <Button size="sm" className="h-8 text-xs gap-1" onClick={() => { setEditPrice(null); setPriceForm({ name: "", jobId: "", gradeId: "", checkType: "初考", fee: 0, serviceFee: 0, validFrom: "", validTo: "", status: 1 }); setPriceOpen(true) }}>
                <Plus className="w-3.5 h-3.5" /> 新增
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">名称</TableHead>
                    <TableHead className="text-xs">工种/等级</TableHead>
                    <TableHead className="text-xs">鉴定类型</TableHead>
                    <TableHead className="text-xs">报名费</TableHead>
                    <TableHead className="text-xs">状态</TableHead>
                    <TableHead className="text-xs w-20">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {prices.map((r) => (
                    <TableRow key={r._id} className="border-border">
                      <TableCell className="text-xs">{String(r.name ?? "—")}</TableCell>
                      <TableCell className="text-xs">{String(r.jobId ?? "")} / {String(r.gradeId ?? "")}</TableCell>
                      <TableCell className="text-xs">{String(r.checkType ?? "初考")}</TableCell>
                      <TableCell className="text-xs">{Number(r.fee) ?? 0} 元</TableCell>
                      <TableCell>
                        <Switch
                          checked={Number(r.status) === 1}
                          onCheckedChange={(v) => toggleMasterPrice(r._id, v).then((res) => res.code === 200 && loadPrices())}
                        />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditPrice(r); setPriceForm({ name: String(r.name ?? ""), jobId: String(r.jobId ?? ""), gradeId: String(r.gradeId ?? ""), checkType: String(r.checkType ?? "初考"), fee: Number(r.fee) ?? 0, serviceFee: Number(r.serviceFee) ?? 0, validFrom: r.validFrom ? String(r.validFrom) : "", validTo: r.validTo ? String(r.validTo) : "", status: Number(r.status) ?? 1 }); setPriceOpen(true) }}>
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="regions" className="mt-4">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">属地档案</CardTitle>
              <Button size="sm" className="h-8 text-xs gap-1" onClick={() => { setEditRegion(null); setRegionForm({ name: "", code: "", parentId: "", contact: "", contactPhone: "", status: 1 }); setRegionOpen(true) }}>
                <Plus className="w-3.5 h-3.5" /> 新增
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">属地名称</TableHead>
                    <TableHead className="text-xs">编码</TableHead>
                    <TableHead className="text-xs">联系人</TableHead>
                    <TableHead className="text-xs">联系电话</TableHead>
                    <TableHead className="text-xs">状态</TableHead>
                    <TableHead className="text-xs w-20">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {regions.map((r) => (
                    <TableRow key={r._id} className="border-border">
                      <TableCell className="text-xs">{String(r.name ?? "")}</TableCell>
                      <TableCell className="text-xs">{String(r.code ?? "—")}</TableCell>
                      <TableCell className="text-xs">{String(r.contact ?? "—")}</TableCell>
                      <TableCell className="text-xs">{String(r.contactPhone ?? "—")}</TableCell>
                      <TableCell>
                        <Switch
                          checked={Number(r.status) === 1}
                          onCheckedChange={(v) => toggleMasterRegion(r._id, v).then((res) => res.code === 200 && loadRegions())}
                        />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditRegion(r); setRegionForm({ name: String(r.name ?? ""), code: String(r.code ?? ""), parentId: String(r.parentId ?? ""), contact: String(r.contact ?? ""), contactPhone: String(r.contactPhone ?? ""), status: Number(r.status) ?? 1 }); setRegionOpen(true) }}>
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="studentCategories" className="mt-4">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">学员类别</CardTitle>
              <Button size="sm" className="h-8 text-xs gap-1" onClick={() => { setEditStudentCategory(null); setStudentCategoryForm({ name: "", code: "", sortOrder: 0, status: 1 }); setStudentCategoryOpen(true) }}>
                <Plus className="w-3.5 h-3.5" /> 新增
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">类别名称</TableHead>
                    <TableHead className="text-xs">编码</TableHead>
                    <TableHead className="text-xs">排序</TableHead>
                    <TableHead className="text-xs">状态</TableHead>
                    <TableHead className="text-xs w-20">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {studentCategories.map((r) => (
                    <TableRow key={r._id} className="border-border">
                      <TableCell className="text-xs">{String(r.name ?? "")}</TableCell>
                      <TableCell className="text-xs">{String(r.code ?? "—")}</TableCell>
                      <TableCell className="text-xs">{Number(r.sortOrder) ?? 0}</TableCell>
                      <TableCell>
                        <Switch
                          checked={Number(r.status) === 1}
                          onCheckedChange={(v) => toggleMasterStudentCategory(r._id, v).then((res) => res.code === 200 && loadStudentCategories())}
                        />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditStudentCategory(r); setStudentCategoryForm({ name: String(r.name ?? ""), code: String(r.code ?? ""), sortOrder: Number(r.sortOrder) ?? 0, status: Number(r.status) ?? 1 }); setStudentCategoryOpen(true) }}>
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="organizations" className="mt-4">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">机构管理</CardTitle>
              <Button size="sm" className="h-8 text-xs gap-1" onClick={() => { setEditOrg(null); setOrgForm({ name: "", code: "", contact: "", contactPhone: "", status: 1 }); setOrgOpen(true) }}>
                <Plus className="w-3.5 h-3.5" /> 新增
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">机构名称</TableHead>
                    <TableHead className="text-xs">编码</TableHead>
                    <TableHead className="text-xs">联系人</TableHead>
                    <TableHead className="text-xs">联系电话</TableHead>
                    <TableHead className="text-xs">状态</TableHead>
                    <TableHead className="text-xs w-20">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {organizations.map((r) => (
                    <TableRow key={r._id} className="border-border">
                      <TableCell className="text-xs">{String(r.name ?? "")}</TableCell>
                      <TableCell className="text-xs">{String(r.code ?? "—")}</TableCell>
                      <TableCell className="text-xs">{String(r.contact ?? "—")}</TableCell>
                      <TableCell className="text-xs">{String(r.contactPhone ?? "—")}</TableCell>
                      <TableCell>
                        <Switch
                          checked={Number(r.status) === 1}
                          onCheckedChange={(v) => toggleMasterOrganization(r._id, v).then((res) => res.code === 200 && loadOrganizations())}
                        />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditOrg(r); setOrgForm({ name: String(r.name ?? ""), code: String(r.code ?? ""), contact: String(r.contact ?? ""), contactPhone: String(r.contactPhone ?? ""), status: Number(r.status) ?? 1 }); setOrgOpen(true) }}>
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="departments" className="mt-4">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">部门管理</CardTitle>
              <Button size="sm" className="h-8 text-xs gap-1" onClick={() => { setEditDept(null); setDeptForm({ name: "", parentId: "", organizationId: "", leaderId: "", sortOrder: 0, status: 1 }); setDeptOpen(true) }}>
                <Plus className="w-3.5 h-3.5" /> 新增
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">部门名称</TableHead>
                    <TableHead className="text-xs">上级部门</TableHead>
                    <TableHead className="text-xs">负责人ID</TableHead>
                    <TableHead className="text-xs">排序</TableHead>
                    <TableHead className="text-xs">状态</TableHead>
                    <TableHead className="text-xs w-20">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {departments.map((r) => (
                    <TableRow key={r._id} className="border-border">
                      <TableCell className="text-xs">{String(r.name ?? "")}</TableCell>
                      <TableCell className="text-xs">{String(r.parentId ?? "—")}</TableCell>
                      <TableCell className="text-xs">{String(r.leaderId ?? "—")}</TableCell>
                      <TableCell className="text-xs">{Number(r.sortOrder) ?? 0}</TableCell>
                      <TableCell>
                        <Switch
                          checked={Number(r.status) === 1}
                          onCheckedChange={(v) => toggleMasterDepartment(r._id, v).then((res) => res.code === 200 && loadDepartments())}
                        />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditDept(r); setDeptForm({ name: String(r.name ?? ""), parentId: String(r.parentId ?? ""), organizationId: String(r.organizationId ?? ""), leaderId: String(r.leaderId ?? ""), sortOrder: Number(r.sortOrder) ?? 0, status: Number(r.status) ?? 1 }); setDeptOpen(true) }}>
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="templates" className="mt-4">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">资料模板</CardTitle>
              <Button size="sm" className="h-8 text-xs gap-1" onClick={() => { setEditTemplate(null); setTemplateForm({ name: "", jobId: "", gradeId: "", forRetake: false, status: 1 }); setTemplateOpen(true) }}>
                <Plus className="w-3.5 h-3.5" /> 新增
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">模板名称</TableHead>
                    <TableHead className="text-xs">工种/等级</TableHead>
                    <TableHead className="text-xs">补考适用</TableHead>
                    <TableHead className="text-xs">状态</TableHead>
                    <TableHead className="text-xs w-20">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {templates.map((r) => (
                    <TableRow key={r._id} className="border-border">
                      <TableCell className="text-xs">{String(r.name ?? "—")}</TableCell>
                      <TableCell className="text-xs">{String(r.jobId ?? "")} / {String(r.gradeId ?? "—")}</TableCell>
                      <TableCell className="text-xs">{r.forRetake ? "是" : "否"}</TableCell>
                      <TableCell>
                        <Switch
                          checked={Number(r.status) === 1}
                          onCheckedChange={(v) => saveMasterFileTemplate({ _id: r._id, name: String(r.name ?? ""), jobId: String(r.jobId ?? ""), gradeId: r.gradeId ?? "", forRetake: !!r.forRetake, status: v ? 1 : 0, items: Array.isArray(r.items) ? r.items : [] }).then((res) => res.code === 200 && loadTemplates())}
                        />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditTemplate(r); setTemplateForm({ name: String(r.name ?? ""), jobId: String(r.jobId ?? ""), gradeId: String(r.gradeId ?? ""), forRetake: !!r.forRetake, status: Number(r.status) ?? 1 }); setTemplateOpen(true) }}>
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* 考试类别 弹窗 */}
      <Dialog open={categoryOpen} onOpenChange={setCategoryOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editCategory ? "编辑考试类别" : "新增考试类别"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid gap-2">
              <Label className="text-xs">类别名称 *</Label>
              <Input value={categoryForm.name} onChange={(e) => setCategoryForm((f) => ({ ...f, name: e.target.value }))} placeholder="如：职业技能等级认定" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">编码</Label>
              <Input value={categoryForm.code} onChange={(e) => setCategoryForm((f) => ({ ...f, code: e.target.value }))} placeholder="JNRZ" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">主管部门</Label>
              <Input value={categoryForm.mainDept} onChange={(e) => setCategoryForm((f) => ({ ...f, mainDept: e.target.value }))} placeholder="人力资源和社会保障局" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">证书类型</Label>
              <Select value={categoryForm.certType} onValueChange={(v) => setCategoryForm((f) => ({ ...f, certType: v }))}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="国家证书">国家证书</SelectItem>
                  <SelectItem value="机构证书">机构证书</SelectItem>
                  <SelectItem value="联合认证">联合认证</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">有效期(年)，0为长期</Label>
              <Input type="number" value={categoryForm.validYears || ""} onChange={(e) => setCategoryForm((f) => ({ ...f, validYears: Number(e.target.value) || 0 }))} className="h-8 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setCategoryOpen(false)}>取消</Button>
              <Button size="sm" disabled={loading} onClick={saveCategory}>保存</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={studentCategoryOpen} onOpenChange={setStudentCategoryOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editStudentCategory ? "编辑学员类别" : "新增学员类别"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid gap-2">
              <Label className="text-xs">类别名称 *</Label>
              <Input value={studentCategoryForm.name} onChange={(e) => setStudentCategoryForm((f) => ({ ...f, name: e.target.value }))} placeholder="如：个人学员" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">编码（选填，不填则自动生成）</Label>
              <Input value={studentCategoryForm.code} onChange={(e) => setStudentCategoryForm((f) => ({ ...f, code: e.target.value }))} placeholder="XYLB" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">排序</Label>
              <Input type="number" value={studentCategoryForm.sortOrder || ""} onChange={(e) => setStudentCategoryForm((f) => ({ ...f, sortOrder: Number(e.target.value) || 0 }))} className="h-8 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setStudentCategoryOpen(false)}>取消</Button>
              <Button size="sm" disabled={loading} onClick={saveStudentCategory}>保存</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 工种 弹窗 */}
      <Dialog open={jobOpen} onOpenChange={setJobOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editJob ? "编辑工种" : "新增工种"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid gap-2">
              <Label className="text-xs">工种名称 *</Label>
              <Input value={jobForm.name} onChange={(e) => setJobForm((f) => ({ ...f, name: e.target.value }))} placeholder="公共营养师" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">编码</Label>
              <Input value={jobForm.code} onChange={(e) => setJobForm((f) => ({ ...f, code: e.target.value }))} placeholder="4-14-01-03" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">所属类别</Label>
              <Select value={jobForm.categoryId} onValueChange={(v) => setJobForm((f) => ({ ...f, categoryId: v }))}>
                <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="选择考试类别" /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c._id} value={c._id}>{String(c.name ?? "")}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">排序号</Label>
              <Input type="number" value={jobForm.sortOrder || ""} onChange={(e) => setJobForm((f) => ({ ...f, sortOrder: Number(e.target.value) || 0 }))} className="h-8 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setJobOpen(false)}>取消</Button>
              <Button size="sm" disabled={loading} onClick={saveJob}>保存</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 等级 弹窗 */}
      <Dialog open={gradeOpen} onOpenChange={setGradeOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editGrade ? "编辑等级" : "新增等级"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid gap-2">
              <Label className="text-xs">等级名称 *</Label>
              <Input value={gradeForm.name} onChange={(e) => setGradeForm((f) => ({ ...f, name: e.target.value }))} placeholder="四级（中级工）" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">编码</Label>
              <Input value={gradeForm.code} onChange={(e) => setGradeForm((f) => ({ ...f, code: e.target.value }))} placeholder="GRADE_4" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">等级权重(数值越大等级越高)</Label>
              <Input type="number" value={gradeForm.weight || ""} onChange={(e) => setGradeForm((f) => ({ ...f, weight: Number(e.target.value) || 0 }))} className="h-8 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setGradeOpen(false)}>取消</Button>
              <Button size="sm" disabled={loading} onClick={saveGrade}>保存</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 价格 弹窗 */}
      <Dialog open={priceOpen} onOpenChange={setPriceOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editPrice ? "编辑价格标准" : "新增价格标准"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid gap-2">
              <Label className="text-xs">价格名称</Label>
              <Input value={priceForm.name} onChange={(e) => setPriceForm((f) => ({ ...f, name: e.target.value }))} placeholder="公共营养师四级-标准价" className="h-8 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="grid gap-2">
                <Label className="text-xs">工种 *</Label>
                <Select value={priceForm.jobId} onValueChange={(v) => setPriceForm((f) => ({ ...f, jobId: v }))}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="选择工种" /></SelectTrigger>
                  <SelectContent>
                    {jobs.map((j) => (
                      <SelectItem key={j._id} value={j._id}>{String(j.name ?? "")}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label className="text-xs">等级</Label>
                <Select value={priceForm.gradeId} onValueChange={(v) => setPriceForm((f) => ({ ...f, gradeId: v }))}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="选择等级" /></SelectTrigger>
                  <SelectContent>
                    {grades.map((g) => (
                      <SelectItem key={g._id} value={g._id}>{String(g.name ?? "")}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">鉴定类型</Label>
              <Select value={priceForm.checkType} onValueChange={(v) => setPriceForm((f) => ({ ...f, checkType: v }))}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="初考">初考</SelectItem>
                  <SelectItem value="补考">补考</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="grid gap-2">
                <Label className="text-xs">报名费(元)</Label>
                <Input type="number" value={priceForm.fee || ""} onChange={(e) => setPriceForm((f) => ({ ...f, fee: Number(e.target.value) || 0 }))} className="h-8 text-sm" />
              </div>
              <div className="grid gap-2">
                <Label className="text-xs">服务费(元)</Label>
                <Input type="number" value={priceForm.serviceFee || ""} onChange={(e) => setPriceForm((f) => ({ ...f, serviceFee: Number(e.target.value) || 0 }))} className="h-8 text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setPriceOpen(false)}>取消</Button>
              <Button size="sm" disabled={loading} onClick={savePrice}>保存</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 属地 弹窗 */}
      <Dialog open={regionOpen} onOpenChange={setRegionOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editRegion ? "编辑属地" : "新增属地"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid gap-2">
              <Label className="text-xs">属地名称 *</Label>
              <Input value={regionForm.name} onChange={(e) => setRegionForm((f) => ({ ...f, name: e.target.value }))} placeholder="XX市" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">编码</Label>
              <Input value={regionForm.code} onChange={(e) => setRegionForm((f) => ({ ...f, code: e.target.value }))} placeholder="CITY_XX" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">联系人</Label>
              <Input value={regionForm.contact} onChange={(e) => setRegionForm((f) => ({ ...f, contact: e.target.value }))} className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">联系电话</Label>
              <Input value={regionForm.contactPhone} onChange={(e) => setRegionForm((f) => ({ ...f, contactPhone: e.target.value }))} className="h-8 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setRegionOpen(false)}>取消</Button>
              <Button size="sm" disabled={loading} onClick={saveRegion}>保存</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={orgOpen} onOpenChange={setOrgOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editOrg ? "编辑机构" : "新增机构"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid gap-2">
              <Label className="text-xs">机构名称 *</Label>
              <Input value={orgForm.name} onChange={(e) => setOrgForm((f) => ({ ...f, name: e.target.value }))} placeholder="如：益康职业培训学校" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">编码</Label>
              <Input value={orgForm.code} onChange={(e) => setOrgForm((f) => ({ ...f, code: e.target.value }))} className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">联系人</Label>
              <Input value={orgForm.contact} onChange={(e) => setOrgForm((f) => ({ ...f, contact: e.target.value }))} className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">联系电话</Label>
              <Input value={orgForm.contactPhone} onChange={(e) => setOrgForm((f) => ({ ...f, contactPhone: e.target.value }))} className="h-8 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setOrgOpen(false)}>取消</Button>
              <Button size="sm" disabled={loading} onClick={saveOrganization}>保存</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={deptOpen} onOpenChange={setDeptOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editDept ? "编辑部门" : "新增部门"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid gap-2">
              <Label className="text-xs">部门名称 *</Label>
              <Input value={deptForm.name} onChange={(e) => setDeptForm((f) => ({ ...f, name: e.target.value }))} placeholder="如：教务部" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">上级部门 ID</Label>
              <Input value={deptForm.parentId} onChange={(e) => setDeptForm((f) => ({ ...f, parentId: e.target.value }))} className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">机构 ID</Label>
              <Input value={deptForm.organizationId} onChange={(e) => setDeptForm((f) => ({ ...f, organizationId: e.target.value }))} className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">负责人 ID</Label>
              <Input value={deptForm.leaderId} onChange={(e) => setDeptForm((f) => ({ ...f, leaderId: e.target.value }))} className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">排序</Label>
              <Input type="number" value={deptForm.sortOrder} onChange={(e) => setDeptForm((f) => ({ ...f, sortOrder: Number(e.target.value) || 0 }))} className="h-8 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setDeptOpen(false)}>取消</Button>
              <Button size="sm" disabled={loading} onClick={saveDepartment}>保存</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 资料模板 弹窗 */}
      <Dialog open={templateOpen} onOpenChange={setTemplateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editTemplate ? "编辑资料模板" : "新增资料模板"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid gap-2">
              <Label className="text-xs">模板名称</Label>
              <Input value={templateForm.name} onChange={(e) => setTemplateForm((f) => ({ ...f, name: e.target.value }))} placeholder="公共营养师四级资料清单" className="h-8 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="grid gap-2">
                <Label className="text-xs">工种 *</Label>
                <Select value={templateForm.jobId} onValueChange={(v) => setTemplateForm((f) => ({ ...f, jobId: v }))}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="选择工种" /></SelectTrigger>
                  <SelectContent>
                    {jobs.map((j) => (
                      <SelectItem key={j._id} value={j._id}>{String(j.name ?? "")}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label className="text-xs">等级</Label>
                <Select value={templateForm.gradeId} onValueChange={(v) => setTemplateForm((f) => ({ ...f, gradeId: v }))}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="选择等级" /></SelectTrigger>
                  <SelectContent>
                    {grades.map((g) => (
                      <SelectItem key={g._id} value={g._id}>{String(g.name ?? "")}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={templateForm.forRetake} onCheckedChange={(v) => setTemplateForm((f) => ({ ...f, forRetake: v }))} />
              <Label className="text-xs">补考适用</Label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setTemplateOpen(false)}>取消</Button>
              <Button size="sm" disabled={loading} onClick={saveTemplate}>保存</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
