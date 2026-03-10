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
import { Plus, Edit2, Shield, User, FileText, Download } from "lucide-react"
import {
  getPermissionRoles,
  savePermissionRole,
  togglePermissionRole,
  getPermissionLogs,
  getAdminAccounts,
  saveAdminAccount,
  toggleAdminAccount,
} from "@/lib/api"

type RoleRow = Record<string, unknown> & { _id: string }
type AdminAccount = { id: string; name: string; email: string; region: string; role: string; status: number; lastLogin?: string }
type LogRow = Record<string, unknown> & { _id?: string; adminName?: string; module?: string; action?: string; targetDesc?: string; time?: number }

export function PermissionPage() {
  const [tab, setTab] = useState("roles")
  const [loading, setLoading] = useState(false)
  const [roles, setRoles] = useState<RoleRow[]>([])
  const [accounts, setAccounts] = useState<AdminAccount[]>([])
  const [logs, setLogs] = useState<LogRow[]>([])
  const [logTotal, setLogTotal] = useState(0)
  const [logPage, setLogPage] = useState(1)
  const [logPageSize] = useState(20)

  const [roleOpen, setRoleOpen] = useState(false)
  const [editRole, setEditRole] = useState<RoleRow | null>(null)
  const [roleForm, setRoleForm] = useState({ name: "", code: "", dataScope: "all", description: "", status: 1 })

  const [accountOpen, setAccountOpen] = useState(false)
  const [editAccount, setEditAccount] = useState<AdminAccount | null>(null)
  const [accountForm, setAccountForm] = useState({ name: "", email: "", region: "", role: "管理员" })

  const loadRoles = useCallback(() => {
    getPermissionRoles().then((res) => {
      if (res.code === 200 && Array.isArray(res.data)) setRoles(res.data as RoleRow[])
    })
  }, [])
  const loadAccounts = useCallback(() => {
    getAdminAccounts().then((res) => {
      if (res.code === 200 && Array.isArray(res.data)) setAccounts(res.data as AdminAccount[])
    })
  }, [])
  const loadLogs = useCallback(() => {
    getPermissionLogs({ page: logPage, pageSize: logPageSize }).then((res) => {
      if (res.code === 200 && res.data && typeof res.data === 'object' && 'list' in res.data) {
        const d = res.data as { list: LogRow[]; total: number }
        setLogs(d.list || [])
        setLogTotal(d.total || 0)
      }
    })
  }, [logPage, logPageSize])

  useEffect(() => {
    if (tab === "roles") loadRoles()
  }, [tab, loadRoles])
  useEffect(() => {
    if (tab === "accounts") loadAccounts()
  }, [tab, loadAccounts])
  useEffect(() => {
    if (tab === "logs") loadLogs()
  }, [tab, loadLogs])

  const saveRole = async () => {
    if (!roleForm.name.trim()) return
    setLoading(true)
    const res = await savePermissionRole({
      _id: editRole?._id,
      ...roleForm,
      menuPerms: editRole && Array.isArray(editRole.menuPerms) ? editRole.menuPerms : [],
    })
    setLoading(false)
    if (res.code === 200) {
      setRoleOpen(false)
      loadRoles()
    }
  }
  const saveAccount = async () => {
    setLoading(true)
    const res = await saveAdminAccount({
      _id: editAccount?.id,
      name: accountForm.name,
      email: accountForm.email,
      region: accountForm.region,
      role: accountForm.role,
    })
    setLoading(false)
    if (res.code === 200) {
      setAccountOpen(false)
      loadAccounts()
    }
  }

  function formatLogTime(t: unknown): string {
    if (t == null) return "—"
    const ms = typeof t === "number" ? t : (typeof t === "object" && t && "toMillis" in t ? (t as { toMillis: () => number }).toMillis() : 0)
    return ms ? new Date(ms).toLocaleString("zh-CN") : "—"
  }

  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-foreground">权限管理</h1>
        <p className="text-xs text-muted-foreground mt-0.5">角色、管理员账号与操作日志</p>
      </div>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-9">
          <TabsTrigger value="roles" className="text-xs h-8 gap-1">
            <Shield className="w-3.5 h-3.5" /> 角色管理
          </TabsTrigger>
          <TabsTrigger value="accounts" className="text-xs h-8">
            <User className="w-3.5 h-3.5" /> 管理员账号
          </TabsTrigger>
          <TabsTrigger value="logs" className="text-xs h-8">
            <FileText className="w-3.5 h-3.5" /> 操作日志
          </TabsTrigger>
        </TabsList>

        <TabsContent value="roles" className="mt-4">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">角色</CardTitle>
              <Button size="sm" className="h-8 text-xs gap-1" onClick={() => { setEditRole(null); setRoleForm({ name: "", code: "", dataScope: "all", description: "", status: 1 }); setRoleOpen(true) }}>
                <Plus className="w-3.5 h-3.5" /> 新增
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">角色名称</TableHead>
                    <TableHead className="text-xs">编码</TableHead>
                    <TableHead className="text-xs">数据范围</TableHead>
                    <TableHead className="text-xs">说明</TableHead>
                    <TableHead className="text-xs">状态</TableHead>
                    <TableHead className="text-xs w-20">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {roles.map((r) => (
                    <TableRow key={r._id} className="border-border">
                      <TableCell className="text-xs">{String(r.name ?? "")}</TableCell>
                      <TableCell className="text-xs">{String(r.code ?? "—")}</TableCell>
                      <TableCell className="text-xs">{String(r.dataScope ?? "all")}</TableCell>
                      <TableCell className="text-xs max-w-[180px] truncate">{String(r.description ?? "—")}</TableCell>
                      <TableCell>
                        <Switch
                          checked={Number(r.status) === 1}
                          onCheckedChange={(v) => togglePermissionRole(r._id, v).then((res) => res.code === 200 && loadRoles())}
                        />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditRole(r); setRoleForm({ name: String(r.name ?? ""), code: String(r.code ?? ""), dataScope: String(r.dataScope ?? "all"), description: String(r.description ?? ""), status: Number(r.status) ?? 1 }); setRoleOpen(true) }}>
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

        <TabsContent value="accounts" className="mt-4">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">管理员账号</CardTitle>
              <Button size="sm" className="h-8 text-xs gap-1" onClick={() => { setEditAccount(null); setAccountForm({ name: "", email: "", region: "", role: "管理员" }); setAccountOpen(true) }}>
                <Plus className="w-3.5 h-3.5" /> 新增
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">姓名</TableHead>
                    <TableHead className="text-xs">账号</TableHead>
                    <TableHead className="text-xs">属地</TableHead>
                    <TableHead className="text-xs">角色</TableHead>
                    <TableHead className="text-xs">状态</TableHead>
                    <TableHead className="text-xs w-20">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accounts.map((a) => (
                    <TableRow key={a.id} className="border-border">
                      <TableCell className="text-xs">{a.name}</TableCell>
                      <TableCell className="text-xs">{a.email}</TableCell>
                      <TableCell className="text-xs">{a.region || "—"}</TableCell>
                      <TableCell className="text-xs">{a.role}</TableCell>
                      <TableCell>
                        <Switch
                          checked={a.status === 1}
                          onCheckedChange={(v) => toggleAdminAccount(a.id, v).then((res) => res.code === 200 && loadAccounts())}
                        />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditAccount(a); setAccountForm({ name: a.name, email: a.email, region: a.region, role: a.role }); setAccountOpen(true) }}>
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

        <TabsContent value="logs" className="mt-4">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">操作日志</CardTitle>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs gap-1"
                onClick={async () => {
                  const res = await getPermissionLogs({ page: 1, pageSize: 500 })
                  if (res.code !== 200 || !res.data || !('list' in res.data)) return
                  const list = (res.data as { list: LogRow[] }).list || []
                  const headers = ['操作人', '模块', '操作类型', '操作对象', '时间']
                  const rows = list.map((row) => [
                    String(row.adminName ?? row.adminId ?? ''),
                    String(row.module ?? ''),
                    String(row.action ?? ''),
                    String(row.targetDesc ?? ''),
                    typeof row.time === 'number' ? new Date(row.time).toLocaleString('zh-CN') : '',
                  ])
                  const csv = ['\uFEFF' + headers.join(','), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n')
                  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = `操作日志_${new Date().toISOString().slice(0, 10)}.csv`
                  a.click()
                  URL.revokeObjectURL(url)
                }}
              >
                <Download className="w-3.5 h-3.5" /> 导出
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs">操作人</TableHead>
                    <TableHead className="text-xs">模块</TableHead>
                    <TableHead className="text-xs">操作类型</TableHead>
                    <TableHead className="text-xs">操作对象</TableHead>
                    <TableHead className="text-xs">时间</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((row, i) => (
                    <TableRow key={row._id || i} className="border-border">
                      <TableCell className="text-xs">{String(row.adminName ?? row.adminId ?? "—")}</TableCell>
                      <TableCell className="text-xs">{String(row.module ?? "—")}</TableCell>
                      <TableCell className="text-xs">{String(row.action ?? "—")}</TableCell>
                      <TableCell className="text-xs max-w-[200px] truncate">{String(row.targetDesc ?? "—")}</TableCell>
                      <TableCell className="text-xs">{formatLogTime(row.time)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {logTotal > logPageSize && (
                <div className="flex items-center justify-between px-4 py-2 border-t border-border">
                  <span className="text-xs text-muted-foreground">共 {logTotal} 条</span>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="h-7 text-xs" disabled={logPage <= 1} onClick={() => setLogPage((p) => p - 1)}>上一页</Button>
                    <Button variant="outline" size="sm" className="h-7 text-xs" disabled={logPage * logPageSize >= logTotal} onClick={() => setLogPage((p) => p + 1)}>下一页</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={roleOpen} onOpenChange={setRoleOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editRole ? "编辑角色" : "新增角色"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid gap-2">
              <Label className="text-xs">角色名称 *</Label>
              <Input value={roleForm.name} onChange={(e) => setRoleForm((f) => ({ ...f, name: e.target.value }))} placeholder="地市管理员" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">编码</Label>
              <Input value={roleForm.code} onChange={(e) => setRoleForm((f) => ({ ...f, code: e.target.value }))} placeholder="REGION_ADMIN" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">数据范围</Label>
              <Select value={roleForm.dataScope} onValueChange={(v) => setRoleForm((f) => ({ ...f, dataScope: v }))}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全量数据</SelectItem>
                  <SelectItem value="region">本属地</SelectItem>
                  <SelectItem value="channel">本渠道</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">说明</Label>
              <Input value={roleForm.description} onChange={(e) => setRoleForm((f) => ({ ...f, description: e.target.value }))} placeholder="可选" className="h-8 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setRoleOpen(false)}>取消</Button>
              <Button size="sm" disabled={loading} onClick={saveRole}>保存</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={accountOpen} onOpenChange={setAccountOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editAccount ? "编辑账号" : "新增账号"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid gap-2">
              <Label className="text-xs">姓名 *</Label>
              <Input value={accountForm.name} onChange={(e) => setAccountForm((f) => ({ ...f, name: e.target.value }))} placeholder="张三" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">登录账号(邮箱)</Label>
              <Input value={accountForm.email} onChange={(e) => setAccountForm((f) => ({ ...f, email: e.target.value }))} placeholder="admin@example.com" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">属地</Label>
              <Input value={accountForm.region} onChange={(e) => setAccountForm((f) => ({ ...f, region: e.target.value }))} placeholder="可选" className="h-8 text-sm" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">角色</Label>
              <Select value={accountForm.role} onValueChange={(v) => setAccountForm((f) => ({ ...f, role: v }))}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="超级管理员">超级管理员</SelectItem>
                  <SelectItem value="运营管理员">运营管理员</SelectItem>
                  <SelectItem value="地市管理员">地市管理员</SelectItem>
                  <SelectItem value="财务">财务</SelectItem>
                  <SelectItem value="考务">考务</SelectItem>
                  <SelectItem value="渠道合作方">渠道合作方</SelectItem>
                  <SelectItem value="管理员">管理员</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setAccountOpen(false)}>取消</Button>
              <Button size="sm" disabled={loading} onClick={saveAccount}>保存</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
