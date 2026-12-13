FROM node:22-bookworm-slim@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070 AS frontend-build
WORKDIR /build
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM public.ecr.aws/lambda/python:3.13@sha256:5a412b4e9eeffd0e5a822fea510f8826f4c2bdbdd396a7a30c62f80dac16c711 AS lambda-package
WORKDIR /var/task
COPY backend/requirements-runtime.txt backend/requirements-lambda.txt /tmp/requirements/
RUN python -m pip install --no-cache-dir --no-compile --only-binary=:all: --target /var/task -r /tmp/requirements/requirements-lambda.txt
COPY backend/__init__.py ./backend/__init__.py
COPY backend/app/ ./backend/app/
COPY data/stations.json data/connections.json data/sources.md ./data/
COPY LICENSE ./LICENSE
COPY --from=frontend-build /build/dist/ ./frontend/dist/
RUN mkdir /out && python -c "import shutil; shutil.make_archive('/out/meetwhere', 'zip', '/var/task')"
CMD ["backend.app.lambda_handler.handler"]

FROM scratch AS lambda-zip
COPY --from=lambda-package /out/meetwhere.zip /meetwhere.zip

FROM python:3.13-slim-bookworm@sha256:f0fa218d5b06f9b9235024fa061cde2cb141f726de52134471053d2d9b5324a3 AS runtime
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1
WORKDIR /app
COPY backend/requirements-runtime.txt ./requirements-runtime.txt
RUN pip install --no-cache-dir -r requirements-runtime.txt && pip check
RUN groupadd --gid 10001 meetwhere && useradd --uid 10001 --gid 10001 --no-create-home meetwhere

COPY backend/__init__.py ./backend/__init__.py
COPY backend/app/ ./backend/app/
COPY data/stations.json data/connections.json data/sources.md ./data/
COPY LICENSE ./LICENSE
COPY --from=frontend-build /build/dist/ ./frontend/dist/

USER 10001:10001
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD ["python", "-c", "from urllib.request import urlopen; urlopen('http://127.0.0.1:8000/api/health', timeout=3).close()"]
CMD ["python", "-m", "uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8000", "--no-access-log"]
