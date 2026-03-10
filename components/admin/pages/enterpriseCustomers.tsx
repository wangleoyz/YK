"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Plus, Edit2, LayoutGrid } from "lucide-react"
import { getEnterpriseCustomers, saveEnterpriseCustomer, toggleEnterpriseCustomer } from "@/lib/api"

type Row = Record<string, unknown> & { _id: string; name?: string; code?: string; contact?: string; contactPhone?: string; address?: string; taxNo?: string; bankAccount?: string; remark?: string; status?: number }

interface EnterpriseCustomersPageProps {
  editId?: string
}

export function EnterpriseCustomersPage({ editId }: EnterpriseCustomersPageProps) {
  const router = useRouter()
  const [list, setList] = useState<Row[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [edit, setEdit] = useState<Row | null>(null)
  const [form, setForm] = useState({ name: "", code: "", contact: "", contactPhone: "", address: "", taxNo: "", bankAccount: "", remark: "", status: 1 })
  const [formError, setFormError] = useState("")

  const load = useCallback(() => {
    getEnterpriseCustomers({}).then((res) => {
      if (res.code === 200 && Array.isArray(res.data)) setList(res.data as Row[])
    })
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!editId || list.length === 0) return
    const row = list.find((r) => r._id === editId)
    if (row) openForm(row)
  }, [editId, list])

  const openForm = (row?: Row | null) => {
    setFormError("")
    if (row) {
      setEdit(row)
      setForm({ name: String(row.name ?? ""), code: String(row.code ?? ""), contact: String(row.contact ?? ""), contactPhone: String(row.contactPhone ?? ""), address: String(row.address ?? ""), taxNo: String(row.taxNo ?? ""), bankAccount: String(row.bankAccount ?? ""), remark: String(row.remark ?? ""), status: Number(row.status) ?? 1 })
    } else {
      setEdit(null)
      setForm({ name: "", code: "", contact: "", contactPhone: "", address: "", taxNo: "", bankAccount: "", remark: "", status: 1 })
    }
    setOpen(true)
  }

  const save = async () => {
    if (!form.name.trim()) return
    setFormError("")
    setLoading(true)
    const res = await saveEnterpriseCustomer({ _id: edit?._id, ...form, status: form.status })
    setLoading(false)
    if (res.code === 200) {
      setOpen(false)
      load()
    } else {
      setFormError(res.msg || "保存失败，请检查网络或联系管理员")
    }
  }

  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-foreground">企业客户档案</h1>
        <p className="text-xs text-muted-foreground mt-0.5">企业客户信息管理</p>
      </div>
      <Card className="border-border shadow-none">
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-sm">企业客户列表</CardTitle>
          <Button size="sm" className="h-8 text-xs gap-1" onClick={() => openForm(null)}><Plus className="w-3.5 h-3.5" /> 新增</Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-border">
                <TableHead className="text-xs">企业名称</TableHead>
                <TableHead className="text-xs">编码</TableHead>
                <TableHead className="text-xs">联系人</TableHead>
                <TableHead className="text-xs">联系电话</TableHead>
                <TableHead className="text-xs">状态</TableHead>
                <TableHead className="text-xs w-28">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((r) => (
                <TableRow key={r._id} className="border-border">
                  <TableCell className="text-xs">{String(r.name ?? "")}</TableCell>
                  <TableCell className="text-xs">{String(r.code ?? "—")}</TableCell>
                  <TableCell className="text-xs">{String(r.contact ?? "—")}</TableCell>
                  <TableCell className="text-xs">{String(r.contactPhone ?? "—")}</TableCell>
                  <TableCell>
                    <Switch checked={Number(r.status) === 1} onCheckedChange={(v) => toggleEnterpriseCustomer(r._id, v).then((res) => res.code === 200 && load())} />
                  </TableCell>
                  <TableCell className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" className="h-6 text-xs gap-1" onClick={() => router.push("/?view=enterpriseCustomer360&id=" + encodeURIComponent(r._id) + "&ids=" + encodeURIComponent(list.map((x) => x._id).join(",")))} title="360° 档案">
                      <LayoutGrid className="w-3.5 h-3.5" /> 360°
                    </Button>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openForm(r)}><Edit2 className="w-3.5 h-3.5" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setFormError("") }}>
        <DialogContent className="sm:max-w-md" aria-describedby={formError ? "ec-form-error" : undefined}>
          <DialogHeader><DialogTitle>{edit ? "编辑企业客户" : "新增企业客户"}</DialogTitle></DialogHeader>
          <DialogDescription className="sr-only">{edit ? "编辑企业客户表单" : "新增企业客户表单"}</DialogDescription>
          {formError && <p id="ec-form-error" className="text-sm text-destructive">{formError}</p>}
          <div className="grid gap-3 py-2">
            <div className="grid gap-2">
              <Label className="text-xs">企业名称 *</Label>
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="企业名称" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">编码（选填）</Label>
              <Input value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} className="h-8 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="grid gap-2"><Label className="text-xs">联系人</Label><Input value={form.contact} onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))} className="h-8 text-sm" /></div>
              <div className="grid gap-2"><Label className="text-xs">联系电话</Label><Input value={form.contactPhone} onChange={(e) => setForm((f) => ({ ...f, contactPhone: e.target.value }))} className="h-8 text-sm" /></div>
            </div>
            <div className="grid gap-2"><Label className="text-xs">地址</Label><Input value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} className="h-8 text-sm" /></div>
            <div className="grid gap-2"><Label className="text-xs">税号</Label><Input value={form.taxNo} onChange={(e) => setForm((f) => ({ ...f, taxNo: e.target.value }))} className="h-8 text-sm" /></div>
            <div className="grid gap-2"><Label className="text-xs">银行账号</Label><Input value={form.bankAccount} onChange={(e) => setForm((f) => ({ ...f, bankAccount: e.target.value }))} className="h-8 text-sm" /></div>
            <div className="grid gap-2"><Label className="text-xs">备注</Label><Input value={form.remark} onChange={(e) => setForm((f) => ({ ...f, remark: e.target.value }))} className="h-8 text-sm" /></div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setOpen(false)}>取消</Button>
              <Button size="sm" disabled={loading || !form.name.trim()} onClick={save}>保存</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
