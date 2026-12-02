package com.fleetdocs.document;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fleetdocs.AbstractIntegrationTest;
import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.AppUserRepository;
import com.fleetdocs.user.Role;
import com.fleetdocs.vehicle.Vehicle;
import com.fleetdocs.vehicle.VehicleRepository;
import jakarta.servlet.http.Cookie;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.UUID;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@AutoConfigureMockMvc
class DocumentIntegrationTest extends AbstractIntegrationTest {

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
    private DocumentVersionRepository documentVersionRepository;

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private Clock clock;

    private Cookie userCookie;
    private UUID vehicleId;
    private UUID docTypeId;

    @BeforeEach
    void setUp() throws Exception {
        documentVersionRepository.deleteAll();
        documentRepository.deleteAll();
        vehicleRepository.deleteAll();
        userRepository.deleteAll();

        userRepository.save(new AppUser(
                UUID.randomUUID(),
                "user@fleetdocs.in",
                passwordEncoder.encode("UserPass@123"),
                "FleetDocs Owner",
                Role.USER,
                true,
                clock.instant()));

        MvcResult loginResult = mockMvc.perform(
                        post("/api/v1/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"email\":\"user@fleetdocs.in\",\"password\":\"UserPass@123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        userCookie = loginResult.getResponse().getCookie("fleetdocs_token");

        Vehicle vehicle = vehicleRepository.save(new Vehicle(
                UUID.randomUUID(),
                "MH12AB1234",
                "Truck",
                new BigDecimal("9.5"),
                "Tata LPT 1613",
                2022,
                true,
                clock.instant()));
        vehicleId = vehicle.getId();

        docTypeId = documentTypeRepository
                .findByOwnerCategoryAndIsActiveTrueOrderByIsSystemDescNameAsc(OwnerCategory.VEHICLE)
                .get(0)
                .getId();
    }

    @Test
    void uploadCreatesVersionDetectsDuplicateAndProtectsFileDownload() throws Exception {
        byte[] pdfBytes = "%PDF-1.7\n1 0 obj\n<<>>\nendobj\n".getBytes(StandardCharsets.US_ASCII);
        MockMultipartFile file = new MockMultipartFile(
                "file", "rc.pdf", "application/pdf", pdfBytes);

        MvcResult uploadResult = mockMvc.perform(
                        multipart("/api/v1/documents")
                                .file(file)
                                .param("section", "VEHICLE")
                                .param("ownerId", vehicleId.toString())
                                .param("documentTypeId", docTypeId.toString())
                                .param("docNumber", "RC-9988")
                                .param("issueDate", "2026-01-01")
                                .param("expiryDate", "2027-03-15")
                                .cookie(userCookie))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.currentVersion.versionNumber").value(1))
                .andExpect(jsonPath("$.currentVersion.hasFile").value(true))
                .andReturn();

        JsonNode created = objectMapper.readTree(uploadResult.getResponse().getContentAsString());
        String docId = created.get("id").asText();
        String versionId = created.get("currentVersion").get("id").asText();

        // Duplicate file on same record rejected with DUPLICATE_FILE
        MockMultipartFile dupFile = new MockMultipartFile(
                "file", "rc-copy.pdf", "application/pdf", pdfBytes);
        mockMvc.perform(
                        multipart("/api/v1/documents")
                                .file(dupFile)
                                .param("section", "VEHICLE")
                                .param("ownerId", vehicleId.toString())
                                .param("documentTypeId", docTypeId.toString())
                                .cookie(userCookie))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_FILE"))
                .andExpect(jsonPath("$.fieldErrors[0].message").value(docId));

        // File never reachable without auth
        mockMvc.perform(get("/api/v1/documents/" + docId + "/versions/" + versionId + "/file"))
                .andExpect(status().isUnauthorized());

        // Authorized user can download
        MvcResult fileRes = mockMvc.perform(
                        get("/api/v1/documents/" + docId + "/versions/" + versionId + "/file")
                                .cookie(userCookie))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, "application/pdf"))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, Matchers.containsString("rc.pdf")))
                .andReturn();
        assertThat(fileRes.getResponse().getContentAsByteArray()).isEqualTo(pdfBytes);
    }
}
