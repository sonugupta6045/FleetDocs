package com.fleetdocs.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fleetdocs.AbstractIntegrationTest;
import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.AppUserRepository;
import com.fleetdocs.user.Role;
import jakarta.servlet.http.Cookie;
import java.time.Clock;
import java.util.UUID;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@AutoConfigureMockMvc
class AuthIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AppUserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private Clock clock;

    @BeforeEach
    void setUpUsers() {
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
        userRepository.save(new AppUser(
                UUID.randomUUID(),
                "inactive@fleetdocs.in",
                passwordEncoder.encode("Inactive@123"),
                "Inactive User",
                Role.USER,
                false,
                clock.instant()));
    }

    @Test
    void loginSuccessSetsSecureHttpOnlyCookieAndUpdatesLastLoginAt() throws Exception {
        MvcResult result = mockMvc.perform(
                        post("/api/v1/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                {"email":"user@fleetdocs.in","password":"UserPass@123","rememberMe":false}
                                """))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, Matchers.containsString("HttpOnly")))
                .andExpect(header().string(HttpHeaders.SET_COOKIE, Matchers.containsString("Secure")))
                .andExpect(header().string(HttpHeaders.SET_COOKIE, Matchers.containsString("SameSite=Lax")))
                .andExpect(jsonPath("$.email").value("user@fleetdocs.in"))
                .andExpect(jsonPath("$.role").value("USER"))
                .andReturn();

        AppUser updated =
                userRepository.findByEmailIgnoreCase("user@fleetdocs.in").orElseThrow();
        assertThat(updated.getLastLoginAt()).isNotNull();

        Cookie cookie = result.getResponse().getCookie("fleetdocs_token");
        assertThat(cookie).isNotNull();

        mockMvc.perform(get("/api/v1/auth/me").cookie(cookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("user@fleetdocs.in"));
    }

    @Test
    void wrongPasswordReturnsGenericMessage() throws Exception {
        mockMvc.perform(
                        post("/api/v1/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                {"email":"user@fleetdocs.in","password":"WrongPassword","rememberMe":false}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                .andExpect(jsonPath("$.message").value("Email or password is incorrect"));
    }

    @Test
    void inactiveUserReceivesDistinctAccountInactiveCode() throws Exception {
        mockMvc.perform(
                        post("/api/v1/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                {"email":"inactive@fleetdocs.in","password":"Inactive@123","rememberMe":false}
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_INACTIVE"));
    }

    @Test
    void userBlockedFromAdminEndpointWithAccessRestricted() throws Exception {
        MvcResult loginResult = mockMvc.perform(
                        post("/api/v1/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                {"email":"user@fleetdocs.in","password":"UserPass@123","rememberMe":false}
                                """))
                .andExpect(status().isOk())
                .andReturn();

        Cookie cookie = loginResult.getResponse().getCookie("fleetdocs_token");

        mockMvc.perform(get("/api/v1/settings").cookie(cookie))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_RESTRICTED"));
    }

    @Test
    void adminAllowedOnAdminEndpoint() throws Exception {
        MvcResult loginResult = mockMvc.perform(
                        post("/api/v1/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                {"email":"admin@fleetdocs.in","password":"AdminPass@123","rememberMe":false}
                                """))
                .andExpect(status().isOk())
                .andReturn();

        Cookie cookie = loginResult.getResponse().getCookie("fleetdocs_token");

        mockMvc.perform(get("/api/v1/settings").cookie(cookie)).andExpect(status().isOk());
    }

    @Test
    void unauthenticatedRequestRejectedAndLogoutClearsCookie() throws Exception {
        mockMvc.perform(get("/api/v1/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));

        mockMvc.perform(post("/api/v1/auth/logout"))
                .andExpect(status().isNoContent())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, Matchers.containsString("Max-Age=0")));
    }
}
