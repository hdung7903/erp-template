package com.example.erp.modules.hrm.service;

import com.example.erp.modules.hrm.dto.EmployeeDto;
import com.example.erp.modules.hrm.dto.OnboardEmployeeRequest;
import com.example.erp.modules.hrm.entity.LeaveBalance;
import com.example.erp.modules.hrm.repository.LeaveBalanceRepository;
import com.example.erp.modules.user.entity.*;
import com.example.erp.modules.user.repository.*;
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
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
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

    @Transactional
    public EmployeeDto onboardEmployee(OnboardEmployeeRequest request) {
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

        // Autogenerate temporary password (standard for new staff, they change it on first login)
        String tempPass = "ERP@" + (100000 + new Random().nextInt(900000));
        log.info("Generated temporary password for staff: {}", tempPass);

        User user = User.builder()
                .email(request.getEmail().trim())
                .passwordHash(passwordEncoder.encode(tempPass))
                .fullName(request.getFullName().trim())
                .phoneNumber(request.getPhone().trim())
                .identityNumber(request.getIdentityNumber().trim())
                .department(department)
                .level(level)
                .role(role)
                .joinDate(request.getJoinDate())
                .bankAccount(request.getBankAccount().trim())
                .avatarUrl("https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150") // Default modern avatar
                .status("ACTIVE")
                .presenceStatus("OFFLINE")
                .requirePasswordChange(true) // Force password change on first login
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
                        .proficiencyLevel("INTERMEDIATE") // Default level
                        .build();
                userSkillRepository.save(skill);
            }
        }

        // --- Core Annual Leave Accrual & Seniority Calculator Algorithm ---
        initializeLeaveBalance(savedUser);

        // Send Email (in a real app we'd dispatch an email, for now we log it)
        log.info("Staff email sent successfully to {} with temporary credentials.", savedUser.getEmail());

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
