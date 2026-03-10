"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Search, Download, CheckCircle2, XCircle, CreditCard, Smartphone, Wallet } from "lucide-react"
import { getOrderList, getRefundList, auditRefund } from "@/lib/api"

const payStatusMap: Record<number, string> = {
  0: "待支付",
  1: "已支付",
  2: "已退款",
}
const refundStatusMap: Record<number, string> = {
  0: "待审批",
  1: "已批准",
  2: "已拒绝",
}
const payTypeMap: Record<string, string> = {
  wechat: "微信支付",
  alipay: "支付宝",
}

const payStatusConfig: Record<string, string> = {
  "已支付": "bg-green-50 text-green-700 border-green-200",
  "待支付": "bg-yellow-50 text-yellow-700 border-yellow-200",
  "已退款": "bg-gray-50 text-gray-600 border-gray-300",
}
const refundStatusConfig: Record<string, string> = {
  "待审批": "bg-orange-50 text-orange-700 border-orange-200",
  "已批准": "bg-green-50 text-green-700 border-green-200",
  "已拒绝": "bg-red-50 text-red-700 border-red-200",
}

const payTypeIcon: Record<string, React.ReactNode> = {
  "微信支付": <Smartphone className="w-3.5 h-3.5 text-green-500" />,
  "支付宝": <Wallet className="w-3.5 h-3.5 text-blue-500" />,
}

function formatTime(t: unknown): string {
  if (t == null) return "—"
  if (typeof t === "object" && "toMillis" in t && typeof (t as { toMillis: () => number }).toMillis === "function")
    return new Date((t as { toMillis: () => number }).toMillis()).toLocaleString("zh-CN")
  if (typeof t === "number") return new Date(t).toLocaleString("zh-CN")
  return String(t)
}

