package com.fleetdocs.auth;

import com.fleetdocs.common.api.BusinessException;
import com.fleetdocs.common.api.FieldErrorItem;
import com.fleetdocs.common.validation.IndianContactValidator;
import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.AppUserRepository;
import com.fleetdocs.user.Role;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final String INVALID_CREDENTIALS_MESSAGE = "Email or password is incorrect";

    private final AppUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginRateLimiter rateLimiter;
    private final Clock clock;
    private final String cookieName;

    public AuthService(
            AppUserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            LoginRateLimiter rateLimiter,
            Clock clock,
            @Value("${app.jwt.cookie-name:fleetdocs_token}") String cookieName) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.rateLimiter = rateLimiter;
        this.clock = clock;
        this.cookieName = cookieName;
    }

    @Transactional
    public LoginResult login(LoginRequest request, String clientIp) {
        String email = request.email().trim();
        if (rateLimiter.isBlocked(email, clientIp)) {
            throw new AuthException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "RATE_LIMITED",
                    "Too many failed login attempts. Please try again later.");
        }

        AppUser user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (user == null || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            rateLimiter.recordFailure(email, clientIp);
            throw new AuthException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", INVALID_CREDENTIALS_MESSAGE);
        }

        if (!user.isActive()) {
            throw new AuthException(
                    HttpStatus.FORBIDDEN,
                    "ACCOUNT_INACTIVE",
                    "Your account is inactive. Please contact your administrator.");
        }

        rateLimiter.reset(email, clientIp);
        user.markLoggedIn(clock.instant());
        userRepository.save(user);

        String token = jwtService.generateToken(user, request.rememberMe());
        ResponseCookie cookie = ResponseCookie.from(cookieName, token)
                .httpOnly(true)
                .secure(true)
                .sameSite("Lax")
                .path("/")
                .maxAge(jwtService.getMaxAgeSeconds(request.rememberMe()))
                .build();

        return new LoginResult(UserDto.from(user), cookie);
    }

    @Transactional
    public LoginResult signup(SignupRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw new BusinessException(
                    HttpStatus.CONFLICT,
                    "EMAIL_EXISTS",
                    "An account with this email already exists",
                    List.of(new FieldErrorItem("email", "An account with this email already exists")));
        }

        String normalizedPhone = IndianContactValidator.normalizePhone(request.phone());
        Instant now = clock.instant();
        AppUser user =
                new AppUser(
                        UUID.randomUUID(),
                        email,
                        passwordEncoder.encode(request.password()),
                        request.name().trim(),
                        Role.USER,
                        true,
                        now);
        user.setPhone(normalizedPhone);
        user.markLoggedIn(now);
        userRepository.save(user);

        String token = jwtService.generateToken(user, true);
        ResponseCookie cookie = ResponseCookie.from(cookieName, token)
                .httpOnly(true)
                .secure(true)
                .sameSite("Lax")
                .path("/")
                .maxAge(jwtService.getMaxAgeSeconds(true))
                .build();

        return new LoginResult(UserDto.from(user), cookie);
    }

    @Transactional
    public UserDto updateProfile(UUID userId, UpdateProfileRequest request) {
        AppUser user = userRepository
                .findById(userId)
                .orElseThrow(() -> new AuthException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found"));
        user.updateProfile(request.name().trim(), clock.instant());
        userRepository.save(user);
        return UserDto.from(user);
    }

    public ResponseCookie buildLogoutCookie() {
        return ResponseCookie.from(cookieName, "")
                .httpOnly(true)
                .secure(true)
                .sameSite("Lax")
                .path("/")
                .maxAge(0)
                .build();
    }

    public record LoginResult(UserDto user, ResponseCookie cookie) {}
}
