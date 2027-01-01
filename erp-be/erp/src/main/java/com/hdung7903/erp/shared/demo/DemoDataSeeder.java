package com.hdung7903.erp.shared.demo;

import com.hdung7903.erp.modules.billing.entity.Client;
import com.hdung7903.erp.modules.billing.entity.ClientContract;
import com.hdung7903.erp.modules.billing.entity.ContractMilestone;
import com.hdung7903.erp.modules.billing.repository.ClientContractRepository;
import com.hdung7903.erp.modules.billing.repository.ClientRepository;
import com.hdung7903.erp.modules.billing.repository.ContractMilestoneRepository;
import com.hdung7903.erp.modules.release.entity.Release;
import com.hdung7903.erp.modules.release.repository.ReleaseRepository;
import com.hdung7903.erp.modules.issue.entity.IssueStatusHistory;
import com.hdung7903.erp.modules.issue.repository.IssueStatusHistoryRepository;
import com.hdung7903.erp.modules.chat.entity.ChatChannel;
import com.hdung7903.erp.modules.chat.entity.ChatChannelMember;
import com.hdung7903.erp.modules.chat.repository.ChatChannelMemberRepository;
import com.hdung7903.erp.modules.chat.repository.ChatChannelRepository;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.entity.ProjectMember;
import com.hdung7903.erp.modules.project.entity.Sprint;
import com.hdung7903.erp.modules.project.repository.ProjectMemberRepository;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.project.repository.SprintRepository;
import com.hdung7903.erp.modules.resource.entity.Allocation;
import com.hdung7903.erp.modules.resource.repository.AllocationRepository;
import com.hdung7903.erp.modules.user.entity.Department;
import com.hdung7903.erp.modules.user.entity.JobLevel;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.DepartmentRepository;
import com.hdung7903.erp.modules.user.repository.JobLevelRepository;
import com.hdung7903.erp.modules.user.repository.RoleRepository;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import com.hdung7903.erp.modules.worklog.entity.WorkLog;
import com.hdung7903.erp.modules.worklog.repository.WorkLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Seeds a realistic software-company dataset (projects, sprints, issues, worklogs) so a fresh
 * deployment is not empty. Opt-in via {@code app.demo.enabled=true}; idempotent (does nothing if
 * a project already exists).
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.demo.enabled", havingValue = "true")
public class DemoDataSeeder implements ApplicationRunner {

    static final String DEMO_PASSWORD = "123456789";

    private final ProjectRepository projectRepository;
    private final SprintRepository sprintRepository;
    private final IssueRepository issueRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final WorkLogRepository workLogRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final DepartmentRepository departmentRepository;
    private final JobLevelRepository jobLevelRepository;
    private final ChatChannelRepository channelRepository;
    private final ChatChannelMemberRepository channelMemberRepository;
    private final AllocationRepository allocationRepository;
    private final ClientRepository clientRepository;
    private final ClientContractRepository contractRepository;
    private final ContractMilestoneRepository milestoneRepository;
    private final ReleaseRepository releaseRepository;
    private final IssueStatusHistoryRepository statusHistoryRepository;
    private final com.hdung7903.erp.modules.user.repository.UserSkillRepository skillRepository;
    private final com.hdung7903.erp.modules.issue.repository.IssueRelationRepository relationRepository;
    private final com.hdung7903.erp.modules.ticket.repository.TicketRepository ticketRepository;
    private final PasswordEncoder passwordEncoder;
    private final DemoPayrollSeeder payrollSeeder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        ensureBaseAccounts();
        if (projectRepository.count() > 0) {
            seedAllocations(LocalDate.now());
            seedBilling(LocalDate.now());
            seedReleases(LocalDate.now());
            seedStatusHistory();
            seedSkills();
            ensureRanks();
            seedRelationsAndSubtasks();
            seedServiceDesk();
            payrollSeeder.seed(LocalDate.now());
            log.info("Demo seeder: projects already exist, only ensured allocations");
            return;
        }
        User pm = userRepository.findByEmail("pm@hdung7903.id.vn").orElse(null);
        User dev = userRepository.findByEmail("dev@hdung7903.id.vn").orElse(null);
        if (pm == null || dev == null) {
            log.warn("Demo seeder skipped: base demo accounts missing");
            return;
        }

