import { useRoute } from "wouter";
import { useDepartmentStats } from "@/hooks/use-stats";
import { useState, useRef } from "react";
import { KpiChart } from "@/components/KpiCharts";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Calendar, Download, Activity, TrendingUp, BarChart3, Image as ImageIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import html2canvas from "html2canvas";
import { useToast } from "@/hooks/use-toast";

const COLOR_PALETTES = [
  { name: "Grayscale", primary: "#707070", secondary: "#b8b8b8" },
  { name: "Gray Blue", primary: "#384860", secondary: "#97a6c4" },
  { name: "Gray + Blue", primary: "#1a80bb", secondary: "#b8b8b8" },
  { name: "Sequential Blue", primary: "#1a80bb", secondary: "#8cc5e3" },
  { name: "Sequential Red", primary: "#a00000", secondary: "#d8a6a6" },
  { name: "Sequential Teal", primary: "#298c8c", secondary: "#9fc8c8" },
  { name: "Blue + Red", primary: "#1a80bb", secondary: "#a00000" },
  { name: "Blue + Orange", primary: "#1a80bb", secondary: "#ea801c" },
  { name: "Blue + Yellow", primary: "#1a80bb", secondary: "#f2c45f" },
  { name: "Teal + Gold", primary: "#298c8c", secondary: "#f1a226" },
  { name: "Teal + Magenta", primary: "#298c8c", secondary: "#800074" },
];

