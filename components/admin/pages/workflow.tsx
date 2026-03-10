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
import { Plus, Edit2, GitBranch, Activity } from "lucide-react"
import {
  getWorkflowTemplates,
  getWorkflowTemplateDetail,
  saveWorkflowTemplate,
  toggleWorkflowTemplate,
  getWorkflowInstances,
  getWorkflowStats,
} from "@/lib/api"

type RecordWithId = Record<string, unknown> & { _id: string }

const instanceStatusMap: Record<number, string> = {
  0: "进行中",
  1: "已完成",
  2: "已拒绝",
}

export function WorkflowPage() {
  const [tab, setTab] = useState("templates")
  const [templates, setTemplates] = useState<RecordWithId[]>([])
  const [templatesLoading, setTemplatesLoading] = useState(false)
  const [stats, setStats] = useState<{ running: number; completedToday: number; rejectedToday: number; total: number } | null>(null)
  const [instances, setInstances] = useState<RecordWithId[]>([])
  const [instancesTotal, setInstancesTotal] = useState(0)
  const [instancesPage, setInstancesPage] = useState(1)
  const [instancesLoading, setInstancesLoading] = useState(false)
  const [templateOpen, setTemplateOpen] = useState(false)
  const [editTemplate, setEditTemplate] = useState<RecordWithId | null>(null)
  const [templateForm, setTemplateForm] = useState({
    name: "",
    jobIds: [] as string[],
    gradeIds: [] as string[],
    checkTypes: "",
    nodes: [] as Array<{ nodeId: string; name: string; order: number }>,
    status: 1,
  })
  const [saveLoading, setSaveLoading] = useState(false)

  const loadTemplates = useCallback(() => {
    setTemplatesLoading(true)
    getWorkflowTemplates({}).then((res) => {
      setTemplatesLoading(false)
      if (res.code === 200 && Array.isArray(res.data)) setTemplates(res.data as RecordWithId[])
    })
  }, [])

  useEffect(() => {
    if (tab === "templates") loadTemplates()
  }, [tab, loadTemplates])

  useEffect(() => {
    if (tab === "monitor") {
      getWorkflowStats().then((res) => {
        if (res.code === 200 && res.data) setStats(res.data as { running: number; completedToday: number; rejectedToday: number; total: number })
      })
    }
  }, [tab])

  useEffect(() => {
    if (tab !== "monitor") return
    setInstancesLoading(true)
    getWorkflowInstances({ page: instancesPage, pageSize: 20 }).then((res) => {
      setInstancesLoading(false)
      if (res.code === 200 && res.data) {
        setInstances((res.data.list || []) as RecordWithId[])
        setInstancesTotal(res.data.total ?? 0)
      }
    })
  }, [tab, instancesPage])

  const openEdit = (row?: RecordWithId) => {
    if (row) {
      setEditTemplate(row)
      setTemplateForm({
        name: String(row.name ?? ""),
        jobIds: Array.isArray(row.jobIds) ? (row.jobIds as string[]) : [],
        gradeIds: Array.isArray(row.gradeIds) ? (row.gradeIds as string[]) : [],
        checkTypes: String(row.checkTypes ?? ""),
        nodes: Array.isArray(row.nodes)
          ? (row.nodes as Array<{ nodeId?: string; name?: string; order?: number }>).map((n, i) => ({
              nodeId: String(n.nodeId ?? n.name ?? `node_${i}`),
              name: String(n.name ?? n.nodeId ?? ""),
              order: Number(n.order) ?? i,
            }))
          : [],
        status: Number(row.status) ?? 1,
      })
    } else {
      setEditTemplate(null)
      setTemplateForm({
        name: "",
        jobIds: [],
        gradeIds: [],
        checkTypes: "",
        nodes: [{ nodeId: "start", name: "开始", order: 0 }],
        status: 1,
      })
    }
    setTemplateOpen(true)
  }

  const saveTemplate = async () => {
    if (!templateForm.name.trim()) return
    setSaveLoading(true)
    const res = await saveWorkflowTemplate({
      _id: editTemplate?._id,
      name: templateForm.name.trim(),
      jobIds: templateForm.jobIds,
      gradeIds: templateForm.gradeIds,
      checkTypes: templateForm.checkTypes.trim(),
      nodes: templateForm.nodes.map((n, i) => ({ nodeId: n.nodeId, name: n.name, order: i })),
      status: templateForm.status,
    })
    setSaveLoading(false)
    if (res.code === 200) {
      setTemplateOpen(false)
      loadTemplates()
    }
  }

  const toggleTemplateStatus = async (row: RecordWithId) => {
    const next = Number(row.status) === 1 ? 0 : 1
    const res = await toggleWorkflowTemplate(row._id, next === 1)
    if (res.code === 200) loadTemplates()
  }

  const addNode = () => {
    const order = templateForm.nodes.length
    setTemplateForm((prev) => ({
      ...prev,
      nodes: [...prev.nodes, { nodeId: `node_${order}`, name: `节点${order + 1}`, order }],
    }))
  }

  const removeNode = (index: number) => {
    if (templateForm.nodes.length <= 1) return
    setTemplateForm((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((_, i) => i !== index).map((n, i) => ({ ...n, order: i })),
    }))
  }

  const updateNode = (index: number, field: "nodeId" | "name", value: string) => {
    setTemplateForm((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n, i) => (i === index ? { ...n, [field]: value } : n)),
    }))
  }

  return (
    <div className="p-6 space-y-4">
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-9">
          <TabsTrigger value="templates" className="text-xs h-8 gap-1">
            <GitBranch className="w-3.5 h-3.5" /> 流程模板
          </TabsTrigger>
          <TabsTrigger value="monitor" className="text-xs h-8 gap-1">
            <Activity className="w-3.5 h-3.5" /> 流程监控
          </TabsTrigger>
        </TabsList>

        <TabsContent value="templates" className="mt-4 space-y-3">
          <div className="flex justify-end">
            <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => openEdit()}>
              <Plus className="w-3.5 h-3.5" /> 新增模板
            </Button>
          </div>
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">流程模板列表</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {templatesLoading ? (
                <p className="text-xs text-muted-foreground p-4">加载中…</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent border-border">
                      <TableHead className="text-xs">模板名称</TableHead>
                      <TableHead className="text-xs">适用工种/等级</TableHead>
                      <TableHead className="text-xs">鉴定类型</TableHead>
                      <TableHead className="text-xs">节点数</TableHead>
                      <TableHead className="text-xs">状态</TableHead>
                      <TableHead className="text-xs w-24">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {templates.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-xs text-muted-foreground py-8">暂无流程模板</TableCell>
                      </TableRow>
                    ) : (
                      templates.map((t) => (
                        <TableRow key={t._id} className="border-border">
                          <TableCell className="text-xs font-medium">{String(t.name ?? "—")}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {(Array.isArray(t.jobIds) ? t.jobIds : []).length} 工种 / {(Array.isArray(t.gradeIds) ? t.gradeIds : []).length} 等级
                          </TableCell>
                          <TableCell className="text-xs">{String(t.checkTypes || "全部")}</TableCell>
                          <TableCell className="text-xs">{(Array.isArray(t.nodes) ? t.nodes : []).length}</TableCell>
                          <TableCell>
                            <Switch
                              checked={Number(t.status) === 1}
                              onCheckedChange={() => toggleTemplateStatus(t)}
                            />
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => openEdit(t)}>编辑</Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="monitor" className="mt-4 space-y-4">
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Card className="border-border shadow-none">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">进行中</p>
                  <p className="text-xl font-semibold text-foreground">{stats.running}</p>
                </CardContent>
              </Card>
              <Card className="border-border shadow-none">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">今日完成</p>
                  <p className="text-xl font-semibold text-green-600">{stats.completedToday}</p>
                </CardContent>
              </Card>
              <Card className="border-border shadow-none">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">今日拒绝</p>
                  <p className="text-xl font-semibold text-amber-600">{stats.rejectedToday}</p>
                </CardContent>
              </Card>
              <Card className="border-border shadow-none">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">总实例数</p>
                  <p className="text-xl font-semibold text-foreground">{stats.total}</p>
                </CardContent>
              </Card>
            </div>
          )}
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">流程实例</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {instancesLoading ? (
                <p className="text-xs text-muted-foreground p-4">加载中…</p>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent border-border">
                        <TableHead className="text-xs">报名单 ID</TableHead>
                        <TableHead className="text-xs">模板</TableHead>
                        <TableHead className="text-xs">当前节点</TableHead>
                        <TableHead className="text-xs">状态</TableHead>
                        <TableHead className="text-xs">更新时间</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {instances.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-xs text-muted-foreground py-8">暂无流程实例</TableCell>
                        </TableRow>
                      ) : (
                        instances.map((i) => (
                          <TableRow key={i._id} className="border-border">
                            <TableCell className="text-xs font-mono">{String(i.applyId ?? "").slice(-12)}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{String(i.templateId ?? "").slice(-8)}</TableCell>
                            <TableCell className="text-xs">{String(i.currentNode ?? "—")}</TableCell>
                            <TableCell className="text-xs">{instanceStatusMap[Number(i.status)] ?? String(i.status)}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {i.updateTime != null
                                ? typeof (i.updateTime as { toMillis?: () => number }).toMillis === "function"
                                  ? new Date((i.updateTime as { toMillis: () => number }).toMillis()).toLocaleString("zh-CN")
                                  : new Date(Number(i.updateTime)).toLocaleString("zh-CN")
                                : "—"}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                  {instancesTotal > 20 && (
                    <div className="flex justify-between items-center px-4 py-2 border-t border-border">
                      <p className="text-xs text-muted-foreground">共 {instancesTotal} 条</p>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="h-7 text-xs" disabled={instancesPage <= 1} onClick={() => setInstancesPage((p) => p - 1)}>上一页</Button>
                        <Button variant="outline" size="sm" className="h-7 text-xs" disabled={instancesPage * 20 >= instancesTotal} onClick={() => setInstancesPage((p) => p + 1)}>下一页</Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={templateOpen} onOpenChange={setTemplateOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-sm">{editTemplate ? "编辑流程模板" : "新增流程模板"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label className="text-xs">模板名称</Label>
              <Input
                className="mt-1 h-8 text-xs"
                value={templateForm.name}
                onChange={(e) => setTemplateForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="如：电工三级报名审核流程"
              />
            </div>
            <div>
              <Label className="text-xs">鉴定类型（可选，逗号分隔）</Label>
              <Input
                className="mt-1 h-8 text-xs"
                value={templateForm.checkTypes}
                onChange={(e) => setTemplateForm((prev) => ({ ...prev, checkTypes: e.target.value }))}
                placeholder="初考,补考"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <Label className="text-xs">节点配置</Label>
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={addNode}>添加节点</Button>
              </div>
              <div className="mt-2 space-y-2 max-h-48 overflow-y-auto border rounded-md p-2">
                {templateForm.nodes.map((n, idx) => (
                  <div key={idx} className="flex gap-2 items-center text-xs">
                    <span className="text-muted-foreground w-6">{idx + 1}.</span>
                    <Input
                      className="h-7 flex-1"
                      value={n.nodeId}
                      onChange={(e) => updateNode(idx, "nodeId", e.target.value)}
                      placeholder="nodeId"
                    />
                    <Input
                      className="h-7 flex-1"
                      value={n.name}
                      onChange={(e) => updateNode(idx, "name", e.target.value)}
                      placeholder="节点名称"
                    />
                    <Button type="button" variant="ghost" size="sm" className="h-7 shrink-0" disabled={templateForm.nodes.length <= 1} onClick={() => removeNode(idx)}>删除</Button>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setTemplateOpen(false)}>取消</Button>
            <Button size="sm" disabled={saveLoading} onClick={saveTemplate}>保存</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
