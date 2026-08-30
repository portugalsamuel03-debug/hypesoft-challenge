# ADR 0001 — Fixar AutoMapper em 13.0.1

**Status:** Aceito

**Contexto:** o NuGet acusa a versão 13.0.1 do AutoMapper com um advisory de
alta severidade (GHSA-rvv3-g6hj-g44x, DoS por recursão em grafos de objeto
circulares/muito profundos). A correção está nas versões 15.1.1/16.1.1, que
exigem licença comercial (Jimmy Bogard tornou o AutoMapper pago a partir da
v15).

**Decisão:** manter 13.0.1 (última versão livre) em vez de migrar para a
versão paga.

**Justificativa:** nossos DTOs (`ProductDto`, `CategoryDto`) são planos, sem
referências circulares nem grafos profundos — o cenário de ataque do
advisory (~25.000 níveis de aninhamento) não se aplica ao mapeamento usado
neste projeto. Pagar uma licença comercial para um desafio técnico de 1 dia
não se justifica frente a um risco que não existe no nosso shape de dados.

**Consequência:** se o projeto crescer e passar a mapear grafos profundos ou
objetos com referências circulares, reavaliar esta decisão.
