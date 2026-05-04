FROM ubuntu:22.04 AS builder

ENV DEBIAN_FRONTEND=noninteractive

ENV PYTHONUNBUFFERED=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    ca-certificates \
    build-essential \
    && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs \
    && apt-get clean

WORKDIR /build

COPY . .

WORKDIR /build/artifact/python-tools
RUN npm install && npm run compile

FROM ubuntu:22.04 AS runner

LABEL "project.name"="Project TuvNav - ReTI Extension"
LABEL "author"="Tuvia Navon"
LABEL "build.ubuntu.version"="22.04"

ENV DEBIAN_FRONTEND=noninteractive
ENV PYTHONUNBUFFERED=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    curl \
    ca-certificates \
    && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --from=builder /build/artifact ./artifact

WORKDIR /app/artifact/python-tools

ENTRYPOINT ["python3", "test_runner.py"]