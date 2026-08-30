namespace Hypesoft.API.IntegrationTests;

// Uma coleção só pra todos os testes de integração compartilharem o MESMO
// container de Mongo (via CustomWebApplicationFactory). Sem isso, cada
// classe de teste (IClassFixture) sobe seu próprio container em paralelo —
// e a corrida entre eles derrubava o boot da API nos testes.
[CollectionDefinition("Integration")]
public class IntegrationTestCollection : ICollectionFixture<CustomWebApplicationFactory>;
