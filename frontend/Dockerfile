# Multi-stage com output "standalone": a imagem final não carrega
# node_modules inteiro, só o server.js e as dependências realmente usadas.
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:20-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# As envs NEXT_PUBLIC_* são embutidas no bundle em build time — precisam
# existir aqui, não só em runtime (diferente das envs do backend .NET).
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
RUN npm run build

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public

EXPOSE 3000
ENV PORT=3000
# Sem isso, o server.js do output "standalone" escuta só no IP interno do
# container (ex.: 172.18.0.x), e nem o HEALTHCHECK (127.0.0.1) nem o Nginx
# (se algum dia precisar) conseguem alcançar.
ENV HOSTNAME=0.0.0.0
CMD ["node", "server.js"]