        UUID devDept = UUID.fromString("22222222-2222-2222-2222-222222222222");
        UUID qaDept = UUID.fromString("44444444-4444-4444-4444-444444444444");
        Department dDev = departmentRepository.findById(devDept).orElse(null);
        Department dQa = departmentRepository.findById(qaDept).orElse(null);
        JobLevel mid = jobLevelRepository.findById(UUID.fromString("dddddddd-dddd-dddd-dddd-dddddddddddd")).orElse(null);
        JobLevel jun = jobLevelRepository.findById(UUID.fromString("eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee")).orElse(null);
        JobLevel lead = jobLevelRepository.findById(UUID.fromString("cccccccc-cccc-cccc-cccc-cccccccccccc")).orElse(null);

        User linh = ensureUser("linh.tran@hdung7903.id.vn", "Trần Khánh Linh", dDev, lead);
        User nam = ensureUser("nam.le@hdung7903.id.vn", "Lê Hoài Nam", dDev, mid);
        User an = ensureUser("an.pham@hdung7903.id.vn", "Phạm Thu An", dQa, mid);
        User huy = ensureUser("huy.vo@hdung7903.id.vn", "Võ Quốc Huy", dDev, jun);
        List<User> team = List.of(dev, linh, nam, an, huy);

        // ---- Project 1: HDW (current: 2 closed sprints, 1 active, 1 planned) ----
        LocalDate today = LocalDate.now();
        Project hdw = projectRepository.save(Project.builder()
                .name("HDWorkspace Platform").projectKey("HDW")
                .description("Nền tảng quản lý dự án nội bộ: board, backlog, timesheet và chi phí.")
                .status("ACTIVE").methodology("SCRUM")
                .startDate(today.minusWeeks(8)).endDate(today.plusWeeks(8)).build());
        addMembers(hdw, pm, "SCRUM_MASTER", "PRODUCT_OWNER", team);

        Sprint s1 = sprint(hdw, "Sprint 1", "Khởi tạo hệ thống & đăng nhập", today.minusWeeks(6), today.minusWeeks(4), "COMPLETED");
        Sprint s2 = sprint(hdw, "Sprint 2", "Board và quản lý issue", today.minusWeeks(4), today.minusWeeks(2), "COMPLETED");
        Sprint s3 = sprint(hdw, "Sprint 3", "Timesheet, báo cáo và chi phí", today.minusWeeks(2).plusDays(1), today.plusDays(1), "ACTIVE");
        Sprint s4 = sprint(hdw, "Sprint 4", "Release 1.0", today.plusDays(2), today.plusWeeks(2).plusDays(2), "PLANNING");

