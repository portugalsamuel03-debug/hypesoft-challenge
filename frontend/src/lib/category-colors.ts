// Paleta das categorias. Espelha o enum CategoryColor do backend
// (backend/src/Hypesoft.Domain/Entities/CategoryColor.cs) — os nomes precisam
// bater, porque é assim que o valor viaja na API.
//
// Cada cor traz o par fundo/texto já escolhido, em vez de deixar a tag receber
// um hex livre: com cor arbitrária não há como garantir que o texto continue
// legível sobre o fundo. Todos os pares abaixo ficam acima de 4.5:1.
export const CATEGORY_COLORS = [
  { value: "Violet", label: "Violeta", badge: "bg-[hsl(269_100%_96%)] text-[hsl(269_90%_38%)]", dot: "bg-[hsl(269_100%_50%)]" },
  { value: "Blue", label: "Azul", badge: "bg-[hsl(214_100%_96%)] text-[hsl(214_90%_36%)]", dot: "bg-[hsl(214_90%_50%)]" },
  { value: "Teal", label: "Turquesa", badge: "bg-[hsl(178_60%_94%)] text-[hsl(180_85%_25%)]", dot: "bg-[hsl(180_70%_36%)]" },
  { value: "Green", label: "Verde", badge: "bg-[hsl(150_60%_95%)] text-[hsl(158_70%_26%)]", dot: "bg-[hsl(158_70%_36%)]" },
  { value: "Amber", label: "Âmbar", badge: "bg-[hsl(38_100%_94%)] text-[hsl(28_90%_32%)]", dot: "bg-[hsl(35_92%_45%)]" },
  { value: "Orange", label: "Laranja", badge: "bg-[hsl(24_100%_95%)] text-[hsl(18_85%_36%)]", dot: "bg-[hsl(20_90%_48%)]" },
  { value: "Rose", label: "Rosa", badge: "bg-[hsl(343_100%_96%)] text-[hsl(343_75%_38%)]", dot: "bg-[hsl(343_80%_52%)]" },
  { value: "Slate", label: "Cinza", badge: "bg-[hsl(240_17%_95%)] text-[hsl(245_15%_35%)]", dot: "bg-[hsl(245_12%_50%)]" },
] as const;

export type CategoryColor = (typeof CATEGORY_COLORS)[number]["value"];

const FALLBACK = CATEGORY_COLORS[0];

// Categorias gravadas antes do campo existir chegam sem cor: caem no violeta da
// marca, mesmo default do enum no backend.
export function categoryColorClasses(color: string | null | undefined) {
  return CATEGORY_COLORS.find(option => option.value === color) ?? FALLBACK;
}
