package com.hdung7903.erp.modules.project.service;

import com.hdung7903.erp.modules.project.dto.*;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.entity.ProjectMember;
import com.hdung7903.erp.modules.project.entity.Sprint;
import com.hdung7903.erp.modules.project.repository.ProjectMemberRepository;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.project.repository.SprintRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final SprintRepository sprintRepository;
    private final UserRepository userRepository;
    private final com.hdung7903.erp.modules.chat.service.ChatService chatService;

    @Transactional
    public ProjectDto createProject(CreateProjectRequest request, User creator) {
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Tên dự án không được để trống.");
        }
        if (request.getProjectKey() == null || request.getProjectKey().trim().isEmpty()) {
            throw new IllegalArgumentException("Mã Key của dự án không được để trống.");
        }
        String cleanKey = request.getProjectKey().trim().toUpperCase();
        if (cleanKey.length() < 2 || cleanKey.length() > 10) {
            throw new IllegalArgumentException("Mã Key phải từ 2 đến 10 ký tự.");
        }

        if (projectRepository.findByProjectKey(cleanKey).isPresent()) {
            throw new IllegalArgumentException("Mã Key '" + cleanKey + "' đã được sử dụng bởi một dự án khác.");
        }

        String methodology = request.getMethodology() != null ? request.getMethodology().toUpperCase() : "SCRUM";
        if (!List.of("SCRUM", "KANBAN").contains(methodology)) {
            throw new IllegalArgumentException("Phương pháp luận phải là SCRUM hoặc KANBAN.");
        }

        Project project = Project.builder()
                .name(request.getName().trim())
                .projectKey(cleanKey)
                .description(request.getDescription())
                .startDate(request.getStartDate() != null ? request.getStartDate() : java.time.LocalDate.now())
                .endDate(request.getEndDate())
                .status("ACTIVE")
                .methodology(methodology)
                .build();

        Project savedProject = projectRepository.save(project);

        // 1. Tự động gán người tạo dự án làm thành viên dự án
        ProjectMember creatorMember = ProjectMember.builder()
                .project(savedProject)
                .user(creator)
                .projectRole("DEVELOPER")
                .build();
        projectMemberRepository.save(creatorMember);

        // 2. Gán Scrum Master
        User scrumMaster = null;
        if (request.getScrumMasterId() != null) {
            scrumMaster = userRepository.findById(request.getScrumMasterId()).orElse(null);
            if (scrumMaster != null && !scrumMaster.getId().equals(creator.getId())) {
                ProjectMember smMember = ProjectMember.builder()
                        .project(savedProject)
                        .user(scrumMaster)
                        .projectRole("SCRUM_MASTER")
                        .build();
                projectMemberRepository.save(smMember);
            }
        }

        // 3. Gán Product Owner
        User productOwner = null;
        if (request.getProductOwnerId() != null) {
            productOwner = userRepository.findById(request.getProductOwnerId()).orElse(null);
            if (productOwner != null && !productOwner.getId().equals(creator.getId()) && !productOwner.getId().equals(request.getScrumMasterId())) {
                ProjectMember poMember = ProjectMember.builder()
                        .project(savedProject)
                        .user(productOwner)
                        .projectRole("PRODUCT_OWNER")
                        .build();
                projectMemberRepository.save(poMember);
            }
        }

        // 4. Nếu là Scrum, tự động khởi chạy Sprint 1 mặc định
        if ("SCRUM".equals(methodology)) {
            int weeks = 2;
            try {
                if (request.getSprintCycle() != null) {
                    weeks = Integer.parseInt(request.getSprintCycle());
                }
            } catch (NumberFormatException e) {
                log.warn("Invalid sprint cycle format: {}, defaulting to 2 weeks", request.getSprintCycle());
            }

            Sprint sprint = Sprint.builder()
                    .project(savedProject)
                    .name("Sprint 1 (Hiện tại)")
                    .goal("Mục tiêu khởi tạo dự án và triển khai giao diện bộ khung phần mềm.")
                    .startDate(LocalDateTime.now())
                    .endDate(LocalDateTime.now().plusWeeks(weeks))
                    .status("ACTIVE")
                    .build();
            sprintRepository.save(sprint);
        }

        // 5. Tự động tạo kênh chat riêng cho dự án và thêm các thành viên ban đầu
        try {
            com.hdung7903.erp.modules.chat.entity.ChatChannel channel = chatService.createProjectChannel(savedProject);
            chatService.addChannelMember(channel, creator);
            if (scrumMaster != null) {
                chatService.addChannelMember(channel, scrumMaster);
            }
            if (productOwner != null) {
                chatService.addChannelMember(channel, productOwner);
            }
        } catch (Exception e) {
            log.error("Failed to auto-create chat channel for project {}", savedProject.getProjectKey(), e);
        }

        return mapToDto(savedProject);
    }

    @Transactional(readOnly = true)
    public Page<ProjectDto> getProjects(Pageable pageable) {
        Page<Project> projectsPage = projectRepository.findAll(pageable);
        return projectsPage.map(this::mapToDto);
    }

    /** Only the given projects; {@code null} means every project. */
    @Transactional(readOnly = true)
    public Page<ProjectDto> getProjects(Pageable pageable, java.util.Collection<UUID> visibleIds) {
        if (visibleIds == null) return getProjects(pageable);
        if (visibleIds.isEmpty()) return Page.empty(pageable);
        return projectRepository.findByIdIn(visibleIds, pageable).map(this::mapToDto);
    }

    @Transactional(readOnly = true)
    public List<com.hdung7903.erp.modules.project.dto.ProjectMemberDto> assignableUsers() {
        return userRepository.findAll().stream()
                .filter(u -> "ACTIVE".equals(u.getStatus()))
                .sorted(java.util.Comparator.comparing(User::getFullName))
                .map(u -> ProjectMemberDto.builder().userId(u.getId()).fullName(u.getFullName()).email(u.getEmail()).build())
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ProjectDto getProjectDetail(UUID id) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Dự án không tồn tại."));
        List<ProjectMember> members = projectMemberRepository.findByProjectId(id);
        
        ProjectDto dto = mapToDto(project);
        dto.setMembers(members.stream().map(this::mapMemberToDto).collect(Collectors.toList()));
        return dto;
    }

    @Transactional(readOnly = true)
    public ProjectDto getProjectDetailByKey(String key) {
        Project project = projectRepository.findByProjectKey(key.trim().toUpperCase())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy dự án với Key: " + key));
        List<ProjectMember> members = projectMemberRepository.findByProjectId(project.getId());
        
        ProjectDto dto = mapToDto(project);
        dto.setMembers(members.stream().map(this::mapMemberToDto).collect(Collectors.toList()));
        return dto;
    }

    @Transactional
    public ProjectDto updateProject(UUID projectId, UpdateProjectRequest request) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new NoSuchElementException("Dự án không tồn tại."));
        if (request.getName() != null) {
            if (request.getName().isBlank()) {
                throw new IllegalArgumentException("Tên dự án không được để trống.");
            }
            project.setName(request.getName().trim());
        }
        if (request.getDescription() != null) project.setDescription(request.getDescription());
        if (request.getStartDate() != null) project.setStartDate(request.getStartDate());
        if (request.getEndDate() != null) project.setEndDate(request.getEndDate());
        if (project.getStartDate() != null && project.getEndDate() != null
                && project.getEndDate().isBefore(project.getStartDate())) {
            throw new IllegalArgumentException("Ngày kết thúc dự án phải sau ngày bắt đầu.");
        }
        if (request.getStatus() != null) project.setStatus(request.getStatus());
        projectRepository.save(project);
        return getProjectDetail(projectId);
    }

    @Transactional
    public ProjectDto addOrUpdateMember(UUID projectId, AddProjectMemberRequest request) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new NoSuchElementException("Dự án không tồn tại."));
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new NoSuchElementException("Nhân sự không tồn tại."));

        ProjectMember member = projectMemberRepository.findByProjectIdAndUserId(projectId, user.getId())
                .orElseGet(() -> ProjectMember.builder().project(project).user(user).build());
        member.setProjectRole(request.getRole());
        projectMemberRepository.save(member);

        try {
            chatService.addProjectChannelMember(project, user);
        } catch (Exception e) {
            log.warn("Could not add {} to chat channel of project {}", user.getEmail(), project.getProjectKey(), e);
        }
        return getProjectDetail(projectId);
    }

    @Transactional
    public ProjectDto removeMember(UUID projectId, UUID userId) {
        ProjectMember member = projectMemberRepository.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> new NoSuchElementException("Nhân sự không thuộc dự án này."));
        projectMemberRepository.delete(member);
        chatService.removeProjectChannelMember(projectId, userId);
        return getProjectDetail(projectId);
    }

    private ProjectDto mapToDto(Project project) {
        List<ProjectMember> members = projectMemberRepository.findByProjectId(project.getId());
        
        String scrumMasterName = members.stream()
                .filter(m -> "SCRUM_MASTER".equals(m.getProjectRole()))
                .map(m -> m.getUser().getFullName())
                .findFirst().orElse(null);

        String productOwnerName = members.stream()
                .filter(m -> "PRODUCT_OWNER".equals(m.getProjectRole()))
                .map(m -> m.getUser().getFullName())
                .findFirst().orElse(null);

        // Sprint details
        List<Sprint> sprints = sprintRepository.findByProjectId(project.getId());
        boolean isKanban = "KANBAN".equals(project.getMethodology());
        String sprintCycle = isKanban ? "N/A" : "2 tuần";

        return ProjectDto.builder()
                .id(project.getId())
                .name(project.getName())
                .projectKey(project.getProjectKey())
                .description(project.getDescription())
                .startDate(project.getStartDate())
                .endDate(project.getEndDate())
                .status(project.getStatus())
                .createdAt(project.getCreatedAt())
                .scrumMaster(scrumMasterName)
                .productOwner(productOwnerName)
                .memberCount(members.size())
                .methodology(isKanban ? "KANBAN" : "SCRUM")
                .sprintCycle(sprintCycle)
                .build();
    }

    private ProjectMemberDto mapMemberToDto(ProjectMember member) {
        return ProjectMemberDto.builder()
                .id(member.getId())
                .userId(member.getUser().getId())
                .fullName(member.getUser().getFullName())
                .email(member.getUser().getEmail())
                .role(member.getProjectRole())
                .build();
    }
}
