package com.sunshare.dto;

import com.sunshare.enums.AccountStatus;
import com.sunshare.enums.MemberType;
import com.sunshare.enums.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request and response Data Transfer Objects for authentication, password management,
 * and member profile completion endpoints.
 */
public class AuthDtos {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LoginRequest {
        private Long communityId;
        @NotBlank(message = "Username is required")
        private String username;
        @NotBlank(message = "Password is required")
        private String password;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LoginResponse {
        private String token;
        private String tokenType;
        private Long userId;
        private String username;
        private String name;
        private Role role;
        private MemberType memberType;
        private Long communityId;
        private String communityName;
        private Long residenceId;
        private boolean mustChangePassword;
        private boolean profileCompleted;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChangePasswordRequest {
        @NotBlank(message = "Current password is required")
        private String currentPassword;
        @NotBlank(message = "New password is required")
        @Size(min = 8, message = "New password must be at least 8 characters")
        private String newPassword;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ForgotPasswordRequest {
        private Long communityId;
        @NotBlank(message = "Username is required")
        private String username;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ResetPasswordRequest {
        private Long userId;
        @NotBlank(message = "New password is required")
        @Size(min = 8, message = "New password must be at least 8 characters")
        private String newPassword;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CompleteProfileRequest {
        @NotBlank(message = "Name is required")
        private String name;
        @Email(message = "Valid email is required")
        private String email;
        @NotBlank(message = "Phone number is required")
        private String phone;
        private MemberType memberType;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserProfileResponse {
        private Long id;
        private String name;
        private String username;
        private String email;
        private String phone;
        private Role role;
        private MemberType memberType;
        private AccountStatus accountStatus;
        private Long communityId;
        private String communityName;
        private Long residenceId;
        private String blockNumber;
        private String flatNumber;
        private boolean mustChangePassword;
        private boolean profileCompleted;
    }
}
