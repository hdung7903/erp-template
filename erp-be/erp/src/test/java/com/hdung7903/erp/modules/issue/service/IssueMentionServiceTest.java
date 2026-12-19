package com.hdung7903.erp.modules.issue.service;

import com.hdung7903.erp.modules.issue.dto.IssueCommentDto;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.entity.IssueComment;
import com.hdung7903.erp.modules.issue.repository.IssueCommentMentionRepository;
import com.hdung7903.erp.modules.issue.repository.IssueCommentRepository;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.notification.service.NotificationService;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.entity.ProjectMember;
import com.hdung7903.erp.modules.project.repository.ProjectMemberRepository;
import com.hdung7903.erp.modules.user.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class IssueMentionServiceTest {

    @Mock IssueRepository issueRepository;
    @Mock IssueCommentRepository issueCommentRepository;
    @Mock IssueCommentMentionRepository mentionRepository;
    @Mock ProjectMemberRepository projectMemberRepository;
    @Mock NotificationService notificationService;
    @InjectMocks IssueService service;

    private final UUID issueId = UUID.randomUUID();
    private final UUID projectId = UUID.randomUUID();
    private User author;
    private User bob;
    private User carol;

    private static User user(String name, String email) {
        return User.builder().id(UUID.randomUUID()).fullName(name).email(email).build();
    }

    @BeforeEach
    void setUp() {
        author = user("Alice", "alice@corp.com");
        bob = user("Bob", "bob@corp.com");
        carol = user("Carol", "carol@corp.com"); // exists but is NOT a project member
        Project project = new Project();
        project.setId(projectId);
        Issue issue = new Issue();
        issue.setId(issueId);
        issue.setIssueKey("P-1");
        issue.setProject(project);
        when(issueRepository.findById(issueId)).thenReturn(Optional.of(issue));
        when(issueCommentRepository.save(any(IssueComment.class))).thenAnswer(i -> i.getArgument(0));
        when(projectMemberRepository.findByProjectId(projectId)).thenReturn(List.of(
                ProjectMember.builder().user(author).build(), ProjectMember.builder().user(bob).build()));
    }

    @Test
    void mentionsOnlyProjectMembersAndNotifiesThem() {
        IssueCommentDto dto = service.addComment(issueId, "ping @bob and @carol and @alice", author);

        assertThat(dto.getMentions()).extracting("handle").containsExactlyInAnyOrder("bob", "alice");
        verify(notificationService).createNotification(eq(bob), anyString(), contains("P-1"), eq("ISSUE"), eq(issueId));
        // non-member never notified; self-mention does not notify the author
        verify(notificationService, never()).createNotification(eq(carol), any(), any(), any(), any());
        verify(notificationService, never()).createNotification(eq(author), any(), any(), any(), any());
        verify(mentionRepository, times(2)).save(any());
    }

    @Test
    void noMentionsMeansNoNotifications() {
        IssueCommentDto dto = service.addComment(issueId, "just text, mail me at x@y.com", author);
        assertThat(dto.getMentions()).isEmpty();
        verifyNoInteractions(notificationService);
    }
}
