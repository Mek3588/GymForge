import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Members from "@/pages/members";
import Memberships from "@/pages/memberships";
import Checkin from "@/pages/checkin";
import Payments from "@/pages/payments";
import SmsMarketing from "@/pages/sms-marketing";
import Notifications from "@/pages/notifications";
import Reports from "@/pages/reports-new";
import Settings from "@/pages/settings";
import Sidebar from "@/components/sidebar";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Switch>
        <Route path="/login" component={LoginPage} />
        <Route>
          <LoginPage />
        </Route>
      </Switch>
    );
  }

  return (
    <div className="flex h-screen bg-background-light">
      <Sidebar />
      <main className="flex-1 ml-64 overflow-auto">
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/members" component={Members} />
          <Route path="/memberships" component={Memberships} />
          <Route path="/checkin" component={Checkin} />
          <Route path="/payments" component={Payments} />
          <Route path="/sms-marketing" component={SmsMarketing} />
          <Route path="/notifications" component={Notifications} />
          <Route path="/reports" component={Reports} />
          <Route path="/settings" component={Settings} />
          <Route component={NotFound} />
        </Switch>
      </main>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
