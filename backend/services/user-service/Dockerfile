FROM node:22-alpine AS build
WORKDIR /app
COPY package.json ./
COPY services/ ./services/
RUN npm install
RUN npm run build --workspace @sameedops/user-service
RUN npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/services/user-service/dist ./dist
EXPOSE 4001
CMD ["node", "dist/index.js"]
