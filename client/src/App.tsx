import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Layout from "@/components/Layout";
import NotFound from "@/pages/not-found";

// Page Imports
import Overview from "@/pages/Overview";
import Departments from "@/pages/Departments";
import DepartmentDashboard from "@/pages/DepartmentDashboard";
import DataEntry from "@/pages/DataEntry";
import KpiBuilder from "@/pages/KpiBuilder";
import PatientRepository from "@/pages/PatientRepository";

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Overview} />
        <Route path="/departments" component={Departments} />
        <Route path="/departments/:id" component={DepartmentDashboard} />
        <Route path="/entry" component={DataEntry} />
        <Route path="/builder" component={KpiBuilder} />
        <Route path="/patients" component={PatientRepository} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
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
