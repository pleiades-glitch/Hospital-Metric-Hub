import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Users, Calendar, Activity } from "lucide-react";
import { format } from "date-fns";

interface PatientRecord {
  patientId: string;
  kpiName: string;
  kpiId: number;
  categoryName: string;
  departmentName: string;
  year: number;
  month: number;
  entryId: number;
}

export default function PatientRepository() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const currentYear = new Date().getFullYear();

  const { data, isLoading } = useQuery<PatientRecord[]>({
    queryKey: ['/api/patients'],
  });

  const filteredData = data?.filter(record => {
    const matchesSearch = record.patientId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          record.kpiName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          record.departmentName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesYear = selectedYear === "all" || record.year.toString() === selectedYear;
    return matchesSearch && matchesYear;
  }) || [];

  const uniquePatients = new Set(filteredData.map(r => r.patientId)).size;
  const uniqueKpis = new Set(filteredData.map(r => r.kpiId)).size;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Patient Repository</h1>
        <p className="text-muted-foreground mt-1">Track all patient IDs entered across KPIs and departments.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Total Records</CardTitle>
            <Activity className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent className="pt-0">
            {isLoading ? <Skeleton className="h-6 w-16" /> : (
              <div className="text-xl font-bold text-foreground">{filteredData.length}</div>
            )}
          </CardContent>
        </Card>
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Unique Patients</CardTitle>
            <Users className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent className="pt-0">
            {isLoading ? <Skeleton className="h-6 w-16" /> : (
              <div className="text-xl font-bold text-foreground">{uniquePatients}</div>
            )}
          </CardContent>
        </Card>
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">KPIs Tracked</CardTitle>
            <Calendar className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent className="pt-0">
            {isLoading ? <Skeleton className="h-6 w-16" /> : (
              <div className="text-xl font-bold text-foreground">{uniqueKpis}</div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/50 shadow-sm">
        <CardHeader className="border-b border-border/50 bg-muted/30">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Patient Records</CardTitle>
              <CardDescription>All patient IDs linked to KPI entries</CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search patients, KPIs..."
                  className="pl-9 w-[200px]"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  data-testid="input-search-patients"
                />
              </div>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="w-[100px]" data-testid="select-year-filter">
                  <SelectValue placeholder="Year" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Years</SelectItem>
                  {Array.from({ length: 6 }, (_, i) => currentYear - i).map(y => (
                    <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead>Patient ID</TableHead>
                  <TableHead>KPI</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Period</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.length > 0 ? (
                  filteredData.map((record, idx) => (
                    <TableRow key={`${record.entryId}-${record.patientId}-${idx}`} className="hover:bg-muted/20">
                      <TableCell>
                        <Badge variant="outline" className="font-mono bg-blue-50 text-blue-700 border-blue-200">
                          {record.patientId}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">{record.kpiName}</TableCell>
                      <TableCell className="text-muted-foreground">{record.categoryName}</TableCell>
                      <TableCell className="text-muted-foreground">{record.departmentName}</TableCell>
                      <TableCell>
                        <span className="text-sm">
                          {format(new Date(record.year, record.month - 1), 'MMM yyyy')}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                      <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
                      <p>No patient records found.</p>
                      <p className="text-sm">Patient IDs are captured when entering data for KPIs with tracking enabled.</p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
