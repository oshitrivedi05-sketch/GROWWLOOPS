import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card } from "./card";
import { cn, formatCompact, percentChange } from "@/lib/utils";

export function StatCard({
  label,
  value,
  previous,
  suffix,
  className,
}: {
  label: string;
  value: number;
  previous?: number;
  suffix?: string;
  className?: string;
}) {
  const change = previous === undefined ? null : percentChange(previous, value);
  const up = change !== null && change >= 0;
  return (
    <Card className={cn("p-5", className)}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="mt-2 flex items-end justify-between gap-2">
        <p className="font-display text-3xl font-bold">
          {formatCompact(value)}
          {suffix && <span className="ml-0.5 text-lg text-muted-foreground">{suffix}</span>}
        </p>
        {change !== null && (
          <span
            data-testid="stat-change"
            className={cn(
              "inline-flex items-center text-sm font-medium",
              up ? "text-success" : "text-danger",
            )}
          >
            {up ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
            {Math.abs(change)}%
          </span>
        )}
      </div>
    </Card>
  );
}
