package com.hdung7903.erp.shared.audit;

import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.format.annotation.DateTimeFormat;

/** Read-only audit trail for administrators: who changed what, and when. */
@RestController
@RequestMapping("/api/v1/audit-logs")
@RequiredArgsConstructor
public class AuditLogController {

    private static final int MAX_PAGE_SIZE = 100;

    private final AuditLogRepository repository;

    @GetMapping
    @PreAuthorize("hasAuthority('ADMIN_DASHBOARD')")
    public Map<String, Object> search(
            @RequestParam(required = false) String entity,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String user,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Specification<AuditLog> spec = (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (hasText(entity)) p.add(cb.equal(root.get("entityName"), entity.trim()));
            if (hasText(action)) p.add(cb.equal(root.get("action"), action.trim().toUpperCase()));
            if (hasText(user)) {
                String like = "%" + user.trim().toLowerCase().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
                p.add(cb.like(cb.lower(root.get("userEmail")), like, '\\'));
            }
            if (from != null) p.add(cb.greaterThanOrEqualTo(root.get("createdAt"), from.atStartOfDay()));
            if (to != null) p.add(cb.lessThan(root.get("createdAt"), to.plusDays(1).atStartOfDay()));
            return cb.and(p.toArray(new Predicate[0]));
        };
        var result = repository.findAll(spec, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE),
                Sort.by(Sort.Direction.DESC, "createdAt")));
        return Map.of(
                "content", result.getContent().stream().map(a -> Map.of(
                        "id", a.getId(),
                        "userEmail", a.getUserEmail() == null ? "" : a.getUserEmail(),
                        "action", a.getAction(),
                        "entityName", a.getEntityName(),
                        "entityId", a.getEntityId(),
                        "details", a.getDetails() == null ? "" : a.getDetails(),
                        "createdAt", a.getCreatedAt())).toList(),
                "totalElements", result.getTotalElements(),
                "page", result.getNumber(),
                "size", result.getSize());
    }

    /** Entity types that appear in the log, for the filter dropdown. */
    @GetMapping("/entities")
    @PreAuthorize("hasAuthority('ADMIN_DASHBOARD')")
    public List<String> entities() {
        return repository.findDistinctEntityNames();
    }

    private static boolean hasText(String s) {
        return s != null && !s.isBlank();
    }
}
