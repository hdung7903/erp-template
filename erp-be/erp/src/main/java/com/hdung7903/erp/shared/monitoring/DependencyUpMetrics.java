package com.hdung7903.erp.shared.monitoring;

import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.binder.MeterBinder;
import jakarta.annotation.PreDestroy;
import java.sql.Connection;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import javax.sql.DataSource;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.stereotype.Component;

/**
 * Publishes {@code erp_dependency_up{dependency="db|redis"}} (1 = reachable). The first probe runs at bind time (bounded by the 2s validity check), later probes run on a
 * background thread every 15s so a slow or dead dependency can never block a metrics scrape.
 */
@Component
public class DependencyUpMetrics implements MeterBinder {

    private final DataSource dataSource;
    private final RedisConnectionFactory redisConnectionFactory;
    private final AtomicInteger dbUp = new AtomicInteger(0);
    private final AtomicInteger redisUp = new AtomicInteger(0);
    private final ScheduledExecutorService executor = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "dependency-up-probe");
        t.setDaemon(true);
        return t;
    });

    public DependencyUpMetrics(DataSource dataSource, RedisConnectionFactory redisConnectionFactory) {
        this.dataSource = dataSource;
        this.redisConnectionFactory = redisConnectionFactory;
    }

    @Override
    public void bindTo(MeterRegistry registry) {
        Gauge.builder("erp.dependency.up", dbUp, AtomicInteger::get).tag("dependency", "db")
                .description("1 if the dependency answered the last probe").register(registry);
        Gauge.builder("erp.dependency.up", redisUp, AtomicInteger::get).tag("dependency", "redis")
                .description("1 if the dependency answered the last probe").register(registry);
        probe(); // first probe is synchronous so the gauge is never a false 0 right after startup
        executor.scheduleWithFixedDelay(this::probe, 15, 15, TimeUnit.SECONDS);
    }

    private void probe() {
        dbUp.set(checkDb() ? 1 : 0);
        redisUp.set(checkRedis() ? 1 : 0);
    }

    private boolean checkDb() {
        try (Connection c = dataSource.getConnection()) {
            return c.isValid(2);
        } catch (Exception e) {
            return false;
        }
    }

    private boolean checkRedis() {
        try (RedisConnection c = redisConnectionFactory.getConnection()) {
            return "PONG".equalsIgnoreCase(c.ping());
        } catch (Exception e) {
            return false;
        }
    }

    @PreDestroy
    void shutdown() {
        executor.shutdownNow();
    }
}
