import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  useDomains, useCreateDomain, 
  useDepartments, useCreateDepartment,
  useCategories, useCreateCategory,
  useKpis, useCreateKpi 
} from "@/hooks/use-hierarchy";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Plus, Settings2, ShieldCheck, Target, Trash2, Edit, Eye, EyeOff } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { api } from "@shared/routes";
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

import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Schema for KPI creation
const kpiSchema = z.object({
  name: z.string().min(2),
  categoryId: z.coerce.number().min(1),
  patientTracking: z.boolean().default(false),
  target: z.coerce.number().optional(),
  thresholdGreen: z.coerce.number().optional(),
  thresholdAmber: z.coerce.number().optional(),
  unit: z.string().default("count"),
  owner: z.string().optional(),
  description: z.string().optional(),
  hidden: z.boolean().default(false),
});

type KpiFormData = z.infer<typeof kpiSchema>;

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

export default function KpiBuilder() {
  const [activeDept, setActiveDept] = useState<number | null>(null);
  const { toast } = useToast();
  
  // Queries
  const { data: departments } = useDepartments();
  const { data: categories } = useCategories(activeDept || undefined);
  
  // Mutations
  const createDept = useCreateDepartment();
  const createCat = useCreateCategory();
  const createKpi = useCreateKpi();

  const handleUpdateDeptColor = async (deptId: number, color: string) => {
    try {
      await apiRequest('PATCH', `/api/departments/${deptId}`, { color });
      queryClient.invalidateQueries({ queryKey: ["/api/departments"] });
      toast({ title: "Department color updated" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Update failed", description: error.message });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">KPI Builder</h1>
          <p className="text-muted-foreground mt-1">Configure clinical governance structure and metrics.</p>
        </div>
        <div className="flex gap-2">
          {/* Add Department Dialog */}
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline"><Plus className="mr-2 h-4 w-4" /> Add Department</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Department</DialogTitle>
              </DialogHeader>
              <SimpleForm 
                label="Department Name" 
                onSubmit={(val) => createDept.mutate({ name: val })} 
                loading={createDept.isPending}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Sidebar: Departments List */}
        <div className="md:col-span-4 lg:col-span-3 space-y-4">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Departments</h3>
          <div className="space-y-1">
            {departments?.map(dept => (
              <div 
                key={dept.id}
                className="space-y-2"
              >
                <div 
                  onClick={() => setActiveDept(dept.id)}
                  className={`group p-3 rounded-lg cursor-pointer text-sm font-medium transition-colors flex items-center justify-between ${
                    activeDept === dept.id 
                      ? "bg-primary text-primary-foreground shadow-md" 
                      : "hover:bg-muted text-foreground"
                  }`}
                  style={activeDept === dept.id ? { backgroundColor: (dept as any).color } : {}}
                >
                  <span className="truncate">{dept.name}</span>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                     <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className={`h-7 w-7 ${activeDept === dept.id ? 'hover:bg-black/20 text-white' : 'text-destructive'}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Department?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete the department "{dept.name}" and all its categories and KPIs.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction 
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          onClick={async () => {
                            await apiRequest('DELETE', `/api/departments/${dept.id}`);
                            queryClient.invalidateQueries({ queryKey: ["/api/departments"] });
                            if (activeDept === dept.id) setActiveDept(null);
                            toast({ title: "Department deleted" });
                          }}
                        >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
                
                {activeDept === dept.id && (
                  <div className="p-3 bg-muted/50 rounded-lg border border-border mt-1">
                    <p className="text-[10px] uppercase font-bold text-muted-foreground mb-3 px-1">Theme Palette</p>
                    <div className="grid grid-cols-2 gap-2">
                      {COLOR_PALETTES.map((p) => (
                        <button
                          key={p.name}
                          className={cn(
                            "h-8 w-full rounded-md border border-border shadow-sm transition-all hover:scale-105 flex overflow-hidden group/palette",
                            (dept as any).color === p.primary && "ring-2 ring-primary ring-offset-1"
                          )}
                          title={p.name}
                          onClick={() => handleUpdateDeptColor(dept.id, p.primary)}
                        >
                          <div className="flex-1 h-full" style={{ backgroundColor: p.primary }} />
                          <div className="flex-1 h-full" style={{ backgroundColor: p.secondary }} />
                          <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-[8px] text-white opacity-0 group-hover/palette:opacity-100 transition-opacity font-bold uppercase pointer-events-none">
                            {p.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Main Content: Categories & KPIs */}
        <div className="md:col-span-8 lg:col-span-9">
          {activeDept ? (
            <Card className="min-h-[500px]">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Categories & KPIs</CardTitle>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="sm"><Plus className="mr-2 h-4 w-4" /> New Category</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Add Category</DialogTitle></DialogHeader>
                    <SimpleForm 
                      label="Category Name"
                      onSubmit={(val) => createCat.mutate({ name: val, departmentId: activeDept })}
                      loading={createCat.isPending}
                    />
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {categories?.map(cat => (
                    <CategoryItem key={cat.id} category={cat} />
                  ))}
                  {categories?.length === 0 && (
                    <div className="text-center py-12 text-muted-foreground">
                      No categories yet. Create one to get started.
                    </div>
                  )}
                </Accordion>
              </CardContent>
            </Card>
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground border-2 border-dashed border-border rounded-xl p-12">
              Select a department to manage its KPIs
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Sub-component for individual category accordion item
function CategoryItem({ category }: { category: any }) {
  const { toast } = useToast();
  const { data: kpis } = useKpis(category.id);
  const createKpi = useCreateKpi();
  
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [editingKpi, setEditingKpi] = useState<any>(null);

  const deleteCategory = async () => {
    try {
      await apiRequest('DELETE', `/api/categories/${category.id}`);
      queryClient.invalidateQueries({ queryKey: [api.categories_api.list.path] });
      toast({ title: "Category deleted" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Delete failed", description: error.message });
    }
  };

  const deleteKpi = async (id: number) => {
    try {
      await apiRequest('DELETE', `/api/kpis/${id}`);
      queryClient.invalidateQueries({ queryKey: [api.kpis.list.path] });
      toast({ title: "KPI deleted" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Delete failed", description: error.message });
    }
  };

  const updateCategory = async (name: string) => {
    try {
      await apiRequest('PATCH', `/api/categories/${category.id}`, { name });
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({ title: "Category updated" });
      setEditingCategory(null);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Update failed", description: error.message });
    }
  };

  const form = useForm<KpiFormData>({
    resolver: zodResolver(kpiSchema),
    defaultValues: { categoryId: category.id, patientTracking: false, unit: "count" }
  });

  const editForm = useForm<KpiFormData>({
    resolver: zodResolver(kpiSchema),
  });

  const onSubmit = (data: KpiFormData) => {
    createKpi.mutate(data, {
      onSuccess: () => {
        form.reset();
        queryClient.invalidateQueries({ queryKey: ["/api/kpis", category.id] });
      }
    });
  };

  const onUpdateKpi = async (data: KpiFormData) => {
    try {
      await apiRequest('PUT', `/api/kpis/${editingKpi.id}`, data);
      queryClient.invalidateQueries({ queryKey: ["/api/kpis", category.id] });
      toast({ title: "KPI updated" });
      setEditingKpi(null);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Update failed", description: error.message });
    }
  };

  return (
    <AccordionItem value={category.id.toString()}>
      <div className="flex items-center justify-between">
        <AccordionTrigger className="hover:no-underline flex-1">
          <div className="flex items-center gap-2">
            <span className="font-medium text-base">{category.name}</span>
            {category.hidden && (
              <span className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded uppercase font-bold">Hidden</span>
            )}
          </div>
        </AccordionTrigger>
        <div className="flex items-center gap-1 mr-4">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={(e) => {
              e.stopPropagation();
              const hidden = !category.hidden;
              apiRequest('PATCH', `/api/categories/${category.id}`, { hidden }).then(() => {
                queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
                toast({ title: hidden ? "Category hidden" : "Category visible" });
              });
            }}
            title={category.hidden ? "Show Category" : "Hide Category"}
          >
            {category.hidden ? <EyeOff className="h-3.5 w-3.5 text-muted-foreground" /> : <Eye className="h-3.5 w-3.5 text-primary" />}
          </Button>

          <Dialog open={!!editingCategory} onOpenChange={(open) => !open && setEditingCategory(null)}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); setEditingCategory(category); }}>
                <Edit className="h-3.5 w-3.5" />
              </Button>
            </DialogTrigger>
            <DialogContent onClick={(e) => e.stopPropagation()}>
              <DialogHeader><DialogTitle>Edit Category</DialogTitle></DialogHeader>
              <SimpleForm 
                label="Category Name"
                initialValue={category.name}
                onSubmit={updateCategory}
                loading={false}
              />
            </DialogContent>
          </Dialog>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={(e) => e.stopPropagation()}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent onClick={(e) => e.stopPropagation()}>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>This will permanently delete the category and all its KPIs.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={deleteCategory}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
      <AccordionContent className="pt-4 pb-6 px-1">
        
        {/* List existing KPIs */}
        <div className="space-y-3 mb-8">
          {kpis?.map((kpi: any) => (
            <div key={kpi.id} className="flex items-center justify-between p-3 rounded-lg border bg-card/50 group">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-md ${kpi.patientTracking ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'}`}>
                  {kpi.patientTracking ? <ShieldCheck className="h-4 w-4" /> : <Target className="h-4 w-4" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-foreground">{kpi.name}</p>
                    {kpi.hidden && (
                      <span className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded uppercase font-bold">Hidden</span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">Target: {kpi.target ?? 'None'}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => {
                    const hidden = !kpi.hidden;
                    apiRequest('PUT', `/api/kpis/${kpi.id}`, { ...kpi, hidden }).then(() => {
                      queryClient.invalidateQueries({ queryKey: ["/api/kpis", category.id] });
                      toast({ title: hidden ? "KPI hidden" : "KPI visible" });
                    });
                  }}
                  title={kpi.hidden ? "Show KPI" : "Hide KPI"}
                >
                  {kpi.hidden ? <EyeOff className="h-3.5 w-3.5 text-muted-foreground" /> : <Eye className="h-3.5 w-3.5 text-primary" />}
                </Button>

                <Dialog open={editingKpi?.id === kpi.id} onOpenChange={(open) => !open && setEditingKpi(null)}>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => {
                      setEditingKpi(kpi);
                      editForm.reset({
                        name: kpi.name,
                        categoryId: kpi.categoryId,
                        patientTracking: kpi.patientTracking,
                        target: kpi.target ?? undefined,
                        thresholdGreen: kpi.thresholdGreen ?? undefined,
                        thresholdAmber: kpi.thresholdAmber ?? undefined,
                        unit: kpi.unit ?? "count",
                        owner: kpi.owner ?? undefined,
                        description: kpi.description ?? undefined,
                        hidden: kpi.hidden ?? false,
                      });
                    }}>
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader><DialogTitle>Edit KPI</DialogTitle></DialogHeader>
                    <form onSubmit={editForm.handleSubmit(onUpdateKpi)} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>KPI Name</Label>
                          <Input {...editForm.register("name")} />
                        </div>
                        <div className="space-y-2">
                          <Label>Unit</Label>
                          <Select onValueChange={(v) => editForm.setValue("unit", v)} defaultValue={kpi.unit || "count"}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="count">Count</SelectItem>
                              <SelectItem value="rate">Rate (%)</SelectItem>
                              <SelectItem value="days">Days</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label>Target</Label>
                          <Input type="number" {...editForm.register("target")} />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-emerald-600">Green Threshold</Label>
                          <Input type="number" {...editForm.register("thresholdGreen")} />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-amber-600">Amber Threshold</Label>
                          <Input type="number" {...editForm.register("thresholdAmber")} />
                        </div>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-background border rounded-lg">
                        <Label>Patient Tracking</Label>
                        <Switch 
                          checked={editForm.watch("patientTracking")}
                          onCheckedChange={(checked) => editForm.setValue("patientTracking", checked)}
                        />
                      </div>
                      <div className="flex items-center justify-between p-3 bg-background border rounded-lg">
                        <Label>Hidden</Label>
                        <Switch 
                          checked={editForm.watch("hidden")}
                          onCheckedChange={(checked) => editForm.setValue("hidden", checked)}
                        />
                      </div>
                      <Button type="submit" className="w-full">Update KPI</Button>
                    </form>
                  </DialogContent>
                </Dialog>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete KPI?</AlertDialogTitle>
                      <AlertDialogDescription>This will permanently delete the KPI and all its data entries.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deleteKpi(kpi.id)}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          ))}
          {kpis?.length === 0 && <p className="text-sm text-muted-foreground italic">No KPIs in this category.</p>}
        </div>

        {/* Add KPI Form */}
        <div className="bg-muted/30 p-4 rounded-xl border border-border">
          <h4 className="font-semibold mb-4 flex items-center gap-2">
            <Plus className="h-4 w-4" /> Add New KPI
          </h4>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>KPI Name</Label>
                <Input {...form.register("name")} placeholder="e.g. Fall Incidents" />
              </div>
              <div className="space-y-2">
                <Label>Unit</Label>
                <Select onValueChange={(v) => form.setValue("unit", v)} defaultValue="count">
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="count">Count</SelectItem>
                    <SelectItem value="rate">Rate (%)</SelectItem>
                    <SelectItem value="days">Days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Target</Label>
                <Input type="number" {...form.register("target")} placeholder="Optional" />
              </div>
              <div className="space-y-2">
                <Label className="text-emerald-600">Green Threshold</Label>
                <Input type="number" {...form.register("thresholdGreen")} placeholder="Safe Limit" />
              </div>
              <div className="space-y-2">
                <Label className="text-amber-600">Amber Threshold</Label>
                <Input type="number" {...form.register("thresholdAmber")} placeholder="Warning Limit" />
              </div>
            </div>

            <div className="flex items-center justify-between p-3 bg-background border rounded-lg">
              <div className="space-y-0.5">
                <Label>Patient Tracking</Label>
                <p className="text-xs text-muted-foreground">Require patient IDs for each entry</p>
              </div>
              <Switch 
                checked={form.watch("patientTracking")}
                onCheckedChange={(checked) => form.setValue("patientTracking", checked)}
              />
            </div>

            <Button type="submit" className="w-full" disabled={createKpi.isPending}>
              {createKpi.isPending ? "Creating..." : "Create KPI"}
            </Button>
          </form>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}

function SimpleForm({ label, initialValue = "", onSubmit, loading }: { label: string, initialValue?: string, onSubmit: (val: string) => void, loading: boolean }) {
  const [val, setVal] = useState(initialValue);
  return (
    <div className="space-y-4 py-4">
      <div className="space-y-2">
        <Label>{label}</Label>
        <Input value={val} onChange={(e) => setVal(e.target.value)} />
      </div>
      <Button onClick={() => onSubmit(val)} disabled={!val || loading} className="w-full">
        {loading ? "Saving..." : "Save"}
      </Button>
    </div>
  );
}
