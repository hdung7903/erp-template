package com.hdung7903.erp.modules.project.entity;

import jakarta.persistence.*;
import lombok.*;
import java.util.UUID;

@Entity
@Table(name = "board_wip_limits", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"project_id", "status"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BoardWipLimit {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(name = "project_id", nullable = false)
    private UUID projectId;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(name = "wip_limit", nullable = false)
    private int wipLimit;
}
