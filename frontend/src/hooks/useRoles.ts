import { useSession } from "next-auth/react";

// Espelha a mesma matriz de permissões do backend (Hypesoft.API/Roles.cs):
// esconder o botão aqui é só UX — quem garante de verdade é o [Authorize]
// da API. Nunca confie só nisso para proteger uma ação.
export function useRoles() {
  const { data: session } = useSession();
  const roles = session?.roles ?? [];

  return {
    roles,
    isAdmin: roles.includes("Admin"),
    canManage: roles.includes("Admin") || roles.includes("Manager"),
  };
}
