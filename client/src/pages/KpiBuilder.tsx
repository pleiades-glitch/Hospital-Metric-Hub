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
import { Plus, Settings2, ShieldCheck, Target } from "lucide-react";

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
});

type KpiFormData = z.infer<typeof kpiSchema>;

export default function KpiBuilder() {
  const [activeDept, setActiveDept] = useState<number | null>(null);
  
  // Queries
  const { data: departments } = useDepartments();
  const { data: categories } = useCategories(activeDept || undefined);
  
  // Mutations
  const createDept = useCreateDepartment();
  const createCat = useCreateCategory();
  const createKpi = useCreateKpi();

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
                onClick={() => setActiveDept(dept.id)}
                className={`p-3 rounded-lg cursor-pointer text-sm font-medium transition-colors ${
                  activeDept === dept.id 
                    ? "bg-primary text-primary-foreground shadow-md" 
                    : "hover:bg-muted text-foreground"
                }`}
              >
                {dept.name}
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
  const { data: kpis } = useKpis(category.id);
  const createKpi = useCreateKpi();
  const form = useForm<KpiFormData>({
    resolver: zodResolver(kpiSchema),
    defaultValues: { categoryId: category.id, patientTracking: false, unit: "count" }
  });

  const onSubmit = (data: KpiFormData) => {
    createKpi.mutate(data, {
      onSuccess: () => form.reset()
    });
  };

  return (
    <AccordionItem value={category.id.toString()}>
      <AccordionTrigger className="hover:no-underline">
        <span className="font-medium text-base">{category.name}</span>
      </AccordionTrigger>
      <AccordionContent className="pt-4 pb-6 px-1">
        
        {/* List existing KPIs */}
        <div className="space-y-3 mb-8">
          {kpis?.map((kpi: any) => (
            <div key={kpi.id} className="flex items-center justify-between p-3 rounded-lg border bg-card/50">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-md ${kpi.patientTracking ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'}`}>
                  {kpi.patientTracking ? <ShieldCheck className="h-4 w-4" /> : <Target className="h-4 w-4" />}
                </div>
                <div>
                  <p className="font-medium text-foreground">{kpi.name}</p>
                  <p className="text-xs text-muted-foreground">Target: {kpi.target ?? 'None'}</p>
                </div>
              </div>
              <Button variant="ghost" size="icon"><Settings2 className="h-4 w-4" /></Button>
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

function SimpleForm({ label, onSubmit, loading }: { label: string, onSubmit: (val: string) => void, loading: boolean }) {
  const [val, setVal] = useState("");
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
