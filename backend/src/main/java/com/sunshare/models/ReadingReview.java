package com.sunshare.models;

import com.sunshare.enums.ReadingStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * JPA entity preserving the audit trail of Community Manager review decisions
 * and remarks on an {@link EnergyReading}.
 */
@Entity
@Table(name = "reading_reviews", indexes = @Index(name = "idx_reviews_reading", columnList = "reading_id"))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ReadingReview {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reading_id", nullable = false)
    private EnergyReading reading;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reviewer_id", nullable = false)
    private User reviewer;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ReadingStatus decision;

    @Column(columnDefinition = "TEXT")
    private String remarks;

    @Column(name = "reviewed_at", nullable = false, updatable = false)
    private LocalDateTime reviewedAt;

    @PrePersist
    protected void onCreate() {
        reviewedAt = LocalDateTime.now();
    }
}
