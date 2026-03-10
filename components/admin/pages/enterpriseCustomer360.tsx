"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Building2, ChevronLeft, ChevronRight, Edit2, Download } from "lucide-react"
import { getEnterpriseCustomers } from "@/lib/api"

type Row = Record<string, unknown> & { _id: string; name?: string; code?: string; contact?: string; contactPhone?: string; address?: string; taxNo?: string; bankAccount?: string; remark?: string; status?: number }

interface EnterpriseCustomer360PageProps {
  customerId: string
  ids?: string
  onBack: () => void
}

export function EnterpriseCustomer360Page({ customerId, ids = "", onBack }: EnterpriseCustomer360PageProps) {
  const router = useRouter()
  const idList = ids ? ids.split(",").filter(Boolean) : []
  const currentIndex = idList.indexOf(customerId)
  const hasPrev = currentIndex > 0
  const hasNext = currentIndex >= 0 && currentIndex < idList.length - 1
  const goPrev = () => { if (hasPrev && idList[currentIndex - 1]) router.replace("/?view=enterpriseCustomer360&id=" + encodeURIComponent(idList[currentIndex - 1]) + "&ids=" + encodeURIComponent(ids)) }
  const goNext = () => { if (hasNext && idList[currentIndex + 1]) router.replace("/?view=enterpriseCustomer360&id=" + encodeURIComponent(idList[currentIndex + 1]) + "&ids=" + encodeURIComponent(ids)) }

  const [customer, setCustomer] = useState<Row | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    getEnterpriseCustomers({}).then((res) => {
      setLoading(false)
      if (res.code === 200 && Array.isArray(res.data)) {
        const list = res.data as Row[]
        const found = list.find((c) => c._id === customerId) ?? null
        setCustomer(found)
        if (!found) setError("企业客户不存在")
      } else setError("加载失败")
    }).catch(() => { setLoading(false); setError("请求失败") })
  }, [customerId])

  useEffect(() => { load() }, [load])

  const handleExport = useCallback(() => {
    if (!customer) return
    const rows = [
      ["企业客户档案", ""],
      ["企业名称", String(customer.name ?? "—")],
      ["编码", String(customer.code ?? "—")],
      ["联系人", String(customer.contact ?? "—")],
      ["联系电话", String(customer.contactPhone ?? "—")],
      ["地址", String(customer.address ?? "—")],
      ["税号", String(customer.taxNo ?? "—")],
      ["银行账号", String(customer.bankAccount ?? "—")],
      ["备注", String(customer.remark ?? "—")],
      ["状态", Number(customer.status) === 1 ? "启用" : "停用"],
    ]
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `企业客户_${String(customer.name ?? customer._id)}_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }, [customer])

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[200px]">
        <p className="text-sm text-muted-foreground">加载中...</p>
      </div>
    )
  }
  if (!customer) {
    return (
      <div className="p-6">
        <Button variant="ghost" size="sm" className="gap-1 mb-4" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" /> 返回
        </Button>
        <p className="text-sm text-muted-foreground">{error ?? "企业客户不存在"}</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-4 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" className="gap-1 -ml-1" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" /> 返回企业客户列表
        </Button>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {idList.length > 0 ? (
            <>
              <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" disabled={!hasPrev} onClick={goPrev}>
                <ChevronLeft className="w-3.5 h-3.5" /> 上一位
              </Button>
              <span>第 {currentIndex + 1} / 共 {idList.length} 条</span>
              <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" disabled={!hasNext} onClick={goNext}>
                下一位 <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </>
          ) : null}
          <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => router.push("/?activePage=enterpriseCustomers&editEnterpriseId=" + encodeURIComponent(customerId))}>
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
            <div className="w-16 h-16 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Building2 className="w-8 h-8 text-primary" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-3 text-sm min-w-0 flex-1">
              <div><span className="text-muted-foreground">企业名称</span><p className="font-medium mt-0.5">{String(customer.name ?? "—")}</p></div>
              <div><span className="text-muted-foreground">编码</span><p className="mt-0.5">{String(customer.code ?? "—")}</p></div>
              <div><span className="text-muted-foreground">联系人</span><p className="mt-0.5">{String(customer.contact ?? "—")}</p></div>
              <div><span className="text-muted-foreground">联系电话</span><p className="mt-0.5">{String(customer.contactPhone ?? "—")}</p></div>
              <div className="col-span-2"><span className="text-muted-foreground">地址</span><p className="mt-0.5">{String(customer.address ?? "—")}</p></div>
              <div><span className="text-muted-foreground">税号</span><p className="mt-0.5">{String(customer.taxNo ?? "—")}</p></div>
              <div><span className="text-muted-foreground">银行账号</span><p className="mt-0.5">{String(customer.bankAccount ?? "—")}</p></div>
              <div><span className="text-muted-foreground">状态</span><p className="mt-0.5">{Number(customer.status) === 1 ? "启用" : "停用"}</p></div>
              {customer.remark ? <div className="col-span-2"><span className="text-muted-foreground">备注</span><p className="mt-0.5">{String(customer.remark)}</p></div> : null}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
