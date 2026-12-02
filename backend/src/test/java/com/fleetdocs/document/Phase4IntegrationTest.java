package com.fleetdocs.document;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fleetdocs.AbstractIntegrationTest;
import com.fleetdocs.alert.Alert;
import com.fleetdocs.alert.AlertRepository;
import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.AppUserRepository;
import com.fleetdocs.user.Role;
import com.fleetdocs.vehicle.Vehicle;
import com.fleetdocs.vehicle.VehicleRepository;
import jakarta.servlet.http.Cookie;
import java.math.BigDecimal;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@AutoConfigureMockMvc
class Phase4IntegrationTest extends AbstractIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AppUserRepository userRepository;

    @Autowired
    private VehicleRepository vehicleRepository;

    @Autowired
    private DocumentTypeRepository documentTypeRepository;

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private DocumentVersionRepository versionRepository;

    @Autowired
    private AlertRepository alertRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private Clock clock;

    private Cookie userCookie;
    private UUID userId;
    private UUID vehicleId;
    private UUID docTypeId;

    @BeforeEach
    void setUp() throws Exception {
        alertRepository.deleteAll();
        versionRepository.deleteAll();
        documentRepository.deleteAll();
        vehicleRepository.deleteAll();
        userRepository.deleteAll();

        AppUser user = userRepository.save(new AppUser(
                UUID.randomUUID(),
                "user@fleetdocs.in",
                passwordEncoder.encode("UserPass@123"),
                "FleetDocs Owner",
                Role.USER,
                true,
                clock.instant()));
        userId = user.getId();

        MvcResult loginRes = mockMvc.perform(
                        post("/api/v1/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"email\":\"user@fleetdocs.in\",\"password\":\"UserPass@123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        userCookie = loginRes.getResponse().getCookie("fleetdocs_token");

        Vehicle v = vehicleRepository.save(new Vehicle(
                UUID.randomUUID(),
                "MH12AB1234",
                "Truck",
                new BigDecimal("9.5"),
                "Tata LPT 1613",
                2022,
                true,
                clock.instant()));
        vehicleId = v.getId();

        docTypeId = documentTypeRepository
                .findByOwnerCategoryAndIsActiveTrueOrderByIsSystemDescNameAsc(OwnerCategory.VEHICLE)
                .get(0)
                .getId();
    }

    @Test
    void renewalCancelsPendingAlertsForOldVersionOnlyAndUpdatesDashboard() throws Exception {
        // Create expired document
        MvcResult createRes = mockMvc.perform(
                        post("/api/v1/documents")
                                .cookie(userCookie)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(String.format(
                                        """
                                        {
                                          "section": "VEHICLE",
                                          "ownerId": "%s",
                                          "documentTypeId": "%s",
                                          "docNumber": "INS-OLD-1",
                                          "issueDate": "2025-01-01",
                                          "expiryDate": "2026-01-01"
                                        }
                                        """,
                                        vehicleId, docTypeId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("EXPIRED"))
                .andReturn();

        JsonNode docJson = objectMapper.readTree(createRes.getResponse().getContentAsString());
        String docId = docJson.get("id").asText();
        UUID oldVersionId = UUID.fromString(docJson.get("currentVersion").get("id").asText());

        // Insert PENDING and SENT alerts on old version
        alertRepository.save(new Alert(
                UUID.randomUUID(), oldVersionId, "DUE", "EMAIL", userId, "PENDING", clock.instant(), clock.instant()));
        alertRepository.save(new Alert(
                UUID.randomUUID(), oldVersionId, "D_7", "IN_APP", userId, "SENT", clock.instant(), clock.instant()));

        // Dashboard reflects 1 expired
        mockMvc.perform(get("/api/v1/dashboard").cookie(userCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expiredCount").value(1));

        // Renew document
        mockMvc.perform(
                        post("/api/v1/documents/" + docId + "/renewals")
                                .cookie(userCookie)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                        {
                                          "docNumber": "INS-NEW-2",
                                          "issueDate": "2026-12-01",
                                          "expiryDate": "2027-12-01",
                                          "notes": "Renewed policy"
                                        }
                                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("VALID"))
                .andExpect(jsonPath("$.currentVersion.versionNumber").value(2))
                .andExpect(jsonPath("$.currentVersion.isCurrent").value(true));

        // Pending alert on old version is CANCELLED, SENT remains SENT
        List<Alert> oldAlerts = alertRepository.findByDocumentVersionId(oldVersionId);
        assertThat(oldAlerts).extracting(Alert::getStatus).containsExactlyInAnyOrder("CANCELLED", "SENT");

        // Version history has 2 versions
        mockMvc.perform(get("/api/v1/documents/" + docId + "/versions").cookie(userCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].versionNumber").value(2))
                .andExpect(jsonPath("$[1].versionNumber").value(1))
                .andExpect(jsonPath("$[1].supersededAt").exists());

        // Dashboard now shows 0 expired, 1 valid
        mockMvc.perform(get("/api/v1/dashboard").cookie(userCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expiredCount").value(0))
                .andExpect(jsonPath("$.validCount").value(1));
    }
}
