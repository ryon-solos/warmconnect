import { Component, type ErrorInfo, type ReactNode } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { ScrollToTop, PublicLayout } from "./components/layout";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import { RequireAuth, RequireOrganizer } from "./components/layout/RequireAuth";
import {
  HomePage,
  RequestHelpPage,
  TrackRequestPage,
  CampaignsPage,
  CampaignDetailPage,
  DonatePage,
  PaymentPage,
  AdSupportPage,
  VolunteerPage,
  TransparencyPage,
  LoginPage,
  RegisterPage,
  NotFoundPage,
  CompanionPage,
} from "./pages";
import {
  DashboardOverviewPage,
  DashboardRequestsPage,
  DashboardDonationsPage,
  DashboardVolunteerPage,
  DashboardCampaignsPage,
  DashboardSettingsPage,
} from "./pages/dashboard";
import {
  OrganizerOverviewPage,
  OrganizerRequestsPage,
  OrganizerDonationsPage,
  OrganizerCampaignsPage,
  OrganizerVolunteersPage,
  OrganizerDistributionsPage,
  OrganizerTransparencyPage,
  OrganizerAutomationPage,
} from "./pages/organizer";

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("WarmConnect render error", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
          <div className="max-w-md rounded-2xl border border-sand bg-white p-8 text-center shadow-soft">
            <p className="text-3xl font-semibold text-ink">Something went cold.</p>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              The page hit an unexpected error. Your demo data is still stored safely in this
              browser.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-pine-700 px-5 text-sm font-semibold text-white"
            >
              Reload WarmConnect
            </button>
            <Link to="/" className="mt-3 block text-[13px] font-semibold text-pine-700">
              Return home
            </Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="request-help" element={<RequestHelpPage />} />
          <Route path="track" element={<TrackRequestPage />} />
          <Route path="track/:requestId" element={<TrackRequestPage />} />
          <Route path="campaigns" element={<CampaignsPage />} />
          <Route path="campaigns/:campaignId" element={<CampaignDetailPage />} />
          <Route path="donate" element={<DonatePage />} />
          <Route path="payment" element={<PaymentPage />} />
          <Route path="ad-support" element={<AdSupportPage />} />
          <Route path="volunteer" element={<VolunteerPage />} />
          <Route path="transparency" element={<TransparencyPage />} />
        </Route>

        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="companion" element={<CompanionPage />} />

        <Route
          path="dashboard"
          element={
            <RequireAuth>
              <DashboardLayout variant="user" />
            </RequireAuth>
          }
        >
          <Route index element={<DashboardOverviewPage />} />
          <Route path="requests" element={<DashboardRequestsPage />} />
          <Route path="donations" element={<DashboardDonationsPage />} />
          <Route path="volunteer" element={<DashboardVolunteerPage />} />
          <Route path="campaigns" element={<DashboardCampaignsPage />} />
          <Route path="settings" element={<DashboardSettingsPage />} />
        </Route>

        <Route
          path="organizer"
          element={
            <RequireOrganizer>
              <DashboardLayout variant="organizer" />
            </RequireOrganizer>
          }
        >
          <Route index element={<OrganizerOverviewPage />} />
          <Route path="requests" element={<OrganizerRequestsPage />} />
          <Route path="donations" element={<OrganizerDonationsPage />} />
          <Route path="campaigns" element={<OrganizerCampaignsPage />} />
          <Route path="volunteers" element={<OrganizerVolunteersPage />} />
          <Route path="distributions" element={<OrganizerDistributionsPage />} />
          <Route path="automation" element={<OrganizerAutomationPage />} />
          <Route path="transparency" element={<OrganizerTransparencyPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </ErrorBoundary>
  );
}
