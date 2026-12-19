package com.hdung7903.erp.modules.hrm.service;

import com.hdung7903.erp.modules.auth.service.MailService;
import com.hdung7903.erp.modules.hrm.dto.EmployeeDto;
import com.hdung7903.erp.modules.hrm.dto.OnboardEmployeeRequest;
import com.hdung7903.erp.modules.hrm.entity.LeaveBalance;
import com.hdung7903.erp.modules.hrm.repository.LeaveBalanceRepository;
import com.hdung7903.erp.modules.user.entity.*;
import com.hdung7903.erp.modules.user.repository.*;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmployeeService {

    private final UserRepository userRepository;
    private final UserSkillRepository userSkillRepository;
    private final DepartmentRepository departmentRepository;
    private final JobLevelRepository jobLevelRepository;
    private final RoleRepository roleRepository;
    private final LeaveBalanceRepository leaveBalanceRepository;
    private final PasswordEncoder passwordEncoder;
    private final MailService mailService;

    @Transactional(readOnly = true)
    public Page<EmployeeDto> getEmployees(String search, UUID departmentId, UUID levelId, Pageable pageable) {
        Specification<User> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (search != null && !search.trim().isEmpty()) {
                predicates.add(cb.like(cb.lower(root.get("fullName")), "%" + search.trim().toLowerCase() + "%"));
            }

            if (departmentId != null) {
                predicates.add(cb.equal(root.get("department").get("id"), departmentId));
            }

            if (levelId != null) {
                predicates.add(cb.equal(root.get("level").get("id"), levelId));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<User> usersPage = userRepository.findAll(spec, pageable);
        return usersPage.map(this::mapToEmployeeDto);
    }

    @org.springframework.beans.factory.annotation.Value("${app.demo.lockdown:false}")
    private boolean demoLockdown;

    @Transactional
    public EmployeeDto onboardEmployee(OnboardEmployeeRequest request) {
        if (demoLockdown) {
            throw new com.hdung7903.erp.shared.demo.DemoLockdown.LockedException();
        }
        log.info("Onboarding employee: {}", request.getEmail());

        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new IllegalArgumentException("Email công ty đã tồn tại trên hệ thống");
        }

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy phòng ban với ID cung cấp"));

        JobLevel level = null;
        if (request.getLevelId() != null) {
            level = jobLevelRepository.findById(request.getLevelId())
                    .orElseThrow(() -> new NoSuchElementException("Không tìm thấy cấp bậc với ID cung cấp"));
        }

        // Fetch or assign default role (e.g. DEVELOPER or matching request)
        String reqRole = request.getRoleName() != null ? request.getRoleName().trim().toUpperCase() : "DEVELOPER";
        Role role = roleRepository.findByName(reqRole)
                .orElseGet(() -> roleRepository.findByName("DEVELOPER")
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy vai trò hệ thống")));

        // Autogenerate temporary password — plain text kept temporarily to return in response & send via email
        String tempPass = "ERP@" + (100000 + new Random().nextInt(900000));
        log.info("Generated temporary password for new staff account: {}", request.getEmail());

        User user = User.builder()
                .email(request.getEmail().trim())
                .passwordHash(passwordEncoder.encode(tempPass))
                .fullName(request.getFullName().trim())
                .phoneNumber(request.getPhone() != null ? request.getPhone().trim() : "")
                .identityNumber(request.getIdentityNumber() != null ? request.getIdentityNumber().trim() : "")
                .department(department)
                .level(level)
                .role(role)
                .joinDate(request.getJoinDate())
                .bankAccount(request.getBankAccount() != null ? request.getBankAccount().trim() : "")
                .avatarUrl("https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150")
                .status("ACTIVE")
                .presenceStatus("OFFLINE")
                .requirePasswordChange(true)
                .createdAt(LocalDateTime.now())
                .build();

        User savedUser = userRepository.save(user);

        // Save skills
        List<String> skillNames = request.getSkills();
        if (skillNames != null && !skillNames.isEmpty()) {
            for (String skillName : skillNames) {
                UserSkill skill = UserSkill.builder()
                        .user(savedUser)
                        .skillName(skillName.trim())
                        .proficiencyLevel("INTERMEDIATE")
                        .build();
                userSkillRepository.save(skill);
            }
        }

        // Initialize leave balance
        initializeLeaveBalance(savedUser);

        // Send welcome email async (fire & forget — không fail request nếu SMTP chưa setup)
        String roleLevel = (savedUser.getRole() != null ? savedUser.getRole().getName() : "N/A")
                + " · " + (savedUser.getLevel() != null ? savedUser.getLevel().getName() : "N/A");
        String joinDateStr = savedUser.getJoinDate() != null
                ? savedUser.getJoinDate().format(DateTimeFormatter.ofPattern("dd/MM/yyyy")) : "";
        String deptName = savedUser.getDepartment() != null ? savedUser.getDepartment().getName() : "";

        mailService.sendWelcomeEmail(
                savedUser.getEmail(),
                savedUser.getFullName(),
                deptName,
                roleLevel,
                joinDateStr,
                tempPass
        );

        // Build EmployeeDto kèm temporary password — CHỈ lần đầu tạo tài khoản
        EmployeeDto dto = mapToEmployeeDto(savedUser);
        dto.setTemporaryPassword(tempPass);
        return dto;
    }

    @Transactional
    public EmployeeDto updateEmployeeStatus(UUID id, String status) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy nhân sự với ID cung cấp"));

        if (demoLockdown && com.hdung7903.erp.shared.demo.DemoLockdown.isDemoAccount(user.getEmail())) {
            // Shared demo accounts must stay usable for every visitor
            throw new com.hdung7903.erp.shared.demo.DemoLockdown.LockedException();
        }

        String cleanStatus = status.trim().toUpperCase();
        if (!"ACTIVE".equals(cleanStatus) && !"INACTIVE".equals(cleanStatus)) {
            throw new IllegalArgumentException("Trạng thái không hợp lệ. Chỉ chấp nhận ACTIVE hoặc INACTIVE");
        }
        
        user.setStatus(cleanStatus);
        User savedUser = userRepository.save(user);
        log.info("Updated employee status for {}: {}", savedUser.getEmail(), cleanStatus);
        
        return mapToEmployeeDto(savedUser);
    }

    private void initializeLeaveBalance(User user) {
        LocalDate joinDate = user.getJoinDate();
        int currentYear = LocalDate.now().getYear();

        // Calculate months worked in this year (if onboarding this year)
        BigDecimal totalAllowed;
        if (joinDate.getYear() == currentYear) {
            int monthsWorked = 12 - joinDate.getMonthValue() + 1;
            // Pro-rata: 12 days standard / 12 months = 1.0 day per month
            totalAllowed = new BigDecimal("1.0").multiply(new BigDecimal(monthsWorked));
        } else {
            // Started in a previous year
            int seniorityYears = Math.max(0, currentYear - joinDate.getYear());
            int seniorityDays = seniorityYears / 5; // +1 day every 5 years (Article 114 BLLĐ 2019)
            totalAllowed = new BigDecimal("12.0").add(new BigDecimal(seniorityDays));
        }

        LeaveBalance leaveBalance = LeaveBalance.builder()
                .user(user)
                .year(currentYear)
                .totalAllowed(totalAllowed)
                .used(BigDecimal.ZERO)
                .remaining(totalAllowed)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        leaveBalanceRepository.save(leaveBalance);
        log.info("Initialized Leave Balance for staff: {}, year: {}, allowed: {} days",
                user.getEmail(), currentYear, totalAllowed);
    }

    private EmployeeDto mapToEmployeeDto(User user) {
        List<UserSkill> skills = userSkillRepository.findByUser(user);
        List<String> skillNames = skills.stream()
                .map(UserSkill::getSkillName)
                .collect(Collectors.toList());

        return EmployeeDto.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhoneNumber())
                .department(user.getDepartment() != null ? user.getDepartment().getName() : null)
                .role(user.getRole() != null ? user.getRole().getName() : null)
                .level(user.getLevel() != null ? user.getLevel().getName() : null)
                .joinDate(user.getJoinDate())
                .skills(skillNames)
                .identityNumber(user.getIdentityNumber())
                .bankAccount(user.getBankAccount())
                .bankName("Techcombank") // Default or map if stored
                .status(user.getStatus())
                .build();
    }
}
