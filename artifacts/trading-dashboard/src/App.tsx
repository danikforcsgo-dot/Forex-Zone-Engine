import { Switch, Route, Router as WouterRouter, Link, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Dashboard } from "@/pages/Dashboard";
import { Pairs } from "@/pages/Pairs";
import { PairDetail } from "@/pages/PairDetail";
import { Zones } from "@/pages/Zones";
import { Signals } from "@/pages/Signals";
import { Journal } from "@/pages/Journal";
import { JournalNew } from "@/pages/JournalNew";
import { Alerts } from "@/pages/Alerts";
import { Settings } from "@/pages/Settings";
import { Activity, BarChart2, BookOpen, Settings as SettingsIcon, Bell, Target, Home } from "lucide-react";
import { useEffect } from "react";

const queryClient = new QueryClient();

function Sidebar() {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Dashboard", icon: Home },
    { href: "/pairs", label: "Pairs", icon: Activity },
    { href: "/zones", label: "Zones", icon: Target },
    { href: "/signals", label: "Signals", icon: BarChart2 },
    { href: "/journal", label: "Journal", icon: BookOpen },
    { href: "/alerts", label: "Alerts", icon: Bell },
    { href: "/settings", label: "Settings", icon: SettingsIcon },
  ];

  return (
    <div className="w-64 border-r border-border bg-card h-screen flex flex-col">
      <div className="p-4 border-b border-border">
        <h1 className="text-xl font-bold tracking-tight font-mono text-primary">Forex Zone Trader</h1>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive ? "bg-secondary text-primary" : "text-muted-foreground hover:bg-secondary hover:text-primary"
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground dark">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/pairs" component={Pairs} />
        <Route path="/pairs/:symbol" component={PairDetail} />
        <Route path="/zones" component={Zones} />
        <Route path="/signals" component={Signals} />
        <Route path="/journal" component={Journal} />
        <Route path="/journal/new" component={JournalNew} />
        <Route path="/alerts" component={Alerts} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
