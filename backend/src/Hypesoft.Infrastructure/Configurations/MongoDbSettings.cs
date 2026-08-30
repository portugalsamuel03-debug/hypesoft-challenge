namespace Hypesoft.Infrastructure.Configurations;

// Bind simples de appsettings/env ("MongoDb:ConnectionString", "MongoDb:DatabaseName")
// em vez de espalhar strings mágicas pelo código.
public class MongoDbSettings
{
    public const string SectionName = "MongoDb";

    public string ConnectionString { get; set; } = string.Empty;
    public string DatabaseName { get; set; } = string.Empty;
}
