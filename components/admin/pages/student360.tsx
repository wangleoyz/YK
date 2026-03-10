"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ArrowLeft, User, ClipboardList, CreditCard, FileCheck, Award, UserCog, ChevronLeft, ChevronRight, Edit2, Download } from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  getStudentDetail,
  getApplyList,
  getOrderList,
  getAuditList,
  getScores,
  getMasterStudentCategories,
  getStaffList,
  updateStudent,
} from "@/lib/api"

type UserDetail = Record<string, unknown> & { _id: string; name?: string; phone?: string; idCard?: string; region?: string; gender?: string; education?: string; company?: string; categoryId?: string; code?: string; salesName?: string; advisorName?: string }

function formatTime(t: unknown): string {
  if (t == null) return "—"
  if (typeof t === "object" && "toMillis" in t && typeof (t as { toMillis: () => number }).toMillis === "function")
    return new Date((t as { toMillis: () => number }).toMillis()).toLocaleString("zh-CN")
  if (typeof t === "number") return new Date(t).toLocaleString("zh-CN")
  return String(t)
}

const applyStatusMap: Record<number, string> = {
  0: "待预审",
  1: "预审通过",
  2: "已付款",
  3: "审核通过",
  4: "预审失败/审核不通过",
}

interface Student360PageProps {
  studentId: string
  ids?: string
  onBack: () => void
}

