import { useState, useEffect } from "react"
import { Routes, Route, useLocation, useNavigate } from "react-router-dom"
import { DashboardSidebar } from "./dashboard-sidebar"
import { DashboardPage } from "@/pages/dashboard"
import { UserManagementPage } from "@/pages/user/user-management"
import { UserProfilePage } from "@/pages/user/user-profile"
import { PostsApprovalPage } from "@/pages/approvals/posts"
import { CampaignsApprovalPage } from "@/pages/approvals/campaigns"
import { JobsApprovalPage } from "@/pages/approvals/jobs"
import { AdminManagementPage } from "@/pages/settings/admin-management"
import { LevelsPage } from "@/pages/level/levels"
import { EventsPage } from "@/pages/contentManagement/events"
import { PromotionsPage } from "@/pages/contentManagement/promotions"
import { ResourcesPage } from "@/pages/contentManagement/resources"
import { CampaignsPage } from "@/pages/contentManagement/campaigns"
import { NotificationsPage } from "@/pages/contentManagement/notifications"
import { SurveysPage } from "@/pages/contentManagement/surveys"
import { VotingPage } from "@/pages/contentManagement/voting"
import { FinancialProgrammesPage } from "@/pages/financial-programmes"
import { FeedManagementPage } from "@/pages/feedManagement"
import { FeedbackPage } from "@/pages/feedback"
import { RoleManagementPage } from "@/pages/settings/role-management"
import { ApplicationSettingsPage } from "@/pages/settings/app-settings"
import { JobProvidersPage } from "@/pages/job-providers"
// import { AssociationsPage } from "@/pages/associations" // Associations module is hidden for now
import { CommunitiesPage } from "@/pages/communities"
import { HomePromoPage } from "@/pages/home-promo"
import { GreenKeralaPage } from "@/pages/green-kerala"

type Page = "dashboard" | "user-management" | "user-profile" | "job-providers" | "associations" | "communities" | "home-promo" | "green-kerala" | "green-kerala-overview" | "green-kerala-drives" | "green-kerala-spot-reports" | "green-kerala-kit" | "content-management" | "events" | "promotions" | "resources" | "campaigns" | "notifications" | "surveys" | "voting" | "financial-programmes" | "feed-management" | "feedback" | "levels" | "approvals" | "approval-posts" | "approval-campaigns" | "approval-jobs" | "settings" | "role-management" | "admin-management" | "app-settings"

