import { useOverviewStats } from "@/hooks/use-stats";
import { KpiChart } from "@/components/KpiCharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Activity, 
  AlertTriangle, 
  Users, 
  TrendingUp, 
  ArrowUpRight,
  Calendar
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Overview() {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear.toString());
  const { data: stats, isLoading } = useOverviewStats(parseInt(selectedYear));

  // Transform stats data for charts
  const trendData = stats?.latestQuarterStats?.map((s: any) => ({
    name: s.kpiName,
    value: s.total,
  })) || [];

  // Use real data from API
  const quarterlyData = stats?.quarterlyData || [];
  const categoryBreakdown = stats?.categoryBreakdown || [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Executive Dashboard</h1>
          <p className="text-muted-foreground mt-1">Hospital-wide performance metrics and clinical governance overview.</p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-[100px] bg-background">
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 8 }, (_, i) => currentYear + 2 - i).map(year => (
                <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard 
          title="Active KPIs" 
          value={stats?.totalKpis || 0} 
          icon={Activity} 
          loading={isLoading}
        />
        <StatsCard 
          title="Total Entries" 
          value={stats?.totalEntries || 0} 
          icon={TrendingUp} 
          loading={isLoading}
        />
        <StatsCard 
          title="Departments" 
          value={stats?.departmentsCount || 0} 
          icon={Users} 
          loading={isLoading}
        />
        <StatsCard 
          title="Alerts" 
          value={0} 
          icon={AlertTriangle} 
          loading={isLoading}
          trendGood={true} 
        />
      </div>

      {/* Main Charts Area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <KpiChart 
          title="Quarterly Trends" 
          description="Incidents by quarter"
          data={quarterlyData} 
          dataKey="value" 
          categoryKey="name" 
          type="bar"
          loading={isLoading}
        />
        <KpiChart 
          title="Monthly Trend" 
          description="Incidents over time"
          data={stats?.monthlyData || []} 
          dataKey="value" 
          categoryKey="name" 
          type="line"
          loading={isLoading}
        />
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <KpiChart 
            title="KPI Performance" 
            description="By individual KPI"
            data={trendData} 
            dataKey="value" 
            categoryKey="name" 
            type="bar"
            loading={isLoading}
          />
        </div>
        <div>
          <KpiChart 
            title="Category Distribution" 
            description="Breakdown by category"
            data={categoryBreakdown.length > 0 ? categoryBreakdown : [{ name: 'No Data', value: 1 }]} 
            dataKey="value" 
            categoryKey="name" 
            type="pie"
            loading={isLoading}
          />
        </div>
      </div>

      {/* Top Ranked KPIs */}
      <Card className="border-border/50 shadow-sm">
        <CardHeader>
          <CardTitle>Priority KPI Watchlist</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {isLoading ? (
              Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)
            ) : (
              (stats?.latestQuarterStats || []).length > 0 ? (
                stats.latestQuarterStats.map((stat: any, i: number) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border border-border/50 hover:border-primary/20 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                        {i + 1}
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">{stat.kpiName}</p>
                        <p className="text-xs text-muted-foreground">Updated recently</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-sm font-medium text-foreground">{stat.total} Cases</p>
                        <div className={`flex items-center justify-end gap-1 text-xs ${stat.trend === 'up' ? 'text-rose-500' : 'text-emerald-500'}`}>
                          {stat.trend === 'up' ? 'Increasing' : 'Decreasing'}
                          <ArrowUpRight className={`h-3 w-3 ${stat.trend === 'down' ? 'rotate-180' : ''}`} />
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">No data available for this period.</div>
              )
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatsCard({ title, value, icon: Icon, loading, trendGood }: any) {
  return (
    <Card className="border-border/50 shadow-sm hover:shadow-md transition-shadow cursor-pointer hover:border-primary/30">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center">
          <Icon className="h-3.5 w-3.5 text-primary" />
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {loading ? (
          <Skeleton className="h-6 w-16" />
        ) : (
          <div className="text-xl font-bold text-foreground">{value}</div>
        )}
      </CardContent>
    </Card>
  );
}
