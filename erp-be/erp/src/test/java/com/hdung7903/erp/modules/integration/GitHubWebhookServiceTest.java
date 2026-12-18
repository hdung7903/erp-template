package com.hdung7903.erp.modules.integration;

import com.hdung7903.erp.modules.integration.entity.IssueLink;
import com.hdung7903.erp.modules.integration.repository.IssueLinkRepository;
import com.hdung7903.erp.modules.integration.service.GitHubWebhookService;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class GitHubWebhookServiceTest {

    @Mock IssueRepository issueRepository;
    @Mock IssueLinkRepository linkRepository;
    GitHubWebhookService service;
    Issue issue;

    @BeforeEach
    void setUp() {
        service = new GitHubWebhookService(issueRepository, linkRepository);
        ReflectionTestUtils.setField(service, "secret", "s3cret");
        issue = Issue.builder().id(UUID.randomUUID()).issueKey("HDW-12").build();
    }

    private static String sign(String secret, byte[] body) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return "sha256=" + HexFormat.of().formatHex(mac.doFinal(body));
    }

    @Test
    void signatureMustMatch() throws Exception {
        byte[] body = "{}".getBytes(StandardCharsets.UTF_8);
        assertTrue(service.verifySignature(body, sign("s3cret", body)));
        assertFalse(service.verifySignature(body, sign("other", body)));
        assertFalse(service.verifySignature(body, null));
        assertFalse(service.verifySignature(body, "sha1=abc"));
        ReflectionTestUtils.setField(service, "secret", "");
        assertFalse(service.verifySignature(body, sign("x", body)));
    }

    @Test
    void extractsDistinctKeysOnly() {
        Set<String> keys = GitHubWebhookService.extractKeys("fix HDW-12 and ACM-3, again HDW-12", "feature/HDW-99-login", "lowercase abc-1 only");
        assertEquals(Set.of("HDW-12", "ACM-3", "HDW-99"), keys);
    }

    @Test
    void pushCreatesCommitLinkForKnownIssuesOnly() {
        when(issueRepository.findByIssueKey("HDW-12")).thenReturn(Optional.of(issue));
        when(issueRepository.findByIssueKey("XXX-1")).thenReturn(Optional.empty());
        when(linkRepository.findByIssueIdAndLinkTypeAndRef(any(), any(), any())).thenReturn(Optional.empty());
        String payload = """
                {"commits":[{"id":"abcdef1234567","message":"HDW-12 add login\\n\\nrefs XXX-1","url":"http://g/c","author":{"name":"Dev"}}]}""";

        int n = service.handle("push", payload.getBytes(StandardCharsets.UTF_8));

        assertEquals(1, n);
        ArgumentCaptor<IssueLink> cap = ArgumentCaptor.forClass(IssueLink.class);
        verify(linkRepository).save(cap.capture());
        assertEquals("COMMIT", cap.getValue().getLinkType());
        assertEquals("abcdef1", cap.getValue().getRef());
        assertEquals("HDW-12 add login", cap.getValue().getTitle());
    }

    @Test
    void mergedPullRequestUpdatesExistingLink() {
        IssueLink existing = IssueLink.builder().issue(issue).linkType("PULL_REQUEST").ref("#7").state("OPEN").build();
        when(issueRepository.findByIssueKey("HDW-12")).thenReturn(Optional.of(issue));
        when(linkRepository.findByIssueIdAndLinkTypeAndRef(issue.getId(), "PULL_REQUEST", "#7")).thenReturn(Optional.of(existing));
        String payload = """
                {"pull_request":{"number":7,"title":"HDW-12 login","state":"closed","merged":true,"html_url":"http://g/pr/7","user":{"login":"dev"},"head":{"ref":"feature/x"}}}""";

        assertEquals(1, service.handle("pull_request", payload.getBytes(StandardCharsets.UTF_8)));
        assertEquals("MERGED", existing.getState());
        verify(linkRepository).save(existing);
    }

    @Test
    void unknownEventsAreIgnoredAndBadJsonRejected() {
        assertEquals(0, service.handle("star", "{}".getBytes(StandardCharsets.UTF_8)));
        assertThrows(IllegalArgumentException.class, () -> service.handle("push", "not json".getBytes(StandardCharsets.UTF_8)));
    }
}
