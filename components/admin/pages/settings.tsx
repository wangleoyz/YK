"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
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
import { Plus, Edit2, Shield, MapPin, CreditCard, User } from "lucide-react"
import {
  getRegions,
  saveRegion,
  toggleRegion,
  getConfig,
  setConfig,
  getAdminAccounts,
  saveAdminAccount,
  toggleAdminAccount,
  getCodeRules,
  saveCodeRule,
} from "@/lib/api"

type AdminAccount = { id: string; name: string; email: string; region: string; role: string; status: number; lastLogin?: string }
type RegionRow = { _id: string; name: string; code?: string; status?: number }

const roleConfig: Record<string, string> = {
  "超级管理员": "bg-purple-50 text-purple-700 border-purple-200",
  "地市管理员": "bg-blue-50 text-blue-700 border-blue-200",
  "渠道合作方": "bg-gray-50 text-gray-600 border-gray-300",
  "管理员": "bg-gray-50 text-gray-600 border-gray-300",
}

const CODE_RULE_LABELS: Record<string, string> = {
  exam_category: "考试类别",
  exam_job: "工种",
  exam_grade: "等级",
  region: "属地",
  organization: "机构",
  student_category: "学员类别",
  enterprise_customer: "企业客户",
  supplier: "供应商",
  student: "学员",
}

