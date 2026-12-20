package com.hdung7903.erp.shared.security;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

/** With SPRINGDOC_ENABLED=false (production) the OpenAPI docs and ticket files are not publicly reachable. */
@SpringBootTest(properties = "springdoc.api-docs.enabled=false")
class SwaggerToggleTest {

    @Autowired WebApplicationContext wac;

    @Test
    void docsAreNotPublicWhenDisabled() throws Exception {
        MockMvc mvc = MockMvcBuilders.webAppContextSetup(wac).apply(springSecurity()).build();
        mvc.perform(get("/api/v1/v3/api-docs")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/swagger-ui.html")).andExpect(status().isUnauthorized());
    }

    @Test
    void ticketFilesRequireAuthentication() throws Exception {
        MockMvc mvc = MockMvcBuilders.webAppContextSetup(wac).apply(springSecurity()).build();
        mvc.perform(get("/api/v1/tickets/files/x.png")).andExpect(status().isUnauthorized());
    }
}
