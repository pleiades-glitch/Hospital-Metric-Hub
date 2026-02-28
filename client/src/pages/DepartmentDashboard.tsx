import { useRoute } from "wouter";
import { useDepartmentStats } from "@/hooks/use-stats";
import { useState } from "react";
import { KpiChart } from "@/components/KpiCharts";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Calendar, Download, Activity, TrendingUp, BarChart3 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const CATEGORY_COLORS = [
  { bg: 'hsl(var(--primary))', light: 'bg-primary/10 text-primary', name: 'Primary' },
  { bg: 'hsl(var(--success))', light: 'bg-success/10 text-success', name: 'Success' },
  { bg: 'hsl(var(--warning))', light: 'bg-warning/10 text-warning', name: 'Warning' },
  { bg: 'hsl(280 65% 55%)', light: 'bg-purple-100 text-purple-800', name: 'Purple' },
  { bg: 'hsl(350 80% 55%)', light: 'bg-rose-100 text-rose-800', name: 'Rose' },
  { bg: 'hsl(180 60% 45%)', light: 'bg-teal-100 text-teal-800', name: 'Teal' },
];

export default function DepartmentDashboard() {
  const [match, params] = useRoute("/departments/:id");
  const deptId = parseInt(params?.id || "0");
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear.toString());
  
  const { data, isLoading, refetch } = useDepartmentStats(deptId, parseInt(selectedYear));
  
  if (isLoading) return <DashboardSkeleton />;
  if (!data) return <div>Department not found</div>;

  const deptColor = (data.department as any)?.color || 'hsl(var(--primary))';
  const categories = data.categories || [];
  
  // Calculate totals
  const totalEntries = categories.reduce((sum: number, cat: any) => 
    sum + cat.kpis.reduce((kSum: number, kpi: any) => kSum + (kpi.entries?.length || 0), 0), 0);
  const totalValue = categories.reduce((sum: number, cat: any) => 
    sum + cat.kpis.reduce((kSum: number, kpi: any) => 
      kSum + (kpi.entries?.reduce((eSum: number, e: any) => eSum + e.value, 0) || 0), 0), 0);
  
  // Build monthly trend data
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyTrend = monthNames.map((name, i) => {
    const monthTotal = categories.reduce((sum: number, cat: any) => 
      sum + cat.kpis.reduce((kSum: number, kpi: any) => 
        kSum + (kpi.entries?.filter((e: any) => e.month === i + 1).reduce((eSum: number, e: any) => eSum + e.value, 0) || 0), 0), 0);
    return { name, value: monthTotal };
  });

  // Category breakdown for pie chart
  const categoryBreakdown = categories.map((cat: any, idx: number) => ({
    name: cat.name,
    value: cat.kpis.reduce((sum: number, kpi: any) => 
      sum + (kpi.entries?.reduce((eSum: number, e: any) => eSum + e.value, 0) || 0), 0),
    color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length].bg
  })).filter((c: any) => c.value > 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">{data.department?.name || data.name}</h1>
          <p className="text-muted-foreground mt-1">
            Department Performance Dashboard
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-[100px]" data-testid="select-dept-year">
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 20 }, (_, i) => currentYear + 5 - i).map(year => (
                <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" data-testid="button-download">
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-border/50 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Categories</CardTitle>
            <BarChart3 className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-xl font-bold text-foreground">{categories.length}</div>
          </CardContent>
        </Card>
        <Card className="border-border/50 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Total KPIs</CardTitle>
            <Activity className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-xl font-bold text-foreground">
              {categories.reduce((sum: number, c: any) => sum + c.kpis.length, 0)}
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Entries</CardTitle>
            <TrendingUp className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-xl font-bold text-foreground">{totalEntries}</div>
          </CardContent>
        </Card>
        <Card className="border-border/50 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Total Value</CardTitle>
            <Activity className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-xl font-bold text-foreground">{totalValue}</div>
          </CardContent>
        </Card>
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <KpiChart 
          title="Monthly Trend"
          description={`All KPIs combined for ${selectedYear}`}
          data={monthlyTrend}
          dataKey="value"
          categoryKey="name"
          type="line"
          height={280}
          color={deptColor}
        />
        <KpiChart 
          title="Category Distribution"
          description="Breakdown by category"
          data={categoryBreakdown.length > 0 ? categoryBreakdown : [{ name: 'No Data', value: 1 }]}
          dataKey="value"
          categoryKey="name"
          type="pie"
          height={280}
        />
      </div>

      {/* KPI Visuals by Category with Variable Colors */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {categories.map((cat: any, catIdx: number) => {
          // Use department color with adjusted opacity or use palette
          const colorScheme = CATEGORY_COLORS[catIdx % CATEGORY_COLORS.length];
          const barColor = catIdx === 0 ? deptColor : colorScheme.bg;
          
          // Build chart data from actual entries
          const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          const catMonthlyData = monthNames.map((name, i) => {
            const monthTotal = cat.kpis.reduce((sum: number, kpi: any) => 
              sum + (kpi.entries?.filter((e: any) => e.month === i + 1).reduce((eSum: number, e: any) => eSum + e.value, 0) || 0), 0);
            return { name, value: monthTotal };
          });
          
          return (
            <Card key={cat.id} className="border-border/50 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <div 
                    className="h-3 w-3 rounded-full" 
                    style={{ backgroundColor: barColor }}
                  />
                  <CardTitle className="text-base">{cat.name}</CardTitle>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${colorScheme.light}`}>
                    {cat.kpis.length} KPIs
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <KpiChart 
                  title=""
                  data={catMonthlyData}
                  dataKey="value"
                  categoryKey="name"
                  type="bar"
                  height={200}
                  color={barColor}
                />
              </CardContent>
            </Card>
          );
        })}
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
                          <span className="text-success">G: {kpi.thresholdGreen}</span>
                          <span className="text-warning">A: {kpi.thresholdAmber}</span>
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
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-primary/10 text-primary">
                          Patient ID
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground">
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
