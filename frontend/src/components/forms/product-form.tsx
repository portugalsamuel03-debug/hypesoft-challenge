"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Category } from "@/types/category";

// stockQuantity só existe no formulário de criação: editar estoque é um
// fluxo separado (PATCH /stock), igual no backend (UpdateProductCommand não
// mexe em estoque de propósito — ver Hypesoft.Application/Commands).
const baseSchema = {
  name: z.string().min(1, "Nome é obrigatório").max(200, "Máximo de 200 caracteres"),
  description: z.string().max(1000, "Máximo de 1000 caracteres").optional(),
  price: z.coerce.number({ message: "Informe um preço válido" }).min(0, "O preço não pode ser negativo"),
  categoryId: z.string().min(1, "Selecione uma categoria"),
};

const productSchema = z.object({
  ...baseSchema,
  stockQuantity: z.coerce.number({ message: "Informe uma quantidade válida" }).int().min(0, "A quantidade não pode ser negativa"),
});

// Um schema só para os dois modos: no modo "edit" o campo stockQuantity nem
// é renderizado (o valor default 0 fica presente mas é ignorado — ver
// products/page.tsx, que só envia name/description/price/categoryId pro
// UpdateProductCommand). Simplifica a tipagem do resolver do RHF.
//
// z.coerce.number() aceita string na ENTRADA (o que os <input> mandam) mas
// devolve number na SAÍDA — por isso o useForm abaixo precisa dos 3
// genéricos (entrada/contexto/saída), senão o TS reclama que "unknown" não é
// "number".
type ProductFormInput = z.input<typeof productSchema>;
export type ProductFormValues = z.output<typeof productSchema>;

interface ProductFormProps {
  mode: "create" | "edit";
  categories: Category[];
  defaultValues?: Partial<ProductFormValues>;
  onSubmit: (values: ProductFormValues) => void;
  isSubmitting?: boolean;
  submitError?: string | null;
}

export function ProductForm({ mode, categories, defaultValues, onSubmit, isSubmitting, submitError }: ProductFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      description: "",
      price: 0,
      categoryId: "",
      stockQuantity: 0,
      ...defaultValues,
    },
  });

  const categoryId = watch("categoryId");

  return (
    // noValidate: sem isso, a validação nativa do HTML5 (min="0" no preço e
    // no estoque) bloqueia o evento de submit ANTES dele chegar no React —
    // silenciosamente, sem nenhum erro visível. O Zod já cobre essas
    // mesmas regras com uma mensagem melhor; a validação nativa só atrapalha.
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nome</Label>
        <Input id="name" placeholder="Ex.: Teclado sem fio" {...register("name")} aria-invalid={!!errors.name} />
        {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="description">Descrição</Label>
        <Textarea id="description" placeholder="Adicione os detalhes do produto (opcional)" {...register("description")} aria-invalid={!!errors.description} />
        {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
      </div>

      <div className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="price">Preço (R$)</Label>
          <Input id="price" type="number" step="0.01" min="0" {...register("price")} aria-invalid={!!errors.price} />
          {errors.price && <p className="text-xs text-destructive">{errors.price.message}</p>}
        </div>

        {mode === "create" && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="stockQuantity">Estoque inicial</Label>
            <Input id="stockQuantity" type="number" min="0" {...register("stockQuantity")} aria-invalid={!!errors.stockQuantity} />
            {errors.stockQuantity && <p className="text-xs text-destructive">{errors.stockQuantity.message}</p>}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="categoryId">Categoria</Label>
        <Select value={categoryId} onValueChange={(value) => setValue("categoryId", value, { shouldValidate: true })}>
          <SelectTrigger id="categoryId">
            <SelectValue placeholder="Selecione uma categoria" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.categoryId && <p className="text-xs text-destructive">{errors.categoryId.message}</p>}
      </div>

      {submitError && <p className="text-sm text-destructive">{submitError}</p>}

      <Button type="submit" disabled={isSubmitting} className="mt-2">
        {isSubmitting ? "Salvando..." : "Salvar"}
      </Button>
    </form>
  );
}