export default function DepartmentDashboard() {
  const [match, params] = useRoute("/departments/:id");
  const deptId = parseInt(params?.id || "0");
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear.toString());
  const { toast } = useToast();
  const dashboardRef = useRef<HTMLDivElement>(null);
  
  const { data, isLoading, refetch } = useDepartmentStats(deptId, parseInt(selectedYear));
  
  if (isLoading) return <DashboardSkeleton />;
  if (!data) return <div>Department not found</div>;

  const colorScheme = COLOR_PALETTES.find(p => p.primary === (data.department as any)?.color) || COLOR_PALETTES[3]; // Default to Sequential Blue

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
    return { name, value: monthTotal, color: colorScheme.primary };
  });

  // Category breakdown for pie chart
  const categoryBreakdown = categories.map((cat: any, idx: number) => {
    const palette = COLOR_PALETTES.find(p => p.primary === (data.department as any)?.color) || COLOR_PALETTES[idx % COLOR_PALETTES.length];
    return {
      name: cat.name,
      value: cat.kpis.reduce((sum: number, kpi: any) => 
        sum + (kpi.entries?.reduce((eSum: number, e: any) => eSum + e.value, 0) || 0), 0),
      color: idx % 2 === 0 ? palette.primary : palette.secondary
    };
  }).filter((c: any) => c.value > 0);

  const exportAsImage = async (elementId: string, fileName: string) => {
    const element = document.getElementById(elementId);
    if (!element) return;

    try {
      const canvas = await html2canvas(element, {
        backgroundColor: 'hsl(var(--background))',
        scale: 2,
        logging: false,
        useCORS: true
      });
      
      const image = canvas.toDataURL("image/png");
      const link = document.createElement('a');
      link.download = `${fileName}.png`;
      link.href = image;
      link.click();
      
      toast({
        title: "Export Successful",
        description: `${fileName} has been exported as an image.`
      });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Export Failed",
        description: "There was an error exporting the chart."
      });
    }
  };

  return (
    <div className="space-y-8" ref={dashboardRef}>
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
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => exportAsImage('dept-dashboard-content', `${data.department?.name}-dashboard`)}
            data-testid="button-export-all"
          >
            <Download className="mr-2 h-4 w-4" /> Export All
          </Button>
        </div>
      </div>

      <div id="dept-dashboard-content" className="space-y-8 p-1">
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
          <div id="chart-monthly-trend">
            <KpiChart 
              title="Monthly Trend"
              description={`All KPIs combined for ${selectedYear}`}
              data={monthlyTrend}
              dataKey="value"
              categoryKey="name"
              type="line"
              height={280}
              color={colorScheme.primary}
              exportId="chart-monthly-trend"
            />
          </div>
          <div id="chart-category-distribution">
            <KpiChart 
              title="Category Distribution"
              description="Breakdown by category"
              data={categoryBreakdown.length > 0 ? categoryBreakdown : [{ name: 'No Data', value: 1 }]}
              dataKey="value"
              categoryKey="name"
              type="pie"
              height={280}
              exportId="chart-category-distribution"
            />
          </div>
        </div>

        {/* KPI Visuals by Category with Variable Colors */}
        <div className="space-y-6">
          {categories.map((cat: any, catIdx: number) => {
            const barColor = catIdx % 2 === 0 ? colorScheme.primary : colorScheme.secondary;
            const elementId = `cat-chart-${cat.id}`;
            
            // Build chart data from actual entries for all KPIs in category
            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const catMonthlyData = monthNames.map((name, i) => {
              const month = i + 1;
              const dataPoint: any = { name };
              cat.kpis.forEach((kpi: any) => {
                const entry = kpi.entries?.find((e: any) => e.month === month);
                dataPoint[kpi.name] = entry ? entry.value : 0;
              });
              return dataPoint;
            });

            const kpiNames = cat.kpis.map((k: any) => k.name);
            const kpiColors = COLOR_PALETTES.map(p => p.primary);
            
            return (
              <div key={cat.id} className="space-y-4">
                {/* Category Chart */}
                <div id={elementId}>
                  <Card className="border-border/50 shadow-sm hover:shadow-md transition-shadow">
                    <CardHeader className="pb-2 flex flex-row items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div 
                          className="h-3 w-3 rounded-full" 
                          style={{ backgroundColor: barColor }}
                        />
                        <CardTitle className="text-base">{cat.name} - Comparative Analysis</CardTitle>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-muted-foreground hover:text-primary"
                        onClick={() => exportAsImage(elementId, `${cat.name}-comparison`)}
                        title="Export Chart"
                      >
                        <ImageIcon className="h-4 w-4" />
                      </Button>
                    </CardHeader>
                    <CardContent>
                      <KpiChart 
                        title=""
                        data={catMonthlyData}
                        dataKey={kpiNames}
                        categoryKey="name"
                        type="line"
                        height={300}
                        color={kpiColors}
                      />
                    </CardContent>
                  </Card>
                </div>

                {/* KPI Indicators */}
                {cat.kpis && cat.kpis.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {cat.kpis.map((kpi: any) => {
                      const latestEntry = kpi.entries?.[kpi.entries.length - 1];
                      const latestValue = latestEntry?.value || 0;
                      const latestMonth = latestEntry?.month ? monthNames[latestEntry.month - 1] : '—';
                      
                      return (
                        <Card key={kpi.id} className="border-border/50 shadow-sm hover:shadow-md transition-shadow">
                          <CardContent className="pt-4">
                            <div className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-foreground truncate" title={kpi.name}>
                                    {kpi.name}
                                  </p>
                                  <p className="text-xs text-muted-foreground">{kpi.unit || 'Count'}</p>
                                </div>
                              </div>
                              <div className="flex items-center justify-between">
                                <div>
                                  <div className="text-2xl font-bold text-foreground">{latestValue}</div>
                                  <p className="text-xs text-muted-foreground">{latestMonth}</p>
                                </div>
                                <StatusBadge 
                                  value={latestValue}
                                  target={kpi.target}
                                  thresholdGreen={kpi.thresholdGreen}
                                  thresholdAmber={kpi.thresholdAmber}
                                />
                              </div>
                              {kpi.target && (
                                <div className="text-xs text-muted-foreground pt-1 border-t border-border/30">
                                  Target: <span className="font-medium text-foreground">{kpi.target}</span>
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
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
                cat.kpis.map((kpi: any) => {
                  const latestEntry = kpi.entries?.[kpi.entries.length - 1];
                  const latestValue = latestEntry?.value || 0;
                  
                  return (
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
                          value={latestValue}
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
                  );
                })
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
