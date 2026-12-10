# Helm-based operator for E20E-Hub. Build from the repository root (one chart, no copy in git):
#   docker build -f deploy/operator/Dockerfile -t ghcr.io/e20e-tools/ea-hub-operator:<version> .
FROM quay.io/operator-framework/helm-operator:v1.42.3
LABEL org.opencontainers.image.source="https://github.com/E20E-Tools/E20E-Hub" \
      org.opencontainers.image.description="E20E-Hub operator (Helm-based)"
ENV HOME=/opt/helm
COPY deploy/operator/watches.yaml ${HOME}/watches.yaml
COPY deploy/helm/ea-hub ${HOME}/helm-charts/ea-hub
WORKDIR ${HOME}
# The base image's own non-root user, stated so scanners and clusters can see it.
USER 1001
