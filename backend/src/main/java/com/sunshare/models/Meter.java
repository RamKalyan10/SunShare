package com.sunshare.models;

import com.sunshare.enums.MeterType;
import com.sunshare.enums.SourceType;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * JPA entity representing a physical or logical energy meter for a {@link Residence}.
 * Distinguishes grid {@code CONSUMPTION} meters from solar {@code PRODUCTION} meters.
 */
@Entity
@Table(name = "meters",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_meters_residence_identifier",
                columnNames = {"residence_id", "meter_identifier"}
        ),
        indexes = @Index(name = "idx_meters_residence", columnList = "residence_id"))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Meter {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "residence_id", nullable = false)
    private Residence residence;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "installation_id")
    private Installation installation;

    @Column(name = "meter_identifier", nullable = false, length = 80)
    private String meterIdentifier;

    @Enumerated(EnumType.STRING)
    @Column(name = "meter_type", nullable = false, length = 30)
    private MeterType meterType;

    @Enumerated(EnumType.STRING)
    @Column(name = "source_type", nullable = false, length = 40)
    private SourceType sourceType;

    @Column(nullable = false, length = 10)
    @Builder.Default
    private String unit = "kWh";

    @Column(nullable = false, length = 30)
    @Builder.Default
    private String status = "ACTIVE";

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
