import { useDepartments } from "@/hooks/use-hierarchy";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { ArrowRight, Building2, Layers } from "lucide-react";

export default function Departments() {
  const { data: departments, isLoading } = useDepartments();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Departments</h1>
        <p className="text-muted-foreground mt-1">Select a department to view detailed KPIs and performance metrics.</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array(6).fill(0).map((_, i) => (
            <Card key={i} className="h-40">
              <CardHeader>
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2" />
              </CardHeader>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments?.map((dept) => (
            <Link key={dept.id} href={`/departments/${dept.id}`}>
              <Card className="group cursor-pointer hover:shadow-lg hover:border-primary/50 transition-all duration-300 h-full flex flex-col justify-between overflow-hidden relative">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Building2 className="h-24 w-24 text-primary" />
                </div>
                
                <CardHeader>
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                    <Layers className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle className="text-xl group-hover:text-primary transition-colors">{dept.name}</CardTitle>
                  <CardDescription>Clinical Unit</CardDescription>
                </CardHeader>
                
                <CardContent>
                  <div className="flex items-center text-sm font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity -translate-x-2 group-hover:translate-x-0 duration-300">
                    View Dashboard <ArrowRight className="ml-2 h-4 w-4" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
          
          {departments?.length === 0 && (
            <div className="col-span-full text-center py-12 bg-muted/20 rounded-xl border border-dashed border-border">
              <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground">No Departments Found</h3>
              <p className="text-muted-foreground mb-4">Get started by creating departments in the KPI Builder.</p>
              <Link href="/builder">
                <Button>Go to Builder</Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
