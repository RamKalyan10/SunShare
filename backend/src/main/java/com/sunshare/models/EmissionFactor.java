package com.sunshare.models;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * JPA entity storing configurable grid CO2 emission factors (kg CO2 per kWh)
 * with documented source and effective date range for avoided-emissions estimates.
 */
@Entity
@Table(name = "emission_factors", indexes = @Index(name = "idx_emission_region_active", columnList = "region, is_active"))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EmissionFactor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String region;

    @Column(name = "factor_kg_per_kwh", nullable = false, precision = 8, scale = 4)
    private BigDecimal factorKgPerKwh;

    @Column(nullable = false, length = 255)
    private String source;

    @Column(name = "effective_from", nullable = false)
    private LocalDate effectiveFrom;

    @Column(name = "effective_to")
    private LocalDate effectiveTo;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private boolean active = true;
}
