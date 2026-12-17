package com.sunshare.dto;

import com.sunshare.enums.InstallationStatus;
import com.sunshare.enums.InstallationType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Data Transfer Objects for registering, reviewing, and returning solar/renewable installation details.
 */
public class InstallationDtos {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class InstallationRequest {
        @NotBlank(message = "Installation name is required")
        private String installationName;
        @NotNull(message = "Installation type is required")
        private InstallationType installationType;
        @NotNull(message = "Capacity in kW is required")
        @DecimalMin(value = "0.1", message = "Capacity must be greater than 0 kW")
        private BigDecimal capacityKw;
        private String location;
        private LocalDate commissionedOn;
        private String inverterBrand;
        private String inverterModel;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class InstallationReviewRequest {
        @NotNull(message = "Decision status is required")
        private InstallationStatus status;
        private String remarks;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class InstallationResponse {
        private Long id;
        private Long communityId;
        private Long residenceId;
        private String blockNumber;
        private String flatNumber;
        private Long ownerId;
        private String ownerName;
        private String installationName;
        private InstallationType installationType;
        private BigDecimal capacityKw;
        private String location;
        private LocalDate commissionedOn;
        private String inverterBrand;
        private String inverterModel;
        private InstallationStatus status;
        private String reviewRemarks;
        private LocalDateTime createdAt;
    }
}
