---
title: "Docker: images, containers and the Dockerfile"
group: Containers with Docker
time: 80 min
---

# Docker: images, containers and the Dockerfile

"It works on my machine" is the oldest excuse in software. Your laptop has Python 3.12, pandas 2.2 and a particular ODBC driver; the server has Python 3.9 and pandas 1.5, and the job crashes. **Docker** fixes this by packaging your code **together with everything it needs** (OS libraries, Python version, packages, config) into one **image** that runs identically on your laptop, a CI runner, a VM, or Kubernetes.

!!! tip "In plain words"
    Docker packages your code with everything it needs (Python version, libraries, OS tools) into an **image**, like a frozen meal with the recipe built in. A **container** is that image running. Because the image is the same everywhere, "works on my machine" becomes "works on every machine".


In data engineering you'll use Docker to: run Airflow and Postgres locally, package ingestion jobs and APIs, give CI a reproducible environment, and run tools like dbt or Great Expectations. Fabric Spark itself runs in managed containers, so you don't build images for Fabric notebooks, but almost everything around them uses Docker.

## Image vs container

<div class="dg">
<div class="dg-title">Recipe → frozen package → running copies</div>
<div class="dg-row"><span class="bx c-grey">Dockerfile<small>text recipe:<br>"start from Python 3.12,<br>install pandas, copy code"</small></span><span class="ar">docker build</span><span class="bx c-blue">Image<small>read-only package,<br>made of layers,<br>e.g. sales-etl:1.4</small></span><span class="ar">docker run</span><span class="bx c-green">Container<small>a running process<br>with its own filesystem</small></span><span class="bx c-green">Container</span><span class="bx c-green">Container</span></div>
<div class="dg-row"><span class="bx c-purple">Registry<small>Docker Hub · Azure Container Registry (ACR) · GitHub Container Registry</small></span><span class="ar ar-left">docker push / pull</span><span class="bx c-blue">Image</span></div>
<div class="dg-cap">Analogy: the image is a class, a container is an object. Many containers can run from one image, and each one's changes are thrown away when it's removed.</div>
</div>

### Container vs virtual machine

<div class="split" markdown="1">
<div markdown="1">

**Virtual machine**

Each VM runs a whole guest operating system on virtual hardware. Starts in minutes, uses GBs of RAM. Strong isolation.

</div>
<div markdown="1">

**Container**

Containers share the host's Linux kernel and are just isolated processes. Start in about a second, use MBs. Perfect for packaging one app or job.

</div>
</div>

On Mac and Windows, Docker Desktop runs a small Linux VM behind the scenes, because containers need a Linux kernel.

## Running containers

```bash
docker run hello-world                         # download an image and run it
docker run -it --rm python:3.12-slim python    # interactive Python, deleted on exit
docker run -d --name pg -e POSTGRES_PASSWORD=dev -p 5432:5432 postgres:17
#          │      │         │                     │            └ image:tag
#          │      │         │                     └ host port 5432 → container port 5432
#          │      │         └ environment variable
#          │      └ a name instead of a random one
#          └ detached (in the background)

docker ps                      # running containers (-a: include stopped)
docker logs -f pg              # follow its output
docker exec -it pg psql -U postgres   # run a command INSIDE the running container
docker stop pg && docker rm pg # stop, then delete
docker images                  # local images
docker pull python:3.12-slim   # download without running
docker system df               # disk used by images/containers/volumes
docker system prune            # clean up stopped containers, dangling images
```

| Flag | Meaning |
|---|---|
| `-it` | interactive + terminal (for shells, REPLs) |
| `--rm` | delete the container when it exits |
| `-d` | detached / background |
| `-p 8080:80` | publish: host port 8080 → container port 80 |
| `-e KEY=value` / `--env-file .env` | environment variables |
| `-v $(pwd)/data:/data` | mount a host folder into the container (Lesson 9) |
| `--name` | a friendly name |

**Tags**: `python:3.12-slim` = image `python`, tag `3.12-slim`. If you omit the tag you get `latest`, which changes over time: **always pin a tag** in real projects.

## Writing a Dockerfile

Let's containerise a small ETL job:

```text
sales-etl/
├── Dockerfile
├── .dockerignore
├── requirements.txt      # pandas==2.2.3, requests==2.32.3, ...
└── src/
    └── etl.py
```

```dockerfile
# 1. Start from an official, small base image (pin the version!)
FROM python:3.12-slim

# 2. Sensible Python settings for containers
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# 3. Work inside /app
WORKDIR /app

# 4. Install dependencies FIRST (this layer is cached until requirements.txt changes)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 5. Then copy the code (changes often)
COPY src/ ./src/

# 6. Don't run as root
RUN useradd --create-home appuser
USER appuser

# 7. What runs when the container starts
ENTRYPOINT ["python", "src/etl.py"]
CMD ["--day", "yesterday"]
```

