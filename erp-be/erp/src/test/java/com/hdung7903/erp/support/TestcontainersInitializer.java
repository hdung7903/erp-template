package com.hdung7903.erp.support;

import org.springframework.boot.test.util.TestPropertyValues;
import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

/**
 * Starts throwaway PostgreSQL and Redis containers once per test JVM and points every
 * Spring test context at them, so integration tests need no manually-run services.
 * Registered through src/test/resources/META-INF/spring.factories.
 *
 * Set SPRING_DATASOURCE_URL to use an existing database/Redis instead (containers are skipped).
 */
public class TestcontainersInitializer implements ApplicationContextInitializer<ConfigurableApplicationContext> {

    private static PostgreSQLContainer postgres;
    private static GenericContainer<?> redis;

    private static synchronized void start() {
        if (postgres == null) {
            postgres = new PostgreSQLContainer(DockerImageName.parse("postgres:17-alpine"))
                    .withDatabaseName("erp");
            redis = new GenericContainer<>(DockerImageName.parse("redis:7-alpine")).withExposedPorts(6379);
            postgres.start();
            redis.start();
        }
    }

    @Override
    public void initialize(ConfigurableApplicationContext context) {
        if (System.getenv("SPRING_DATASOURCE_URL") != null) {
            return;
        }
        start();
        TestPropertyValues.of(
                "spring.datasource.url=" + postgres.getJdbcUrl(),
                "spring.datasource.username=" + postgres.getUsername(),
                "spring.datasource.password=" + postgres.getPassword(),
                "spring.data.redis.host=" + redis.getHost(),
                "spring.data.redis.port=" + redis.getMappedPort(6379)
        ).applyTo(context);
    }
}
