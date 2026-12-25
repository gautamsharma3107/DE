---
title: "Docker Compose, volumes and networking"
group: Containers with Docker
time: 70 min
---

# Docker Compose, volumes and networking

Real data stacks are several containers working together: a database, your ETL job, maybe Airflow (which itself is a scheduler, a web server, a database…), maybe MinIO pretending to be cloud storage. Starting each with a long `docker run` command is painful. **Docker Compose** describes the whole stack in one YAML file and starts it with one command.

!!! tip "In plain words"
    Containers are disposable: when one is deleted, its files go with it. **Volumes** keep data outside the container so it survives. Containers on the same Docker **network** can talk to each other by name. **Docker Compose** describes a whole multi-container setup (say Kafka + Postgres + your app) in one YAML file you start with a single command.


Before Compose, you need two concepts: **volumes** (where data survives) and **networks** (how containers find each other).

## Volumes: keeping data when containers die

A container's filesystem is **temporary**. Delete the container and everything written inside it is gone. For a database, that's your data.

<div class="dg">
<div class="dg-title">Three ways to give a container storage</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Named volume<small>-v pgdata:/var/lib/postgresql/data</small></span><small>Docker manages where it lives.<br>Survives container removal.<br>Best for databases.</small></div>
<div class="dg-col"><span class="bx c-yellow">Bind mount<small>-v ./src:/app/src</small></span><small>A folder from YOUR machine appears<br>inside the container. Edit on the host,<br>see it instantly. Best for development.</small></div>
<div class="dg-col"><span class="bx c-grey">tmpfs<small>--tmpfs /tmp</small></span><small>In memory only.<br>Gone when the container stops.<br>Scratch space, secrets.</small></div>
</div>
</div>

```bash
docker volume create pgdata
docker run -d --name pg -e POSTGRES_PASSWORD=dev \
  -v pgdata:/var/lib/postgresql/data -p 5432:5432 postgres:17
docker rm -f pg                 # container gone…
docker run -d --name pg -e POSTGRES_PASSWORD=dev \
  -v pgdata:/var/lib/postgresql/data -p 5432:5432 postgres:17
# …but the data is still there.

docker volume ls
docker volume inspect pgdata
docker volume rm pgdata         # now it's really gone

# Bind mount: run your local code inside a container, read data from ./data
docker run --rm -v "$(pwd)/src:/app/src" -v "$(pwd)/data:/data:ro" sales-etl:dev
#                                                                └ :ro = read-only
```

## Networking: how containers talk

<div class="dg">
<div class="dg-title">A user-defined network with built-in DNS</div>
<div class="dg-row"><span class="bx c-grey">Your laptop<small>localhost:5432</small></span><span class="ar">-p 5432:5432</span><span class="bx c-purple left">network: etl-net<br><span class="bx c-blue">db<small>postgres :5432</small></span> <span class="bx c-green">etl<small>connects to db:5432</small></span> <span class="bx c-yellow">airflow<small>connects to db:5432</small></span></span></div>
<div class="dg-cap">Inside the network, containers reach each other by NAME. Only published ports (-p) are reachable from the host.</div>
</div>

The single most common mistake: **`localhost` inside a container means that container itself**, not your laptop and not the database container.

| From | To reach Postgres use |
|---|---|
| Your laptop (port published with `-p 5432:5432`) | `localhost:5432` |
| Another container on the same network | `db:5432` (the service/container name) |
| A container reaching a service on your laptop | `host.docker.internal:5432` (Docker Desktop) |

```bash
docker network create etl-net
docker run -d --name db --network etl-net -e POSTGRES_PASSWORD=dev postgres:17
docker run --rm --network etl-net -e DB_HOST=db sales-etl:dev
docker network ls
docker network inspect etl-net
```

## Docker Compose

`compose.yaml` (also accepted: `docker-compose.yml`) describes **services** (containers), **volumes** and **networks**. Compose automatically creates a network for the project, so every service can reach every other by its **service name**.

