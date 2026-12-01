FROM node:20-alpine AS build

WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .

ARG VITE_API_KEY=
ARG VITE_IMAGES_PATH=
ARG VITE_ENV=prod
ARG VITE_BASE_URL_END_POINT=/api/v1/
ARG VITE_SOCKET_URL=
ARG VITE_PAGE_SIZE=10

ENV VITE_API_KEY=${VITE_API_KEY} \
    VITE_IMAGES_PATH=${VITE_IMAGES_PATH} \
    VITE_ENV=${VITE_ENV} \
    VITE_BASE_URL_END_POINT=${VITE_BASE_URL_END_POINT} \
    VITE_SOCKET_URL=${VITE_SOCKET_URL} \
    VITE_PAGE_SIZE=${VITE_PAGE_SIZE}

RUN pnpm build

FROM nginx:stable-alpine AS production
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
