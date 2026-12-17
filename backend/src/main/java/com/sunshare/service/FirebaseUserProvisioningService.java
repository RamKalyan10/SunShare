package com.sunshare.service;

import com.google.firebase.FirebaseApp;
import com.google.firebase.auth.AuthErrorCode;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.UserRecord;
import com.sunshare.exception.BadRequestException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Optional;

/**
 * Service for creating, updating, and disabling user accounts in Firebase Authentication
 * alongside the SunShare relational database, and generating community-scoped login emails.
 */
@Service
@Slf4j
public class FirebaseUserProvisioningService {

    /**
     * Builds the standardized community member login email:
     * {@code house<block>-<flat>@<communitySlug>.com} (e.g. {@code housea-101@greenheights.com}).
     */
    public String buildHouseLoginEmail(String block, String flat, String communityName) {
        String b = sanitizeSegment(block);
        String f = sanitizeSegment(flat);
        String domain = sanitizeSegment(communityName);
        return "house" + b + "-" + f + "@" + domain + ".com";
    }

    /**
     * Builds a login email for Community Managers or Platform Admins:
     * {@code <username>@<communitySlug>.com} or {@code <username>@sunshare.com}.
     */
    public String buildStaffLoginEmail(String username, String communityName) {
        String u = sanitizeSegment(username);
        String domain = communityName != null ? sanitizeSegment(communityName) : "sunshare";
        return u + "@" + domain + ".com";
    }

    /**
     * Creates or retrieves an existing Firebase Auth user for the given email and initial password.
     * Returns {@link Optional#empty()} if Firebase Admin credentials are not configured in this environment.
     */
    public Optional<String> createOrGetFirebaseUser(String email, String password, String displayName) {
        if (password == null || password.length() < 6) {
            throw new BadRequestException("Firebase password must be at least 6 characters");
        }
        if (FirebaseApp.getApps().isEmpty()) {
            return Optional.empty();
        }
        try {
            FirebaseAuth auth = FirebaseAuth.getInstance();
            try {
                UserRecord existing = auth.getUserByEmail(email);
                return Optional.of(existing.getUid());
            } catch (FirebaseAuthException ex) {
                if (ex.getAuthErrorCode() != AuthErrorCode.USER_NOT_FOUND) {
                    throw ex;
                }
                UserRecord.CreateRequest request = new UserRecord.CreateRequest()
                        .setEmail(email)
                        .setPassword(password)
                        .setDisplayName(displayName)
                        .setEmailVerified(true);
                UserRecord created = auth.createUser(request);
                return Optional.of(created.getUid());
            }
        } catch (Exception ex) {
            log.error("Could not provision Firebase user for {}: {}", email, ex.getMessage());
            return Optional.empty();
        }
    }

    public void updateFirebasePassword(String firebaseUid, String newPassword) {
        if (firebaseUid == null || FirebaseApp.getApps().isEmpty()) {
            return;
        }
        try {
            FirebaseAuth.getInstance().updateUser(
                    new UserRecord.UpdateRequest(firebaseUid).setPassword(newPassword)
            );
        } catch (Exception ex) {
            log.warn("Could not update Firebase password for uid {}: {}", firebaseUid, ex.getMessage());
        }
    }

    public void setFirebaseDisabled(String firebaseUid, boolean disabled) {
        if (firebaseUid == null || FirebaseApp.getApps().isEmpty()) {
            return;
        }
        try {
            FirebaseAuth.getInstance().updateUser(
                    new UserRecord.UpdateRequest(firebaseUid).setDisabled(disabled)
            );
        } catch (Exception ex) {
            log.warn("Could not update Firebase disabled state for uid {}: {}", firebaseUid, ex.getMessage());
        }
    }

    private String sanitizeSegment(String value) {
        if (value == null) return "sunshare";
        String cleaned = value.trim().toLowerCase().replaceAll("[^a-z0-9]", "");
        return cleaned.isEmpty() ? "unit" : cleaned;
    }
}
