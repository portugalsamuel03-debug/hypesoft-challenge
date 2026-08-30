# ADR 0002 — MongoDB.Driver em vez de MongoDB.EntityFrameworkCore

**Status:** Aceito

**Contexto:** o desafio pede EF Core com provider MongoDB
(`MongoDB.EntityFrameworkCore`). Esse provider é recente e tem limitações
documentadas de tradução de LINQ para exatamente os padrões de consulta que
este projeto precisa: paginação com contagem total, busca por texto (regex
"contém"), filtro combinado com paginação e agregação para o dashboard
(total de produtos por categoria). O risco já estava registrado no
HANDOFF.md §9 antes de começar o Bloco 3, com autorização prévia para usar o
driver oficial como plano B.

**Decisão:** implementar `IProductRepository`/`ICategoryRepository`
diretamente com `MongoDB.Driver` (o driver oficial, sem camada EF por cima),
mantendo as interfaces no Domain inalteradas.

**Justificativa:** ir direto ao driver oficial evita gastar tempo
depurando erros de tradução LINQ do provider EF Core em cima de queries que
o driver suporta nativamente e de forma direta (`Builders<T>.Filter`,
`Skip`/`Limit`, `CountDocumentsAsync`). A arquitetura não muda — Domain e
Application continuam sem saber que o banco é MongoDB; só a implementação em
`Hypesoft.Infrastructure/Repositories` muda de "EF Core" para "driver puro".

**Consequência prática:** as entidades (`Product`, `Category`) têm setters
privados e um construtor público com parâmetros, então o mapeamento BSON
precisa de configuração explícita (`BsonConfiguration.cs`): mapear cada
membro manualmente e registrar um `SetCreator` apontando para o construtor
privado sem parâmetros — usar `AutoMap()` puro faz o driver tentar (e falhar)
usar o construtor público como "creator". `Money` (Value Object do preço)
também tem um serializer BSON próprio (`MoneySerializer.cs`) para não vazar
esse detalhe de persistência para o Domain.
