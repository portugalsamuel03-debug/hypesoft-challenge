# Multi-stage: a imagem final não carrega o SDK completo (só o runtime),
# então fica bem menor e com menos superfície de ataque do que copiar o SDK
# inteiro para produção.
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

COPY Hypesoft.sln ./
COPY src/Hypesoft.Domain/Hypesoft.Domain.csproj src/Hypesoft.Domain/
COPY src/Hypesoft.Application/Hypesoft.Application.csproj src/Hypesoft.Application/
COPY src/Hypesoft.Infrastructure/Hypesoft.Infrastructure.csproj src/Hypesoft.Infrastructure/
COPY src/Hypesoft.API/Hypesoft.API.csproj src/Hypesoft.API/
RUN dotnet restore src/Hypesoft.API/Hypesoft.API.csproj

COPY src/ src/
RUN dotnet publish src/Hypesoft.API/Hypesoft.API.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app

# curl só existe aqui pro HEALTHCHECK do compose — a imagem base do aspnet
# não vem com nenhum cliente HTTP.
RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=build /app .

ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

ENTRYPOINT ["dotnet", "Hypesoft.API.dll"]
