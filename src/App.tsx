import { Component, type ErrorInfo, type ReactNode } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { ScrollToTop, PublicLayout, ScrollEffects } from "./components/layout";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import { RequireAuth, RequireRole } from "./components/layout/RequireAuth";
import {
  HomePage,
  CampaignsPage,
  CampaignDetailPage,
  DonatePage,
  PaymentPage,
  DirectFundPage,
  AdvertisePage,
  OrganizerApplyPage,
  TransparencyPage,
  LoginPage,
  RegisterPage,
  NotFoundPage,
  CompanionPage,
} from "./pages";
import {
  DashboardOverviewPage,
  DashboardDonationsPage,
  DashboardCampaignsPage,
  DashboardVolunteerPage,
  DashboardSettingsPage,
} from "./pages/dashboard";
import {
  OrganizerOverviewPage,
  OrganizerCampaignsPage,
  OrganizerCampaignDetailPage,
  OrganizerPoolPage,
  OrganizerDonationsPage,
  OrganizerVolunteerApplicationsPage,
  OrganizerTransparencyPage,
} from "./pages/organizer";
import {
  AdvertiserOverviewPage,
  AdvertiserPoolsPage,
  AdvertiserAdsPage,
  AdvertiserReportingPage,
  AdvertiserWalletPage,
} from "./pages/advertiser";
import {
  AdminOverviewPage,
  AdminOrganizerApplicationsPage,
  AdminAdReviewPage,
  AdminDirectFundPage,
} from "./pages/admin";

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
      <ScrollEffects />
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="campaigns" element={<CampaignsPage />} />
          <Route path="campaigns/:campaignId" element={<CampaignDetailPage />} />
          <Route path="donate" element={<DonatePage />} />
          <Route path="payment" element={<PaymentPage />} />
          <Route path="direct-fund" element={<DirectFundPage />} />
          <Route path="advertise" element={<AdvertisePage />} />
          <Route path="organizers/apply" element={<OrganizerApplyPage />} />
          <Route path="transparency" element={<TransparencyPage />} />
        </Route>

        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="companion" element={<CompanionPage />} />

        <Route
          path="dashboard"
          element={
            <RequireAuth>
              <RequireRole roles={["donor"]} workspaceLabel="Supporter dashboard">
                <DashboardLayout variant="donor" />
              </RequireRole>
            </RequireAuth>
          }
        >
          <Route index element={<DashboardOverviewPage />} />
          <Route path="donations" element={<DashboardDonationsPage />} />
          <Route path="campaigns" element={<DashboardCampaignsPage />} />
          <Route path="volunteer" element={<DashboardVolunteerPage />} />
          <Route path="settings" element={<DashboardSettingsPage />} />
        </Route>

        <Route
          path="organizer"
          element={
            <RequireAuth>
              <RequireRole roles={["organizer"]} workspaceLabel="Organizer workspace">
                <DashboardLayout variant="organizer" />
              </RequireRole>
            </RequireAuth>
          }
        >
          <Route index element={<OrganizerOverviewPage />} />
          <Route path="campaigns" element={<OrganizerCampaignsPage />} />
          <Route path="campaigns/:campaignId" element={<OrganizerCampaignDetailPage />} />
          <Route path="pool" element={<OrganizerPoolPage />} />
          <Route path="contributions" element={<OrganizerDonationsPage />} />
          <Route path="volunteer-applications" element={<OrganizerVolunteerApplicationsPage />} />
          <Route path="transparency" element={<OrganizerTransparencyPage />} />
        </Route>

        <Route
          path="advertiser"
          element={
            <RequireAuth>
              <RequireRole roles={["advertiser"]} workspaceLabel="Advertiser portal">
                <DashboardLayout variant="advertiser" />
              </RequireRole>
            </RequireAuth>
          }
        >
          <Route index element={<AdvertiserOverviewPage />} />
          <Route path="pools" element={<AdvertiserPoolsPage />} />
          <Route path="ads" element={<AdvertiserAdsPage />} />
          <Route path="reporting" element={<AdvertiserReportingPage />} />
          <Route path="wallet" element={<AdvertiserWalletPage />} />
        </Route>

        <Route
          path="admin"
          element={
            <RequireAuth>
              <RequireRole roles={["admin"]} workspaceLabel="WarmConnect team">
                <DashboardLayout variant="admin" />
              </RequireRole>
            </RequireAuth>
          }
        >
          <Route index element={<AdminOverviewPage />} />
          <Route path="organizer-applications" element={<AdminOrganizerApplicationsPage />} />
          <Route path="ad-review" element={<AdminAdReviewPage />} />
          <Route path="direct-fund" element={<AdminDirectFundPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </ErrorBoundary>
  );
}