export function AppLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const [currentPage, setCurrentPage] = useState<Page>("dashboard")

  // Update currentPage based on URL
  useEffect(() => {
    const path = location.pathname
    if (path.startsWith('/events')) {
      setCurrentPage('events')
    } else if (path.startsWith('/user-management')) {
      setCurrentPage('user-management')
    } else if (path.startsWith('/user-profile')) {
      setCurrentPage('user-profile')
    } else if (path.startsWith('/job-providers')) {
      setCurrentPage('job-providers')
    } else if (path.startsWith('/promotions')) {
      setCurrentPage('promotions')
    } else if (path.startsWith('/resources')) {
      setCurrentPage('resources')
    } else if (path.startsWith('/campaigns')) {
      setCurrentPage('campaigns')
    } else if (path.startsWith('/notifications')) {
      setCurrentPage('notifications')
    } else if (path.startsWith('/surveys')) {
      setCurrentPage('surveys')
    } else if (path.startsWith('/voting')) {
      setCurrentPage('voting')
    } else if (path.startsWith('/financial-programmes')) {
      setCurrentPage('financial-programmes')
    // } else if (path.startsWith('/associations')) { // Associations module is hidden for now
    //   setCurrentPage('associations')
    } else if (path.startsWith('/communities')) {
      setCurrentPage('communities')
    } else if (path.startsWith('/home-promo')) {
      setCurrentPage('home-promo')
    } else if (path.startsWith('/green-kerala/drives') || path.startsWith('/green-kerala/requests')) {
      setCurrentPage('green-kerala-drives')
    } else if (path.startsWith('/green-kerala/spot-reports')) {
      setCurrentPage('green-kerala-spot-reports')
    } else if (path.startsWith('/green-kerala/kit')) {
      setCurrentPage('green-kerala-kit')
    } else if (path.startsWith('/green-kerala')) {
      setCurrentPage('green-kerala-overview')
    } else if (path.startsWith('/feed-management')) {
      setCurrentPage('feed-management')
    } else if (path.startsWith('/feedback')) {
      setCurrentPage('feedback')
    } else if (path.startsWith('/levels')) {
      setCurrentPage('levels')
    } else if (path.startsWith('/approval-posts')) {
      setCurrentPage('approval-posts')
    } else if (path.startsWith('/approval-campaigns')) {
      setCurrentPage('approval-campaigns')
    } else if (path.startsWith('/approval-jobs')) {
      setCurrentPage('approval-jobs')
    } else if (path.startsWith('/admin-management')) {
      setCurrentPage('admin-management')
    } else if (path.startsWith('/role-management')) {
      setCurrentPage('role-management')
    } else if (path.startsWith('/app-settings')) {
      setCurrentPage('app-settings')
    }
  }, [location.pathname])

  const handlePageChange = (page: Page) => {
    setCurrentPage(page)
    // Navigate to the corresponding route
    switch (page) {
      case "dashboard":
        navigate("/dashboard")
        break
      case "user-management":
        navigate("/user-management")
        break
      case "user-profile":
        navigate("/user-profile")
        break
      case "job-providers":
        navigate("/job-providers")
        break
      case "events":
        navigate("/events")
        break
      case "promotions":
        navigate("/promotions")
        break
      case "resources":
        navigate("/resources")
        break
      case "campaigns":
        navigate("/campaigns")
        break
      case "notifications":
        navigate("/notifications")
        break
      case "surveys":
        navigate("/surveys")
        break
      case "voting":
        navigate("/voting")
        break
      case "financial-programmes":
        navigate("/financial-programmes")
        break
      // case "associations": // Associations module is hidden for now
      //   navigate("/associations")
      //   break
      case "communities":
        navigate("/communities")
        break
      case "home-promo":
        navigate("/home-promo")
        break
      case "green-kerala":
      case "green-kerala-overview":
        navigate("/green-kerala/overview")
        break
      case "green-kerala-drives":
        navigate("/green-kerala/drives")
        break
      case "green-kerala-spot-reports":
        navigate("/green-kerala/spot-reports")
        break
      case "green-kerala-kit":
        navigate("/green-kerala/kit")
        break
      case "feed-management":
        navigate("/feed-management")
        break
      case "feedback":
        navigate("/feedback")
        break
      case "levels":
        navigate("/levels")
        break
      case "approval-posts":
        navigate("/approval-posts")
        break
      case "approval-campaigns":
        navigate("/approval-campaigns")
        break
      case "approval-jobs":
        navigate("/approval-jobs")
        break
      case "admin-management":
        navigate("/admin-management")
        break
      case "role-management":
        navigate("/role-management")
        break
      case "app-settings":
        navigate("/app-settings")
        break
      default:
        navigate("/dashboard")
    }
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Fixed Sidebar */}
      <div className="fixed left-0 top-0 h-full z-30">
        <DashboardSidebar currentPage={currentPage} onPageChange={handlePageChange} />
      </div>

      {/* Main Content Area with left margin to account for fixed sidebar */}
      <div className="flex-1 ml-80 flex flex-col">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/user-management" element={<UserManagementPage />} />
          <Route path="/user-profile" element={<UserProfilePage />} />
          <Route path="/job-providers" element={<JobProvidersPage />} />
          <Route path="/events/*" element={<EventsPage />} />
          <Route path="/financial-programmes" element={<FinancialProgrammesPage />} />
          {/* Associations module is hidden for now
          <Route path="/associations" element={<AssociationsPage />} />
          */}
          <Route path="/communities/*" element={<CommunitiesPage />} />
          <Route path="/home-promo" element={<HomePromoPage />} />
          <Route path="/green-kerala/*" element={<GreenKeralaPage />} />
          <Route path="/feed-management" element={<FeedManagementPage />} />
          <Route path="/feedback" element={<FeedbackPage />} />
          <Route path="/promotions" element={<PromotionsPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/campaigns" element={<CampaignsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/surveys/*" element={<SurveysPage />} />
          <Route path="/voting/*" element={<VotingPage />} />
          <Route path="/levels" element={<LevelsPage />} />
          <Route path="/approval-posts" element={<PostsApprovalPage />} />
          <Route path="/approval-campaigns" element={<CampaignsApprovalPage />} />
          <Route path="/approval-jobs" element={<JobsApprovalPage />} />
          <Route path="/admin-management" element={<AdminManagementPage />} />
          <Route path="/role-management" element={<RoleManagementPage />} />
          <Route path="/app-settings" element={<ApplicationSettingsPage />} />
        </Routes>
      </div>
    </div>
  )
}