        List<Issue> all = new ArrayList<>();
        int n = 1;
        String[][] done1 = {
            {"Thiết lập CI/CD pipeline", "TASK", "5"}, {"Đăng nhập JWT và refresh token", "STORY", "8"},
            {"Phân quyền theo vai trò", "STORY", "8"}, {"Thiết kế schema database", "TASK", "5"}};
        String[][] done2 = {
            {"Kanban board kéo thả", "STORY", "8"}, {"Tạo và sửa issue", "STORY", "5"},
            {"Bình luận trên issue", "STORY", "3"}, {"Lỗi mất thứ tự cột khi tải lại", "BUG", "2"},
            {"Bộ lọc theo assignee", "STORY", "3"}};
        for (String[] r : done1) all.add(issue(hdw, s1, "HDW-" + n++, r, "DONE", team, today.minusWeeks(4).minusDays(2), pm));
        for (String[] r : done2) all.add(issue(hdw, s2, "HDW-" + n++, r, "DONE", team, today.minusWeeks(2).minusDays(2), pm));
        // sprint 3 active: mixed statuses
        String[][] s3Issues = {
            {"Nhập giờ làm (worklog) trên issue", "STORY", "5", "DONE"},
            {"Bảng chấm công cá nhân theo tuần", "STORY", "5", "DONE"},
            {"Báo cáo chi phí dự án theo job level", "STORY", "8", "IN_REVIEW"},
            {"Burndown chart hiển thị sai ngày cuối", "BUG", "2", "IN_PROGRESS"},
            {"Hoàn thành sprint và chuyển issue dang dở", "STORY", "5", "IN_PROGRESS"},
            {"Xuất timesheet ra CSV", "TASK", "3", "TODO"},
            {"Thông báo khi được giao issue", "STORY", "5", "TODO"}};
        for (int i = 0; i < s3Issues.length; i++) {
            String[] r = s3Issues[i];
            Issue is = issue(hdw, s3, "HDW-" + n++, r, r[3], team, today.minusDays(i < 2 ? 3 : 0), pm);
            all.add(is);
        }
        String[][] s4Issues = {
            {"Tài liệu API với OpenAPI", "TASK", "3"}, {"Dark mode", "STORY", "5"}, {"Dashboard cho Project Manager", "STORY", "8"}};
        for (String[] r : s4Issues) all.add(issue(hdw, s4, "HDW-" + n++, r, "TODO", team, today, pm));
        String[][] backlog = {
            {"Tích hợp GitHub webhook", "STORY", "8"}, {"Quản lý khách hàng và hợp đồng", "EPIC", "21"},
            {"Lập kế hoạch nguồn lực theo tuần", "STORY", "13"}, {"Release notes tự động", "STORY", "5"},
            {"Tìm kiếm toàn cục issue", "STORY", "5"}, {"Sửa lỗi múi giờ trong lịch", "BUG", "2"}};
        for (String[] r : backlog) all.add(issue(hdw, null, "HDW-" + n++, r, "BACKLOG", team, today, pm));
        issueRepository.saveAll(all);

        // ---- Project 2: SHOP (smaller) ----
        Project shop = projectRepository.save(Project.builder()
                .name("Cửa hàng trực tuyến Acme").projectKey("ACM")
                .description("Dự án khách hàng: website thương mại điện tử (Kanban).")
                .status("ACTIVE").methodology("KANBAN")
                .startDate(today.minusWeeks(3)).endDate(today.plusWeeks(6)).build());
        addMembers(shop, pm, "SCRUM_MASTER", "PRODUCT_OWNER", List.of(linh, huy, an));
        Sprint a1 = sprint(shop, "Sprint 1", "MVP giỏ hàng và thanh toán", today.minusWeeks(1), today.plusWeeks(1), "ACTIVE");
        List<Issue> acm = new ArrayList<>();
        String[][] shopIssues = {
            {"Trang danh sách sản phẩm", "STORY", "5", "DONE"}, {"Giỏ hàng", "STORY", "8", "IN_PROGRESS"},
            {"Tích hợp cổng thanh toán", "STORY", "13", "TODO"}, {"Ảnh sản phẩm tải chậm", "BUG", "3", "IN_REVIEW"}};
        int m = 1;
        for (String[] r : shopIssues) acm.add(issue(shop, a1, "ACM-" + m++, r, r[3], List.of(linh, huy, an), today.minusDays(2), pm));
        issueRepository.saveAll(acm);

        // ---- Worklogs: spread over the last 3 weeks on in-progress / done issues ----
        List<WorkLog> logs = new ArrayList<>();
        List<Issue> worked = new ArrayList<>();
        for (Issue i : all) if (i.getAssignee() != null && !"BACKLOG".equals(i.getStatus()) && !"TODO".equals(i.getStatus())) worked.add(i);
        worked.addAll(acm.stream().filter(i -> !"TODO".equals(i.getStatus())).toList());
        int k = 0;
        for (LocalDate d = today.minusWeeks(3); !d.isAfter(today); d = d.plusDays(1)) {
            if (d.getDayOfWeek() == DayOfWeek.SATURDAY || d.getDayOfWeek() == DayOfWeek.SUNDAY) continue;
            for (User u : team) {
                List<Issue> mine = worked.stream().filter(i -> u.equals(i.getAssignee())).toList();
                if (mine.isEmpty()) continue;
                Issue target = mine.get(k++ % mine.size());
                double hours = 4 + (k % 4); // 4..7h
                logs.add(WorkLog.builder().issue(target).user(u).workDate(d)
                        .hours(BigDecimal.valueOf(hours)).description("Phát triển / review").build());
            }
        }
        workLogRepository.saveAll(logs);
        for (Issue i : worked) {
            BigDecimal sum = logs.stream().filter(l -> l.getIssue() == i)
                    .map(WorkLog::getHours).reduce(BigDecimal.ZERO, BigDecimal::add);
            i.setActualHours(sum);
        }
        issueRepository.saveAll(worked);

