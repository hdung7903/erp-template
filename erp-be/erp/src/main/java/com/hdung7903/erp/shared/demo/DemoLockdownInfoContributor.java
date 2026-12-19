package com.hdung7903.erp.shared.demo;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.actuate.info.Info;
import org.springframework.boot.actuate.info.InfoContributor;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Publishes the boolean app.demoLockdown in the public actuator /info so the frontend can read it at
 * runtime. Re-emits the other info.app.* values because the env contributor writes the whole "app" map.
 */
@Component
@Order(Ordered.LOWEST_PRECEDENCE)
public class DemoLockdownInfoContributor implements InfoContributor {

    @Value("${app.demo.lockdown:false}")
    private boolean lockdown;

    @Value("${info.app.name:HDWorkspace}")
    private String name;

    @Value("${info.app.commit:dev}")
    private String commit;

    @Override
    public void contribute(Info.Builder builder) {
        Map<String, Object> app = new LinkedHashMap<>();
        app.put("name", name);
        app.put("commit", commit);
        app.put("demoLockdown", lockdown);
        builder.withDetail("app", app);
    }
}
