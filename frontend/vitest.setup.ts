import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";

// Este ambiente de sandbox é mais lento que uma máquina de dev normal (setup
// já leva dezenas de segundos) — o timeout default de 1s do
// findBy/waitFor cortava validações assíncronas do RHF/Zod antes delas
// terminarem. Não é flakiness de teste, é o ambiente sendo lento mesmo.
configure({ asyncUtilTimeout: 5000 });
