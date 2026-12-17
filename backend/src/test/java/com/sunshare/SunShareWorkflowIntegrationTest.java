package com.sunshare;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sunshare.models.*;
import com.sunshare.enums.*;
import com.sunshare.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * End-to-end MockMvc integration tests verifying authentication, installation approval
 * (Consumer-to-Prosumer upgrade), reading validation, cross-community isolation,
 * anomaly flagging, approved-only dashboard totals, and CSV bulk member import.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SunShareWorkflowIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private PasswordEncoder passwordEncoder;

    @Autowired private UserRepository userRepository;
    @Autowired private CommunityRepository communityRepository;
    @Autowired private ResidenceRepository residenceRepository;
    @Autowired private MeterRepository meterRepository;
    @Autowired private InstallationRepository installationRepository;
    @Autowired private EnergyReadingRepository readingRepository;
    @Autowired private ReadingReviewRepository readingReviewRepository;
    @Autowired private ReadingEvidenceRepository readingEvidenceRepository;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private AnomalyRepository anomalyRepository;
    @Autowired private EmissionFactorRepository emissionFactorRepository;

    private Community communityA;
    private Community communityB;
    private Residence resA101;
    private User managerA;
    private User memberA;
    private User managerB;

    @BeforeEach
    void setup() {
        notificationRepository.deleteAll();
        readingReviewRepository.deleteAll();
        readingEvidenceRepository.deleteAll();
        anomalyRepository.deleteAll();
        readingRepository.deleteAll();
        meterRepository.deleteAll();
        installationRepository.deleteAll();
        userRepository.deleteAll();
        residenceRepository.deleteAll();
        communityRepository.deleteAll();
        emissionFactorRepository.deleteAll();

        emissionFactorRepository.save(EmissionFactor.builder()
                .region("Test Grid")
                .factorKgPerKwh(new BigDecimal("0.7000"))
                .source("Test CEA")
                .effectiveFrom(LocalDate.of(2024, 1, 1))
                .active(true)
                .build());

        communityA = communityRepository.save(Community.builder()
                .name("Solar Park A").address("1 Main St").city("City").state("State")
                .contactNumber("1111111111").status(CommunityStatus.ACTIVE).build());

        communityB = communityRepository.save(Community.builder()
                .name("Solar Park B").address("2 Main St").city("City").state("State")
                .contactNumber("2222222222").status(CommunityStatus.ACTIVE).build());

        resA101 = residenceRepository.save(Residence.builder()
                .community(communityA).blockNumber("A").flatNumber("101").status("ACTIVE").build());
        meterRepository.save(Meter.builder()
                .residence(resA101).meterIdentifier("GRID-A-101")
                .meterType(MeterType.CONSUMPTION).sourceType(SourceType.GRID_METER).build());

        managerA = userRepository.save(User.builder()
                .community(communityA).name("Manager A").username("mgrA")
                .passwordHash(passwordEncoder.encode("Pass@123")).role(Role.COMMUNITY_MANAGER).build());

        memberA = userRepository.save(User.builder()
                .community(communityA).residence(resA101).name("Resident A101").username("A-101")
                .passwordHash(passwordEncoder.encode("Pass@123")).role(Role.MEMBER)
                .memberType(MemberType.CONSUMER).build());

        managerB = userRepository.save(User.builder()
                .community(communityB).name("Manager B").username("mgrB")
                .passwordHash(passwordEncoder.encode("Pass@123")).role(Role.COMMUNITY_MANAGER).build());
    }

    private String loginAndGetToken(Long communityId, String username, String password) throws Exception {
        String body = objectMapper.writeValueAsString(
                java.util.Map.of("communityId", communityId, "username", username, "password", password));
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    void testInvalidPasswordReturns401() throws Exception {
        String body = objectMapper.writeValueAsString(
                java.util.Map.of("communityId", communityA.getId(), "username", "A-101", "password", "WrongPass"));
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testEndToEndInstallationReadingApprovalAndApprovedOnlyTotals() throws Exception {
        String memberToken = loginAndGetToken(communityA.getId(), "A-101", "Pass@123");
        String managerToken = loginAndGetToken(communityA.getId(), "mgrA", "Pass@123");
        String otherManagerToken = loginAndGetToken(communityB.getId(), "mgrB", "Pass@123");

        // 1. Member registers solar installation
        String instJson = """
                {
                  "installationName": "Rooftop 5kW",
                  "installationType": "ROOFTOP_SOLAR",
                  "capacityKw": 5.0,
                  "location": "Block A Roof",
                  "commissionedOn": "2024-06-01"
                }
                """;
        MvcResult instRes = mockMvc.perform(post("/api/installations")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(instJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("SUBMITTED"))
                .andReturn();
        long installationId = objectMapper.readTree(instRes.getResponse().getContentAsString()).get("id").asLong();

        // 2. Submitting production reading before approval fails with 422
        MockMultipartFile readingPart = new MockMultipartFile(
                "reading", "", MediaType.APPLICATION_JSON_VALUE,
                ("""
                {"installationId": %d, "periodStart": "2025-01-01", "periodEnd": "2025-01-31", "quantityKwh": 450.0, "readingMode": "PERIOD_VALUE"}
                """.formatted(installationId)).getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/readings/production")
                        .file(readingPart)
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isUnprocessableEntity());

        // 3. Cross-community manager cannot approve installation (403)
        mockMvc.perform(patch("/api/installations/" + installationId + "/review")
                        .header("Authorization", "Bearer " + otherManagerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"APPROVED\", \"remarks\": \"Cross community\"}"))
                .andExpect(status().isForbidden());

        // 4. Community Manager A approves installation -> upgrades member to PROSUMER
        mockMvc.perform(patch("/api/installations/" + installationId + "/review")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"APPROVED\", \"remarks\": \"Verified\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        // 5. Submit valid production reading (with no evidence -> flags MISSING_EVIDENCE anomaly, stays PENDING_REVIEW)
        MvcResult prodRes = mockMvc.perform(multipart("/api/readings/production")
                        .file(readingPart)
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING_REVIEW"))
                .andExpect(jsonPath("$.anomalies", hasSize(greaterThanOrEqualTo(1))))
                .andReturn();
        long readingId = objectMapper.readTree(prodRes.getResponse().getContentAsString()).get("id").asLong();

        // 6. Duplicate overlapping period is rejected with 409
        mockMvc.perform(multipart("/api/readings/production")
                        .file(readingPart)
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isConflict());

        // 7. Before approval, community insights must show 0 approved generation
        mockMvc.perform(get("/api/insights/community")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalApprovedGenerationKwh").value(0));

        // 8. Manager approves the reading
        mockMvc.perform(patch("/api/readings/" + readingId + "/review")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\": \"APPROVED\", \"remarks\": \"Looks good\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        // 9. Community insights now reflect 450.0 kWh approved generation
        mockMvc.perform(get("/api/insights/community")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalApprovedGenerationKwh").value(450.0));
    }

    @Test
    void testCsvBulkImportPreviewAndCommit() throws Exception {
        String managerToken = loginAndGetToken(communityA.getId(), "mgrA", "Pass@123");

        String csvContent = "Block,Flat Number,Member Type\nB,201,CONSUMER\nB,202,PROSUMER\nB,201,CONSUMER\n";
        MockMultipartFile csvFile = new MockMultipartFile("file", "members.csv", "text/csv", csvContent.getBytes(StandardCharsets.UTF_8));

        mockMvc.perform(multipart("/api/community/members/import")
                        .file(csvFile)
                        .param("commit", "true")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRows").value(3))
                .andExpect(jsonPath("$.validRows").value(2))
                .andExpect(jsonPath("$.invalidRows").value(1))
                .andExpect(jsonPath("$.committed").value(true));
    }
}