export function Student360Page({ studentId, ids = "", onBack }: Student360PageProps) {
  const router = useRouter()
  const idList = ids ? ids.split(",").filter(Boolean) : []
  const currentIndex = idList.indexOf(studentId)
  const hasPrev = currentIndex > 0
  const hasNext = currentIndex >= 0 && currentIndex < idList.length - 1
  const goPrev = () => { if (hasPrev && idList[currentIndex - 1]) router.replace("/?view=student360&id=" + encodeURIComponent(idList[currentIndex - 1]) + "&ids=" + encodeURIComponent(ids)) }
  const goNext = () => { if (hasNext && idList[currentIndex + 1]) router.replace("/?view=student360&id=" + encodeURIComponent(idList[currentIndex + 1]) + "&ids=" + encodeURIComponent(ids)) }
  const [user, setUser] = useState<UserDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorCode, setErrorCode] = useState<number | null>(null)
  const [errorMsg, setErrorMsg] = useState<string>("")
  const [tab, setTab] = useState("apply")
  const [applyList, setApplyList] = useState<Record<string, unknown>[]>([])
  const [orderList, setOrderList] = useState<Record<string, unknown>[]>([])
  const [auditList, setAuditList] = useState<Record<string, unknown>[]>([])
  const [scoreList, setScoreList] = useState<Record<string, unknown>[]>([])
  const [categoryNames, setCategoryNames] = useState<Record<string, string>>({})
  const [assignOpen, setAssignOpen] = useState(false)
  const [assignSalesId, setAssignSalesId] = useState("")
  const [assignAdvisorId, setAssignAdvisorId] = useState("")
  const [staffSales, setStaffSales] = useState<Array<{ _id: string; name: string }>>([])
  const [staffAdvisor, setStaffAdvisor] = useState<Array<{ _id: string; name: string }>>([])
  const [assignSubmitting, setAssignSubmitting] = useState(false)

  const loadUser = useCallback(() => {
    setErrorCode(null)
    setErrorMsg("")
    getStudentDetail(studentId).then((res) => {
      if (res.code === 200 && res.data) {
        setUser(res.data as UserDetail)
        setErrorCode(null)
      } else {
        setUser(null)
        setErrorCode(res.code ?? null)
        setErrorMsg(res.msg ?? "")
      }
      setLoading(false)
    })
  }, [studentId])

  useEffect(() => {
    loadUser()
  }, [loadUser])

  useEffect(() => {
    getMasterStudentCategories({}).then((res) => {
      if (res.code === 200 && Array.isArray(res.data)) {
        const map: Record<string, string> = {}
        ;(res.data as Array<{ _id: string; name?: string }>).forEach((c) => { map[c._id] = c.name ?? c._id })
        setCategoryNames(map)
      }
    })
  }, [])

  useEffect(() => {
    getStaffList().then((res) => {
      if (res.code === 200 && res.data) {
        setStaffSales(res.data.sales || [])
        setStaffAdvisor(res.data.advisor || [])
      }
    })
  }, [])

  useEffect(() => {
    if (!studentId) return
    getApplyList({ userId: studentId, pageSize: 100 }).then((res) => {
      if (res.code === 200 && res.data && res.data.list) setApplyList(res.data.list as Record<string, unknown>[])
    })
  }, [studentId])
  useEffect(() => {
    if (!studentId) return
    getOrderList({ userId: studentId, pageSize: 100 }).then((res) => {
      if (res.code === 200 && res.data && res.data.list) setOrderList(res.data.list as Record<string, unknown>[])
    })
  }, [studentId])
  useEffect(() => {
    if (!studentId) return
    getAuditList({ userId: studentId, pageSize: 100 }).then((res) => {
      if (res.code === 200 && res.data && res.data.list) setAuditList(res.data.list as Record<string, unknown>[])
    })
  }, [studentId])
  useEffect(() => {
    if (!studentId) return
    getScores({ userId: studentId, pageSize: 100 }).then((res) => {
      if (res.code === 200 && res.data && res.data.list) setScoreList(res.data.list as Record<string, unknown>[])
    })
  }, [studentId])

  const handleExport = useCallback(() => {
    if (!user) return
    const rows: string[][] = []
    rows.push(["学员档案", ""])
    rows.push(["姓名", String(user.name ?? "—")])
    rows.push(["编码", String(user.code ?? "—")])
    rows.push(["手机", String(user.phone ?? "—")])
    rows.push(["证件号", String(user.idCard ?? "—")])
    rows.push(["属地", String(user.region ?? "—")])
    rows.push(["性别", String(user.gender ?? "—")])
    rows.push(["学历", String(user.education ?? "—")])
    rows.push(["单位", String(user.company ?? "—")])
    rows.push(["所属销售人员", String(user.salesName ?? "—")])
    rows.push(["专属教务老师", String(user.advisorName ?? "—")])
    rows.push([])
    if (tab === "apply" && applyList.length > 0) {
      rows.push(["报名记录", ""])
      rows.push(["报名编号", "工种/等级", "套餐", "金额", "状态", "报名时间"])
      applyList.forEach((a) => rows.push([String(a._id ?? "").slice(-8), String(a.typeName ?? "") + " / " + String(a.gradeName ?? ""), String(a.packageName ?? "—"), String(Number(a.totalFee) ?? 0), applyStatusMap[Number(a.status)] ?? "", formatTime(a.applyTime)]))
    } else if (tab === "orders" && orderList.length > 0) {
      rows.push(["支付订单", ""])
      rows.push(["订单号", "报考信息", "金额", "状态", "支付时间"])
      orderList.forEach((o) => rows.push([String(o.orderNo ?? ""), String(o.examType ?? "—"), String(Number(o.totalFee) ?? 0), Number(o.payStatus) === 1 ? "已支付" : "未支付", formatTime(o.payTime)]))
    }
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `学员档案_${String(user.name ?? user._id)}_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }, [user, tab, applyList, orderList])

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[200px]">
        <p className="text-sm text-muted-foreground">加载中...</p>
      </div>
    )
  }
  if (!user) {
    const is403 = errorCode === 403
    const tip = is403
      ? "无权限查看该学员档案，请确认已使用管理员账号登录。"
      : errorCode === 404
        ? "学员不存在，请确认学员列表已连接真实接口且该学员在数据库中存在。"
        : errorMsg
          ? `加载失败：${errorMsg}`
          : "学员不存在或当前为示例数据，请确认学员列表已连接真实接口。"
    return (
      <div className="p-6">
        <Button variant="ghost" size="sm" className="gap-1 mb-4" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" /> 返回
        </Button>
        <p className="text-sm text-muted-foreground">{tip}</p>
      </div>
    )
  }

  const maskPhone = (p: string) => (p && p.length >= 11 ? p.slice(0, 3) + "****" + p.slice(-4) : p || "—")
  const maskIdCard = (id: string) => (id && id.length >= 8 ? id.slice(0, 4) + "***********" + id.slice(-4) : id || "—")

  return (
    <div className="p-6 space-y-4 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" className="gap-1 -ml-1" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" /> 返回学员列表
        </Button>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {idList.length > 0 ? (
            <>
              <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" disabled={!hasPrev} onClick={goPrev}>
                <ChevronLeft className="w-3.5 h-3.5" /> 上一位
              </Button>
              <span>第 {currentIndex + 1} / 共 {idList.length} 人</span>
              <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" disabled={!hasNext} onClick={goNext}>
                下一位 <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </>
          ) : null}
          <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => router.push("/?editId=" + encodeURIComponent(studentId))}>
            <Edit2 className="w-3.5 h-3.5" /> 编辑
          </Button>
          <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={handleExport}>
            <Download className="w-3.5 h-3.5" /> 导出
          </Button>
        </div>
      </div>

      <Card className="border-border shadow-none">
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-start gap-6">
            <Avatar className="h-16 w-16 rounded-lg">
              <AvatarFallback className="rounded-lg bg-primary/10 text-primary text-lg">
                <User className="w-8 h-8" />
              </AvatarFallback>
            </Avatar>
            <div className="grid gap-1 flex-1 min-w-[200px]">
              <h2 className="text-lg font-semibold text-foreground">{String(user.name ?? "—")}</h2>
              <p className="text-xs text-muted-foreground">编码：{String(user.code ?? "—")} · 手机：{maskPhone(String(user.phone ?? ""))}</p>
              <p className="text-xs text-muted-foreground">证件号：{maskIdCard(String(user.idCard ?? ""))}</p>
              <p className="text-xs text-muted-foreground">学员类别：{user.categoryId ? (categoryNames[user.categoryId] ?? user.categoryId) : "—"} · 属地：{String(user.region ?? "—")} · 性别：{String(user.gender ?? "—")}</p>
              <p className="text-xs text-muted-foreground">所属销售人员：{String(user.salesName ?? "—")} · 专属教务老师：{String(user.advisorName ?? "—")}</p>
              <p className="text-xs text-muted-foreground">学历：{String(user.education ?? "—")} · 单位：{String(user.company ?? "—")}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={() => { setAssignSalesId(String(user.salesId ?? "")); setAssignAdvisorId(String(user.advisorId ?? "")); setAssignOpen(true) }}>
                <UserCog className="w-3.5 h-3.5" /> 调整负责人员
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm">调整销售人员、教务老师</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid gap-2">
              <Label className="text-xs">所属销售人员</Label>
              <Select value={assignSalesId || "__none__"} onValueChange={(v) => setAssignSalesId(v === "__none__" ? "" : v)}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="请选择" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__" className="text-xs">— 不指定 —</SelectItem>
                  {staffSales.map((s) => (
                    <SelectItem key={s._id} value={s._id} className="text-xs">{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">专属教务老师</Label>
              <Select value={assignAdvisorId || "__none__"} onValueChange={(v) => setAssignAdvisorId(v === "__none__" ? "" : v)}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="请选择" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__" className="text-xs">— 不指定 —</SelectItem>
                  {staffAdvisor.map((a) => (
                    <SelectItem key={a._id} value={a._id} className="text-xs">{a.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setAssignOpen(false)}>取消</Button>
              <Button size="sm" disabled={assignSubmitting} onClick={async () => {
                if (!user._id) return
                setAssignSubmitting(true)
                try {
                  const res = await updateStudent({
                    _id: user._id,
                    salesId: (assignSalesId && assignSalesId !== "__none__") ? assignSalesId : undefined,
                    salesName: (assignSalesId && assignSalesId !== "__none__") ? staffSales.find((x) => x._id === assignSalesId)?.name : undefined,
                    advisorId: (assignAdvisorId && assignAdvisorId !== "__none__") ? assignAdvisorId : undefined,
                    advisorName: (assignAdvisorId && assignAdvisorId !== "__none__") ? staffAdvisor.find((x) => x._id === assignAdvisorId)?.name : undefined,
                  })
                  if (res.code === 200) {
                    setAssignOpen(false)
                    loadUser()
                  }
                } finally {
                  setAssignSubmitting(false)
                }
              }}>{assignSubmitting ? "保存中…" : "保存"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-9">
          <TabsTrigger value="apply" className="text-xs h-8 gap-1">
            <ClipboardList className="w-3.5 h-3.5" /> 报名记录 ({applyList.length})
          </TabsTrigger>
          <TabsTrigger value="orders" className="text-xs h-8">
            <CreditCard className="w-3.5 h-3.5" /> 支付订单 ({orderList.length})
          </TabsTrigger>
          <TabsTrigger value="audit" className="text-xs h-8">
            <FileCheck className="w-3.5 h-3.5" /> 资料审核 ({auditList.length})
          </TabsTrigger>
          <TabsTrigger value="scores" className="text-xs h-8">
            <Award className="w-3.5 h-3.5" /> 成绩记录 ({scoreList.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="apply" className="mt-4">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">报名记录</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">报名编号</TableHead>
                    <TableHead className="text-xs">工种/等级</TableHead>
                    <TableHead className="text-xs">套餐</TableHead>
                    <TableHead className="text-xs">金额</TableHead>
                    <TableHead className="text-xs">状态</TableHead>
                    <TableHead className="text-xs">报名时间</TableHead>
                    <TableHead className="text-xs w-20">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {applyList.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center text-xs text-muted-foreground py-8">暂无报名记录</TableCell></TableRow>
                  ) : (
                    applyList.map((a) => (
                      <TableRow key={String(a._id)} className="border-border">
                        <TableCell className="text-xs font-mono">{String(a._id ?? "").slice(-8)}</TableCell>
                        <TableCell className="text-xs">{String(a.typeName ?? "")} / {String(a.gradeName ?? "")}</TableCell>
                        <TableCell className="text-xs">{String(a.packageName ?? "—")}</TableCell>
                        <TableCell className="text-xs">{Number(a.totalFee) ?? 0} 元</TableCell>
                        <TableCell className="text-xs">{applyStatusMap[Number(a.status)] ?? String(a.status)}</TableCell>
                        <TableCell className="text-xs">{formatTime(a.applyTime)}</TableCell>
                        <TableCell>
                          <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => router.push(`/?view=applyDetail&id=${encodeURIComponent(String(a._id ?? ""))}`)}>报名详情</Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="orders" className="mt-4">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">支付订单</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">订单号</TableHead>
                    <TableHead className="text-xs">报考信息</TableHead>
                    <TableHead className="text-xs">金额</TableHead>
                    <TableHead className="text-xs">状态</TableHead>
                    <TableHead className="text-xs">支付时间</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orderList.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center text-xs text-muted-foreground py-8">暂无订单</TableCell></TableRow>
                  ) : (
                    orderList.map((o) => (
                      <TableRow key={String(o._id)} className="border-border">
                        <TableCell className="text-xs font-mono">{String(o.orderNo ?? "")}</TableCell>
                        <TableCell className="text-xs">{String(o.examType ?? "—")}</TableCell>
                        <TableCell className="text-xs">{Number(o.totalFee) ?? 0} 元</TableCell>
                        <TableCell className="text-xs">{Number(o.payStatus) === 1 ? "已支付" : "未支付"}</TableCell>
                        <TableCell className="text-xs">{formatTime(o.payTime)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit" className="mt-4">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">资料审核</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">报名ID</TableHead>
                    <TableHead className="text-xs">资料数</TableHead>
                    <TableHead className="text-xs">状态</TableHead>
                    <TableHead className="text-xs">报名时间</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditList.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center text-xs text-muted-foreground py-8">暂无审核记录</TableCell></TableRow>
                  ) : (
                    auditList.map((a) => (
                      <TableRow key={String(a._id)} className="border-border">
                        <TableCell className="text-xs font-mono">{String(a._id ?? "").slice(-8)}</TableCell>
                        <TableCell className="text-xs">{(Array.isArray(a.files) ? a.files : []).length} 个文件</TableCell>
                        <TableCell className="text-xs">{Number(a.status) === 3 ? "审核通过" : Number(a.status) === 2 ? "已付款" : "待审核"}</TableCell>
                        <TableCell className="text-xs">{formatTime(a.applyTime)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="scores" className="mt-4">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">成绩记录</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">报名ID</TableHead>
                    <TableHead className="text-xs">理论</TableHead>
                    <TableHead className="text-xs">实操</TableHead>
                    <TableHead className="text-xs">合格</TableHead>
                    <TableHead className="text-xs">录入时间</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scoreList.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center text-xs text-muted-foreground py-8">暂无成绩</TableCell></TableRow>
                  ) : (
                    scoreList.map((s) => (
                      <TableRow key={String(s._id)} className="border-border">
                        <TableCell className="text-xs font-mono">{String(s.applyId ?? "").slice(-8)}</TableCell>
                        <TableCell className="text-xs">{Number(s.theoryScore) ?? "—"}</TableCell>
                        <TableCell className="text-xs">{Number(s.practiceScore) ?? "—"}</TableCell>
                        <TableCell className="text-xs">{Number(s.isPass) === 1 ? "合格" : "不合格"}</TableCell>
                        <TableCell className="text-xs">{formatTime(s.inputTime)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
