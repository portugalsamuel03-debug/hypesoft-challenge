using Hypesoft.Domain.Entities;
using Hypesoft.Infrastructure.Data;

namespace Hypesoft.Infrastructure.Services;

// Roda uma vez no startup (Program.cs) e só popula se o banco estiver vazio —
// existe para o avaliador ver a aplicação com dados reais sem precisar
// cadastrar nada na mão, e para o dashboard/estoque baixo terem o que mostrar.
public class DataSeeder(MongoDbContext context)
{
    public async Task SeedAsync(CancellationToken cancellationToken = default)
    {
        if (await context.Categories.EstimatedDocumentCountAsync(cancellationToken: cancellationToken) > 0)
        {
            return;
        }

        var eletronicos = new Category("Eletrônicos", "Dispositivos e acessórios eletrônicos", CategoryColor.Blue);
        var informatica = new Category("Informática", "Computadores, periféricos e componentes", CategoryColor.Violet);
        var moveis = new Category("Móveis", "Mobiliário para casa e escritório", CategoryColor.Amber);
        var papelaria = new Category("Papelaria", "Material de escritório e escolar", CategoryColor.Teal);

        await context.Categories.InsertManyAsync(
            [eletronicos, informatica, moveis, papelaria],
            cancellationToken: cancellationToken);

        var products = new List<Product>
        {
            new("Smartphone Galaxy A54", "Tela 6.4\", 128GB", 1899.90m, eletronicos.Id, 25),
            new("Fone Bluetooth JBL", "Cancelamento de ruído ativo", 349.90m, eletronicos.Id, 8),
            new("Smart TV 50\" 4K", "HDR, sistema Google TV", 2399.00m, eletronicos.Id, 4),
            new("Notebook Dell Inspiron", "Core i5, 16GB RAM, 512GB SSD", 4599.00m, informatica.Id, 12),
            new("Mouse sem fio Logitech", "Sensor óptico 1600 DPI", 89.90m, informatica.Id, 40),
            new("Teclado mecânico RGB", "Switches blue, ABNT2", 259.90m, informatica.Id, 6),
            new("Monitor 27\" IPS", "144Hz, resolução QHD", 1799.00m, informatica.Id, 3),
            new("Cadeira de escritório ergonômica", "Ajuste de altura e lombar", 899.00m, moveis.Id, 15),
            new("Mesa para computador", "1.2m, MDF, com suporte de CPU", 449.90m, moveis.Id, 7),
            new("Estante para livros", "5 prateleiras, 1.8m", 329.90m, moveis.Id, 2),
            new("Caderno universitário 200fls", "Capa dura, espiral", 24.90m, papelaria.Id, 120),
            new("Kit canetas esferográficas", "Caixa com 12 unidades", 18.50m, papelaria.Id, 60),
            new("Grampeador de mesa", "Capacidade 20 folhas", 32.90m, papelaria.Id, 9),
        };

        await context.Products.InsertManyAsync(products, cancellationToken: cancellationToken);
    }
}
