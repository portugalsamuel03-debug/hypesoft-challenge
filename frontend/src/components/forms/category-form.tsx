"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORY_COLORS, type CategoryColor } from "@/lib/category-colors";
import { cn } from "@/lib/utils";
import { CategoryInput } from "@/types/category";

const categorySchema = z.object({
  name: z.string().min(1, "Nome é obrigatório").max(100, "Máximo de 100 caracteres"),
  description: z.string().max(500, "Máximo de 500 caracteres").optional(),
  // Restringe ao mesmo conjunto do enum do backend: um valor fora dele seria
  // recusado com 400 la, entao nem sai daqui.
  color: z.enum(CATEGORY_COLORS.map(option => option.value) as [CategoryColor, ...CategoryColor[]]),
});

interface CategoryFormProps {
  defaultValues?: CategoryInput;
  onSubmit: (values: CategoryInput) => void;
  isSubmitting?: boolean;
  submitError?: string | null;
}

export function CategoryForm({ defaultValues, onSubmit, isSubmitting, submitError }: CategoryFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: defaultValues ?? { name: "", description: "", color: "Violet" },
  });

  const color = watch("color");

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nome</Label>
        <Input id="name" placeholder="Ex.: Informática" {...register("name")} aria-invalid={!!errors.name} />
        {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="description">Descrição</Label>
        <Textarea id="description" placeholder="Descreva esta categoria (opcional)" {...register("description")} aria-invalid={!!errors.description} />
        {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
      </div>

      {/* Grupo de rádio em vez de select: são oito opções visuais, e escolher
          cor olhando amostras é mais direto que lendo nomes numa lista. Cada
          botão é um radio de verdade, então setas do teclado navegam entre eles. */}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Cor da etiqueta</legend>
        <div role="radiogroup" aria-label="Cor da etiqueta" className="flex flex-wrap gap-2">
          {CATEGORY_COLORS.map(option => {
            const selected = color === option.value;
            return (
              <label
                key={option.value}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  option.badge,
                  selected ? "border-current ring-2 ring-ring ring-offset-1" : "border-transparent",
                )}
              >
                <input
                  type="radio"
                  value={option.value}
                  checked={selected}
                  onChange={() => setValue("color", option.value, { shouldValidate: true })}
                  className="sr-only"
                  name="color"
                />
                <span aria-hidden="true" className={cn("h-2 w-2 rounded-full", option.dot)} />
                {option.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      {submitError && <p className="text-sm text-destructive">{submitError}</p>}

      <Button type="submit" disabled={isSubmitting} className="mt-2">
        {isSubmitting ? "Salvando..." : "Salvar"}
      </Button>
    </form>
  );
}
