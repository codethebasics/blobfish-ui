# syntax=docker/dockerfile:1

# As variaveis VITE_* sao resolvidas pelo Vite em build time (viram texto
# literal no bundle, ver src/vite-env.d.ts) - por isso entram como build
# arg aqui, nao como environment do container final. Mudar qualquer uma
# exige rebuildar a imagem (mesma regra do deploy na Vercel).
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_API_BASE_URL
ARG VITE_META_APP_ID
ARG VITE_META_CONFIG_ID
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL} \
    VITE_META_APP_ID=${VITE_META_APP_ID} \
    VITE_META_CONFIG_ID=${VITE_META_CONFIG_ID}

RUN npm run build

FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