export function SettingsPage() {
  const [tab, setTab] = useState("accounts")
  const [adminAccounts, setAdminAccounts] = useState<AdminAccount[]>([])
  const [regions, setRegions] = useState<RegionRow[]>([])
  const [wechatPayEnabled, setWechatPayEnabled] = useState(true)
  const [alipayEnabled, setAlipayEnabled] = useState(false)
  const [smsEnabled, setSmsEnabled] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [editAccount, setEditAccount] = useState<AdminAccount | null>(null)
  const [accountForm, setAccountForm] = useState({ name: "", email: "", region: "", role: "管理员" })
  const [regionOpen, setRegionOpen] = useState(false)
  const [editRegion, setEditRegion] = useState<RegionRow | null>(null)
  const [regionForm, setRegionForm] = useState({ name: "", code: "" })
  const [loading, setLoading] = useState(false)
  const [codeRules, setCodeRules] = useState<Record<string, { prefix: string; useYear: boolean; seqLength: number }>>({})
  const [codeRuleOpen, setCodeRuleOpen] = useState(false)
  const [editingCodeRuleType, setEditingCodeRuleType] = useState<string>("")
  const [codeRuleForm, setCodeRuleForm] = useState({ prefix: "", useYear: false, seqLength: 4 })

  useEffect(() => {
    if (tab === "accounts") {
      getAdminAccounts().then((res) => {
        if (res.code === 200 && Array.isArray(res.data)) setAdminAccounts(res.data)
      })
    }
  }, [tab])

  useEffect(() => {
    if (tab === "regions") {
      getRegions().then((res) => {
        if (res.code === 200 && Array.isArray(res.data))
          setRegions((res.data as Record<string, unknown>[]).map((r) => ({ _id: String(r._id), name: String(r.name ?? ""), code: String(r.code ?? ""), status: Number(r.status) ?? 1 })))
      })
    }
  }, [tab])

  useEffect(() => {
    if (tab === "payment" || tab === "system") {
      getConfig("wechat_pay_enabled").then((r) => { if (r.code === 200 && r.data != null) setWechatPayEnabled(r.data === 1 || r.data === "1" || r.data === true) })
      getConfig("alipay_enabled").then((r) => { if (r.code === 200 && r.data != null) setAlipayEnabled(r.data === 1 || r.data === "1" || r.data === true) })
      getConfig("sms_enabled").then((r) => { if (r.code === 200 && r.data != null) setSmsEnabled(r.data === 1 || r.data === "1" || r.data === true) })
    }
  }, [tab])

  useEffect(() => {
    if (tab === "codeRules") {
      getCodeRules().then((res) => {
        if (res.code === 200 && res.data && typeof res.data === "object") setCodeRules(res.data as Record<string, { prefix: string; useYear: boolean; seqLength: number }>)
      })
    }
  }, [tab])

  const openAccountForm = (account?: AdminAccount | null) => {
    if (account) {
      setEditAccount(account)
      setAccountForm({ name: account.name, email: account.email, region: account.region, role: account.role })
    } else {
      setEditAccount(null)
      setAccountForm({ name: "", email: "", region: "", role: "管理员" })
    }
    setAccountOpen(true)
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
      getAdminAccounts().then((r) => r.code === 200 && Array.isArray(r.data) && setAdminAccounts(r.data))
    }
  }

  const openRegionForm = (region?: RegionRow | null) => {
    if (region) {
      setEditRegion(region)
      setRegionForm({ name: region.name, code: region.code || "" })
    } else {
      setEditRegion(null)
      setRegionForm({ name: "", code: "" })
    }
    setRegionOpen(true)
  }

  const saveRegionSubmit = async () => {
    if (!regionForm.name.trim()) return
    setLoading(true)
    const res = await saveRegion({
      _id: editRegion?._id,
      name: regionForm.name.trim(),
      code: regionForm.code.trim() || undefined,
    })
    setLoading(false)
    if (res.code === 200) {
      setRegionOpen(false)
      getRegions().then((r) => {
        if (r.code === 200 && Array.isArray(r.data))
          setRegions((r.data as Record<string, unknown>[]).map((reg) => ({ _id: String(reg._id), name: String(reg.name ?? ""), code: String(reg.code ?? ""), status: Number(reg.status) ?? 1 })))
      })
    }
  }

  const openCodeRuleForm = (archiveType: string) => {
    const rule = codeRules[archiveType] || { prefix: "", useYear: false, seqLength: 4 }
    setEditingCodeRuleType(archiveType)
    setCodeRuleForm({ prefix: rule.prefix || "", useYear: rule.useYear || false, seqLength: rule.seqLength ?? 4 })
    setCodeRuleOpen(true)
  }

  const saveCodeRuleSubmit = async () => {
    setLoading(true)
    const res = await saveCodeRule({
      archiveType: editingCodeRuleType,
      prefix: codeRuleForm.prefix.trim(),
      useYear: codeRuleForm.useYear,
      seqLength: codeRuleForm.seqLength,
    })
    setLoading(false)
    if (res.code === 200) {
      setCodeRuleOpen(false)
      getCodeRules().then((r) => r.code === 200 && r.data && typeof r.data === "object" && setCodeRules(r.data as Record<string, { prefix: string; useYear: boolean; seqLength: number }>))
    }
  }

  const handleRegionToggle = (regionId: string, checked: boolean) => {
    toggleRegion(regionId, checked).then((r) => {
      if (r.code === 200) {
        getRegions().then((res) => {
          if (res.code === 200 && Array.isArray(res.data)) {
            setRegions((res.data as Record<string, unknown>[]).map((reg) => ({
              _id: String(reg._id),
              name: String(reg.name ?? ""),
              code: String(reg.code ?? ""),
              status: Number(reg.status) ?? 1,
            })))
          }
        })
      }
    })
  }

  return (
    <div className="p-6 space-y-4">
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-8">
          <TabsTrigger value="accounts" className="text-xs h-7">账号权限</TabsTrigger>
          <TabsTrigger value="regions" className="text-xs h-7">属地配置</TabsTrigger>
          <TabsTrigger value="codeRules" className="text-xs h-7">编码规则</TabsTrigger>
          <TabsTrigger value="payment" className="text-xs h-7">支付账号</TabsTrigger>
          <TabsTrigger value="system" className="text-xs h-7">系统配置</TabsTrigger>
        </TabsList>

        {/* 账号权限 */}
        <TabsContent value="accounts" className="mt-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">管理系统账号及角色权限</p>
            <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => openAccountForm(null)}>
              <Plus className="w-3.5 h-3.5" /> 添加账号
            </Button>
          </div>
          <Card className="border-border shadow-none">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs font-medium text-muted-foreground pl-5">账号信息</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">角色</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">管理属地</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">最近登录</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">状态</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground pr-5">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {adminAccounts.map((account) => (
                    <TableRow key={account.id} className="border-border hover:bg-muted/40">
                      <TableCell className="pl-5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
                            <User className="w-3.5 h-3.5 text-primary" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-foreground">{account.name}</p>
                            <p className="text-[11px] text-muted-foreground">{account.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[11px] px-1.5 py-0 h-5 ${roleConfig[account.role]}`}>
                          <Shield className="w-2.5 h-2.5 mr-1" />
                          {account.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="w-3 h-3" />
                          {account.region}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{account.lastLogin || "—"}</TableCell>
                      <TableCell>
                        <Switch
                          checked={account.status === 1}
                          className="scale-75 origin-left"
                          onCheckedChange={(v) => toggleAdminAccount(account.id, v).then((r) => r.code === 200 && getAdminAccounts().then((res) => res.code === 200 && Array.isArray(res.data) && setAdminAccounts(res.data)))}
                        />
                      </TableCell>
                      <TableCell className="pr-5">
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openAccountForm(account)}>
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

        {/* 编码规则 */}
        <TabsContent value="codeRules" className="mt-4 space-y-3">
          <p className="text-xs text-muted-foreground">所有基础档案的编码规则，新建时未填写编码将按此规则自动生成</p>
          <Card className="border-border shadow-none">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs font-medium text-muted-foreground pl-5">档案类型</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">前缀</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">含年份</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">序号长度</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground pr-5">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Object.keys(CODE_RULE_LABELS).map((archiveType) => {
                    const rule = codeRules[archiveType] || { prefix: "", useYear: false, seqLength: 4 }
                    return (
                      <TableRow key={archiveType} className="border-border hover:bg-muted/40">
                        <TableCell className="pl-5 text-xs font-medium">{CODE_RULE_LABELS[archiveType]}</TableCell>
                        <TableCell className="text-xs font-mono">{rule.prefix || "—"}</TableCell>
                        <TableCell className="text-xs">{rule.useYear ? "是" : "否"}</TableCell>
                        <TableCell className="text-xs">{rule.seqLength}</TableCell>
                        <TableCell className="pr-5">
                          <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => openCodeRuleForm(archiveType)}>编辑</Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 属地配置 */}
        <TabsContent value="regions" className="mt-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">配置各属地基本信息与启用状态</p>
            <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => openRegionForm(null)}>
              <Plus className="w-3.5 h-3.5" /> 添加属地
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {regions.map((region) => (
              <Card key={region._id} className={`border-border shadow-none ${region.status === 0 ? "opacity-60" : ""}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                        <MapPin className="w-4.5 h-4.5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{region.name}</p>
                        <p className="text-xs text-muted-foreground">代码：{region.code || "—"}</p>
                      </div>
                    </div>
                    <Switch
                      checked={region.status === 1}
                      className="scale-75 origin-right"
                      onCheckedChange={(v) => handleRegionToggle(region._id, v)}
                    />
                  </div>
                  <Button variant="outline" size="sm" className="w-full h-7 text-xs mt-3 gap-1" onClick={() => openRegionForm(region)}>
                    <Edit2 className="w-3 h-3" /> 编辑配置
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* 支付账号 */}
        <TabsContent value="payment" className="mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 微信支付 */}
            <Card className="border-border shadow-none">
              <CardHeader className="px-5 pt-4 pb-3 border-b border-border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded bg-green-100 flex items-center justify-center">
                      <CreditCard className="w-4 h-4 text-green-600" />
                    </div>
                    <CardTitle className="text-sm font-semibold">微信支付</CardTitle>
                    <Badge className="bg-green-100 text-green-700 border-green-200 text-[10px] px-1.5 h-4">已就绪</Badge>
                  </div>
                  <Switch checked={wechatPayEnabled} onCheckedChange={(v) => { setWechatPayEnabled(v); setConfig("wechat_pay_enabled", v ? 1 : 0); }} />
                </div>
              </CardHeader>
              <CardContent className="px-5 py-4 space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">商户号 (mch_id)</Label>
                  <Input defaultValue="1234567890" className="h-8 text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">AppID</Label>
                  <Input defaultValue="wxaabf5e0fece8c636" className="h-8 text-xs font-mono" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">API v3 密钥</Label>
                  <Input type="password" defaultValue="**********************" className="h-8 text-xs" />
                </div>
                <Button size="sm" className="w-full h-8 text-xs">保存配置</Button>
              </CardContent>
            </Card>

            {/* 支付宝 */}
            <Card className="border-border shadow-none">
              <CardHeader className="px-5 pt-4 pb-3 border-b border-border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded bg-blue-50 flex items-center justify-center">
                      <CreditCard className="w-4 h-4 text-blue-500" />
                    </div>
                    <CardTitle className="text-sm font-semibold">支付宝</CardTitle>
                    <Badge className="bg-gray-100 text-gray-600 border-gray-300 text-[10px] px-1.5 h-4">待配置</Badge>
                  </div>
                  <Switch checked={alipayEnabled} onCheckedChange={(v) => { setAlipayEnabled(v); setConfig("alipay_enabled", v ? 1 : 0); }} />
                </div>
              </CardHeader>
              <CardContent className="px-5 py-4 space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">应用 APPID</Label>
                  <Input placeholder="请输入支付宝应用APPID" className="h-8 text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">商户 PID</Label>
                  <Input placeholder="请输入支付宝商户PID" className="h-8 text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">私钥</Label>
                  <Input type="password" placeholder="请输入应用私钥" className="h-8 text-xs" />
                </div>
                <Button variant="outline" size="sm" className="w-full h-8 text-xs">保存配置</Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 系统配置 */}
        <TabsContent value="system" className="mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-border shadow-none">
              <CardHeader className="px-5 pt-4 pb-3">
                <CardTitle className="text-sm font-semibold">基础配置</CardTitle>
              </CardHeader>
              <CardContent className="px-5 pb-5 space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">系统名称</Label>
                  <Input defaultValue="益康职业培训管理系统" className="h-8 text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">云环境 ID</Label>
                  <Input defaultValue="cloud1-9glxfxp44fad9c36" className="h-8 text-xs font-mono" readOnly />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">管理端域名</Label>
                  <Input defaultValue="admin.yourdomain.com" className="h-8 text-xs" />
                </div>
                <Button size="sm" className="h-8 text-xs">保存</Button>
              </CardContent>
            </Card>

            <Card className="border-border shadow-none">
              <CardHeader className="px-5 pt-4 pb-3">
                <CardTitle className="text-sm font-semibold">功能开关</CardTitle>
              </CardHeader>
              <CardContent className="px-5 pb-5 space-y-4">
                {[
                  { label: "短信通知", desc: "审核结果、考试提醒短信", checked: smsEnabled, onChange: (v: boolean) => { setSmsEnabled(v); setConfig("sms_enabled", v ? 1 : 0); } },
                  { label: "发票申请", desc: "允许学员申请电子发票", checked: true, onChange: () => {} },
                  { label: "在线支付", desc: "微信支付 / 支付宝", checked: true, onChange: () => {} },
                  { label: "学员端注册", desc: "开放新学员注册", checked: true, onChange: () => {} },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-foreground">{item.label}</p>
                      <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                    </div>
                    <Switch checked={item.checked} onCheckedChange={item.onChange} />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={accountOpen} onOpenChange={setAccountOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm">{editAccount ? "编辑账号" : "添加账号"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label className="text-xs">姓名</Label>
              <Input value={accountForm.name} onChange={(e) => setAccountForm((p) => ({ ...p, name: e.target.value }))} className="h-8 text-xs" placeholder="必填" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">邮箱/账号</Label>
              <Input value={accountForm.email} onChange={(e) => setAccountForm((p) => ({ ...p, email: e.target.value }))} className="h-8 text-xs" placeholder="选填" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">属地</Label>
              <Input value={accountForm.region} onChange={(e) => setAccountForm((p) => ({ ...p, region: e.target.value }))} className="h-8 text-xs" placeholder="选填" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">角色</Label>
              <Input value={accountForm.role} onChange={(e) => setAccountForm((p) => ({ ...p, role: e.target.value }))} className="h-8 text-xs" placeholder="管理员" />
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => setAccountOpen(false)}>取消</Button>
              <Button size="sm" className="flex-1 text-xs" disabled={loading || !accountForm.name.trim()} onClick={saveAccount}>{loading ? "保存中…" : "保存"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={codeRuleOpen} onOpenChange={setCodeRuleOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm">编码规则 - {editingCodeRuleType ? CODE_RULE_LABELS[editingCodeRuleType] : ""}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label className="text-xs">前缀</Label>
              <Input value={codeRuleForm.prefix} onChange={(e) => setCodeRuleForm((p) => ({ ...p, prefix: e.target.value }))} className="h-8 text-xs font-mono" placeholder="如 XY" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">序号长度</Label>
              <Input type="number" min={1} max={10} value={codeRuleForm.seqLength} onChange={(e) => setCodeRuleForm((p) => ({ ...p, seqLength: Math.max(1, Math.min(10, Number(e.target.value) || 4)) }))} className="h-8 text-xs" />
            </div>
            <div className="flex items-center justify-between">
              <Label className="text-xs">编码中含年份</Label>
              <Switch checked={codeRuleForm.useYear} onCheckedChange={(v) => setCodeRuleForm((p) => ({ ...p, useYear: v }))} />
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => setCodeRuleOpen(false)}>取消</Button>
              <Button size="sm" className="flex-1 text-xs" disabled={loading} onClick={saveCodeRuleSubmit}>{loading ? "保存中…" : "保存"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={regionOpen} onOpenChange={setRegionOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm">{editRegion ? "编辑属地" : "添加属地"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label className="text-xs">名称</Label>
              <Input value={regionForm.name} onChange={(e) => setRegionForm((p) => ({ ...p, name: e.target.value }))} className="h-8 text-xs" placeholder="如 广州" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">代码</Label>
              <Input value={regionForm.code} onChange={(e) => setRegionForm((p) => ({ ...p, code: e.target.value }))} className="h-8 text-xs" placeholder="如 GZ" />
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => setRegionOpen(false)}>取消</Button>
              <Button size="sm" className="flex-1 text-xs" disabled={loading || !regionForm.name.trim()} onClick={saveRegionSubmit}>{loading ? "保存中…" : "保存"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
