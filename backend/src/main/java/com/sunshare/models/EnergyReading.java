package com.sunshare.models;

import com.sunshare.enums.ReadingMode;
import com.sunshare.enums.ReadingStatus;
import com.sunshare.enums.ReadingType;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * JPA entity storing a period-based or cumulative energy reading (in kWh) for a {@link Meter}.
 * Supports correction references and approval status; only {@code APPROVED} readings count in analytics.
 */
@Entity
@Table(name = "energy_readings", indexes = {
        @Index(name = "idx_readings_community_status", columnList = "community_id, status"),
        @Index(name = "idx_readings_meter_period", columnList = "meter_id, period_start, period_end"),
        @Index(name = "idx_readings_type_status", columnList = "reading_type, status")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EnergyReading {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "community_id", nullable = false)
    private Community community;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "residence_id", nullable = false)
    private Residence residence;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "meter_id", nullable = false)
    private Meter meter;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "installation_id")
    private Installation installation;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "submitted_by", nullable = false)
    private User submittedBy;

    @Enumerated(EnumType.STRING)
    @Column(name = "reading_type", nullable = false, length = 20)
    private ReadingType readingType;

    @Enumerated(EnumType.STRING)
    @Column(name = "reading_mode", nullable = false, length = 30)
    private ReadingMode readingMode;

    @Column(name = "period_start", nullable = false)
    private LocalDate periodStart;

    @Column(name = "period_end", nullable = false)
    private LocalDate periodEnd;

    @Column(name = "quantity_kwh", nullable = false, precision = 12, scale = 3)
    private BigDecimal quantityKwh;

    @Column(name = "calculated_kwh", precision = 12, scale = 3)
    private BigDecimal calculatedKwh;

    @Column(name = "is_correction", nullable = false)
    @Builder.Default
    private boolean correction = false;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_reading_id")
    private EnergyReading parentReading;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private ReadingStatus status = ReadingStatus.SUBMITTED;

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

    /** Returns the effective kWh value (calculated difference for cumulative, or direct quantity for period). */
    public BigDecimal getEffectiveKwh() {
        return calculatedKwh != null ? calculatedKwh : quantityKwh;
    }
}
