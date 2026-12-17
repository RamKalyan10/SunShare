package com.sunshare.models;

import com.sunshare.enums.InstallationStatus;
import com.sunshare.enums.InstallationType;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * JPA entity representing a renewable energy installation (e.g., rooftop solar) owned by a residence.
 * Must reach {@code APPROVED} status before production readings can be submitted against it.
 */
@Entity
@Table(name = "installations", indexes = {
        @Index(name = "idx_installations_community_status", columnList = "community_id, status"),
        @Index(name = "idx_installations_residence", columnList = "residence_id")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Installation {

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
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(name = "installation_name", nullable = false, length = 150)
    private String installationName;

    @Enumerated(EnumType.STRING)
    @Column(name = "installation_type", nullable = false, length = 40)
    private InstallationType installationType;

    @Column(name = "capacity_kw", nullable = false, precision = 10, scale = 2)
    private BigDecimal capacityKw;

    @Column(length = 200)
    private String location;

    @Column(name = "commissioned_on")
    private LocalDate commissionedOn;

    @Column(name = "inverter_brand", length = 100)
    private String inverterBrand;

    @Column(name = "inverter_model", length = 100)
    private String inverterModel;

    @Column(name = "supporting_doc_url", length = 500)
    private String supportingDocUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private InstallationStatus status = InstallationStatus.SUBMITTED;

    @Column(name = "review_remarks", columnDefinition = "TEXT")
    private String reviewRemarks;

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
