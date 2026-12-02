package com.fleetdocs.settings;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fleetdocs.AbstractIntegrationTest;
import com.fleetdocs.document.Document;
import com.fleetdocs.document.DocumentRepository;
import com.fleetdocs.document.DocumentType;
import com.fleetdocs.document.DocumentTypeRepository;
import com.fleetdocs.document.OwnerCategory;
import com.fleetdocs.document.Sha256Utils;
import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.AppUserRepository;
import com.fleetdocs.user.Role;
import com.fleetdocs.vehicle.Vehicle;
import com.fleetdocs.vehicle.VehicleRepository;
import jakarta.servlet.http.Cookie;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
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
class Phase6IntegrationTest extends AbstractIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AppUserRepository userRepository;

    @Autowired
    private DocumentTypeRepository documentTypeRepository;

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private VehicleRepository vehicleRepository;

    @Autowired
    private UserInviteTokenRepository inviteTokenRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private Clock clock;

    private Cookie adminCookie;
    private Cookie userCookie;
    private UUID adminId;

    @BeforeEach
    void setUp() throws Exception {
        inviteTokenRepository.deleteAll();
        documentRepository.deleteAll();
        vehicleRepository.deleteAll();
        userRepository.deleteAll();

        AppUser admin = userRepository.save(new AppUser(
                UUID.randomUUID(),
                "admin@fleetdocs.in",
                passwordEncoder.encode("AdminPass@123"),
                "FleetDocs Admin",
                Role.ADMIN,
                true,
                clock.instant()));
        adminId = admin.getId();

        userRepository.save(new AppUser(
                UUID.randomUUID(),
                "user@fleetdocs.in",
                passwordEncoder.encode("UserPass@123"),
                "FleetDocs Owner",
                Role.USER,
                true,
                clock.instant()));

        adminCookie = login("admin@fleetdocs.in", "AdminPass@123");
        userCookie = login("user@fleetdocs.in", "UserPass@123");
    }

    private Cookie login(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(
                        post("/api/v1/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(String.format("{\"email\":\"%s\",\"password\":\"%s\"}", email, password)))
                .andExpect(status().isOk())
                .andReturn();
        return res.getResponse().getCookie("fleetdocs_token");
    }

    @Test
    void userGets403OnEverySettingsEndpoint() throws Exception {
        mockMvc.perform(get("/api/v1/settings/document-types").cookie(userCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/settings/document-types")
                        .cookie(userCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Test\",\"ownerCategory\":\"VEHICLE\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/settings/alert-schedule").cookie(userCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/v1/settings/alert-schedule")
                        .cookie(userCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"defaultReminderDays\":[30,7]}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/settings/users").cookie(userCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/settings/users/invite")
                        .cookie(userCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"X\",\"email\":\"x@fleetdocs.in\",\"role\":\"USER\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/settings/audit-logs").cookie(userCookie))
                .andExpect(status().isForbidden());
    }

    @Test
    void inUseDocumentTypeCannotBeDeletedAndLastAdminCannotBeDeactivated() throws Exception {
        Vehicle v = vehicleRepository.save(new Vehicle(
                UUID.randomUUID(), "MH12AB1234", "Truck", new BigDecimal("9.5"), null, null, true, clock.instant()));
        DocumentType dt = documentTypeRepository
                .findByOwnerCategoryAndIsActiveTrueOrderByIsSystemDescNameAsc(OwnerCategory.VEHICLE)
                .get(0);
        documentRepository.save(new Document(
                UUID.randomUUID(), dt, v.getId(), null, null, null, false, clock.instant()));

        mockMvc.perform(delete("/api/v1/settings/document-types/" + dt.getId()).cookie(adminCookie))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DOCUMENT_TYPE_IN_USE"));

        mockMvc.perform(patch("/api/v1/settings/users/" + adminId + "/status")
                        .cookie(adminCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isActive\":false}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("LAST_ADMIN_PROTECTED"));
    }

    @Test
    void expiredInviteLinkIsRejected() throws Exception {
        AppUser invited = userRepository.save(new AppUser(
                UUID.randomUUID(),
                "invited@fleetdocs.in",
                passwordEncoder.encode("temp"),
                "Invited User",
                Role.USER,
                false,
                clock.instant()));
        String rawToken = "expired-test-token";
        String hash = Sha256Utils.sha256Hex(rawToken.getBytes(StandardCharsets.UTF_8));
        inviteTokenRepository.save(new UserInviteToken(
                UUID.randomUUID(),
                invited.getId(),
                hash,
                clock.instant().minus(Duration.ofHours(1)),
                clock.instant().minus(Duration.ofHours(49))));

        mockMvc.perform(post("/api/v1/auth/accept-invite")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"expired-test-token\",\"password\":\"NewPass@123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVITE_EXPIRED"));
    }
}
