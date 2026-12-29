FROM node:22-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM dependencies AS development
COPY . .
EXPOSE 5091
CMD ["npx", "expo", "start", "--web", "--port", "5091"]

FROM dependencies AS web-builder
ARG EXPO_PUBLIC_HYMN_CDN_BASE_URL=""
ENV EXPO_PUBLIC_HYMN_CDN_BASE_URL=${EXPO_PUBLIC_HYMN_CDN_BASE_URL}
COPY . .
RUN npm run export:web

FROM nginx:1.27-alpine AS production
COPY --from=web-builder /app/dist /usr/share/nginx/html
COPY docker/studio-web/default.conf /etc/nginx/conf.d/default.conf
EXPOSE 5091
