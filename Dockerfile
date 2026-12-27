# --- Étape 1 : build du front (Vite) ---
FROM node:22-alpine3.24 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Mention « Hébergé en France par Hyperfluid » (voir src/components/ui/HostingCredit.jsx)
ENV VITE_HOSTED_BY=hyperfluid
RUN npm run build

# --- Étape 2 : image d'exécution ---
FROM node:22-alpine3.24
WORKDIR /app
ENV NODE_ENV=production
ENV GEO_BLOCK_COUNTRIES=CN,HK,SG
# Les versions minimales correspondent au rapport Hyperfluid.
RUN apk upgrade --no-cache \
 && apk add --no-cache 'libcrypto3>=3.5.10-r0' 'libssl3>=3.5.10-r0' \
      'busybox>=1.37.0-r32' 'busybox-binsh>=1.37.0-r32' 'ssl_client>=1.37.0-r32'
COPY package.json package-lock.json ./
# npm/yarn ne servent qu'à installer : on les retire de l'image finale (ils
# embarquent leurs propres dépendances, signalées par le scan de sécurité).
RUN npm ci --omit=dev && npm cache clean --force \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx \
           /opt/yarn-* /usr/local/bin/yarn /usr/local/bin/yarnpkg /root/.npm
COPY api ./api
COPY server ./server
# Logique pure partagée avec le front (filtres avancés : src/utils/appProfiles.js)
COPY src/constants/assessmentFacts.js ./src/constants/assessmentFacts.js
COPY src/utils/alternatives.js ./src/utils/alternatives.js
COPY src/utils/appProfiles.js ./src/utils/appProfiles.js
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "server/production.js"]
