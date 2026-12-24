# FutGestor Web - imagem para Cloud Run: compila o Angular e serve com nginx.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:stable-alpine
# O nginx oficial troca ${VARIAVEIS} dos arquivos em /etc/nginx/templates e gera /etc/nginx/conf.d/default.conf.
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/futgestor-web/browser /usr/share/nginx/html
# Valores para rodar na máquina local. No Cloud Run, PORT vem do serviço; API_UPSTREAM e API_HOST são obrigatórios.
ENV PORT=8080 \
    API_UPSTREAM=http://host.docker.internal:8080 \
    API_HOST=localhost \
    NGINX_RESOLVER=8.8.8.8
EXPOSE 8080
