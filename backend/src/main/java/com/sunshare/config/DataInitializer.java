package com.sunshare.config;

import com.sunshare.enums.*;
import com.sunshare.models.*;
import com.sunshare.repository.*;
import com.sunshare.service.FirebaseUserProvisioningService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Seeds baseline development data on application startup (when not running under the {@code test} profile).
 * Creates the default grid {@link EmissionFactor}, Platform Admin account, and a sample
 * active community ({@code Green Heights}) with a manager and sample member if absent,
 * provisioning Firebase Auth accounts when admin credentials are configured.
 */
@Component
@Profile("!test")
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CommunityRepository communityRepository;
    private final ResidenceRepository residenceRepository;
    private final MeterRepository meterRepository;
    private final EmissionFactorRepository emissionFactorRepository;
    private final FirebaseUserProvisioningService firebaseProvisioning;

    @Override
    @Transactional
    public void run(String... args) {
        if (emissionFactorRepository.count() == 0) {
            emissionFactorRepository.save(EmissionFactor.builder()
                    .region("India National Grid")
                    .factorKgPerKwh(new BigDecimal("0.7160"))
                    .source("Central Electricity Authority (CEA) CO2 Baseline Database v19")
                    .effectiveFrom(LocalDate.of(2024, 1, 1))
                    .active(true)
                    .build());
        }

        if (!userRepository.existsByCommunityIsNullAndUsernameIgnoreCase("admin")) {
            String adminEmail = firebaseProvisioning.buildStaffLoginEmail("admin", null);
            String adminUid = firebaseProvisioning.createOrGetFirebaseUser(adminEmail, "Admin@123", "Platform Administrator")
                    .orElse(null);
            userRepository.save(User.builder()
                    .firebaseUid(adminUid)
                    .name("Platform Administrator")
                    .username("admin")
                    .loginEmail(adminEmail)
                    .email(adminEmail)
                    .role(Role.PLATFORM_ADMIN)
                    .accountStatus(AccountStatus.ACTIVE)
                    .mustChangePassword(false)
                    .profileCompleted(true)
                    .build());
            log.info("Seeded default Platform Admin (loginEmail: {})", adminEmail);
        }

        if (communityRepository.count() == 0) {
            Community community = communityRepository.save(Community.builder()
                    .name("Green Heights")
                    .address("123 Solar Avenue")
                    .city("Bengaluru")
                    .state("Karnataka")
                    .contactNumber("+91-9876543210")
                    .contactEmail("manager@greenheights.local")
                    .description("Residential solar community prototype")
                    .approxResidences(50)
                    .numBlocks(2)
                    .status(CommunityStatus.ACTIVE)
                    .build());

            String mgrEmail = firebaseProvisioning.buildStaffLoginEmail("manager", community.getName());
            String mgrUid = firebaseProvisioning.createOrGetFirebaseUser(mgrEmail, "Manager@123", "Green Heights Manager")
                    .orElse(null);
            userRepository.save(User.builder()
                    .community(community)
                    .firebaseUid(mgrUid)
                    .name("Green Heights Manager")
                    .username("manager")
                    .loginEmail(mgrEmail)
                    .email(mgrEmail)
                    .role(Role.COMMUNITY_MANAGER)
                    .accountStatus(AccountStatus.ACTIVE)
                    .mustChangePassword(false)
                    .profileCompleted(true)
                    .build());

            Residence flat101 = residenceRepository.save(Residence.builder()
                    .community(community)
                    .blockNumber("A")
                    .flatNumber("101")
                    .status("ACTIVE")
                    .build());
            meterRepository.save(Meter.builder()
                    .residence(flat101)
                    .meterIdentifier("GRID-A-101")
                    .meterType(MeterType.CONSUMPTION)
                    .sourceType(SourceType.GRID_METER)
                    .unit("kWh")
                    .status("ACTIVE")
                    .build());

            String memberEmail = firebaseProvisioning.buildHouseLoginEmail("A", "101", community.getName());
            String memberUid = firebaseProvisioning.createOrGetFirebaseUser(memberEmail, "Member@123", "Flat A-101")
                    .orElse(null);
            userRepository.save(User.builder()
                    .community(community)
                    .residence(flat101)
                    .firebaseUid(memberUid)
                    .name("Flat A-101")
                    .username("A-101")
                    .loginEmail(memberEmail)
                    .email(memberEmail)
                    .role(Role.MEMBER)
                    .memberType(MemberType.CONSUMER)
                    .accountStatus(AccountStatus.ACTIVE)
                    .mustChangePassword(true)
                    .profileCompleted(false)
                    .build());

            log.info("Seeded sample community 'Green Heights' (id={}), manager '{}', and member '{}'",
                    community.getId(), mgrEmail, memberEmail);
        }
    }
}