### A local dev stack: Postgres + your ETL + Adminer

```yaml
# compose.yaml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_USER: etl
      POSTGRES_PASSWORD: dev
      POSTGRES_DB: sales
    ports:
      - "5432:5432"                       # so you can connect from your laptop
    volumes:
      - pgdata:/var/lib/postgresql/data   # named volume: data survives
      - ./sql/init.sql:/docker-entrypoint-initdb.d/init.sql:ro   # runs on first start
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U etl -d sales"]
      interval: 5s
      retries: 10

  etl:
    build: .                              # build from ./Dockerfile
    environment:
      DB_HOST: db                         # the service name, NOT localhost
      DB_USER: etl
      DB_NAME: sales
    env_file: .env                        # DB_PASSWORD etc. (git-ignored)
    volumes:
      - ./src:/app/src                    # bind mount: live code edits
      - ./data:/data:ro
    depends_on:
      db:
        condition: service_healthy        # wait until Postgres is really ready

  adminer:                                # a tiny web UI for the database
    image: adminer:4
    ports:
      - "8080:8080"

volumes:
  pgdata:
```

```bash
docker compose up -d            # build if needed, create network + volume, start all
docker compose ps               # status of each service
docker compose logs -f etl      # follow one service's logs
docker compose run --rm etl --day 2026-11-01   # one-off run of the ETL service
docker compose exec db psql -U etl -d sales     # shell into the database
docker compose up -d --build    # rebuild images after changing the Dockerfile
docker compose down             # stop and remove containers + network (volume kept)
docker compose down -v          # …and delete volumes too (data gone!)
```

<div class="walk" data-title="What docker compose up does" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">network sales_default</span><span class="bx c-blue">volume sales_pgdata</span></div></div>
<p class="say" markdown="1">Compose names everything after the project folder (`sales`). First it creates the **network** and the **volume**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">build etl image<small>from ./Dockerfile</small></span><span class="bx c-grey">pull postgres:17, adminer:4</span></div></div>
<p class="say" markdown="1">It builds images that have `build:` and pulls images that have `image:`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">db: starting…</span><span class="ar">healthcheck pg_isready</span><span class="bx c-green">db: healthy ✓</span></div></div>
<p class="say" markdown="1">`db` starts first. On the very first start, Postgres runs `init.sql` to create your tables. The healthcheck polls every 5 s.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">db ✓</span><span class="ar"></span><span class="bx c-green">etl: connects to db:5432 ✓</span><span class="bx c-green">adminer on localhost:8080 ✓</span></div></div>
<p class="say" markdown="1">Because of `condition: service_healthy`, `etl` waits until the database actually accepts connections. Plain `depends_on` only waits for the container to *start*, which is a classic source of "connection refused" on the first run.</p>
</div>
</div>

### Running Airflow locally

The Airflow project publishes an official `docker-compose.yaml` that runs the scheduler, API server, DAG processor, triggerer and a Postgres metadata DB (the exact services depend on the Airflow version). It's the standard way to develop DAGs on your laptop (Section 4, Lesson 15):

```bash
mkdir airflow-local && cd airflow-local
curl -LfO "https://airflow.apache.org/docs/apache-airflow/stable/docker-compose.yaml"
mkdir -p ./dags ./logs ./plugins ./config
echo "AIRFLOW_UID=$(id -u)" > .env
docker compose up airflow-init      # one-time DB setup
docker compose up -d                # open http://localhost:8080 (airflow / airflow)
```

Your `./dags` folder is **bind-mounted**, so editing a DAG file on your laptop shows up in Airflow within seconds. The same DAG files can later run in a **Fabric Apache Airflow job**.

## Compose tips

