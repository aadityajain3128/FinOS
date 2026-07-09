import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "next-themes";
import NotFound from "@/pages/not-found";
import { AuthProvider } from "@/lib/auth";

// Page imports
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import DashboardPage from "@/pages/dashboard";
import ChatPage from "@/pages/chat";
import TaxPage from "@/pages/tax";
import GstPage from "@/pages/gst";
import AccountingPage from "@/pages/accounting";
import AuditPage from "@/pages/audit";
import CompliancePage from "@/pages/compliance";
import DocumentsPage from "@/pages/documents";
import SettingsPage from "@/pages/settings";
import ReportsPage from "@/pages/reports";
import IntegrationsPage from "@/pages/integrations";

import { Layout } from "@/components/layout";
import { useAuth } from "@/lib/auth";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function ProtectedRoute({ component: Component }: { component: any }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div className="h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!isAuthenticated) {
    window.location.href = "/";
    return null;
  }

  return (
    <Layout>
      <Component />
    </Layout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/dashboard"><ProtectedRoute component={DashboardPage} /></Route>
      <Route path="/chat"><ProtectedRoute component={ChatPage} /></Route>
      <Route path="/tax"><ProtectedRoute component={TaxPage} /></Route>
      <Route path="/gst"><ProtectedRoute component={GstPage} /></Route>
      <Route path="/accounting"><ProtectedRoute component={AccountingPage} /></Route>
      <Route path="/audit"><ProtectedRoute component={AuditPage} /></Route>
      <Route path="/compliance"><ProtectedRoute component={CompliancePage} /></Route>
      <Route path="/documents"><ProtectedRoute component={DocumentsPage} /></Route>
      <Route path="/settings"><ProtectedRoute component={SettingsPage} /></Route>
      <Route path="/reports"><ProtectedRoute component={ReportsPage} /></Route>
      <Route path="/integrations"><ProtectedRoute component={IntegrationsPage} /></Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AuthProvider>
              <Router />
            </AuthProvider>
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
