package com.hdung7903.erp.shared.audit;

import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Read side of the audit trail (the write side is {@link AuditListener}). */
@Service
@RequiredArgsConstructor
public class AuditLogQueryService {

    static final int MAX_PAGE_SIZE = 100;
    static final Set<String> ACTIONS = Set.of("CREATE", "UPDATE", "DELETE");

    private final AuditLogRepository repository;

    @Transactional(readOnly = true)
    public Page<AuditLogDto> search(String entity, String action, String user, LocalDate from, LocalDate to,
                                    int page, int size) {
        if (action != null && !action.isBlank() && !ACTIONS.contains(action.toUpperCase(Locale.ROOT))) {
            throw new IllegalArgumentException("Hành động không hợp lệ: " + action);
        }
        Specification<AuditLog> spec = (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (entity != null && !entity.isBlank()) p.add(cb.equal(root.get("entityName"), entity.trim()));
            if (action != null && !action.isBlank()) p.add(cb.equal(root.get("action"), action.trim().toUpperCase(Locale.ROOT)));
            if (user != null && !user.isBlank()) {
                p.add(cb.like(cb.lower(root.get("userEmail")), "%" + user.trim().toLowerCase(Locale.ROOT) + "%"));
            }
            if (from != null) p.add(cb.greaterThanOrEqualTo(root.get("createdAt"), from.atStartOfDay()));
            if (to != null) p.add(cb.lessThan(root.get("createdAt"), to.plusDays(1).atStartOfDay()));
            return cb.and(p.toArray(new Predicate[0]));
        };
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), MAX_PAGE_SIZE),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        return repository.findAll(spec, pageable).map(AuditLogDto::from);
    }

    @Transactional(readOnly = true)
    public List<String> entityNames() {
        return repository.findDistinctEntityNames();
    }
}
