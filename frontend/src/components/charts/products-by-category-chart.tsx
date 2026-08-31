"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ProductsByCategory } from "@/types/dashboard";

export function ProductsByCategoryChart({ data }: { data: ProductsByCategory[] }) {
  if (data.length === 0) {
    return <p className="py-12 text-center text-sm text-muted-foreground">Sem dados suficientes para o gráfico ainda.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <ul className="sr-only" aria-label="Produtos por categoria">
        {data.map((category) => <li key={category.categoryId}>{category.categoryName}: {category.productCount} produtos</li>)}
      </ul>
      <div style={{ minWidth: Math.max(240, data.length * 90) }}>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data} margin={{ left: -24, right: 8, top: 16 }} barSize={36}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
            <XAxis
              dataKey="categoryName"
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={false}
              tickMargin={12}
              interval={0}
              tickFormatter={(name: string) => name.length > 12 ? `${name.slice(0, 11)}…` : name}
            />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ borderRadius: 8, border: "1px solid hsl(var(--border))", fontSize: 12 }}
              labelStyle={{ fontWeight: 600 }}
              cursor={{ fill: "hsl(var(--accent))", radius: 6 }}
            />
            <Bar dataKey="productCount" name="Produtos" fill="hsl(var(--primary))" radius={[5, 5, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
