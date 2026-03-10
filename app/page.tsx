"use client"

import { useState, useEffect, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { Sidebar, type AdminPage } from "@/components/admin/sidebar"
import { Topbar } from "@/components/admin/topbar"
import { DashboardPage } from "@/components/admin/pages/dashboard"
import { MasterPage } from "@/components/admin/pages/master"
import { PermissionPage } from "@/components/admin/pages/permission"
import { StudentsPage } from "@/components/admin/pages/students"
import { Student360Page } from "@/components/admin/pages/student360"
import { ApplyDetailPage } from "@/components/admin/pages/applyDetail"
import { ApplicationsPage } from "@/components/admin/pages/applications"
import { PaymentsPage } from "@/components/admin/pages/payments"
import { AuditPage } from "@/components/admin/pages/audit"
import { ExamPage } from "@/components/admin/pages/exam"
import { WorkflowPage } from "@/components/admin/pages/workflow"
import { StatisticsPage } from "@/components/admin/pages/statistics"
import { SettingsPage } from "@/components/admin/pages/settings"
import { EnterpriseCustomersPage } from "@/components/admin/pages/enterpriseCustomers"
import { SuppliersPage } from "@/components/admin/pages/suppliers"
import { EnterpriseCustomer360Page } from "@/components/admin/pages/enterpriseCustomer360"
import { Supplier360Page } from "@/components/admin/pages/supplier360"
import { LearnCoursesPage } from "@/components/admin/pages/learnCourses"
import { LearnQuestionsPage } from "@/components/admin/pages/learnQuestions"
import { LearnPapersPage } from "@/components/admin/pages/learnPapers"
import { LearnStatsPage } from "@/components/admin/pages/learnStats"
import { LearnOrdersPage } from "@/components/admin/pages/learnOrders"

const pageComponents: Record<AdminPage, React.ReactNode> = {
  dashboard: <DashboardPage />,
  master: <MasterPage />,
  permission: <PermissionPage />,
  students: <StudentsPage />,
  enterpriseCustomers: <EnterpriseCustomersPage />,
  suppliers: <SuppliersPage />,
  applications: <ApplicationsPage />,
  payments: <PaymentsPage />,
  audit: <AuditPage />,
  exam: <ExamPage />,
  workflow: <WorkflowPage />,
  statistics: <StatisticsPage />,
  settings: <SettingsPage />,
  learnCourses: <LearnCoursesPage />,
  learnQuestions: <LearnQuestionsPage />,
  learnPapers: <LearnPapersPage />,
  learnStats: <LearnStatsPage />,
  learnOrders: <LearnOrdersPage />,
}

const ADMIN_PAGES: AdminPage[] = ["dashboard", "master", "students", "enterpriseCustomers", "suppliers", "permission", "applications", "payments", "audit", "exam", "workflow", "statistics", "learnCourses", "learnQuestions", "learnPapers", "learnStats", "learnOrders", "settings"]

function AdminLayoutInner() {
  const [activePage, setActivePage] = useState<AdminPage>("dashboard")
  const searchParams = useSearchParams()
  const router = useRouter()
  const view = searchParams.get("view")
  const viewId = searchParams.get("id") ?? ""
  const editStudentId = searchParams.get("editId") ?? ""
  const editEnterpriseId = searchParams.get("editEnterpriseId") ?? ""
  const editSupplierId = searchParams.get("editSupplierId") ?? ""
  const view360 = view === "student360"
  const viewApplyDetail = view === "applyDetail"
  const viewEnterprise360 = view === "enterpriseCustomer360"
  const viewSupplier360 = view === "supplier360"
  const showStudentsPage = activePage === "students" || !!editStudentId
  const showEnterprisePage = activePage === "enterpriseCustomers" || !!editEnterpriseId
  const showSupplierPage = activePage === "suppliers" || !!editSupplierId

  useEffect(() => {
    const p = searchParams.get("activePage")
    if (p && ADMIN_PAGES.includes(p as AdminPage)) setActivePage(p as AdminPage)
    else if (searchParams.get("editEnterpriseId")) setActivePage("enterpriseCustomers")
    else if (searchParams.get("editSupplierId")) setActivePage("suppliers")
  }, [searchParams])

  const sidebarActive: AdminPage = view360 ? "students" : viewApplyDetail ? "applications" : viewEnterprise360 ? "enterpriseCustomers" : viewSupplier360 ? "suppliers" : editStudentId ? "students" : editEnterpriseId ? "enterpriseCustomers" : editSupplierId ? "suppliers" : activePage

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar activePage={sidebarActive} onNavigate={setActivePage} />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Topbar activePage={sidebarActive} />
        <main className="flex-1 overflow-y-auto">
          {view360 && viewId ? (
            <Student360Page studentId={viewId} ids={searchParams.get("ids") ?? ""} onBack={() => router.push("/")} />
          ) : viewApplyDetail && viewId ? (
            <ApplyDetailPage applyId={viewId} ids={searchParams.get("ids") ?? ""} onBack={() => router.push("/")} />
          ) : viewEnterprise360 && viewId ? (
            <EnterpriseCustomer360Page customerId={viewId} ids={searchParams.get("ids") ?? ""} onBack={() => router.push("/")} />
          ) : viewSupplier360 && viewId ? (
            <Supplier360Page supplierId={viewId} ids={searchParams.get("ids") ?? ""} onBack={() => router.push("/")} />
          ) : showStudentsPage ? (
            <StudentsPage editId={editStudentId || undefined} />
          ) : showEnterprisePage ? (
            <EnterpriseCustomersPage editId={editEnterpriseId || undefined} />
          ) : showSupplierPage ? (
            <SuppliersPage editId={editSupplierId || undefined} />
          ) : (
            pageComponents[activePage]
          )}
        </main>
      </div>
    </div>
  )
}

export default function AdminLayout() {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center">加载中...</div>}>
      <AdminLayoutInner />
    </Suspense>
  )
}
