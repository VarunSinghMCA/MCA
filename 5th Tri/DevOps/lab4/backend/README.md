# Vault - multi-container demo (React + Express, Docker Compose)

Unzip BOTH zips into the same folder so you get:

    vault/
      docker-compose.yml
      backend/
      frontend/

## Run
    cd vault
    docker compose up -d --build
    open http://localhost:8080

## Validate networking
    docker network ls
    docker network inspect vault_app-net          # both containers listed, with IPs
    docker compose exec frontend wget -qO- http://backend:4000/api/health
    docker compose exec frontend nslookup backend  # service-name DNS
    curl http://localhost:4000/api/health          # fails: backend is not published to host

## Validate storage
    # upload a file in the UI, then:
    docker volume ls
    docker volume inspect vault_uploads-data
    docker compose exec backend ls -l /data/uploads
    docker compose down                            # remove containers + network, keep volume
    docker compose up -d                           # files are still listed in the UI
    docker compose down -v                         # -v deletes the volume (data gone)

## Local dev without Docker
    cd backend  && npm install && npm run dev      # :4000
    cd frontend && npm install && npm run dev      # :5173 (proxies /api to :4000)

Podman: `podman compose up -d --build` (or podman-compose) works with the same file.