- Keep secrets in `.env` (git-ignored) and reference them with `env_file:` or `${DB_PASSWORD}` inside the YAML. Commit a `.env.example` with dummy values so others know what to set.
- Use **profiles** to make optional services: `profiles: ["ui"]` on adminer, then `docker compose --profile ui up`.
- Use an override file (`compose.override.yaml`) for developer-only settings like bind mounts; it's merged automatically.
- Compose is for **local dev, CI and small single-host deployments**. For production clusters you'd use Kubernetes (AKS) or a managed service like Azure Container Apps, which take the same images.

## Worked example: local Postgres + loader with Compose

```yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: dev_only
    volumes: [pgdata:/var/lib/postgresql/data]
    healthcheck:
      test: ["CMD", "pg_isready"]
  loader:
    build: .
    environment:
      DB_HOST: db          # service name = hostname
    depends_on:
      db: {condition: service_healthy}
volumes:
  pgdata:
```

`docker compose up -d` starts both; the loader reaches Postgres at host `db`. `docker compose down` stops them but keeps `pgdata`.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Connecting to `localhost` from one container to another | Use the service name (`db`) as the hostname. |
| `depends_on` without a healthcheck | Wait for `service_healthy`, not just 'started'. |
| `docker compose down -v` by habit | `-v` deletes volumes, which means your data. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Volumes persist data; bind mounts map host folders.
- Containers on one network resolve each other by name.
- Compose = services + networks + volumes in YAML.
- `up -d`, `logs -f`, `down` are the daily commands.

## Practice

<div class="q" markdown="1">
#### 1. Connection refused <span class="tag medium">Medium</span>
Your ETL container's config says `DB_HOST=localhost` and fails with "connection refused", although `psql -h localhost` works from your laptop. Explain and fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

Inside the ETL container, `localhost` is the ETL container itself; there's no Postgres there. Your laptop works because the port is published to the host. Put both containers on the same network (Compose does this automatically) and use the service name: `DB_HOST=db`.
</details>
</div>

<div class="q" markdown="1">
#### 2. Where did my data go? <span class="tag easy">Easy</span>
You ran `docker compose down -v` and all tables in the dev database disappeared. Why, and which command would have kept them?

<details class="solution" markdown="1"><summary>Show solution</summary>

`-v` deletes the named volumes, which held the Postgres data. `docker compose down` (without `-v`) removes containers and the network but keeps volumes, so `up` brings the data back.
</details>
</div>

<div class="q" markdown="1">
#### 3. Volume or bind mount? <span class="tag easy">Easy</span>
Choose for each: (a) Postgres data files; (b) your `src/` folder while developing; (c) Airflow `dags/` folder locally; (d) a cache of downloaded files that can be thrown away.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) named volume (b) bind mount (c) bind mount (d) named volume or tmpfs (or nothing, if it doesn't need to survive).
</details>
</div>

<div class="q" markdown="1">
#### 4. Write a compose file <span class="tag hard">Hard</span>
Write a `compose.yaml` with: `minio` (image `minio/minio`, command `server /data --console-address ":9001"`, ports 9000 and 9001, a named volume), and a `loader` service built from `.` that gets `S3_ENDPOINT=http://minio:9000` and starts after minio.

<details class="solution" markdown="1"><summary>Show solution</summary>

```yaml
services:
  minio:
    image: minio/minio:latest   # pin a dated tag in real projects
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: dev
      MINIO_ROOT_PASSWORD: devpassword
    ports:
      - "9000:9000"
      - "9001:9001"
    volumes:
      - miniodata:/data
  loader:
    build: .
    environment:
      S3_ENDPOINT: http://minio:9000
    depends_on:
      - minio
volumes:
  miniodata:
```

For a stricter start order, add a healthcheck to `minio` and use `condition: service_healthy`.
</details>
</div>

**Official docs:** [Docker Compose](https://docs.docker.com/compose/) · [Volumes](https://docs.docker.com/engine/storage/volumes/) · [Networking](https://docs.docker.com/engine/network/) · [Running Airflow in Docker](https://airflow.apache.org/docs/apache-airflow/stable/howto/docker-compose/index.html)
