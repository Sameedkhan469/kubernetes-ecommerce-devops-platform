FROM node:22-alpine

WORKDIR /app

COPY . .

RUN npm install
RUN npm run build:user
RUN npm prune --omit=dev

ENV NODE_ENV=production
EXPOSE 4001

CMD ["npm", "run", "start", "--workspace", "@sameedops/user-service"]
