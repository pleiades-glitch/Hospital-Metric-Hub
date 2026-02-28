import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useDepartments, useCategories, useKpis } from "@/hooks/use-hierarchy";
import { useCreateEntry, useEntries } from "@/hooks/use-entries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Loader2, CheckCircle2, AlertCircle, Edit2, History, Calendar, Trash2
} from "lucide-react";
import { format } from "date-fns";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";

// Schema for the form
const entryFormSchema = z.object({
  year: z.coerce.number().min(2000).max(2100),
  month: z.coerce.number().min(1).max(12),
  departmentId: z.coerce.number().min(1, "Department is required"),
  categoryId: z.coerce.number().min(1, "Category is required"),
  kpiId: z.coerce.number().min(1, "KPI is required"),
  value: z.coerce.number(),
  patientIds: z.string().optional(),
});

type EntryFormData = z.infer<typeof entryFormSchema>;

export default function DataEntry() {
  const { toast } = useToast();
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);
  const [selectedKpiId, setSelectedKpiId] = useState<number | null>(null);

  // Queries
  const { data: departments } = useDepartments();
  const { data: categories } = useCategories(selectedDeptId || undefined);
  const { data: kpis } = useKpis(selectedCatId || undefined);
  const { data: recentEntries } = useEntries(); // Just fetch recent ones
  const createEntry = useCreateEntry();

  const [editingEntry, setEditingEntry] = useState<any>(null);
  const [editValue, setEditValue] = useState<number>(0);
  const [editPatientIds, setEditPatientIds] = useState("");

  const updateEntryMutation = useMutation({
    mutationFn: async ({ id, value, patientIds }: { id: number, value: number, patientIds?: string }) => {
      const res = await apiRequest('PATCH', `/api/entries/${id}`, { value, patientIds });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/entries'] });
      queryClient.invalidateQueries({ queryKey: ['/api/patients'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/overview'] });
      toast({ title: "Entry updated successfully" });
      setEditingEntry(null);
    }
  });

  const deleteEntryMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest('DELETE', `/api/entries/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/entries'] });
      queryClient.invalidateQueries({ queryKey: ['/api/patients'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/overview'] });
      toast({ title: "Entry deleted successfully" });
      setEditingEntry(null);
    }
  });

  const handleEditClick = (entry: any) => {
    setEditingEntry(entry);
    setEditValue(entry.value);
    setEditPatientIds(entry.patientIds || "");
  };

  const handleEditSave = () => {
    if (!editingEntry) return;
    updateEntryMutation.mutate({
      id: editingEntry.id,
      value: editValue,
      patientIds: editPatientIds
    });
  };

  const selectedKpi = kpis?.find(k => k.id === selectedKpiId);

  const form = useForm<EntryFormData>({
    resolver: zodResolver(entryFormSchema),
    defaultValues: {
      year: new Date().getFullYear(),
      month: new Date().getMonth() + 1, // 1-12
      value: 0,
    }
  });

  // Watch for patient IDs to auto-calculate count
  const patientIds = form.watch("patientIds");
  useEffect(() => {
    if (selectedKpi?.patientTracking && patientIds) {
      // Logic: Split by comma or newline, filter empty, unique
      const ids = patientIds.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
      const uniqueIds = new Set(ids);
      form.setValue("value", uniqueIds.size);
    }
  }, [patientIds, selectedKpi?.patientTracking, form]);

  const onSubmit = async (data: EntryFormData) => {
    try {
      await createEntry.mutateAsync({
        kpiId: data.kpiId,
        year: data.year,
        month: data.month,
        value: data.value,
        patientIds: data.patientIds || null,
      });
      
      toast({
        title: "Entry Saved",
        description: "The data has been successfully recorded.",
        className: "bg-emerald-50 border-emerald-200 text-emerald-800",
      });
      
      form.reset({
        year: data.year,
        month: data.month,
        departmentId: data.departmentId, // Keep selected hierarchy
        categoryId: data.categoryId,
        kpiId: data.kpiId,
        value: 0,
        patientIds: "",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to save entry",
      });
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Entry Form */}
      <div className="lg:col-span-2 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Data Entry</h1>
          <p className="text-muted-foreground mt-1">Submit monthly KPI measurements and incidents.</p>
        </div>

        <Card className="border-border shadow-md">
          <CardHeader className="bg-muted/30 border-b border-border">
            <CardTitle>New Entry</CardTitle>
            <CardDescription>Select hierarchy to unlock fields</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              {/* Time Selection */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Year</Label>
                  <Select 
                    onValueChange={(v) => form.setValue("year", parseInt(v))}
                    defaultValue={new Date().getFullYear().toString()}
                  >
                    <SelectTrigger><SelectValue placeholder="Year" /></SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 20 }, (_, i) => new Date().getFullYear() + 5 - i).map(y => (
                        <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Month</Label>
                  <Select 
                    onValueChange={(v) => form.setValue("month", parseInt(v))}
                    defaultValue={(new Date().getMonth() + 1).toString()}
                  >
                    <SelectTrigger><SelectValue placeholder="Month" /></SelectTrigger>
                    <SelectContent>
                      {Array.from({length: 12}, (_, i) => i + 1).map(m => (
                        <SelectItem key={m} value={m.toString()}>{format(new Date(2024, m-1, 1), 'MMMM')}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Hierarchy Selection */}
              <div className="space-y-4 pt-4 border-t border-border/50">
                <div className="space-y-2">
                  <Label>Department</Label>
                  <Select 
                    onValueChange={(v) => {
                      const id = parseInt(v);
                      setSelectedDeptId(id);
                      form.setValue("departmentId", id);
                      setSelectedCatId(null); setSelectedKpiId(null); // Reset child selections
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select Department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments?.map(d => (
                        <SelectItem key={d.id} value={d.id.toString()}>{d.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select 
                    disabled={!selectedDeptId}
                    onValueChange={(v) => {
                      const id = parseInt(v);
                      setSelectedCatId(id);
                      form.setValue("categoryId", id);
                      setSelectedKpiId(null);
                    }}
                    key={selectedDeptId} // Force remount on dept change to clear value
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select Category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories?.map(c => (
                        <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>KPI</Label>
                  <Select 
                    disabled={!selectedCatId}
                    onValueChange={(v) => {
                      const id = parseInt(v);
                      setSelectedKpiId(id);
                      form.setValue("kpiId", id);
                    }}
                    key={selectedCatId}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select KPI" />
                    </SelectTrigger>
                    <SelectContent>
                      {kpis?.map(k => (
                        <SelectItem key={k.id} value={k.id.toString()}>{k.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Data Input Fields */}
              {selectedKpi && (
                <div className="space-y-4 pt-4 border-t border-border/50 animate-in fade-in slide-in-from-top-2">
                  {selectedKpi.patientTracking ? (
                    <div className="space-y-3">
                      <Label className="flex items-center justify-between text-base">
                        Patient IDs 
                        <span className="text-xs font-normal text-muted-foreground bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                          Tracking Enabled
                        </span>
                      </Label>
                      <Textarea 
                        placeholder="Enter Patient IDs (comma or newline separated)"
                        className="font-mono min-h-[120px] resize-y"
                        {...form.register("patientIds")}
                      />
                      <p className="text-xs text-muted-foreground">
                        Duplicate IDs will be automatically removed.
                      </p>
                    </div>
                  ) : (
                    <div className="p-4 bg-amber-50 rounded-lg border border-amber-100 flex items-start gap-3">
                      <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-amber-800">Manual Count Entry</p>
                        <p className="text-xs text-amber-700 mt-1">
                          Patient tracking is disabled for this KPI. Please verify counts manually before entering.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label className="text-lg">Total Count</Label>
                    <Input 
                      type="number" 
                      readOnly={selectedKpi.patientTracking} 
                      className={selectedKpi.patientTracking ? "bg-muted font-bold text-lg" : "font-bold text-lg"}
                      {...form.register("value")} 
                    />
                  </div>
                </div>
              )}

              <Button 
                type="submit" 
                className="w-full text-lg h-12"
                disabled={createEntry.isPending || !selectedKpiId}
              >
                {createEntry.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Saving...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mr-2 h-5 w-5" /> Submit Entry
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Recent Entries Sidebar */}
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-bold text-foreground">Recent Activity</h2>
        </div>
        
        <div className="space-y-4">
          {recentEntries?.slice(0, 10).map((entry: any) => (
            <Card key={entry.id} className="group border-border shadow-sm hover:border-primary/30 transition-colors">
              <CardContent className="p-4 flex items-start gap-4">
                <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-700 font-bold shrink-0 shadow-inner">
                  {entry.value}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-foreground truncate">{entry.kpi?.name || `KPI #${entry.kpiId}`}</p>
                    <div className="flex items-center gap-1">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 opacity-0 group-hover:opacity-100"
                        onClick={() => handleEditClick(entry)}
                      >
                        <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-7 w-7 opacity-0 group-hover:opacity-100 text-destructive"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Entry?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete this measurement. This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction 
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => deleteEntryMutation.mutate(entry.id)}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                    <Calendar className="h-3 w-3" />
                    {format(new Date(entry.year, entry.month-1), 'MMMM yyyy')}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {(!recentEntries || recentEntries.length === 0) && (
            <div className="text-center py-12 border border-dashed rounded-xl bg-muted/20">
              <History className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-muted-foreground text-sm italic">No entries recorded yet.</p>
            </div>
          )}
        </div>
      </div>

      {/* Edit Entry Dialog */}
      <Dialog open={!!editingEntry} onOpenChange={(open) => !open && setEditingEntry(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Measurement</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4 text-sm bg-muted/30 p-3 rounded border">
              <div>
                <Label className="text-muted-foreground text-[10px] uppercase font-bold">KPI</Label>
                <p className="font-semibold truncate">{editingEntry?.kpi?.name}</p>
              </div>
              <div>
                <Label className="text-muted-foreground text-[10px] uppercase font-bold">Period</Label>
                <p className="font-semibold">
                  {editingEntry && format(new Date(editingEntry.year, editingEntry.month-1), 'MMM yyyy')}
                </p>
              </div>
            </div>

            {editingEntry?.kpi?.patientTracking ? (
              <div className="space-y-2">
                <Label>Patient IDs</Label>
                <Textarea 
                  value={editPatientIds}
                  onChange={(e) => {
                    setEditPatientIds(e.target.value);
                    const ids = e.target.value.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
                    setEditValue(new Set(ids).size);
                  }}
                  className="font-mono min-h-[120px]"
                />
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Auto-calculated count:</span>
                  <span className="font-bold text-primary">{editValue}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <Label>Total Count</Label>
                <Input 
                  type="number" 
                  value={editValue} 
                  onChange={(e) => setEditValue(parseInt(e.target.value) || 0)}
                  className="font-bold text-lg"
                />
              </div>
            )}
          </div>
          <DialogFooter className="flex justify-between items-center sm:justify-between">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  <Trash2 className="h-4 w-4 mr-2" /> Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this measurement?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently remove this data point from all charts.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={() => deleteEntryMutation.mutate(editingEntry.id)}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEditingEntry(null)}>Cancel</Button>
              <Button 
                disabled={updateEntryMutation.isPending}
                onClick={handleEditSave}
              >
                {updateEntryMutation.isPending ? "Updating..." : "Update Record"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
