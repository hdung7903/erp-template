package com.hdung7903.erp.modules.integration.service;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.hdung7903.erp.modules.integration.dto.IssueLinkDto;
import com.hdung7903.erp.modules.integration.entity.IssueLink;
import com.hdung7903.erp.modules.integration.repository.IssueLinkRepository;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Links GitHub commits and pull requests to issues by scanning for keys like HDW-123. */
@Slf4j
@Service
@RequiredArgsConstructor
public class GitHubWebhookService {

    static final Pattern ISSUE_KEY = Pattern.compile("\\b([A-Z][A-Z0-9]{1,9}-\\d+)\\b");

    private final IssueRepository issueRepository;
    private final IssueLinkRepository linkRepository;
    // Spring Boot 4 auto-configures Jackson 3; this service only needs plain tree parsing.
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${app.github.webhook-secret:}")
    private String secret;

    public boolean isConfigured() {
        return secret != null && !secret.isBlank();
    }

    /** Constant-time check of the X-Hub-Signature-256 header against the raw body. */
    public boolean verifySignature(byte[] body, String header) {
        if (!isConfigured() || header == null || !header.startsWith("sha256=")) return false;
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String expected = "sha256=" + HexFormat.of().formatHex(mac.doFinal(body));
            return MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), header.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            return false;
        }
    }

    public static Set<String> extractKeys(String... texts) {
        Set<String> keys = new LinkedHashSet<>();
        for (String t : texts) {
            if (t == null) continue;
            Matcher m = ISSUE_KEY.matcher(t);
            while (m.find()) keys.add(m.group(1));
        }
        return keys;
    }

    /** @return number of issue links created or updated */
    @Transactional
    public int handle(String event, byte[] body) {
        JsonNode root;
        try {
            root = objectMapper.readTree(body);
        } catch (Exception e) {
            throw new IllegalArgumentException("Payload không hợp lệ.");
        }
        return switch (event == null ? "" : event) {
            case "push" -> handlePush(root);
            case "pull_request" -> handlePullRequest(root);
            default -> 0;
        };
    }

    private int handlePush(JsonNode root) {
        int count = 0;
        for (JsonNode c : root.path("commits")) {
            String message = c.path("message").asText("");
            String sha = c.path("id").asText("");
            String title = message.lines().findFirst().orElse("");
            for (String key : extractKeys(message)) {
                count += upsert(key, "COMMIT", sha.length() > 7 ? sha.substring(0, 7) : sha, title,
                        c.path("url").asText(null), c.path("author").path("name").asText(null), null);
            }
        }
        return count;
    }

    private int handlePullRequest(JsonNode root) {
        JsonNode pr = root.path("pull_request");
        if (pr.isMissingNode()) return 0;
        String state = pr.path("merged").asBoolean(false) ? "MERGED"
                : "closed".equals(pr.path("state").asText()) ? "CLOSED" : "OPEN";
        String title = pr.path("title").asText("");
        int count = 0;
        for (String key : extractKeys(title, pr.path("body").asText(null), pr.path("head").path("ref").asText(null))) {
            count += upsert(key, "PULL_REQUEST", "#" + pr.path("number").asInt(), title,
                    pr.path("html_url").asText(null), pr.path("user").path("login").asText(null), state);
        }
        return count;
    }

    private int upsert(String issueKey, String type, String ref, String title, String url, String author, String state) {
        Optional<Issue> issue = issueRepository.findByIssueKey(issueKey);
        if (issue.isEmpty()) return 0;
        IssueLink link = linkRepository.findByIssueIdAndLinkTypeAndRef(issue.get().getId(), type, ref)
                .orElseGet(() -> IssueLink.builder().issue(issue.get()).linkType(type).ref(ref).build());
        link.setTitle(truncate(title, 500));
        link.setUrl(truncate(url, 500));
        link.setAuthor(truncate(author, 150));
        link.setState(state);
        link.setUpdatedAt(LocalDateTime.now());
        linkRepository.save(link);
        return 1;
    }

    private static String truncate(String s, int max) {
        return s == null || s.length() <= max ? s : s.substring(0, max);
    }

    @Transactional(readOnly = true)
    public UUID projectIdOfIssue(UUID issueId) {
        return issueRepository.findById(issueId)
                .orElseThrow(() -> new java.util.NoSuchElementException("Công việc không tồn tại."))
                .getProject().getId();
    }

    @Transactional(readOnly = true)
    public List<IssueLinkDto> linksFor(UUID issueId) {
        return linkRepository.findByIssueIdOrderByCreatedAtDesc(issueId).stream()
                .map(l -> IssueLinkDto.builder().id(l.getId()).linkType(l.getLinkType()).ref(l.getRef())
                        .title(l.getTitle()).url(l.getUrl()).author(l.getAuthor()).state(l.getState())
                        .updatedAt(l.getUpdatedAt()).build()).toList();
    }
}
