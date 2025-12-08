import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/Dashboard";
import Transactions from "@/pages/Transactions";
import Logs from "@/pages/Logs";
import Configuration from "@/pages/Configuration";
import FieldMapping from "@/pages/FieldMapping";
import GivebutterTest from "@/pages/GivebutterTest";
import EtapestryTest from "@/pages/EtapestryTest";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/transactions" component={Transactions} />
      <Route path="/logs" component={Logs} />
      <Route path="/config" component={Configuration} />
      <Route path="/mapping" component={FieldMapping} />
      <Route path="/test/givebutter" component={GivebutterTest} />
      <Route path="/test/etapestry" component={EtapestryTest} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