export function PaymentsPage() {
  const [tab, setTab] = useState("orders")
  const [orders, setOrders] = useState<Array<{ _id: string; orderNo: string; studentName: string; examType: string; totalFee: number; payType: string; payStatus: number; payTime: unknown }>>([])
  const [orderTotal, setOrderTotal] = useState(0)
  const [orderLoading, setOrderLoading] = useState(true)
  const [orderPage, setOrderPage] = useState(1)
  const [payStatusFilter, setPayStatusFilter] = useState<string>("all")
  const [orderSearch, setOrderSearch] = useState("")
  const [apiError, setApiError] = useState<string | null>(null)

  const [refunds, setRefunds] = useState<Array<{ _id: string; studentName: string; examType: string; refundFee: number; amount?: number; reason: string; auditStatus: number; createTime: unknown }>>([])
  const [refundTotal, setRefundTotal] = useState(0)
  const [refundLoading, setRefundLoading] = useState(false)
  const [refundStatusFilter, setRefundStatusFilter] = useState<string>("all")
  const [rejectRefundId, setRejectRefundId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const [refundSubmitting, setRefundSubmitting] = useState(false)

  useEffect(() => {
    setApiError(null)
    setOrderLoading(true)
    getOrderList({
      page: orderPage,
      pageSize: 20,
      payStatus: payStatusFilter === "all" ? undefined : payStatusFilter,
    })
      .then((res) => {
        if (res.code === 200 && res.data) {
          const list = (res.data.list || []).map((o: Record<string, unknown>) => ({
            _id: String(o._id ?? ""),
            orderNo: String(o.orderNo ?? ""),
            studentName: String(o.studentName ?? "—"),
            examType: String(o.examType ?? "—"),
            totalFee: Number(o.totalFee) || 0,
            payType: payTypeMap[String(o.payType ?? "")] || String(o.payType ?? "—"),
            payStatus: Number(o.payStatus) ?? 0,
            payTime: o.payTime,
          }))
          setOrders(list)
          setOrderTotal(res.data.total ?? 0)
        } else {
          setApiError(res.msg || "加载失败")
          setOrders([])
        }
      })
      .catch(() => {
        setApiError("请求失败")
        setOrders([])
      })
      .finally(() => setOrderLoading(false))
  }, [orderPage, payStatusFilter])

  useEffect(() => {
    if (tab !== "refunds") return
    setRefundLoading(true)
    getRefundList({
      page: 1,
      pageSize: 50,
      auditStatus: refundStatusFilter === "all" ? undefined : refundStatusFilter,
    })
      .then((res) => {
        if (res.code === 200 && res.data) {
          const list = (res.data.list || []).map((r: Record<string, unknown>) => ({
            _id: String(r._id ?? ""),
            studentName: String(r.studentName ?? "—"),
            examType: String(r.examType ?? "—"),
            refundFee: Number(r.refundFee) || 0,
            amount: r.amount != null ? Number(r.amount) : undefined,
            reason: String(r.reason ?? ""),
            auditStatus: Number(r.auditStatus) ?? 0,
            createTime: r.createTime,
          }))
          setRefunds(list)
          setRefundTotal(res.data.total ?? 0)
        } else {
          setRefunds([])
        }
      })
      .catch(() => setRefunds([]))
      .finally(() => setRefundLoading(false))
  }, [tab, refundStatusFilter])

  const filteredOrders = orders.filter(
    (o) =>
      !orderSearch.trim() ||
      o.orderNo.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.studentName.includes(orderSearch)
  )

  const handleExport = useCallback(() => {
    const headers = ["订单编号", "学员", "工种/等级", "金额", "支付方式", "支付时间", "状态"]
    const rows = filteredOrders.map((o) => [
      o.orderNo,
      o.studentName,
      o.examType,
      o.totalFee,
      o.payType,
      formatTime(o.payTime),
      payStatusMap[o.payStatus] ?? o.payStatus,
    ])
    const csv = [headers.join(","), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `订单列表_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }, [filteredOrders])

  const handleApprove = async (refundId: string) => {
    setRefundSubmitting(true)
    const res = await auditRefund(refundId, 1)
    setRefundSubmitting(false)
    if (res.code === 200) {
      getRefundList({ page: 1, pageSize: 50, auditStatus: refundStatusFilter === "all" ? undefined : refundStatusFilter }).then((r) => {
        if (r.code === 200 && r.data) {
          setRefunds((r.data.list || []).map((rf: Record<string, unknown>) => ({
            _id: String(rf._id ?? ""),
            studentName: String(rf.studentName ?? "—"),
            examType: String(rf.examType ?? "—"),
            refundFee: Number(rf.refundFee) || 0,
            amount: rf.amount != null ? Number(rf.amount) : undefined,
            reason: String(rf.reason ?? ""),
            auditStatus: Number(rf.auditStatus) ?? 0,
            createTime: rf.createTime,
          })))
          setRefundTotal(r.data.total ?? 0)
        }
      })
    }
  }

  const handleReject = async () => {
    if (!rejectRefundId) return
    setRefundSubmitting(true)
    const res = await auditRefund(rejectRefundId, 2, rejectReason)
    setRefundSubmitting(false)
    if (res.code === 200) {
      setRejectRefundId(null)
      setRejectReason("")
      getRefundList({ page: 1, pageSize: 50, auditStatus: refundStatusFilter === "all" ? undefined : refundStatusFilter }).then((r) => {
        if (r.code === 200 && r.data) {
          setRefunds((r.data.list || []).map((rf: Record<string, unknown>) => ({
            _id: String(rf._id ?? ""),
            studentName: String(rf.studentName ?? "—"),
            examType: String(rf.examType ?? "—"),
            refundFee: Number(rf.refundFee) || 0,
            amount: rf.amount != null ? Number(rf.amount) : undefined,
            reason: String(rf.reason ?? ""),
            auditStatus: Number(rf.auditStatus) ?? 0,
            createTime: rf.createTime,
          })))
          setRefundTotal(r.data.total ?? 0)
        }
      })
    }
  }

  return (
    <div className="p-6 space-y-4">
      {apiError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">
          订单接口异常：{apiError}
        </div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "订单总数", value: String(orderTotal), sub: "笔", color: "text-primary", bg: "bg-primary/10" },
          { label: "待支付", value: String(orders.filter((o) => o.payStatus === 0).length), sub: "笔", color: "text-yellow-600", bg: "bg-yellow-50" },
          { label: "退款申请", value: String(refunds.filter((r) => r.auditStatus === 0).length), sub: "待审批", color: "text-orange-600", bg: "bg-orange-50" },
          { label: "已支付", value: String(orders.filter((o) => o.payStatus === 1).length), sub: "笔", color: "text-green-600", bg: "bg-green-50" },
        ].map((s) => (
          <Card key={s.label} className="border-border shadow-none">
            <CardContent className="p-4">
              <div className={`w-8 h-8 rounded-lg ${s.bg} flex items-center justify-center mb-2`}>
                <CreditCard className={`w-4 h-4 ${s.color}`} />
              </div>
              <p className="text-xl font-bold text-foreground">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label} · {s.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-8">
          <TabsTrigger value="orders" className="text-xs h-7">订单列表</TabsTrigger>
          <TabsTrigger value="refunds" className="text-xs h-7">退款审批</TabsTrigger>
        </TabsList>

        <TabsContent value="orders" className="mt-4 space-y-3">
          <div className="flex gap-2 flex-wrap items-center">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input
                placeholder="搜索订单编号、姓名..."
                className="pl-8 h-8 w-52 text-xs"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
              />
            </div>
            <Select value={payStatusFilter} onValueChange={setPayStatusFilter}>
              <SelectTrigger className="h-8 w-28 text-xs">
                <SelectValue placeholder="状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="0">待支付</SelectItem>
                <SelectItem value="1">已支付</SelectItem>
                <SelectItem value="2">已退款</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5 ml-auto" onClick={handleExport}>
              <Download className="w-3.5 h-3.5" /> 导出记录
            </Button>
          </div>
          {orderLoading && <p className="text-xs text-muted-foreground">加载中…</p>}
          <Card className="border-border shadow-none">
            <CardHeader className="px-5 py-3 border-b border-border">
              <p className="text-xs text-muted-foreground">共 <span className="font-semibold text-foreground">{orderTotal}</span> 条订单</p>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs font-medium text-muted-foreground pl-5">订单编号</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">学员</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">工种/等级</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">金额</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">支付方式</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">支付时间</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground pr-5">状态</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order) => (
                    <TableRow key={order._id} className="border-border hover:bg-muted/40">
                      <TableCell className="pl-5 text-xs font-mono text-muted-foreground">{order.orderNo}</TableCell>
                      <TableCell className="text-xs font-medium text-foreground">{order.studentName}</TableCell>
                      <TableCell className="text-xs text-foreground">{order.examType}</TableCell>
                      <TableCell className="text-xs font-semibold text-foreground">¥{order.totalFee}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          {payTypeIcon[order.payType] ?? <CreditCard className="w-3.5 h-3.5" />}
                          {order.payType}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{formatTime(order.payTime)}</TableCell>
                      <TableCell className="pr-5">
                        <Badge variant="outline" className={`text-[11px] px-1.5 py-0 h-5 ${payStatusConfig[payStatusMap[order.payStatus]] || ""}`}>
                          {payStatusMap[order.payStatus] ?? order.payStatus}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="refunds" className="mt-4 space-y-3">
          <div className="flex gap-2">
            <Select value={refundStatusFilter} onValueChange={setRefundStatusFilter}>
              <SelectTrigger className="h-8 w-28 text-xs">
                <SelectValue placeholder="状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="0">待审批</SelectItem>
                <SelectItem value="1">已批准</SelectItem>
                <SelectItem value="2">已拒绝</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {refundLoading && <p className="text-xs text-muted-foreground">加载中…</p>}
          <Card className="border-border shadow-none">
            <CardHeader className="px-5 py-3 border-b border-border">
              <p className="text-xs text-muted-foreground">共 <span className="font-semibold text-foreground">{refundTotal}</span> 条退款记录</p>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs font-medium text-muted-foreground pl-5">退款编号</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">学员</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">工种/等级</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">退款金额</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">退款原因</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">申请时间</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">状态</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground pr-5">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {refunds.map((refund) => (
                    <TableRow key={refund._id} className="border-border hover:bg-muted/40">
                      <TableCell className="pl-5 text-xs font-mono text-muted-foreground">{refund._id.slice(-8)}</TableCell>
                      <TableCell className="text-xs font-medium text-foreground">{refund.studentName}</TableCell>
                      <TableCell className="text-xs text-foreground">{refund.examType}</TableCell>
                      <TableCell className="text-xs font-semibold text-red-600">¥{refund.refundFee}</TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[180px] truncate">{refund.reason || "—"}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{formatTime(refund.createTime)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[11px] px-1.5 py-0 h-5 ${refundStatusConfig[refundStatusMap[refund.auditStatus]] || ""}`}>
                          {refundStatusMap[refund.auditStatus] ?? refund.auditStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-5">
                        {refund.auditStatus === 0 && (
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" className="h-6 w-6" title="批准" disabled={refundSubmitting} onClick={() => handleApprove(refund._id)}>
                              <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6" title="拒绝" disabled={refundSubmitting} onClick={() => setRejectRefundId(refund._id)}>
                              <XCircle className="w-3.5 h-3.5 text-red-400" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!rejectRefundId} onOpenChange={(o) => { if (!o) setRejectRefundId(null); setRejectReason(""); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm">拒绝退款</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label className="text-xs">拒绝原因（选填）</Label>
            <Textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} className="min-h-[80px] text-xs" placeholder="请输入原因" />
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => { setRejectRefundId(null); setRejectReason(""); }}>取消</Button>
            <Button size="sm" className="flex-1 text-xs" disabled={refundSubmitting} onClick={handleReject}>{refundSubmitting ? "提交中…" : "确认拒绝"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
