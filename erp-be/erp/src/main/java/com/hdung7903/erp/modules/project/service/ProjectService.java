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

    private ProjectDto mapToDto(Project project) {
        List<ProjectMember> members = projectMemberRepository.findByProjectId(project.getId());
        
        String scrumMasterName = members.stream()
                .filter(m -> "SCRUM_MASTER".equals(m.getProjectRole()))
                .map(m -> m.getUser().getFullName())
                .findFirst().orElse("Phạm Minh Trí");

        String productOwnerName = members.stream()
                .filter(m -> "PRODUCT_OWNER".equals(m.getProjectRole()))
                .map(m -> m.getUser().getFullName())
                .findFirst().orElse("Nguyễn Thu Trang");

        // Sprint details
        List<Sprint> sprints = sprintRepository.findByProjectId(project.getId());
        boolean isKanban = sprints.isEmpty();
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
