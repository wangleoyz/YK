"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import {
  getApplyList,
  getApplyTypes,
  getApplyPackages,
  getApplyPackagesAdmin,
  addPackage,
  updatePackage,
  togglePackageStatus,
  createApplyAdmin,
  updateApplyLogistics,
  getOrderByApplyId,
  confirmOfflinePay,
  createRefundAdmin,
  getStudentList,
  getStaffList,
  updateStudent,
} from "@/lib/api"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Search, Download, Plus, Edit2, ToggleLeft, ToggleRight, UserPlus, Banknote, RotateCcw, Truck, UserCog } from "lucide-react"

const statusMap: Record<number, string> = {
  0: "待预审",
  1: "预审通过",
  2: "已付款",
  3: "审核通过",
  4: "预审失败",
}
type ApplyRow = {
  id: string
  userId?: string
  studentName: string
  examType: string
  grade: string
  package: string
  fee: number
  status: string
  statusNum?: number
  region: string
  applyTime: string
  checkType: string
  expressCompany?: string
  expressNo?: string
}
type PackageRow = {
  _id: string
  name: string
  typeId: string
  gradeId: string
  price: number
  serviceCycle: string
  status: number
  desc: string
}

const applicationsFallback: ApplyRow[] = [
  { id: "AP2026001", studentName: "张伟", examType: "电工", grade: "三级", package: "基础套餐", fee: 680, status: "已付款", statusNum: 2, region: "广州", applyTime: "2026-03-01 10:23", checkType: "正考" },
  { id: "AP2026002", studentName: "李敏", examType: "焊工", grade: "四级", package: "标准套餐", fee: 560, status: "待付款", statusNum: 1, region: "深圳", applyTime: "2026-03-02 14:05", checkType: "正考" },
]

function formatApplyTime(t: unknown): string {
  if (t == null) return "—"
  if (typeof t === "object" && "toMillis" in t && typeof (t as { toMillis: () => number }).toMillis === "function")
    return new Date((t as { toMillis: () => number }).toMillis()).toLocaleString("zh-CN")
  if (typeof t === "number") return new Date(t).toLocaleString("zh-CN")
  return String(t)
}

const statusConfig: Record<string, string> = {
  "已付款": "bg-green-50 text-green-700 border-green-200",
  "待付款": "bg-yellow-50 text-yellow-700 border-yellow-200",
  "审核通过": "bg-blue-50 text-blue-700 border-blue-200",
  "预审失败": "bg-red-50 text-red-700 border-red-200",
}

