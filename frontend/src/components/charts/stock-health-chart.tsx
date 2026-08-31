"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

export function StockHealthChart({ total, lowStock }: { total: number; lowStock: number }) {
  const regularStock = Math.max(0, total - lowStock);
  const percentage = total > 0 ? Math.round(regularStock / total * 100) : 0;
  const segments = total > 0
    ? [{ value: regularStock, fill: "hsl(var(--primary))" }, { value: lowStock, fill: "hsl(var(--primary) / 0.12)" }]
    : [{ value: 1, fill: "hsl(var(--muted))" }];

  return (
    <div>
      <div className="relative mx-auto h-44 w-44" role="img" aria-label={`${regularStock} de ${total} produtos com estoque de 10 unidades ou mais`}>
        <div aria-hidden="true" className="h-full w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={segments} dataKey="value" innerRadius={64} outerRadius={80} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
                {segments.map((segment, index) => <Cell key={index} fill={segment.fill} />)}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-3xl font-semibold tracking-tight">{total > 0 ? `${percentage}%` : "—"}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">estoque regular</p>
        </div>
      </div>
      <dl className="mt-5 space-y-3 text-xs">
        <div className="flex items-center justify-between gap-3"><dt className="flex items-center gap-2 text-muted-foreground"><span className="h-2 w-2 rounded-full bg-primary" />Regular · 10 ou mais</dt><dd className="font-semibold tabular-nums">{regularStock}</dd></div>
        <div className="flex items-center justify-between gap-3"><dt className="flex items-center gap-2 text-muted-foreground"><span className="h-2 w-2 rounded-full bg-primary/20" />Baixo · menos de 10</dt><dd className="font-semibold tabular-nums">{lowStock}</dd></div>
      </dl>
    </div>
  );
}
