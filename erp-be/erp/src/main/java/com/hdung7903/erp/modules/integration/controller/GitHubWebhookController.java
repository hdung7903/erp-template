package com.hdung7903.erp.modules.integration.controller;

import com.hdung7903.erp.modules.integration.dto.IssueLinkDto;
import com.hdung7903.erp.modules.integration.service.GitHubWebhookService;
import com.hdung7903.erp.modules.project.service.ProjectAccessService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class GitHubWebhookController {

    private final GitHubWebhookService webhookService;
    private final ProjectAccessService access;

    /** Public endpoint: authenticity is established by the HMAC signature, not by a JWT. */
    @PostMapping("/integrations/github/webhook")
    public ResponseEntity<Map<String, Object>> webhook(
            @RequestHeader(value = "X-GitHub-Event", required = false) String event,
            @RequestHeader(value = "X-Hub-Signature-256", required = false) String signature,
            @RequestBody byte[] body) {
        if (!webhookService.isConfigured()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("error", "Webhook chưa được cấu hình."));
        }
        if (!webhookService.verifySignature(body, signature)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Chữ ký không hợp lệ."));
        }
        if ("ping".equals(event)) {
            return ResponseEntity.ok(Map.of("pong", true));
        }
        return ResponseEntity.ok(Map.of("linked", webhookService.handle(event, body)));
    }

    @GetMapping("/issues/{issueId}/links")
    public List<IssueLinkDto> links(@PathVariable UUID issueId,
                                 @AuthenticationPrincipal CustomUserDetails principal) {
        access.assertCanAccess(webhookService.projectIdOfIssue(issueId), principal);
        return webhookService.linksFor(issueId);
    }
}
