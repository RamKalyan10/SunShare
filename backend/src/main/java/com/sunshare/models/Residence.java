package com.sunshare.models;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * JPA entity representing an individual flat or residential unit within a {@link Community}.
 * Uniquely identified by {@code (community_id, block_number, flat_number)}.
 */
@Entity
@Table(name = "residences",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_residence_community_block_flat",
                columnNames = {"community_id", "block_number", "flat_number"}
        ),
        indexes = @Index(name = "idx_residences_community", columnList = "community_id"))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Residence {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "community_id", nullable = false)
    private Community community;

    @Column(name = "block_number", nullable = false, length = 30)
    private String blockNumber;

    @Column(name = "flat_number", nullable = false, length = 30)
    private String flatNumber;

    @Column(length = 100)
    private String street;

    @Column(nullable = false, length = 30)
    @Builder.Default
    private String status = "ACTIVE";

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
