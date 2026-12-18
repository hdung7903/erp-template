# Stage 1: Build the Maven application
FROM maven:3.10.0-eclipse-temurin-27-alpine AS builder
WORKDIR /app

# Copy pom.xml and fetch dependencies first to cache layers
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy the source code and build the package
COPY src ./src
RUN mvn package -DskipTests -B

# Stage 2: Runtime image (non-root)
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app && mkdir -p /app/uploads && chown -R app:app /app

COPY --from=builder --chown=app:app /app/target/erp-0.0.1-SNAPSHOT.jar app.jar

USER app
EXPOSE 8080

ENTRYPOINT ["java", "-XX:+UseG1GC", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
