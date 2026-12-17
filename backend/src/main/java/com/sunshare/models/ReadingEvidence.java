package com.sunshare.models;

import com.sunshare.enums.EvidenceType;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * JPA entity storing metadata for supporting proof files (bills, meter photos, CSVs)
 * attached to an {@link EnergyReading}.
 */
@Entity
@Table(name = "reading_evidence", indexes = @Index(name = "idx_evidence_reading", columnList = "reading_id"))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ReadingEvidence {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reading_id", nullable = false)
    private EnergyReading reading;

    @Column(name = "file_url", nullable = false, length = 500)
    private String fileUrl;

    @Column(name = "original_filename", nullable = false, length = 255)
    private String originalFilename;

    @Column(name = "file_type", nullable = false, length = 50)
    private String fileType;

    @Enumerated(EnumType.STRING)
    @Column(name = "evidence_type", nullable = false, length = 40)
    private EvidenceType evidenceType;

    @Column(name = "uploaded_at", nullable = false, updatable = false)
    private LocalDateTime uploadedAt;

    @PrePersist
    protected void onCreate() {
        uploadedAt = LocalDateTime.now();
    }
}
