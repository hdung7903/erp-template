import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon?: React.ReactNode;
  trend?: {
    value: string | number;
    type: 'up' | 'down';
  };
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  description,
  icon,
  trend,
  className,
}) => {
  return (
    <Card className={cn("overflow-hidden transition-all duration-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950/40", className)}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">{title}</p>
          {icon && (
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-50 text-zinc-600 dark:bg-zinc-900/50 dark:text-zinc-300">
              {icon}
            </div>
          )}
        </div>
        
        <div className="mt-2">
          <h3 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">{value}</h3>
          
          {(trend || description) && (
            <div className="mt-2 flex items-center gap-2">
              {trend && (
                <span
                  className={cn(
                    "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-semibold",
                    trend.type === 'up' 
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400"
                      : "bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400"
                  )}
                >
                  {trend.type === 'up' ? (
                    <ArrowUpRight className="h-3 w-3" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3" />
                  )}
                  {trend.value}
                </span>
              )}
              {description && (
                <span className="text-xs text-zinc-500 dark:text-zinc-400">{description}</span>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
