package com.hdung7903.erp.shared;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.InputStream;
import java.util.Properties;
import org.junit.jupiter.api.Test;

class BuildInfoConfigTest {

    private Properties load() throws Exception {
        Properties p = new Properties();
        try (InputStream in = getClass().getResourceAsStream("/application.properties")) {
            p.load(in);
        }
        return p;
    }

    @Test
    void infoEndpointIsExposedAndCarriesCommit() throws Exception {
        Properties p = load();
        assertThat(p.getProperty("management.endpoints.web.exposure.include")).contains("info");
        assertThat(p.getProperty("management.info.env.enabled")).isEqualTo("true");
        assertThat(p.getProperty("info.app.commit")).isEqualTo("${APP_COMMIT:dev}");
    }
}
