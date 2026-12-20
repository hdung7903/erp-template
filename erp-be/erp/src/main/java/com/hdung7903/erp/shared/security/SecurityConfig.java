package com.hdung7903.erp.shared.security;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final AuthRateLimitFilter authRateLimitFilter;
    private final com.hdung7903.erp.shared.demo.DemoLockdownFilter demoLockdownFilter;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration authConfig) throws Exception {
        return authConfig.getAuthenticationManager();
    }

    @Value("${springdoc.api-docs.enabled:true}")
    private boolean springdocEnabled;

    @Value("${app.cors.allowed-origins:http://localhost:3000}")
    private String allowedOrigins;

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList());
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        // Lets the browser read the download file name on cross-origin requests
        configuration.setExposedHeaders(List.of("Content-Disposition"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);
        
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    /** Dedicated management port (empty = actuator shares the main port). Never published by compose. */
    @Value("${management.server.port:#{null}}")
    private Integer managementPort;

    /**
     * Actuator requests that arrive on the separate, internal-only management port (monitoring
     * profile). Matches on the connector's local port, so nothing on the main port can match it.
     */
    private boolean isInternalManagementRequest(jakarta.servlet.http.HttpServletRequest request) {
        return managementPort != null && managementPort > 0
                && request.getLocalPort() == managementPort
                && request.getRequestURI().startsWith("/api/v1/actuator/");
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http.cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(exceptions -> exceptions
                .authenticationEntryPoint((request, response, authException) -> {
                    response.setStatus(jakarta.servlet.http.HttpServletResponse.SC_UNAUTHORIZED);
                    response.setContentType("application/json");
                    response.setCharacterEncoding("UTF-8");
                    response.getWriter().write("{\"error\": \"Unauthorized\", \"message\": \"Phiên làm việc đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.\"}");
                })
            )
            .authorizeHttpRequests(auth -> 
                auth.requestMatchers(
                        "/api/v1/auth/login",
                        "/api/v1/auth/refresh-token",
                        "/api/v1/auth/forgot-password",
                        "/api/v1/auth/verify-otp",
                        "/api/v1/auth/reset-password").permitAll()
                    .requestMatchers("/api/v1/integrations/github/webhook").permitAll()
                    // WebSocket handshake authenticates via the ?token= access token in the handler
                    .requestMatchers("/api/v1/ws/**").permitAll()
                    .requestMatchers("/api/v1/actuator/health", "/api/v1/actuator/health/**", "/api/v1/actuator/info").permitAll()
                    .requestMatchers((org.springframework.security.web.util.matcher.RequestMatcher)
                            this::isInternalManagementRequest).permitAll()
                    .requestMatchers("/api/v1/actuator/**").hasRole("ADMIN")
                    .requestMatchers("/api/v1/v3/api-docs/**", "/api/v1/swagger-ui/**", "/api/v1/swagger-ui.html")
                        .access((authentication, ctx) -> new org.springframework.security.authorization.AuthorizationDecision(springdocEnabled))
                    .requestMatchers("/error").permitAll()
                    .anyRequest().authenticated()
            );
        http.addFilterBefore(demoLockdownFilter, UsernamePasswordAuthenticationFilter.class);
        http.addFilterBefore(authRateLimitFilter, UsernamePasswordAuthenticationFilter.class);
        http.addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
