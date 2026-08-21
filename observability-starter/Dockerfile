FROM node:20-alpine
LABEL org.opencontainers.image.source="https://github.com/conusai/conusai-cloud-examples" \
      org.opencontainers.image.description="ConusAI Cloud template: Observability Starter (Cadence)" \
      org.opencontainers.image.vendor="Conus AI, UAB"
WORKDIR /app
COPY server.js .
ENV NODE_ENV=production
EXPOSE 3000
USER node
CMD ["node", "server.js"]
