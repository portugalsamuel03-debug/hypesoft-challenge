import { DefaultSession } from "next-auth";

// Estende os tipos padrão do NextAuth com os campos extras que colocamos na
// sessão em src/auth.ts (accessToken pra chamar a API, roles pra esconder
// botões/telas no front conforme Admin/Manager/User).
declare module "next-auth" {
  interface Session {
    accessToken?: string;
    roles?: string[];
    user: DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    roles?: string[];
  }
}
