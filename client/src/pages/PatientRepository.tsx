import { useQuery, useMutation } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Search, Users, Calendar, Activity, Edit2, Check, X, Filter, Building2, Layers
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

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
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [selectedDept, setSelectedDept] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  
  const [editingEntry, setEditingEntry] = useState<any>(null);
  const [editPatientIds, setEditPatientIds] = useState("");

  const currentYear = new Date().getFullYear();

  const { data, isLoading } = useQuery<PatientRecord[]>({
    queryKey: ['/api/patients'],
  });

  const updateEntryMutation = useMutation({
    mutationFn: async ({ id, patientIds }: { id: number, patientIds: string }) => {
      const res = await apiRequest('PATCH', `/api/entries/${id}`, { patientIds });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/patients'] });
      queryClient.invalidateQueries({ queryKey: ['/api/entries'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/overview'] });
      toast({
        title: "Record Updated",
        description: "Patient records have been updated successfully.",
      });
      setEditingEntry(null);
    }
  });

  const filteredData = useMemo(() => {
    return data?.filter(record => {
      const matchesSearch = record.patientId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            record.kpiName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesYear = selectedYear === "all" || record.year.toString() === selectedYear;
      const matchesDept = selectedDept === "all" || record.departmentName === selectedDept;
      const matchesCat = selectedCategory === "all" || record.categoryName === selectedCategory;
      return matchesSearch && matchesYear && matchesDept && matchesCat;
    }) || [];
  }, [data, searchTerm, selectedYear, selectedDept, selectedCategory]);

  const uniquePatients = Array.from(new Set(filteredData.map(r => r.patientId))).length;
  const uniqueKpis = Array.from(new Set(filteredData.map(r => r.kpiId))).length;

  const departments = useMemo(() => ["all", ...Array.from(new Set(data?.map(r => r.departmentName) || []))], [data]);
  const categories = useMemo(() => ["all", ...Array.from(new Set(data?.map(r => r.categoryName) || []))], [data]);

  const handleEdit = (record: PatientRecord) => {
    // We need to fetch the full entry to edit it
    // For now, we'll assume the patientIds in the record is a good enough starting point
    // but the record only has one patientId. We need the full list for that entry.
    // Let's find all patientIds for this entryId
    const entryPatientIds = data?.filter(r => r.entryId === record.entryId).map(r => r.patientId).join(', ');
    setEditingEntry(record);
    setEditPatientIds(entryPatientIds || "");
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Patient Repository</h1>
          <p className="text-muted-foreground mt-1">Manage and track clinical patient identification across all KPI domains.</p>
        </div>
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

      <Card className="border-border/50 shadow-sm overflow-hidden">
        <CardHeader className="border-b border-border/50 bg-muted/20 pb-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-primary" />
              <CardTitle className="text-lg">Filter Repository</CardTitle>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="ID or KPI..."
                  className="pl-9 h-9 w-full sm:w-[150px]"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <Select value={selectedDept} onValueChange={setSelectedDept}>
                <SelectTrigger className="h-9 w-full sm:w-[150px]">
                  <Building2 className="h-3.5 w-3.5 mr-2 opacity-70" />
                  <SelectValue placeholder="Dept" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map(d => (
                    <SelectItem key={d} value={d}>{d === "all" ? "All Departments" : d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="h-9 w-full sm:w-[150px]">
                  <Layers className="h-3.5 w-3.5 mr-2 opacity-70" />
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(c => (
                    <SelectItem key={c} value={c}>{c === "all" ? "All Categories" : c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="h-9 w-full sm:w-[100px]">
                  <Calendar className="h-3.5 w-3.5 mr-2 opacity-70" />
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
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="w-[120px]">Patient ID</TableHead>
                    <TableHead>KPI Context</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredData.length > 0 ? (
                    filteredData.map((record, idx) => (
                      <TableRow key={`${record.entryId}-${record.patientId}-${idx}`} className="group hover:bg-muted/20">
                        <TableCell>
                          <Badge variant="outline" className="font-mono bg-blue-50 text-blue-700 border-blue-200">
                            {record.patientId}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium text-foreground">{record.kpiName}</div>
                            <div className="text-xs text-muted-foreground">{record.categoryName}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-sm">
                            <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                            {record.departmentName}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm font-medium">
                            {format(new Date(record.year, record.month - 1), 'MMM yyyy')}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => handleEdit(record)}
                          >
                            <Edit2 className="h-4 w-4 text-primary" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                        <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
                        <p className="font-medium">No results found for current filters</p>
                        <Button 
                          variant="ghost" 
                          className="mt-2 text-primary hover:text-primary/80"
                          onClick={() => {
                            setSearchTerm("");
                            setSelectedDept("all");
                            setSelectedCategory("all");
                            setSelectedYear("all");
                          }}
                        >
                          Clear all filters
                        </Button>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={!!editingEntry} onOpenChange={(open) => !open && setEditingEntry(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit2 className="h-5 w-5 text-primary" />
              Edit KPI Entry
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="bg-muted/50 p-2 rounded border">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">KPI</p>
                <p className="font-semibold">{editingEntry?.kpiName}</p>
              </div>
              <div className="bg-muted/50 p-2 rounded border">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Period</p>
                <p className="font-semibold">
                  {editingEntry && format(new Date(editingEntry.year, editingEntry.month - 1), 'MMMM yyyy')}
                </p>
              </div>
            </div>
            
            <div className="space-y-2">
              <p className="text-sm font-medium">Patient IDs</p>
              <Textarea 
                value={editPatientIds}
                onChange={(e) => setEditPatientIds(e.target.value)}
                placeholder="Enter IDs separated by comma or newline"
                className="min-h-[150px] font-mono"
              />
              <p className="text-xs text-muted-foreground italic">
                Updating these IDs will automatically recalculate the KPI value for this period.
              </p>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setEditingEntry(null)}>
              Cancel
            </Button>
            <Button 
              disabled={updateEntryMutation.isPending}
              onClick={() => updateEntryMutation.mutate({ 
                id: editingEntry.entryId, 
                patientIds: editPatientIds 
              })}
            >
              {updateEntryMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