```bash
docker build -t sales-etl:1.0 .            # build from the Dockerfile in this folder
docker run --rm sales-etl:1.0              # runs: python src/etl.py --day yesterday
docker run --rm sales-etl:1.0 --day 2026-11-01   # CMD is replaced by your arguments
```

| Instruction | What it does |
|---|---|
| `FROM` | Base image to build on. `-slim` (Debian, small) is a good default for Python; `alpine` is tiny but often breaks pandas/numpy wheels. |
| `WORKDIR` | Sets (and creates) the working folder |
| `COPY src dest` | Copies files from your build folder into the image |
| `RUN` | Runs a command **at build time** and saves the result as a layer |
| `ENV` | Sets environment variables (don't put secrets here: they're visible in the image) |
| `ARG` | Build-time variable: `docker build --build-arg PY=3.12` |
| `EXPOSE 8000` | Documents the port the app listens on (doesn't publish it) |
| `USER` | Run as this user instead of root |
| `ENTRYPOINT` | The fixed program to run |
| `CMD` | Default arguments (or default command), easily overridden at `docker run` |
| `HEALTHCHECK` | Command Docker runs to check the container is healthy (for services/APIs) |

### .dockerignore

Like `.gitignore`, but for the **build context** (what gets sent to Docker when you build). Without it, `COPY . .` copies your `.venv`, `.git`, data files and secrets into the image.

```text
.git
.venv
__pycache__/
*.pyc
.env
data/
tests/
*.parquet
```

## Layers and the build cache

Every `FROM`, `RUN`, `COPY` creates a **layer**. Docker caches layers: if an instruction **and everything before it** is unchanged, the cached layer is reused. As soon as one layer changes, **every layer after it** is rebuilt. That's why order matters so much. Compare the two orders:

<div class="viz" data-viz="docker-layers"></div>

**Rule:** put things that change **rarely** at the top (base image, system packages, dependencies), and things that change **often** at the bottom (your code).

## Smaller, safer images

<div class="dg">
<div class="dg-title">Multi-stage build: build tools stay behind</div>
<div class="dg-row"><span class="bx c-yellow">Stage 1: "builder"<small>python:3.12 (large)<br>compilers, build wheels</small></span><span class="ar">COPY --from=builder<br>only the results</span><span class="bx c-green">Stage 2: final<small>python:3.12-slim<br>wheels + code only</small></span></div>
<div class="dg-cap">The final image doesn't contain gcc, caches or source of the build step. Smaller download, fewer vulnerabilities.</div>
</div>

```dockerfile
# ---- build stage ----
FROM python:3.12 AS builder
WORKDIR /build
COPY requirements.txt .
RUN pip wheel --no-cache-dir --wheel-dir /wheels -r requirements.txt

# ---- final stage ----
FROM python:3.12-slim
WORKDIR /app
COPY --from=builder /wheels /wheels
RUN pip install --no-cache-dir /wheels/* && rm -rf /wheels
COPY src/ ./src/
RUN useradd --create-home appuser
USER appuser
ENTRYPOINT ["python", "src/etl.py"]
```

Best-practice checklist:

- ✅ Pin base image and library versions (`python:3.12-slim`, `pandas==2.2.3`).
- ✅ `--no-cache-dir` for pip; combine `apt-get update && apt-get install -y … && rm -rf /var/lib/apt/lists/*` in **one** `RUN`.
- ✅ Run as a non-root `USER`.
- ✅ Use `.dockerignore`.
- ✅ **No secrets in the image** (not in `ENV`, not copied files). Pass them at runtime: `docker run --env-file .env …`, or from a secret store in Kubernetes/Azure.
- ✅ One process per container; log to stdout/stderr (Docker collects it: `docker logs`).
- ✅ Scan images for vulnerabilities (`docker scout cves sales-etl:1.0`, Trivy, or Microsoft Defender for ACR).

## Sharing images: registries

```bash
# Azure Container Registry
az acr login --name mycompanyacr
docker tag sales-etl:1.0 mycompanyacr.azurecr.io/sales-etl:1.0
docker push mycompanyacr.azurecr.io/sales-etl:1.0

# Anyone (or any server) with access can now:
docker pull mycompanyacr.azurecr.io/sales-etl:1.0
```

In CI (Lesson 10), the pipeline builds the image, tags it with the Git commit hash or version, and pushes it. Then Azure Container Apps / Container Instances, AKS, or Airflow's `DockerOperator`/`KubernetesPodOperator` can run it.

## Where Docker fits around Microsoft Fabric

| Need | Docker's role |
|---|---|
| Fabric notebooks & Spark jobs | None: Fabric manages Spark containers. You manage libraries with **Environments** (Lesson 16). |
| Run Airflow locally to develop DAGs for Fabric's Apache Airflow job | `docker compose` with the official Airflow image (Lesson 9) |
| A small API/ingestion service that pushes data into OneLake or an Eventstream | Build an image, run on Azure Container Apps |
| CI/CD running fabric-cicd, pytest, ruff | CI runners often use containers; you can pin a custom image with all tools |
| Local Spark to unit-test PySpark code | `docker run` a Spark/Jupyter image, or `pip install pyspark` in a venv |

## Worked example: containerising a small ingestion script

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY src/ ./src/
USER 1000
CMD ["python", "-m", "src.ingest"]
```

```bash
docker build -t ingest:1.0 .
docker run --rm -e API_URL=https://api.example.com ingest:1.0
```

Requirements are copied **before** the code so the slow `pip install` layer is cached when only code changes.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Copying code before installing requirements | Copy `requirements.txt` first to reuse the cache. |
| Baking secrets into images | Pass secrets at runtime (env vars, mounted files, Key Vault). |
| Using `latest` tags in production | Pin versions: `python:3.12-slim`, `ingest:1.0.3`. |
| Running as root | Add a non-root `USER`. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Image = template (layers); container = running instance.
- Dockerfile: FROM, WORKDIR, COPY, RUN, CMD.
- Layer order matters for caching.
- Registries (Docker Hub, Azure Container Registry) store images.
- Fabric runs Spark itself; Docker helps for local dev, APIs and jobs around Fabric.

## Practice

<div class="q" markdown="1">
#### 1. Image or container? <span class="tag easy">Easy</span>
Classify: (a) `python:3.12-slim` on Docker Hub; (b) the thing listed by `docker ps`; (c) what `docker build` produces; (d) what gets deleted by `--rm`.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) image (b) containers (c) image (d) the container (the image stays).
</details>
</div>

<div class="q" markdown="1">
#### 2. Fix the Dockerfile <span class="tag medium">Medium</span>

```dockerfile
FROM python:latest
COPY . .
RUN pip install -r requirements.txt
ENV DB_PASSWORD=Summer2026!
CMD python etl.py
```

<details class="solution" markdown="1"><summary>Show solution</summary>

Problems: `latest` isn't pinned; `COPY . .` before `pip install` busts the cache on every code change and copies `.git`, `.venv`, `.env` (no `.dockerignore`); a **secret baked into the image**; runs as root; no `WORKDIR`; shell-form `CMD` (exec form `["python", "etl.py"]` handles signals properly). Improved:

```dockerfile
FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY src/ ./src/
RUN useradd --create-home appuser
USER appuser
CMD ["python", "src/etl.py"]
```

Pass `DB_PASSWORD` at runtime (`--env-file` or a secret store) and add a `.dockerignore`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Cache reasoning <span class="tag medium">Medium</span>
With the good Dockerfile above, which layers rebuild if you (a) change `src/etl.py`; (b) add `polars` to `requirements.txt`; (c) change `FROM python:3.12-slim` to `3.13-slim`?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Only `COPY src/` and the layers after it. (b) `COPY requirements.txt`, `RUN pip install` and everything after. (c) Everything: the base layer changed.
</details>
</div>

<div class="q" markdown="1">
#### 4. Ports and env <span class="tag easy">Easy</span>
Write the `docker run` command to start `postgres:17` in the background named `dev-db`, password `dev`, reachable on your laptop at port 5433.

<details class="solution" markdown="1"><summary>Show solution</summary>

`docker run -d --name dev-db -e POSTGRES_PASSWORD=dev -p 5433:5432 postgres:17`. Inside the container Postgres still listens on 5432; your laptop's 5433 forwards to it.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: why containers for data? <span class="tag medium">Medium</span>
Give three concrete benefits of containerising an ingestion job, and one thing you would **not** containerise in a Fabric-based platform.

<details class="solution" markdown="1"><summary>Show solution</summary>

Benefits: identical environment in dev/CI/prod (no version drift); easy to run anywhere (laptop, Container Apps, Kubernetes, Airflow pods) and to scale out; versioned, immutable artefacts (roll back by running the previous tag); isolation of conflicting dependencies between jobs. Not containerised: Fabric notebooks / Spark job definitions, which run on Fabric's managed Spark; manage their libraries with a Fabric Environment instead.
</details>
</div>

**Official docs:** [Docker: Get started](https://docs.docker.com/get-started/) · [Dockerfile best practices](https://docs.docker.com/build/building/best-practices/) · [Azure Container Registry](https://learn.microsoft.com/azure/container-registry/)
