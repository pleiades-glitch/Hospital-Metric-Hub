import { useRoute } from "wouter";
import { useDepartmentStats } from "@/hooks/use-stats";
import { useState } from "react";
import { KpiChart } from "@/components/KpiCharts";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Calendar, Download, RefreshCw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function DepartmentDashboard() {
  const [match, params] = useRoute("/departments/:id");
  const deptId = parseInt(params?.id || "0");
  const [timeView, setTimeView] = useState<"quarterly" | "yearly">("quarterly");
  const currentYear = new Date().getFullYear();
  
  const { data, isLoading } = useDepartmentStats(deptId, currentYear);
  
  if (isLoading) return <DashboardSkeleton />;
  if (!data) return <div>Department not found</div>;

  // Transform data for charts logic would go here
  // We'll simulate some data for the visuals based on the structure
  
  const categories = data.categories || [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">{data.name}</h1>
          <p className="text-muted-foreground mt-1">
            Department Performance Dashboard • {currentYear}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Tabs value={timeView} onValueChange={(v) => setTimeView(v as any)}>
            <TabsList>
              <TabsTrigger value="quarterly">Quarterly</TabsTrigger>
              <TabsTrigger value="yearly">Yearly</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button variant="outline" size="icon">
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* KPI Visuals by Category */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {categories.map((cat: any) => (
          <div key={cat.id} className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                <span className="h-6 w-1 rounded-full bg-primary" />
                {cat.name}
              </h3>
            </div>
            
            {/* Visuals - In real app, we filter entries for this cat */}
            <KpiChart 
              title={`${cat.name} Trends`}
              data={[
                { period: 'Jan', value: 4 }, { period: 'Feb', value: 2 }, { period: 'Mar', value: 6 }
              ]} 
              dataKey="value"
              categoryKey="period"
              type="bar"
              height={250}
            />
          </div>
        ))}
      </div>

      {/* KPI Mapping Table */}
      <div className="space-y-4 pt-8">
        <h3 className="text-xl font-bold text-foreground">KPI Governance Matrix</h3>
        <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-[200px]">Category</TableHead>
                <TableHead className="w-[300px]">KPI Name</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Thresholds</TableHead>
                <TableHead>Latest Status</TableHead>
                <TableHead className="text-right">Tracking</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.flatMap((cat: any) => 
                cat.kpis.map((kpi: any) => (
                  <TableRow key={kpi.id}>
                    <TableCell className="font-medium">{cat.name}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium text-foreground">{kpi.name}</div>
                        <div className="text-xs text-muted-foreground">{kpi.unit}</div>
                      </div>
                    </TableCell>
                    <TableCell>{kpi.target || '-'}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {kpi.thresholdGreen && (
                        <div className="flex gap-2">
                          <span className="text-emerald-600">G: {kpi.thresholdGreen}</span>
                          <span className="text-amber-600">A: {kpi.thresholdAmber}</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge 
                        value={5} // Mock value
                        target={kpi.target}
                        thresholdGreen={kpi.thresholdGreen}
                        thresholdAmber={kpi.thresholdAmber}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      {kpi.patientTracking ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                          Patient ID
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                          Count
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
              {categories.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No KPIs configured for this department.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="grid grid-cols-2 gap-8">
        <Skeleton className="h-[300px] w-full rounded-xl" />
        <Skeleton className="h-[300px] w-full rounded-xl" />
      </div>
      <Skeleton className="h-[400px] w-full rounded-xl" />
    </div>
  );
}