export function ApplicationsPage() {
  const router = useRouter()
  const [tab, setTab] = useState("list")
  const [search, setSearch] = useState("")
  const [applications, setApplications] = useState<ApplyRow[]>(applicationsFallback)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [workTypeFilter, setWorkTypeFilter] = useState<string>("all")
  const [apiError, setApiError] = useState<string | null>(null)
  const [fromApi, setFromApi] = useState(false)

  const [packageList, setPackageList] = useState<PackageRow[]>([])
  const [packageTotal, setPackageTotal] = useState(0)
  const [packageLoading, setPackageLoading] = useState(false)
  const [packageError, setPackageError] = useState<string | null>(null)
  const [examTypes, setExamTypes] = useState<Array<{ _id: string; typeName?: string; grades?: Array<{ _id?: string; gradeId?: string; gradeName?: string }> }>>([])
  const [addOpen, setAddOpen] = useState(false)
  const [editPackage, setEditPackage] = useState<PackageRow | null>(null)
  const [formError, setFormError] = useState("")
  const [formSubmitting, setFormSubmitting] = useState(false)

  // PC 端报名
  const [pcApplyOpen, setPcApplyOpen] = useState(false)
  const [studentOptions, setStudentOptions] = useState<Array<{ _id: string; name: string; phone?: string }>>([])
  const [pcApplyUserId, setPcApplyUserId] = useState("")
  const [pcApplyTypeId, setPcApplyTypeId] = useState("")
  const [pcApplyGradeId, setPcApplyGradeId] = useState("")
  const [pcApplyPackageId, setPcApplyPackageId] = useState("")
  const [pcApplyCheckType, setPcApplyCheckType] = useState("正考")
  const [pcApplyRegion, setPcApplyRegion] = useState("")
  const [pcApplyError, setPcApplyError] = useState("")
  const [pcApplySubmitting, setPcApplySubmitting] = useState(false)
  const [packagesForSelect, setPackagesForSelect] = useState<Array<{ _id: string; name: string; price?: number }>>([])

  // 缴费
  const [payApplyId, setPayApplyId] = useState<string | null>(null)
  const [paySubmitting, setPaySubmitting] = useState(false)

  // 退费
  const [refundApplyId, setRefundApplyId] = useState<string | null>(null)
  const [refundOrderId, setRefundOrderId] = useState("")
  const [refundReason, setRefundReason] = useState("")
  const [refundSubmitting, setRefundSubmitting] = useState(false)

  // 物流
  const [logisticsApplyId, setLogisticsApplyId] = useState<string | null>(null)
  const [logisticsCompany, setLogisticsCompany] = useState("")
  const [logisticsNo, setLogisticsNo] = useState("")
  const [logisticsSubmitting, setLogisticsSubmitting] = useState(false)

  // 分配教务
  const [assignApplyId, setAssignApplyId] = useState<string | null>(null)
  const [assignUserId, setAssignUserId] = useState("")
  const [assignAdvisorId, setAssignAdvisorId] = useState("__none__")
  const [staffAdvisors, setStaffAdvisors] = useState<Array<{ _id: string; name: string }>>([])
  const [assignSubmitting, setAssignSubmitting] = useState(false)

  useEffect(() => {
    setApiError(null)
    getApplyList({ page, pageSize: 20, status: statusFilter === "all" ? undefined : statusFilter })
      .then((res) => {
        if (res.code === 200 && res.data) {
          setFromApi(true)
          const list = (res.data.list || []).map((a: Record<string, unknown>) => ({
            id: (a._id as string) || "",
            userId: a.userId as string | undefined,
            studentName: (a.studentName as string) ?? (a.userId as string) ?? "—",
            examType: (a.typeName as string) ?? (a.typeId as string) ?? "—",
            grade: (a.gradeName as string) ?? (a.gradeId as string) ?? "—",
            package: (a.packageName as string) ?? (a.packageId as string) ?? "—",
            fee: Number(a.totalFee) || 0,
            status: statusMap[Number(a.status)] ?? String(a.status),
            statusNum: Number(a.status),
            region: (a.region as string) || "",
            applyTime: formatApplyTime(a.applyTime),
            checkType: (a.checkType as string) || "正考",
            expressCompany: (a.expressCompany as string) || "",
            expressNo: (a.expressNo as string) || "",
          })) as ApplyRow[]
          setApplications(list)
          setTotal(res.data.total ?? 0)
        } else {
          setApiError(res.msg || "接口异常")
          setFromApi(false)
          setApplications(applicationsFallback)
          setTotal(applicationsFallback.length)
        }
      })
      .catch(() => {
        setApiError("请求失败，请检查网络与云函数")
        setFromApi(false)
        setApplications(applicationsFallback)
        setTotal(applicationsFallback.length)
      })
      .finally(() => setLoading(false))
  }, [page, statusFilter])

  useEffect(() => {
    if (tab !== "packages") return
    setPackageError(null)
    setPackageLoading(true)
    getApplyPackagesAdmin({ page: 1, pageSize: 100 })
      .then((res) => {
        if (res.code === 200 && res.data) {
          const list = (res.data.list || []).map((p: Record<string, unknown>) => ({
            _id: String(p._id ?? ""),
            name: String(p.name ?? ""),
            typeId: String(p.typeId ?? ""),
            gradeId: String(p.gradeId ?? ""),
            price: Number(p.price) || 0,
            serviceCycle: String(p.serviceCycle ?? ""),
            status: Number(p.status) ?? 1,
            desc: String(p.desc ?? ""),
          })) as PackageRow[]
          setPackageList(list)
          setPackageTotal(res.data.total ?? 0)
        } else {
          setPackageError(res.msg || "加载失败")
          setPackageList([])
        }
      })
      .catch(() => {
        setPackageError("请求失败")
        setPackageList([])
      })
      .finally(() => setPackageLoading(false))
  }, [tab])

  useEffect(() => {
    if (addOpen || editPackage) {
      getApplyTypes().then((res) => {
        if (res.code === 200 && Array.isArray(res.data)) setExamTypes(res.data)
      })
    }
  }, [addOpen, editPackage])

  useEffect(() => {
    if (pcApplyOpen) {
      getStudentList({ pageSize: 500 }).then((res) => {
        if (res.code === 200 && res.data?.list)
          setStudentOptions((res.data.list as Array<{ _id: string; name?: string; phone?: string }>).map((u) => ({ _id: u._id, name: (u.name as string) || u._id, phone: u.phone })))
      })
      getApplyTypes().then((res) => {
        if (res.code === 200 && Array.isArray(res.data)) setExamTypes(res.data)
      })
    }
  }, [pcApplyOpen])

  useEffect(() => {
    if (!pcApplyTypeId || !pcApplyGradeId) {
      setPackagesForSelect([])
      setPcApplyPackageId("")
      return
    }
    getApplyPackages({ typeId: pcApplyTypeId, gradeId: pcApplyGradeId }).then((res) => {
      if (res.code === 200 && Array.isArray(res.data))
        setPackagesForSelect((res.data as Array<{ _id: string; name?: string; price?: number }>).map((p) => ({ _id: p._id, name: (p.name as string) || p._id, price: p.price })))
      else setPackagesForSelect([])
      setPcApplyPackageId("")
    })
  }, [pcApplyTypeId, pcApplyGradeId])

  useEffect(() => {
    if (assignApplyId) {
      getStaffList().then((res) => {
        if (res.code === 200 && res.data?.advisor) setStaffAdvisors(res.data.advisor)
      })
    }
  }, [assignApplyId])

  const workTypeLabel: Record<string, string> = { electric: "电工", welding: "焊工", elevator: "电梯工", forklift: "叉车工" }
  const filtered = applications.filter((a) => {
    const matchSearch = search === "" || a.studentName.includes(search) || a.id.includes(search) || a.examType.includes(search)
    const matchWork = workTypeFilter === "all" || (workTypeLabel[workTypeFilter] && a.examType.includes(workTypeLabel[workTypeFilter]))
    return matchSearch && matchWork
  })

  const handleExport = useCallback(() => {
    const headers = ["报名编号", "学员姓名", "工种", "等级", "套餐", "考试类型", "费用", "属地", "报名时间", "状态"]
    const rows = filtered.map((a) => [a.id, a.studentName, a.examType, a.grade, a.package, a.checkType, a.fee, a.region, a.applyTime, a.status])
    const csv = [headers.join(","), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `报名列表_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }, [filtered])

  return (
    <div className="p-6 space-y-4">
      {apiError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">
          报名列表接口异常：{apiError}，当前显示为示例数据。
        </div>
      )}
      <Tabs value={tab} onValueChange={setTab}>
        <div className="flex items-center justify-between">
          <TabsList className="h-8">
            <TabsTrigger value="list" className="text-xs h-7">报名列表</TabsTrigger>
            <TabsTrigger value="packages" className="text-xs h-7">套餐配置</TabsTrigger>
          </TabsList>
          {tab === "packages" && (
            <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => { setAddOpen(true); setFormError(""); }}>
              <Plus className="w-3.5 h-3.5" /> 新增配置
            </Button>
          )}
        </div>

        {/* 报名列表 */}
        <TabsContent value="list" className="mt-4 space-y-3">
          {loading && <p className="text-xs text-muted-foreground">加载中…</p>}
          {/* Toolbar */}
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input
                placeholder="搜索报名编号、姓名..."
                className="pl-8 h-8 w-52 text-xs"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-8 w-28 text-xs">
                <SelectValue placeholder="状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部状态</SelectItem>
                <SelectItem value="0">待预审</SelectItem>
                <SelectItem value="1">预审通过</SelectItem>
                <SelectItem value="2">已付款</SelectItem>
                <SelectItem value="3">审核通过</SelectItem>
                <SelectItem value="4">预审失败</SelectItem>
              </SelectContent>
            </Select>
            <Select value={workTypeFilter} onValueChange={setWorkTypeFilter}>
              <SelectTrigger className="h-8 w-28 text-xs">
                <SelectValue placeholder="工种" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部工种</SelectItem>
                <SelectItem value="electric">电工</SelectItem>
                <SelectItem value="welding">焊工</SelectItem>
                <SelectItem value="elevator">电梯工</SelectItem>
                <SelectItem value="forklift">叉车工</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="default" size="sm" className="h-8 text-xs gap-1.5" onClick={() => { setPcApplyOpen(true); setPcApplyError(""); setPcApplyUserId(""); setPcApplyTypeId(""); setPcApplyGradeId(""); setPcApplyPackageId(""); setPcApplyCheckType("正考"); setPcApplyRegion(""); }}>
              <UserPlus className="w-3.5 h-3.5" /> PC 端报名
            </Button>
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5 ml-auto" onClick={handleExport}>
              <Download className="w-3.5 h-3.5" /> 导出数据
            </Button>
          </div>

          <Card className="border-border shadow-none">
            <CardHeader className="px-5 py-3 border-b border-border">
              <p className="text-xs text-muted-foreground">
                共 <span className="font-semibold text-foreground">{fromApi ? total : filtered.length}</span> 条报名记录
                {!fromApi && applications.length === applicationsFallback.length && "（示例）"}
              </p>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs font-medium text-muted-foreground pl-5">报名编号</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">学员姓名</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">工种/等级</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">套餐</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">考试类型</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">费用</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">属地</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">报名时间</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">状态</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground pr-5 min-w-[220px]">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((app) => (
                    <TableRow key={app.id} className="border-border hover:bg-muted/40">
                      <TableCell className="pl-5 text-xs font-mono text-muted-foreground">{app.id}</TableCell>
                      <TableCell className="text-xs font-medium text-foreground">{app.studentName}</TableCell>
                      <TableCell className="text-xs text-foreground">{app.examType} · {app.grade}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{app.package}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[11px] px-1.5 py-0 h-5 ${app.checkType === "补考" ? "bg-purple-50 text-purple-700 border-purple-200" : "bg-gray-50 text-gray-600 border-gray-200"}`}>
                          {app.checkType}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-foreground">¥{app.fee}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{app.region}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{app.applyTime}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[11px] px-1.5 py-0 h-5 ${statusConfig[app.status]}`}>
                          {app.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-5">
                        <div className="flex flex-wrap gap-1 items-center">
                          <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => router.push(`/?view=applyDetail&id=${encodeURIComponent(app.id)}&ids=${encodeURIComponent(filtered.map((a) => a.id).join(","))}`)}>详情</Button>
                          {(app.statusNum === 0 || app.statusNum === 1) && (
                            <Button variant="link" size="sm" className="h-auto p-0 text-xs text-green-600" onClick={() => setPayApplyId(app.id)}>缴费</Button>
                          )}
                          {app.statusNum === 2 && (
                            <Button variant="link" size="sm" className="h-auto p-0 text-xs text-amber-600" onClick={async () => {
                              const r = await getOrderByApplyId(app.id)
                              if (r.code === 200 && r.data && (r.data as { _id?: string })._id) {
                                setRefundOrderId((r.data as { _id: string })._id)
                                setRefundApplyId(app.id)
                                setRefundReason("")
                              }
                            }}>退费</Button>
                          )}
                          <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => { setLogisticsApplyId(app.id); setLogisticsCompany(app.expressCompany || ""); setLogisticsNo(app.expressNo || ""); }}>物流</Button>
                          {app.userId && (
                            <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => { setAssignApplyId(app.id); setAssignUserId(app.userId!); setAssignAdvisorId("__none__"); }}>分配教务</Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 套餐配置 */}
        <TabsContent value="packages" className="mt-4 space-y-3">
          {packageError && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">
              {packageError}
            </div>
          )}
          {packageLoading && <p className="text-xs text-muted-foreground">加载中…</p>}
          <Card className="border-border shadow-none">
            <CardHeader className="px-5 py-3 border-b border-border">
              <p className="text-xs text-muted-foreground">共 <span className="font-semibold text-foreground">{packageTotal}</span> 个套餐</p>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs font-medium text-muted-foreground pl-5">套餐名称</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">类型/等级 ID</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">价格</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">服务周期</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">套餐描述</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">状态</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground pr-5">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {packageList.map((pkg) => (
                    <TableRow key={pkg._id} className="border-border hover:bg-muted/40">
                      <TableCell className="pl-5 text-xs font-medium text-foreground">{pkg.name}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{pkg.typeId} / {pkg.gradeId}</TableCell>
                      <TableCell className="text-xs font-semibold text-foreground">¥{pkg.price}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{pkg.serviceCycle || "—"}</TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">{pkg.desc || "—"}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          {pkg.status === 1 ? (
                            <ToggleRight className="w-5 h-5 text-green-500" />
                          ) : (
                            <ToggleLeft className="w-5 h-5 text-muted-foreground" />
                          )}
                          <span className={`text-xs ${pkg.status === 1 ? "text-green-600" : "text-muted-foreground"}`}>
                            {pkg.status === 1 ? "上架" : "下架"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="pr-5">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs mr-1"
                          onClick={() => {
                            togglePackageStatus(pkg._id, pkg.status === 1 ? 0 : 1).then((r) => {
                              if (r.code === 200 && tab === "packages")
                                getApplyPackagesAdmin({ page: 1, pageSize: 100 }).then((res) => {
                                  if (res.code === 200 && res.data) {
                                    setPackageList((res.data.list || []).map((p: Record<string, unknown>) => ({
                                      _id: String(p._id ?? ""),
                                      name: String(p.name ?? ""),
                                      typeId: String(p.typeId ?? ""),
                                      gradeId: String(p.gradeId ?? ""),
                                      price: Number(p.price) || 0,
                                      serviceCycle: String(p.serviceCycle ?? ""),
                                      status: Number(p.status) ?? 1,
                                      desc: String(p.desc ?? ""),
                                    })) as PackageRow[])
                                    setPackageTotal(res.data.total ?? 0)
                                  }
                                })
                            })
                          }}
                        >
                          {pkg.status === 1 ? "下架" : "上架"}
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditPackage(pkg); setFormError(""); }}>
                          <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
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

      {/* 新增套餐 */}
      <Dialog open={addOpen} onOpenChange={(o) => { setAddOpen(o); setFormError(""); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm">新增套餐</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault()
              setFormError("")
              const form = e.currentTarget
              const name = (form.querySelector('[name="pkgName"]') as HTMLInputElement)?.value?.trim()
              const typeId = (form.querySelector('[name="pkgTypeId"]') as HTMLSelectElement)?.value
              const gradeId = (form.querySelector('[name="pkgGradeId"]') as HTMLSelectElement)?.value
              const price = (form.querySelector('[name="pkgPrice"]') as HTMLInputElement)?.value
              const serviceCycle = (form.querySelector('[name="pkgCycle"]') as HTMLInputElement)?.value?.trim()
              const desc = (form.querySelector('[name="pkgDesc"]') as HTMLInputElement)?.value?.trim()
              if (!name || !typeId || !gradeId) { setFormError("套餐名称、种类、等级为必填"); return }
              setFormSubmitting(true)
              try {
                const res = await addPackage({ name, typeId, gradeId, price: Number(price) || 0, serviceCycle, desc, status: 1 })
                if (res.code === 200) {
                  setAddOpen(false)
                  if (tab === "packages")
                    getApplyPackagesAdmin({ page: 1, pageSize: 100 }).then((r) => {
                      if (r.code === 200 && r.data) {
                        setPackageList((r.data.list || []).map((p: Record<string, unknown>) => ({
                          _id: String(p._id ?? ""),
                          name: String(p.name ?? ""),
                          typeId: String(p.typeId ?? ""),
                          gradeId: String(p.gradeId ?? ""),
                          price: Number(p.price) || 0,
                          serviceCycle: String(p.serviceCycle ?? ""),
                          status: Number(p.status) ?? 1,
                          desc: String(p.desc ?? ""),
                        })) as PackageRow[])
                        setPackageTotal(r.data.total ?? 0)
                      }
                    })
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
              <Label className="text-xs">套餐名称</Label>
              <Input name="pkgName" className="h-8 text-xs" placeholder="请输入" required />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">报考种类</Label>
              <select name="pkgTypeId" className="w-full h-8 text-xs border rounded-md px-2 bg-background" required>
                <option value="">请选择</option>
                {examTypes.map((t) => (
                  <option key={t._id} value={t._id}>{t.typeName ?? t._id}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">等级</Label>
              <select name="pkgGradeId" className="w-full h-8 text-xs border rounded-md px-2 bg-background" required>
                <option value="">请选择</option>
                {examTypes.flatMap((t) =>
                  (t.grades || []).map((g, idx) => (
                    <option key={`${t._id || "t"}-${idx}`} value={g._id || g.gradeId}>
                      {t.typeName} - {g.gradeName ?? g.gradeId}
                    </option>
                  )),
                )}
              </select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">价格</Label>
              <Input name="pkgPrice" type="number" step="0.01" className="h-8 text-xs" placeholder="0" defaultValue="0" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">服务周期</Label>
              <Input name="pkgCycle" className="h-8 text-xs" placeholder="如 3个月" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">描述</Label>
              <Input name="pkgDesc" className="h-8 text-xs" placeholder="选填" />
            </div>
            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" className="flex-1 text-xs" onClick={() => setAddOpen(false)}>取消</Button>
              <Button type="submit" size="sm" className="flex-1 text-xs" disabled={formSubmitting}>{formSubmitting ? "提交中…" : "确定"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* 编辑套餐 */}
      <Dialog open={!!editPackage} onOpenChange={(o) => { if (!o) setEditPackage(null); setFormError(""); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm">编辑套餐</DialogTitle>
          </DialogHeader>
          {editPackage && (
            <form
              className="space-y-3"
              onSubmit={async (e) => {
                e.preventDefault()
                setFormError("")
                const form = e.currentTarget
                const name = (form.querySelector('[name="editPkgName"]') as HTMLInputElement)?.value?.trim()
                const typeId = (form.querySelector('[name="editPkgTypeId"]') as HTMLSelectElement)?.value
                const gradeId = (form.querySelector('[name="editPkgGradeId"]') as HTMLSelectElement)?.value
                const price = (form.querySelector('[name="editPkgPrice"]') as HTMLInputElement)?.value
                const serviceCycle = (form.querySelector('[name="editPkgCycle"]') as HTMLInputElement)?.value?.trim()
                const desc = (form.querySelector('[name="editPkgDesc"]') as HTMLInputElement)?.value?.trim()
                if (!name) { setFormError("套餐名称为必填"); return }
                setFormSubmitting(true)
                try {
                  const res = await updatePackage({
                    _id: editPackage._id,
                    name,
                    typeId: editPackage.typeId,
                    gradeId: editPackage.gradeId,
                    price: price ? Number(price) : undefined,
                    serviceCycle,
                    desc,
                  })
                  if (res.code === 200) {
                    setEditPackage(null)
                    if (tab === "packages")
                      getApplyPackagesAdmin({ page: 1, pageSize: 100 }).then((r) => {
                        if (r.code === 200 && r.data) {
                          setPackageList((r.data.list || []).map((p: Record<string, unknown>) => ({
                            _id: String(p._id ?? ""),
                            name: String(p.name ?? ""),
                            typeId: String(p.typeId ?? ""),
                            gradeId: String(p.gradeId ?? ""),
                            price: Number(p.price) || 0,
                            serviceCycle: String(p.serviceCycle ?? ""),
                            status: Number(p.status) ?? 1,
                            desc: String(p.desc ?? ""),
                          })) as PackageRow[])
                          setPackageTotal(r.data.total ?? 0)
                        }
                      })
                  } else setFormError(res.msg || "更新失败")
                } catch {
                  setFormError("请求失败")
                } finally {
                  setFormSubmitting(false)
                }
              }}
            >
              {formError && <p className="text-xs text-destructive">{formError}</p>}
              <div className="space-y-2">
                <Label className="text-xs">套餐名称</Label>
                <Input name="editPkgName" className="h-8 text-xs" defaultValue={editPackage.name} required />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">类型 ID</Label>
                <Input name="editPkgTypeId" className="h-8 text-xs" defaultValue={editPackage.typeId} readOnly />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">等级 ID</Label>
                <Input name="editPkgGradeId" className="h-8 text-xs" defaultValue={editPackage.gradeId} readOnly />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">价格</Label>
                <Input name="editPkgPrice" type="number" step="0.01" className="h-8 text-xs" defaultValue={editPackage.price} />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">服务周期</Label>
                <Input name="editPkgCycle" className="h-8 text-xs" defaultValue={editPackage.serviceCycle} />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">描述</Label>
                <Input name="editPkgDesc" className="h-8 text-xs" defaultValue={editPackage.desc} />
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" className="flex-1 text-xs" onClick={() => setEditPackage(null)}>取消</Button>
                <Button type="submit" size="sm" className="flex-1 text-xs" disabled={formSubmitting}>{formSubmitting ? "保存中…" : "保存"}</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* PC 端报名 */}
      <Dialog open={pcApplyOpen} onOpenChange={(o) => { setPcApplyOpen(o); setPcApplyError(""); }}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-sm">PC 端报名（到校/线上联系老师后录入）</DialogTitle>
          </DialogHeader>
          <form className="space-y-3" onSubmit={async (e) => {
            e.preventDefault()
            setPcApplyError("")
            if (!pcApplyUserId || !pcApplyTypeId || !pcApplyGradeId || !pcApplyPackageId) {
              setPcApplyError("请选择学员、种类、等级与套餐")
              return
            }
            setPcApplySubmitting(true)
            try {
              const res = await createApplyAdmin({ userId: pcApplyUserId, typeId: pcApplyTypeId, gradeId: pcApplyGradeId, packageId: pcApplyPackageId, checkType: pcApplyCheckType, region: pcApplyRegion })
              if (res.code === 200) {
                setPcApplyOpen(false)
                getApplyList({ page, pageSize: 20, status: statusFilter === "all" ? undefined : statusFilter }).then((r) => {
                  if (r.code === 200 && r.data) {
                    setApplications((r.data.list || []).map((a: Record<string, unknown>) => ({
                      id: (a._id as string) || "",
                      userId: a.userId as string | undefined,
                      studentName: (a.studentName as string) ?? (a.userId as string) ?? "—",
                      examType: (a.typeName as string) ?? (a.typeId as string) ?? "—",
                      grade: (a.gradeName as string) ?? (a.gradeId as string) ?? "—",
                      package: (a.packageName as string) ?? (a.packageId as string) ?? "—",
                      fee: Number(a.totalFee) || 0,
                      status: statusMap[Number(a.status)] ?? String(a.status),
                      statusNum: Number(a.status),
                      region: (a.region as string) || "",
                      applyTime: formatApplyTime(a.applyTime),
                      checkType: (a.checkType as string) || "正考",
                      expressCompany: (a.expressCompany as string) || "",
                      expressNo: (a.expressNo as string) || "",
                    })) as ApplyRow[])
                    setTotal(r.data.total ?? 0)
                  }
                })
              } else setPcApplyError(res.msg || "报名失败")
            } catch {
              setPcApplyError("请求失败")
            } finally {
              setPcApplySubmitting(false)
            }
          }}>
            {pcApplyError && <p className="text-xs text-destructive">{pcApplyError}</p>}
            <div className="space-y-2">
              <Label className="text-xs">学员</Label>
              <Select value={pcApplyUserId} onValueChange={setPcApplyUserId} required>
                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="请选择学员" /></SelectTrigger>
                <SelectContent>
                  {studentOptions.map((u) => (
                    <SelectItem key={u._id} value={u._id} className="text-xs">{u.name} {u.phone ? `（${u.phone}）` : ""}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">报考种类</Label>
              <Select value={pcApplyTypeId} onValueChange={(v) => { setPcApplyTypeId(v); setPcApplyGradeId(""); setPcApplyPackageId(""); }}>
                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="请选择" /></SelectTrigger>
                <SelectContent>
                  {examTypes.map((t) => (
                    <SelectItem key={t._id} value={t._id} className="text-xs">{t.typeName ?? t._id}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">等级</Label>
              <Select value={pcApplyGradeId} onValueChange={(v) => { setPcApplyGradeId(v); setPcApplyPackageId(""); }} disabled={!pcApplyTypeId}>
                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="请选择" /></SelectTrigger>
                <SelectContent>
                  {examTypes.flatMap((t) =>
                    (t.grades || []).map((g, idx) => (
                      <SelectItem
                        key={`${t._id || "t"}-${idx}`}
                        value={String(g._id || g.gradeId)}
                        className="text-xs"
                      >
                        {t.typeName} - {g.gradeName ?? g.gradeId}
                      </SelectItem>
                    )),
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">套餐</Label>
              <Select value={pcApplyPackageId} onValueChange={setPcApplyPackageId} disabled={!pcApplyGradeId}>
                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="请选择" /></SelectTrigger>
                <SelectContent>
                  {packagesForSelect.map((p) => (
                    <SelectItem key={p._id} value={p._id} className="text-xs">{p.name} {p.price != null ? `¥${p.price}` : ""}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">考试类型</Label>
              <Select value={pcApplyCheckType} onValueChange={setPcApplyCheckType}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="正考" className="text-xs">正考</SelectItem>
                  <SelectItem value="补考" className="text-xs">补考</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">属地</Label>
              <Input className="h-8 text-xs" value={pcApplyRegion} onChange={(e) => setPcApplyRegion(e.target.value)} placeholder="选填" />
            </div>
            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" className="flex-1 text-xs" onClick={() => setPcApplyOpen(false)}>取消</Button>
              <Button type="submit" size="sm" className="flex-1 text-xs" disabled={pcApplySubmitting}>{pcApplySubmitting ? "提交中…" : "确定"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* 缴费确认 */}
      <Dialog open={!!payApplyId} onOpenChange={(o) => { if (!o) setPayApplyId(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm">确认收款</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">确认该报名已线下/到校缴费？确认后将更新为已付款状态。</p>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => setPayApplyId(null)}>取消</Button>
            <Button size="sm" className="flex-1 text-xs" disabled={paySubmitting} onClick={async () => {
              if (!payApplyId) return
              setPaySubmitting(true)
              try {
                const res = await confirmOfflinePay(payApplyId)
                if (res.code === 200) {
                  setPayApplyId(null)
                  getApplyList({ page, pageSize: 20, status: statusFilter === "all" ? undefined : statusFilter }).then((r) => {
                    if (r.code === 200 && r.data) {
                      setApplications((r.data.list || []).map((a: Record<string, unknown>) => ({
                        id: (a._id as string) || "", userId: a.userId as string | undefined,
                        studentName: (a.studentName as string) ?? (a.userId as string) ?? "—",
                        examType: (a.typeName as string) ?? (a.typeId as string) ?? "—", grade: (a.gradeName as string) ?? (a.gradeId as string) ?? "—",
                        package: (a.packageName as string) ?? (a.packageId as string) ?? "—", fee: Number(a.totalFee) || 0,
                        status: statusMap[Number(a.status)] ?? String(a.status), statusNum: Number(a.status),
                        region: (a.region as string) || "", applyTime: formatApplyTime(a.applyTime), checkType: (a.checkType as string) || "正考",
                        expressCompany: (a.expressCompany as string) || "", expressNo: (a.expressNo as string) || "",
                      })) as ApplyRow[])
                      setTotal(r.data.total ?? 0)
                    }
                  })
                }
              } finally { setPaySubmitting(false) }
            }}>{paySubmitting ? "处理中…" : "确认"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 退费申请 */}
      <Dialog open={!!refundApplyId} onOpenChange={(o) => { if (!o) { setRefundApplyId(null); setRefundOrderId(""); setRefundReason(""); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm">申请退款</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label className="text-xs">退款原因</Label>
            <Input className="h-8 text-xs" value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="选填" />
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => { setRefundApplyId(null); setRefundOrderId(""); }}>取消</Button>
            <Button size="sm" className="flex-1 text-xs" disabled={refundSubmitting} onClick={async () => {
              if (!refundOrderId) return
              setRefundSubmitting(true)
              try {
                const res = await createRefundAdmin(refundOrderId, refundReason || undefined)
                if (res.code === 200) {
                  setRefundApplyId(null); setRefundOrderId(""); setRefundReason("")
                  getApplyList({ page, pageSize: 20, status: statusFilter === "all" ? undefined : statusFilter }).then((r) => {
                    if (r.code === 200 && r.data) {
                      setApplications((r.data.list || []).map((a: Record<string, unknown>) => ({
                        id: (a._id as string) || "", userId: a.userId as string | undefined,
                        studentName: (a.studentName as string) ?? (a.userId as string) ?? "—",
                        examType: (a.typeName as string) ?? (a.typeId as string) ?? "—", grade: (a.gradeName as string) ?? (a.gradeId as string) ?? "—",
                        package: (a.packageName as string) ?? (a.packageId as string) ?? "—", fee: Number(a.totalFee) || 0,
                        status: statusMap[Number(a.status)] ?? String(a.status), statusNum: Number(a.status),
                        region: (a.region as string) || "", applyTime: formatApplyTime(a.applyTime), checkType: (a.checkType as string) || "正考",
                        expressCompany: (a.expressCompany as string) || "", expressNo: (a.expressNo as string) || "",
                      })) as ApplyRow[])
                      setTotal(r.data.total ?? 0)
                    }
                  })
                }
              } finally { setRefundSubmitting(false) }
            }}>{refundSubmitting ? "提交中…" : "提交"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 物流 */}
      <Dialog open={!!logisticsApplyId} onOpenChange={(o) => { if (!o) setLogisticsApplyId(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm">物流信息</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label className="text-xs">快递公司</Label>
            <Input className="h-8 text-xs" value={logisticsCompany} onChange={(e) => setLogisticsCompany(e.target.value)} placeholder="如：顺丰、圆通" />
            <Label className="text-xs">快递单号</Label>
            <Input className="h-8 text-xs" value={logisticsNo} onChange={(e) => setLogisticsNo(e.target.value)} placeholder="单号" />
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => setLogisticsApplyId(null)}>取消</Button>
            <Button size="sm" className="flex-1 text-xs" disabled={logisticsSubmitting} onClick={async () => {
              if (!logisticsApplyId) return
              setLogisticsSubmitting(true)
              try {
                const res = await updateApplyLogistics({ applyId: logisticsApplyId, expressCompany: logisticsCompany, expressNo: logisticsNo })
                if (res.code === 200) {
                  setLogisticsApplyId(null)
                  getApplyList({ page, pageSize: 20, status: statusFilter === "all" ? undefined : statusFilter }).then((r) => {
                    if (r.code === 200 && r.data) {
                      setApplications((r.data.list || []).map((a: Record<string, unknown>) => ({
                        id: (a._id as string) || "", userId: a.userId as string | undefined,
                        studentName: (a.studentName as string) ?? (a.userId as string) ?? "—",
                        examType: (a.typeName as string) ?? (a.typeId as string) ?? "—", grade: (a.gradeName as string) ?? (a.gradeId as string) ?? "—",
                        package: (a.packageName as string) ?? (a.packageId as string) ?? "—", fee: Number(a.totalFee) || 0,
                        status: statusMap[Number(a.status)] ?? String(a.status), statusNum: Number(a.status),
                        region: (a.region as string) || "", applyTime: formatApplyTime(a.applyTime), checkType: (a.checkType as string) || "正考",
                        expressCompany: (a.expressCompany as string) || "", expressNo: (a.expressNo as string) || "",
                      })) as ApplyRow[])
                      setTotal(r.data.total ?? 0)
                    }
                  })
                }
              } finally { setLogisticsSubmitting(false) }
            }}>{logisticsSubmitting ? "保存中…" : "保存"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 分配教务老师 */}
      <Dialog open={!!assignApplyId} onOpenChange={(o) => { if (!o) setAssignApplyId(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm">分配教务管理老师</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label className="text-xs">专属教务老师</Label>
            <Select value={assignAdvisorId} onValueChange={setAssignAdvisorId}>
              <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="请选择" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__" className="text-xs">不分配</SelectItem>
                {staffAdvisors.map((a) => (
                  <SelectItem key={a._id} value={a._id} className="text-xs">{a.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => setAssignApplyId(null)}>取消</Button>
            <Button size="sm" className="flex-1 text-xs" disabled={assignSubmitting} onClick={async () => {
              if (!assignUserId) return
              setAssignSubmitting(true)
              try {
                const effectiveId = assignAdvisorId && assignAdvisorId !== "__none__" ? assignAdvisorId : undefined
                const advisorName = effectiveId ? staffAdvisors.find((x) => x._id === effectiveId)?.name : undefined
                const res = await updateStudent({ _id: assignUserId, advisorId: effectiveId, advisorName })
                if (res.code === 200) {
                  setAssignApplyId(null)
                }
              } finally { setAssignSubmitting(false) }
            }}>{assignSubmitting ? "保存中…" : "保存"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
