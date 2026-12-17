package com.sunshare.service;

import com.sunshare.dto.AuthDtos.*;
import com.sunshare.models.User;
import com.sunshare.enums.AccountStatus;
import com.sunshare.enums.CommunityStatus;
import com.sunshare.enums.NotificationType;
import com.sunshare.enums.Role;
import com.sunshare.exception.BadRequestException;
import com.sunshare.exception.ForbiddenOperationException;
import com.sunshare.exception.ResourceNotFoundException;
import com.sunshare.repository.UserRepository;
import com.sunshare.security.CustomUserDetailsService;
import com.sunshare.security.JwtTokenProvider;
import com.sunshare.security.SecurityUtils;
import com.sunshare.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Service implementing authentication, JWT issuance, password changes,
 * manager-assisted password resets, and member profile completion.
 */
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final CustomUserDetailsService userDetailsService;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        UserPrincipal principal;
        try {
            principal = userDetailsService.loadUserForLogin(request.getCommunityId(), request.getUsername().trim());
        } catch (Exception ex) {
            throw new BadCredentialsException("Invalid username, community, or password");
        }

        if (!passwordEncoder.matches(request.getPassword(), principal.getPassword())) {
            throw new BadCredentialsException("Invalid username, community, or password");
        }
        if (principal.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new DisabledException("Account is " + principal.getAccountStatus().name().toLowerCase());
        }

        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (user.getRole() != Role.PLATFORM_ADMIN && user.getCommunity() != null
                && user.getCommunity().getStatus() != CommunityStatus.ACTIVE) {
            throw new DisabledException("Community is not active");
        }

        String token = jwtTokenProvider.generateToken(principal);
        return LoginResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .userId(user.getId())
                .username(user.getUsername())
                .name(user.getName())
                .role(user.getRole())
                .memberType(user.getMemberType())
                .communityId(user.getCommunity() != null ? user.getCommunity().getId() : null)
                .communityName(user.getCommunity() != null ? user.getCommunity().getName() : null)
                .residenceId(user.getResidence() != null ? user.getResidence().getId() : null)
                .mustChangePassword(user.isMustChangePassword())
                .profileCompleted(user.isProfileCompleted())
                .build();
    }

    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        UserPrincipal current = SecurityUtils.getCurrentUser();
        User user = userRepository.findById(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setMustChangePassword(false);
        userRepository.save(user);
        auditLogService.log(user.getId(), "PASSWORD_CHANGED", "User", user.getId(), "User changed password");
    }

    @Transactional
    public void requestPasswordReset(ForgotPasswordRequest request) {
        if (request.getCommunityId() == null) {
            throw new BadRequestException("Community ID is required for member password reset requests");
        }
        User member = userRepository.findByCommunityIdAndUsernameIgnoreCase(
                        request.getCommunityId(), request.getUsername().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Member not found in specified community"));

        List<User> managers = userRepository.findByCommunityIdAndRole(
                request.getCommunityId(), Role.COMMUNITY_MANAGER);
        for (User manager : managers) {
            notificationService.notifyUser(
                    manager,
                    "Password reset requested by member " + member.getUsername() + " (" + member.getName() + ")",
                    NotificationType.PASSWORD_RESET
            );
        }
    }

    @Transactional
    public void resetPasswordByManager(ResetPasswordRequest request) {
        UserPrincipal current = SecurityUtils.getCurrentUser();
        User target = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Target user not found"));

        if (current.getRole() == Role.COMMUNITY_MANAGER) {
            if (target.getCommunity() == null || !target.getCommunity().getId().equals(current.getCommunityId())) {
                throw new ForbiddenOperationException("Cannot reset password for user outside your community");
            }
        } else if (current.getRole() != Role.PLATFORM_ADMIN) {
            throw new ForbiddenOperationException("Only Community Managers or Platform Admins can reset passwords");
        }

        target.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        target.setMustChangePassword(true);
        userRepository.save(target);
        notificationService.notifyUser(target, "Your password was reset by an administrator. Please change it on login.", NotificationType.PASSWORD_RESET);
        auditLogService.log(current.getId(), "PASSWORD_RESET", "User", target.getId(), "Admin/Manager reset password");
    }

    @Transactional
    public UserProfileResponse completeProfile(CompleteProfileRequest request) {
        UserPrincipal current = SecurityUtils.getCurrentUser();
        User user = userRepository.findById(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        user.setName(request.getName().trim());
        user.setEmail(request.getEmail());
        user.setPhone(request.getPhone().trim());
        if (request.getMemberType() != null && user.getRole() == Role.MEMBER) {
            user.setMemberType(request.getMemberType());
        }
        user.setProfileCompleted(true);
        userRepository.save(user);
        return toProfileResponse(user);
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getCurrentProfile() {
        UserPrincipal current = SecurityUtils.getCurrentUser();
        User user = userRepository.findById(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return toProfileResponse(user);
    }

    private UserProfileResponse toProfileResponse(User user) {
        return UserProfileResponse.builder()
                .id(user.getId())
                .name(user.getName())
                .username(user.getUsername())
                .email(user.getEmail())
                .phone(user.getPhone())
                .role(user.getRole())
                .memberType(user.getMemberType())
                .accountStatus(user.getAccountStatus())
                .communityId(user.getCommunity() != null ? user.getCommunity().getId() : null)
                .communityName(user.getCommunity() != null ? user.getCommunity().getName() : null)
                .residenceId(user.getResidence() != null ? user.getResidence().getId() : null)
                .blockNumber(user.getResidence() != null ? user.getResidence().getBlockNumber() : null)
                .flatNumber(user.getResidence() != null ? user.getResidence().getFlatNumber() : null)
                .mustChangePassword(user.isMustChangePassword())
                .profileCompleted(user.isProfileCompleted())
                .build();
    }
}
