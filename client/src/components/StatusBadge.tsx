import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  value: number;
  target?: number;
  thresholdGreen?: number | null;
  thresholdAmber?: number | null;
  unit?: string;
}

export function StatusBadge({ value, target, thresholdGreen, thresholdAmber, unit }: StatusBadgeProps) {
  let colorClass = "bg-muted text-muted-foreground"; // Default Grey
  let statusText = "No Target";

  if (thresholdGreen !== null && thresholdGreen !== undefined && thresholdAmber !== null && thresholdAmber !== undefined) {
    // Logic: Higher might be better or worse depending on context, but let's assume standard KPI where lower is better for incidents
    // Actually, usually Green <= Threshold for incidents. 
    // Let's assume standard RAG: Green is safe zone.
    
    // We'll implement a simple generic logic:
    // If Green Threshold > Amber Threshold, it implies HIGHER is better (e.g., patient satisfaction)
    // If Green Threshold < Amber Threshold, it implies LOWER is better (e.g., falls)

    const higherIsBetter = thresholdGreen > thresholdAmber;

    if (higherIsBetter) {
      if (value >= thresholdGreen) {
        colorClass = "bg-emerald-100 text-emerald-700 border-emerald-200";
        statusText = "On Track";
      } else if (value >= thresholdAmber) {
        colorClass = "bg-amber-100 text-amber-700 border-amber-200";
        statusText = "Warning";
      } else {
        colorClass = "bg-rose-100 text-rose-700 border-rose-200";
        statusText = "Critical";
      }
    } else {
      // Lower is better (Standard for incidents)
      if (value <= thresholdGreen) {
        colorClass = "bg-emerald-100 text-emerald-700 border-emerald-200";
        statusText = "On Track";
      } else if (value <= thresholdAmber) {
        colorClass = "bg-amber-100 text-amber-700 border-amber-200";
        statusText = "Warning";
      } else {
        colorClass = "bg-rose-100 text-rose-700 border-rose-200";
        statusText = "Critical";
      }
    }
  }

  return (
    <div className={cn(
      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border",
      colorClass
    )}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60" />
      {statusText}
    </div>
  );
}
