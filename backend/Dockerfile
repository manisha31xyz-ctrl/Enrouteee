# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Stage 1 — build the Spring Boot fat jar
# ---------------------------------------------------------------------------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace

# Cache dependencies first (only re-runs when pom.xml changes)
COPY pom.xml ./
COPY .mvn/ .mvn/
COPY mvnw mvnw.cmd ./
RUN ./mvnw -B -q -DskipTests dependency:go-offline

# Compile and package
COPY src ./src
RUN ./mvnw -B -q clean package -DskipTests

# ---------------------------------------------------------------------------
# Stage 2 — minimal runtime image
# ---------------------------------------------------------------------------
FROM eclipse-temurin:21-jre AS runtime
WORKDIR /app

# curl is used by the container health check
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

# Run as a non-root user
RUN useradd --system --uid 1001 enroute \
    && mkdir -p /app/uploads \
    && chown -R enroute:enroute /app
USER enroute

COPY --from=build /workspace/target/enroute-1.0.0.jar /app/app.jar

EXPOSE 8080
ENV SPRING_PROFILES_ACTIVE=docker \
    STORAGE_ROOT=/app/uploads

HEALTHCHECK --interval=30s --timeout=5s --start-period=45s --retries=5 \
    CMD curl -fsS http://localhost:8080/actuator/health | grep -q '"status":"UP"' || exit 1

ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
