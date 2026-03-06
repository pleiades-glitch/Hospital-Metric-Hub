import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend, AreaChart, Area
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from 'date-fns';

interface ChartProps {
  title: string;
  description?: string;
  data: any[];
  dataKey: string;
  categoryKey: string; // e.g., 'month' or 'name'
  type?: 'line' | 'bar' | 'pie' | 'area';
  height?: number;
  loading?: boolean;
  color?: string; // Custom color for bar/line
  exportId?: string; // ID for exporting the chart
}

const COLORS = ['hsl(215 80% 40%)', 'hsl(215 60% 55%)', 'hsl(215 40% 70%)', 'hsl(142 71% 45%)', 'hsl(38 92% 50%)'];

export function KpiChart({ 
  title, 
  description, 
  data, 
  dataKey, 
  categoryKey, 
  type = 'line',
  height = 300,
  loading = false,
  color
}: ChartProps) {
  const chartColor = color || 'hsl(var(--primary))';
  
  if (loading) {
    return (
      <Card className="h-full shadow-sm">
        <CardHeader>
          <Skeleton className="h-6 w-32 mb-2" />
          <Skeleton className="h-4 w-48" />
        </CardHeader>
        <CardContent>
          <Skeleton className="w-full rounded-lg" style={{ height }} />
        </CardContent>
      </Card>
    );
  }

  const renderChart = () => {
    switch(type) {
      case 'area':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <defs>
                <linearGradient id="colorValue-default" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartColor} stopOpacity={0.8}/>
                  <stop offset="95%" stopColor={chartColor} stopOpacity={0}/>
                </linearGradient>
                {data.map((entry, index) => (
                  <linearGradient id={`colorValue-${index}`} x1="0" y1="0" x2="0" y2="1" key={index}>
                    <stop offset="5%" stopColor={entry.color || chartColor} stopOpacity={0.8}/>
                    <stop offset="95%" stopColor={entry.color || chartColor} stopOpacity={0}/>
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis 
                dataKey={categoryKey} 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--popover))', 
                  border: '1px solid hsl(var(--border))', 
                  borderRadius: 'var(--radius)' 
                }} 
              />
              <Area 
                type="monotone" 
                dataKey={dataKey} 
                stroke={chartColor} 
                fillOpacity={1} 
                fill={data.length > 0 && data[0].color ? `url(#colorValue-0)` : `url(#colorValue-default)`} 
                strokeWidth={3}
              />
            </AreaChart>
          </ResponsiveContainer>
        );
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <BarChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis 
                dataKey={categoryKey} 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--popover))', 
                  border: '1px solid hsl(var(--border))', 
                  borderRadius: 'var(--radius)' 
                }} 
              />
              <Bar 
                dataKey={dataKey} 
                radius={[4, 4, 0, 0]} 
                barSize={30}
              >
                {data.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={entry.color || chartColor} 
                    stroke={entry.color || chartColor} 
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );
      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey={dataKey}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--popover))', 
                  border: '1px solid hsl(var(--border))', 
                  borderRadius: 'var(--radius)' 
                }} 
              />
              <Legend verticalAlign="bottom" height={36}/>
            </PieChart>
          </ResponsiveContainer>
        );
      case 'line':
      default:
        return (
          <ResponsiveContainer width="100%" height={height}>
            <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis 
                dataKey={categoryKey} 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--popover))', 
                  border: '1px solid hsl(var(--border))', 
                  borderRadius: 'var(--radius)' 
                }} 
              />
              <Line 
                type="monotone" 
                dataKey={dataKey} 
                stroke={chartColor} 
                strokeWidth={3} 
                dot={(props: any) => {
                  const { cx, cy, payload } = props;
                  const dotColor = payload.color || chartColor;
                  return (
                    <circle 
                      cx={cx} 
                      cy={cy} 
                      r={4} 
                      fill="hsl(var(--background))" 
                      strokeWidth={2} 
                      stroke={dotColor} 
                      key={`dot-${payload.name}`}
                    />
                  );
                }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        );
    }
  };

  return (
    <Card className="shadow-sm hover:shadow-md transition-shadow duration-200 border-border/50">
      <CardHeader>
        <CardTitle className="text-lg font-bold text-foreground">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        {data.length > 0 ? (
          renderChart()
        ) : (
          <div className="h-[300px] w-full flex items-center justify-center text-muted-foreground bg-muted/20 rounded-lg border border-dashed border-border">
            No data available
          </div>
        )}
      </CardContent>
    </Card>
  );
}
