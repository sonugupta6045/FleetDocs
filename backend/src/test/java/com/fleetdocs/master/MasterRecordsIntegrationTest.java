package com.fleetdocs.master;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fleetdocs.AbstractIntegrationTest;
import com.fleetdocs.audit.AuditLog;
import com.fleetdocs.audit.AuditLogRepository;
import com.fleetdocs.company.CompanyRepository;
import com.fleetdocs.driver.DriverRepository;
import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.AppUserRepository;
import com.fleetdocs.user.Role;
import com.fleetdocs.vehicle.VehicleRepository;
import jakarta.servlet.http.Cookie;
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
class MasterRecordsIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AppUserRepository userRepository;

    @Autowired
    private VehicleRepository vehicleRepository;

    @Autowired
    private DriverRepository driverRepository;

    @Autowired
    private CompanyRepository companyRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private Clock clock;

    private Cookie adminCookie;
    private Cookie userCookie;

    @BeforeEach
    void setUp() throws Exception {
        auditLogRepository.deleteAll();
        vehicleRepository.deleteAll();
        driverRepository.deleteAll();
        companyRepository.deleteAll();
        userRepository.deleteAll();

        userRepository.save(new AppUser(
                UUID.randomUUID(),
                "admin@fleetdocs.in",
                passwordEncoder.encode("AdminPass@123"),
                "FleetDocs Admin",
                Role.ADMIN,
                true,
                clock.instant()));
        userRepository.save(new AppUser(
                UUID.randomUUID(),
                "user@fleetdocs.in",
                passwordEncoder.encode("UserPass@123"),
                "FleetDocs Owner",
                Role.USER,
                true,
                clock.instant()));

        adminCookie = loginAndGetCookie("admin@fleetdocs.in", "AdminPass@123");
        userCookie = loginAndGetCookie("user@fleetdocs.in", "UserPass@123");
    }

    private Cookie loginAndGetCookie(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(
                        post("/api/v1/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(String.format("{\"email\":\"%s\",\"password\":\"%s\"}", email, password)))
                .andExpect(status().isOk())
                .andReturn();
        return result.getResponse().getCookie("fleetdocs_token");
    }

    @Test
    void vehicleDuplicateRejectedSoftDeleteHidesAndAdminRestoresWithAuditLogs() throws Exception {
        MvcResult createResult = mockMvc.perform(
                        post("/api/v1/vehicles")
                                .cookie(userCookie)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                        {
                                          "vehicleNumber": "mh 12-ab 1234",
                                          "vehicleType": "Truck",
                                          "capacity": 9500,
                                          "capacityUnit": "KG",
                                          "makeModel": "Tata LPT 1613",
                                          "year": 2022,
                                          "isActive": true
                                        }
                                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.vehicleNumber").value("MH12AB1234"))
                .andExpect(jsonPath("$.displayNumber").value("MH 12 AB 1234"))
                .andExpect(jsonPath("$.capacityTons").value(9.5))
                .andReturn();

        JsonNode createdJson = objectMapper.readTree(createResult.getResponse().getContentAsString());
        UUID vehicleId = UUID.fromString(createdJson.get("id").asText());

        // Duplicate vehicle rejected with VEHICLE_EXISTS
        mockMvc.perform(
                        post("/api/v1/vehicles")
                                .cookie(userCookie)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                        {
                                          "vehicleNumber": "MH12AB1234",
                                          "vehicleType": "Truck",
                                          "capacity": 10,
                                          "capacityUnit": "TONS"
                                        }
                                        """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("VEHICLE_EXISTS"))
                .andExpect(jsonPath("$.fieldErrors[0].field").value("vehicleNumber"));

        // Update vehicle
        mockMvc.perform(
                        put("/api/v1/vehicles/" + vehicleId)
                                .cookie(userCookie)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                        {
                                          "vehicleNumber": "MH-12-AB-1234",
                                          "vehicleType": "Truck",
                                          "capacity": 12.0,
                                          "capacityUnit": "TONS",
                                          "makeModel": "Tata LPT 1613 BS6",
                                          "isActive": true
                                        }
                                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.capacityTons").value(12.0));

        // Soft delete hides record
        mockMvc.perform(delete("/api/v1/vehicles/" + vehicleId).cookie(userCookie))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/v1/vehicles/" + vehicleId).cookie(userCookie))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/v1/vehicles").cookie(userCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        // USER cannot view DELETED or restore
        mockMvc.perform(get("/api/v1/vehicles?status=DELETED").cookie(userCookie))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/vehicles/" + vehicleId + "/restore").cookie(userCookie))
                .andExpect(status().isForbidden());

        // ADMIN can view DELETED and restore
        mockMvc.perform(get("/api/v1/vehicles?status=DELETED").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(post("/api/v1/vehicles/" + vehicleId + "/restore").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deletedAt").doesNotExist());

        List<AuditLog> logs = auditLogRepository.findAll();
        assertThat(logs).hasSize(4);
        assertThat(logs).extracting(AuditLog::getAction)
                .containsExactlyInAnyOrder("CREATE", "UPDATE", "DELETE", "RESTORE");
    }

    @Test
    void driversAllowDuplicateNamesAndCompaniesValidateGst() throws Exception {
        mockMvc.perform(
                        post("/api/v1/drivers")
                                .cookie(userCookie)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                        {
                                          "fullName": "Ramesh Patil",
                                          "phone": "9823011223",
                                          "address": "Pune"
                                        }
                                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.phone").value("+919823011223"));

        mockMvc.perform(
                        post("/api/v1/drivers")
                                .cookie(userCookie)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                        {
                                          "fullName": "Ramesh Patil",
                                          "phone": "9823099999"
                                        }
                                        """))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/v1/drivers").cookie(userCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));

        mockMvc.perform(
                        post("/api/v1/companies")
                                .cookie(userCookie)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                        {
                                          "name": "Sai Logistics Pvt Ltd",
                                          "gstNumber": "INVALIDGST"
                                        }
                                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

        mockMvc.perform(
                        post("/api/v1/companies")
                                .cookie(userCookie)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                        {
                                          "name": "Sai Logistics Pvt Ltd",
                                          "gstNumber": "27aabcs1234a1z5",
                                          "contactName": "Rajesh Sharma",
                                          "phone": "9822144552"
                                        }
                                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.gstNumber").value("27AABCS1234A1Z5"))
                .andExpect(jsonPath("$.phone").value("+919822144552"));
    }
}