        seedAllocations(today);
        seedBilling(today);
        seedReleases(today);
        seedStatusHistory();
        seedSkills();
        ensureRanks();
        seedRelationsAndSubtasks();
        seedServiceDesk();
        payrollSeeder.seed(today);

        // ---- Chat channels ----
        for (Project p : List.of(hdw, shop)) {
            ChatChannel ch = channelRepository.save(ChatChannel.builder().name(p.getProjectKey().toLowerCase() + "-general").project(p).build());
            List<User> members = new ArrayList<>(projectMemberRepository.findAll().stream()
                    .filter(pm2 -> pm2.getProject().getId().equals(p.getId())).map(ProjectMember::getUser).toList());
            for (User u : members) channelMemberRepository.save(ChatChannelMember.builder().channel(ch).user(u).build());
        }
        log.info("Demo data seeded: 2 projects, {} issues, {} worklogs", all.size() + acm.size(), logs.size());
    }

    /** Idempotent: synthesises plausible transitions so CFD and cycle-time charts have data. */
    private void seedStatusHistory() {
        if (statusHistoryRepository.count() > 0) return;
        LocalDateTime now = LocalDateTime.now();
        List<IssueStatusHistory> rows = new ArrayList<>();
        for (Issue i : issueRepository.findAll()) {
            LocalDateTime created = i.getCreatedAt() != null ? i.getCreatedAt() : now.minusDays(7);
            int jitter = Math.abs(i.getIssueKey().hashCode()) % 4; // 0..3 days, deterministic
            String first = "BACKLOG".equals(i.getStatus()) ? "BACKLOG" : "TODO";
            rows.add(IssueStatusHistory.builder().issue(i).toStatus(first).changedAt(created).build());
            LocalDateTime end = "DONE".equals(i.getStatus()) ? i.getUpdatedAt() : now;
            LocalDateTime start = end.minusDays(2 + jitter);
            if (start.isBefore(created.plusHours(6))) start = created.plusHours(6);
            switch (i.getStatus()) {
                case "IN_PROGRESS" -> rows.add(IssueStatusHistory.builder().issue(i).fromStatus("TODO").toStatus("IN_PROGRESS").changedAt(now.minusDays(1 + jitter % 3)).build());
                case "IN_REVIEW" -> {
                    rows.add(IssueStatusHistory.builder().issue(i).fromStatus("TODO").toStatus("IN_PROGRESS").changedAt(now.minusDays(4)).build());
                    rows.add(IssueStatusHistory.builder().issue(i).fromStatus("IN_PROGRESS").toStatus("IN_REVIEW").changedAt(now.minusDays(1)).build());
                }
                case "DONE" -> {
                    rows.add(IssueStatusHistory.builder().issue(i).fromStatus("TODO").toStatus("IN_PROGRESS").changedAt(start).build());
                    rows.add(IssueStatusHistory.builder().issue(i).fromStatus("IN_PROGRESS").toStatus("DONE").changedAt(end).build());
                }
                default -> { }
            }
        }
        statusHistoryRepository.saveAll(rows);
    }

    /** Idempotent: v1.0.0 (released) from sprints 1-2, v1.1.0 (planned) from the active sprint. */
    private void seedReleases(LocalDate today) {
        if (releaseRepository.count() > 0) return;
        Project hdw = projectRepository.findByProjectKey("HDW").orElse(null);
        if (hdw == null) return;
        List<Issue> issues = issueRepository.findByProjectId(hdw.getId());
        Release v1 = Release.builder().project(hdw).version("1.0.0").name("Nền tảng cơ bản")
                .description("Đăng nhập, phân quyền, Kanban board và quản lý issue.")
                .status("RELEASED").releaseDate(today.minusWeeks(2)).build();
        Release v11 = Release.builder().project(hdw).version("1.1.0").name("Timesheet và chi phí")
                .description("Ghi nhận giờ làm, báo cáo chi phí và burndown.").releaseDate(today.plusWeeks(2)).build();
        for (Issue i : issues) {
            if (i.getSprint() == null) continue;
            String sprint = i.getSprint().getName();
            if ("Sprint 1".equals(sprint) || "Sprint 2".equals(sprint)) v1.getIssues().add(i);
            else if ("Sprint 3".equals(sprint)) v11.getIssues().add(i);
        }
        releaseRepository.save(v1);
        releaseRepository.save(v11);
    }

    /** Idempotent: only runs when no clients exist and the demo projects are present. */
    private void seedBilling(LocalDate today) {
        if (clientRepository.count() > 0) return;
        Project hdw = projectRepository.findByProjectKey("HDW").orElse(null);
        Project shop = projectRepository.findByProjectKey("ACM").orElse(null);
        if (hdw == null || shop == null) return;
        Client acme = clientRepository.save(Client.builder().name("Acme Retail JSC").contactPerson("Nguyễn Minh Châu")
                .email("chau.nguyen@acme-retail.example").phone("0901234567").taxCode("0312345678")
                .address("Quận 1, TP. Hồ Chí Minh").build());
        Client beta = clientRepository.save(Client.builder().name("Beta Logistics Co.").contactPerson("Trần Quốc Bảo")
                .email("bao.tran@beta-logistics.example").phone("0907654321").taxCode("0109876543")
                .address("Cầu Giấy, Hà Nội").build());
        ClientContract fixed = contractRepository.save(ClientContract.builder().client(acme).project(shop)
                .name("Xây dựng website thương mại điện tử").contractType("FIXED_PRICE")
                .fixedValue(java.math.BigDecimal.valueOf(300_000_000L))
                .startDate(today.minusWeeks(3)).endDate(today.plusWeeks(6)).build());
        milestone(fixed, "Đặt cọc 30%", 90_000_000L, today.minusWeeks(3), "PAID");
        milestone(fixed, "Hoàn thành giỏ hàng", 120_000_000L, today.minusDays(3), "INVOICED");
        milestone(fixed, "Nghiệm thu và bàn giao", 90_000_000L, today.plusWeeks(6), "PLANNED");
        contractRepository.save(ClientContract.builder().client(beta).project(hdw)
                .name("Phát triển nền tảng quản lý (T&M)").contractType("TIME_MATERIALS")
                .hourlyRate(java.math.BigDecimal.valueOf(450_000L)).startDate(today.minusWeeks(8)).build());
    }

    private void milestone(ClientContract c, String name, long amount, LocalDate due, String status) {
        milestoneRepository.save(ContractMilestone.builder().contract(c).name(name)
                .amount(java.math.BigDecimal.valueOf(amount)).dueDate(due).status(status).build());
    }

    /** Idempotent: only runs when no allocations exist and the demo projects/users are present. */
    private void seedAllocations(LocalDate today) {
        if (allocationRepository.count() > 0) return;
        Project hdw = projectRepository.findByProjectKey("HDW").orElse(null);
        Project shop = projectRepository.findByProjectKey("ACM").orElse(null);
        User dev = userRepository.findByEmail("dev@hdung7903.id.vn").orElse(null);
        User linh = userRepository.findByEmail("linh.tran@hdung7903.id.vn").orElse(null);
        User nam = userRepository.findByEmail("nam.le@hdung7903.id.vn").orElse(null);
        User an = userRepository.findByEmail("an.pham@hdung7903.id.vn").orElse(null);
        User huy = userRepository.findByEmail("huy.vo@hdung7903.id.vn").orElse(null);
        if (hdw == null || shop == null || dev == null || linh == null || nam == null || an == null || huy == null) return;
        LocalDate from = today.minusWeeks(2), to = today.plusWeeks(6);
        allocate(dev, hdw, 80, from, to, "Backend");
        allocate(linh, hdw, 60, from, to, "Tech Lead");
        allocate(linh, shop, 60, from, to, "Tech Lead"); // intentionally overbooked
        allocate(nam, hdw, 100, from, to, "Frontend");
        allocate(an, hdw, 50, from, to, "QA");
        allocate(an, shop, 40, from, to, "QA");
        allocate(huy, shop, 70, from, to, "Developer");
    }

    private void allocate(User u, Project p, int pct, LocalDate from, LocalDate to, String role) {
        allocationRepository.save(Allocation.builder().user(u).project(p).percent(pct)
                .startDate(from).endDate(to).role(role).build());
    }

    /**
     * Migration V29 disables the publicly-known seeded accounts; in demo mode they are (re)activated
     * here with the demo password, or created if missing.
     */
    private void ensureBaseAccounts() {
        String[][] base = {
            {"admin@hdung7903.id.vn", "Nguyễn Giám Đốc", "d1a8fb21-127e-4b4d-bb8e-0fde6b3a2a21", "00000000-0000-0000-0000-000000000001", "11111111-1111-1111-1111-111111111111", "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"},
            {"hr@hdung7903.id.vn", "Lê Nhân Sự", "d2a8fb21-127e-4b4d-bb8e-0fde6b3a2a22", "00000000-0000-0000-0000-000000000002", "33333333-3333-3333-3333-333333333333", "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"},
            {"pm@hdung7903.id.vn", "Phạm Quản Trị", "d3a8fb21-127e-4b4d-bb8e-0fde6b3a2a23", "00000000-0000-0000-0000-000000000003", "22222222-2222-2222-2222-222222222222", "cccccccc-cccc-cccc-cccc-cccccccccccc"},
            {"dev@hdung7903.id.vn", "Nguyễn Lập Trình", "d4a8fb21-127e-4b4d-bb8e-0fde6b3a2a24", "00000000-0000-0000-0000-000000000004", "22222222-2222-2222-2222-222222222222", "dddddddd-dddd-dddd-dddd-dddddddddddd"}};
        for (String[] b : base) {
            User existing = userRepository.findByEmail(b[0]).orElse(null);
            if (existing != null) {
                if ("!DISABLED".equals(existing.getPasswordHash())) {
                    existing.setPasswordHash(passwordEncoder.encode(DEMO_PASSWORD));
                    existing.setStatus("ACTIVE");
                    existing.setRequirePasswordChange(false);
                    userRepository.save(existing);
                }
                continue;
            }
            var role = roleRepository.findById(UUID.fromString(b[3])).orElse(null);
            if (role == null) continue;
            userRepository.save(User.builder()
                    .email(b[0]).fullName(b[1])
                    .passwordHash(passwordEncoder.encode(DEMO_PASSWORD))
                    .role(role)
                    .department(departmentRepository.findById(UUID.fromString(b[4])).orElse(null))
                    .level(jobLevelRepository.findById(UUID.fromString(b[5])).orElse(null))
                    .joinDate(LocalDate.now().minusYears(2))
                    .requirePasswordChange(false).build());
        }
    }

    private User ensureUser(String email, String name, Department dept, JobLevel level) {
        return userRepository.findByEmail(email).orElseGet(() -> userRepository.save(User.builder()
                .email(email).fullName(name)
                .passwordHash(passwordEncoder.encode(DEMO_PASSWORD))
                .role(roleRepository.findByName("DEVELOPER").orElseThrow())
                .department(dept).level(level)
                .joinDate(LocalDate.now().minusMonths(6))
                .requirePasswordChange(false).build()));
    }

    private void addMembers(Project p, User pm, String pmRole, String poRole, List<User> devs) {
        projectMemberRepository.save(ProjectMember.builder().project(p).user(pm).projectRole(pmRole).build());
        for (User u : devs) {
            projectMemberRepository.save(ProjectMember.builder().project(p).user(u).projectRole("DEVELOPER").build());
        }
    }

    private Sprint sprint(Project p, String name, String goal, LocalDate start, LocalDate end, String status) {
        return sprintRepository.save(Sprint.builder().project(p).name(name).goal(goal)
                .startDate(start.atStartOfDay()).endDate(end.atTime(23, 59)).status(status).build());
    }

    private Issue issue(Project p, Sprint s, String key, String[] r, String status, List<User> team,
                        LocalDate updated, User reporter) {
        int idx = Math.abs(key.hashCode()) % team.size();
        int points = Integer.parseInt(r[2]);
        return Issue.builder().project(p).sprint(s).issueKey(key).title(r[0]).issueType(r[1])
                .priority(r[1].equals("BUG") ? "HIGH" : "MEDIUM").status(status).storyPoints(points)
                .estimatedHours(BigDecimal.valueOf(points * 3L))
                .reporter(reporter).assignee("BACKLOG".equals(status) ? null : team.get(idx))
                .createdAt(updated.minusDays(7).atStartOfDay())
                .updatedAt("DONE".equals(status) ? updated.atTime(15, 0) : LocalDateTime.now()).build();
    }

    private void seedSkills() {
        if (skillRepository.count() > 0) return;
        String[][] skills = {
                {"dev@", "Java", "ADVANCED"}, {"dev@", "Spring Boot", "ADVANCED"}, {"dev@", "PostgreSQL", "INTERMEDIATE"},
                {"linh.tran@", "Java", "EXPERT"}, {"linh.tran@", "System Design", "EXPERT"}, {"linh.tran@", "Spring Boot", "EXPERT"},
                {"nam.le@", "React", "ADVANCED"}, {"nam.le@", "TypeScript", "ADVANCED"}, {"nam.le@", "Next.js", "INTERMEDIATE"},
                {"an.pham@", "Testing", "ADVANCED"}, {"an.pham@", "Playwright", "INTERMEDIATE"},
                {"huy.vo@", "React", "INTERMEDIATE"}, {"huy.vo@", "Node.js", "INTERMEDIATE"}, {"huy.vo@", "TypeScript", "BEGINNER"},
        };
        for (String[] s : skills) {
            userRepository.findByEmail(s[0] + "hdung7903.id.vn").ifPresent(u -> skillRepository.save(
                    com.hdung7903.erp.modules.user.entity.UserSkill.builder()
                            .user(u).skillName(s[1]).proficiencyLevel(s[2]).build()));
        }
    }

    /** Seeded issues start with rank 0; give every project a stable order by creation time. */
    private void ensureRanks() {
        for (Project p : projectRepository.findAll()) {
            List<Issue> issues = issueRepository.findByProjectId(p.getId());
            if (issues.stream().anyMatch(i -> i.getRankValue() != null && i.getRankValue() > 0)) continue;
            issues.sort(java.util.Comparator.comparing(Issue::getCreatedAt).thenComparing(Issue::getIssueKey));
            double rank = 1000;
            for (Issue i : issues) { i.setRankValue(rank); rank += 1000; }
            issueRepository.saveAll(issues);
        }
    }

    private void seedRelationsAndSubtasks() {
        if (relationRepository.count() > 0) return;
        Issue a = issueRepository.findByIssueKey("HDW-3").orElse(null);
        Issue b = issueRepository.findByIssueKey("HDW-4").orElse(null);
        Issue c = issueRepository.findByIssueKey("HDW-5").orElse(null);
        if (a == null || b == null || c == null) return;
        relationRepository.save(com.hdung7903.erp.modules.issue.entity.IssueRelation.builder()
                .source(a).target(b).relationType("BLOCKS").build());
        relationRepository.save(com.hdung7903.erp.modules.issue.entity.IssueRelation.builder()
                .source(b).target(c).relationType("RELATES").build());
    }

    private void seedServiceDesk() {
        if (ticketRepository.count() > 0) return;
        User pm = userRepository.findByEmail("pm@hdung7903.id.vn").orElse(null);
        java.util.UUID clientId = clientRepository.findAll().stream().findFirst().map(c -> c.getId()).orElse(null);
        if (pm == null || clientId == null) return;
        ticketRepository.save(com.hdung7903.erp.modules.ticket.entity.Ticket.builder()
                .title("Khách báo: giỏ hàng không giữ sản phẩm sau khi đăng nhập lại")
                .description("Khách hàng Acme phản ánh giỏ hàng bị trống sau khi đăng nhập lại trên mobile.")
                .category("CLIENT_REQUEST").priority("HIGH").status("NEW").creator(pm).clientId(clientId).build());
    }
}
