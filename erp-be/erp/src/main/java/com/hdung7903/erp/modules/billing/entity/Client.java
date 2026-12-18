package com.hdung7903.erp.modules.billing.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "clients")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Client {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;
    @Column(nullable = false, length = 150)
    private String name;
    @Column(name = "contact_person", length = 100)
    private String contactPerson;
    @Column(length = 100)
    private String email;
    @Column(length = 20)
    private String phone;
    @Column(name = "tax_code", length = 30)
    private String taxCode;
    @Column(columnDefinition = "TEXT")
    private String address;
    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
