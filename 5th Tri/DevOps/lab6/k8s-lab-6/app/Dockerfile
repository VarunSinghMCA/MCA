FROM node:22-alpine
WORKDIR /app
COPY server.js task.js ./
USER node
EXPOSE 3000
CMD ["node", "server.js"]
