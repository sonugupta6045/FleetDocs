package com.fleetdocs.settings;

import com.fleetdocs.alert.QuietHours;
import com.fleetdocs.audit.AuditLog;
import com.fleetdocs.audit.AuditLogRepository;
import com.fleetdocs.audit.AuditService;
import com.fleetdocs.auth.PermissionService;
import com.fleetdocs.common.api.BusinessException;
import com.fleetdocs.common.api.FieldErrorItem;
import com.fleetdocs.common.api.PageResponse;
import com.fleetdocs.document.DocumentRepository;
import com.fleetdocs.document.DocumentType;
import com.fleetdocs.document.DocumentTypeDto;
import com.fleetdocs.document.DocumentTypeRepository;
import com.fleetdocs.document.Sha256Utils;
import com.fleetdocs.user.AppUser;
import com.fleetdocs.user.AppUserRepository;
import com.fleetdocs.user.Role;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SettingsService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final DocumentTypeRepository documentTypeRepository;
    private final DocumentRepository documentRepository;
    private final AppSettingsRepository appSettingsRepository;
    private final AppUserRepository appUserRepository;
    private final UserInviteTokenRepository inviteTokenRepository;
    private final AuditLogRepository auditLogRepository;
    private final AuditService auditService;
    private final PermissionService permissionService;
    private final PasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;
    private final Clock clock;
    private final String mailFrom;
    private final String frontendUrl;

    public SettingsService(
            DocumentTypeRepository documentTypeRepository,
            DocumentRepository documentRepository,
            AppSettingsRepository appSettingsRepository,
            AppUserRepository appUserRepository,
            UserInviteTokenRepository inviteTokenRepository,
            AuditLogRepository auditLogRepository,
            AuditService auditService,
            PermissionService permissionService,
            PasswordEncoder passwordEncoder,
            JavaMailSender mailSender,
            Clock clock,
            @Value("${spring.mail.from:alerts@fleetdocs.in}") String mailFrom,
            @Value("${app.cors.allowed-origins:http://localhost:5173}") String frontendUrl) {
        this.documentTypeRepository = documentTypeRepository;
        this.documentRepository = documentRepository;
        this.appSettingsRepository = appSettingsRepository;
        this.appUserRepository = appUserRepository;
        this.inviteTokenRepository = inviteTokenRepository;
        this.auditLogRepository = auditLogRepository;
        this.auditService = auditService;
        this.permissionService = permissionService;
        this.passwordEncoder = passwordEncoder;
        this.mailSender = mailSender;
        this.clock = clock;
        this.mailFrom = mailFrom;
        this.frontendUrl = frontendUrl.split(",")[0].trim();
    }

    // --- Document Types ---
    @Transactional(readOnly = true)
    public List<DocumentTypeDto> listAllDocumentTypes(Authentication auth) {
        requireAdmin(auth);
        return documentTypeRepository.findAll().stream()
                .sorted(
                        Comparator.comparing((DocumentType dt) -> dt.getOwnerCategory().name())
                                .thenComparing(DocumentType::getName))
                .map(
                        dt ->
                                DocumentTypeDto.from(
                                        dt,
                                        documentRepository.countByDocumentTypeIdAndDeletedAtIsNull(
                                                dt.getId())))
                .toList();
    }

    @Transactional
    public DocumentTypeDto createDocumentType(
            DocumentTypeSettingsRequest req, Authentication auth) {
        requireAdmin(auth);
        Integer[] reminders = toReminderArray(req.reminderDays());
        DocumentType dt =
                new DocumentType(
                        UUID.randomUUID(),
                        req.name().trim(),
                        req.ownerCategory(),
                        Boolean.TRUE.equals(req.noExpiry()),
                        Boolean.TRUE.equals(req.isMandatory()),
                        reminders,
                        req.isActive() == null || req.isActive(),
                        clock.instant());
        DocumentType saved = documentTypeRepository.save(dt);
        DocumentTypeDto dto = DocumentTypeDto.from(saved, 0);
        auditService.record("CREATE", "DOCUMENT_TYPE", saved.getId(), null, dto);
        return dto;
    }

    @Transactional
    public DocumentTypeDto updateDocumentType(
            UUID id, DocumentTypeSettingsRequest req, Authentication auth) {
        requireAdmin(auth);
        DocumentType dt =
                documentTypeRepository
                        .findById(id)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND,
                                                "DOCUMENT_TYPE_NOT_FOUND",
                                                "Document type not found"));
        long usage = documentRepository.countByDocumentTypeIdAndDeletedAtIsNull(id);
        DocumentTypeDto before = DocumentTypeDto.from(dt, usage);
        dt.update(
                req.name().trim(),
                Boolean.TRUE.equals(req.noExpiry()),
                Boolean.TRUE.equals(req.isMandatory()),
                toReminderArray(req.reminderDays()),
                req.isActive() == null ? dt.isActive() : req.isActive(),
                clock.instant());
        DocumentType saved = documentTypeRepository.save(dt);
        DocumentTypeDto after = DocumentTypeDto.from(saved, usage);
        auditService.record("UPDATE", "DOCUMENT_TYPE", saved.getId(), before, after);
        return after;
    }

    @Transactional
    public void deleteDocumentType(UUID id, Authentication auth) {
        requireAdmin(auth);
        DocumentType dt =
                documentTypeRepository
                        .findById(id)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND,
                                                "DOCUMENT_TYPE_NOT_FOUND",
                                                "Document type not found"));
        long usage = documentRepository.countByDocumentTypeIdAndDeletedAtIsNull(id);
        if (usage > 0) {
            throw new BusinessException(
                    HttpStatus.CONFLICT,
                    "DOCUMENT_TYPE_IN_USE",
                    "This document type is used by "
                            + usage
                            + " document(s). Deactivate it instead of deleting.");
        }
        DocumentTypeDto before = DocumentTypeDto.from(dt, 0);
        documentTypeRepository.delete(dt);
        auditService.record("DELETE", "DOCUMENT_TYPE", id, before, null);
    }

    // --- Alert Schedule ---
    @Transactional(readOnly = true)
    public AlertScheduleDto getAlertSchedule(Authentication auth) {
        requireAdmin(auth);
        AppSettings settings =
                appSettingsRepository
                        .findById("GLOBAL")
                        .orElseThrow(
                                () ->
                                        new IllegalStateException(
                                                "Global alert settings row missing"));
        return AlertScheduleDto.from(settings);
    }

    @Transactional
    public AlertScheduleDto updateAlertSchedule(AlertScheduleRequest req, Authentication auth) {
        requireAdmin(auth);
        AppSettings settings =
                appSettingsRepository
                        .findById("GLOBAL")
                        .orElseThrow(
                                () ->
                                        new IllegalStateException(
                                                "Global alert settings row missing"));
        AlertScheduleDto before = AlertScheduleDto.from(settings);
        settings.update(
                toReminderArray(req.defaultReminderDays()),
                req.dailySummaryTime() != null ? req.dailySummaryTime() : "08:00",
                req.quietHoursEnabled() == null || req.quietHoursEnabled(),
                req.quietHoursStart() != null ? req.quietHoursStart() : "08:00",
                req.quietHoursEnd() != null ? req.quietHoursEnd() : "20:00",
                clock.instant());
        AppSettings saved = appSettingsRepository.save(settings);
        AlertScheduleDto after = AlertScheduleDto.from(saved);
        auditService.record("UPDATE", "ALERT_SCHEDULE", UUID.nameUUIDFromBytes("GLOBAL".getBytes(StandardCharsets.UTF_8)), before, after);
        return after;
    }

    // --- Users & Invites ---
    @Transactional(readOnly = true)
    public List<AdminUserDto> listUsers(Authentication auth) {
        requireAdmin(auth);
        return appUserRepository.findAll().stream()
                .sorted(Comparator.comparing(AppUser::getFullName))
                .map(AdminUserDto::from)
                .toList();
    }

    @Transactional
    public InviteResult inviteUser(InviteUserRequest req, Authentication auth) {
        requireAdmin(auth);
        String email = req.email().trim().toLowerCase(Locale.ROOT);
        if (appUserRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw new BusinessException(
                    HttpStatus.CONFLICT,
                    "USER_EXISTS",
                    "A user with this email already exists",
                    List.of(new FieldErrorItem("email", "A user with this email already exists")));
        }

        Instant now = clock.instant();
        String randomPlaceholderPassword =
                passwordEncoder.encode(UUID.randomUUID().toString());
        AppUser user =
                appUserRepository.save(
                        new AppUser(
                                UUID.randomUUID(),
                                email,
                                randomPlaceholderPassword,
                                req.fullName().trim(),
                                req.role(),
                                false,
                                now));

        byte[] rawBytes = new byte[32];
        RANDOM.nextBytes(rawBytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(rawBytes);
        String tokenHash = Sha256Utils.sha256Hex(rawToken.getBytes(StandardCharsets.UTF_8));
        Instant expiresAt = now.plus(Duration.ofHours(48));

        inviteTokenRepository.save(
                new UserInviteToken(UUID.randomUUID(), user.getId(), tokenHash, expiresAt, now));

        String inviteLink = frontendUrl + "/accept-invite?token=" + rawToken;
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(mailFrom);
            msg.setTo(email);
            msg.setSubject("You're invited to FleetDocs");
            msg.setText(
                    "Hello "
                            + user.getFullName()
                            + ",\n\nSet up your FleetDocs account using this one-time link (valid for 48 hours):\n"
                            + inviteLink);
            mailSender.send(msg);
        } catch (Exception ignored) {
            // Email failure shouldn't block invite record creation in dev without local SMTP
        }

        AdminUserDto dto = AdminUserDto.from(user);
        auditService.record("INVITE", "APP_USER", user.getId(), null, dto);
        return new InviteResult(dto, expiresAt);
    }

    @Transactional
    public AdminUserDto acceptInvite(AcceptInviteRequest req) {
        String tokenHash = Sha256Utils.sha256Hex(req.token().trim().getBytes(StandardCharsets.UTF_8));
        UserInviteToken token =
                inviteTokenRepository
                        .findByTokenHash(tokenHash)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.BAD_REQUEST,
                                                "INVITE_INVALID",
                                                "Invite link is invalid"));
        Instant now = clock.instant();
        if (token.getUsedAt() != null) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST, "INVITE_USED", "Invite link has already been used");
        }
        if (now.isAfter(token.getExpiresAt())) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST, "INVITE_EXPIRED", "Invite link has expired");
        }

        AppUser user =
                appUserRepository
                        .findById(token.getUserId())
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND,
                                                "USER_NOT_FOUND",
                                                "Invited user not found"));
        AdminUserDto before = AdminUserDto.from(user);
        user.activateWithPassword(passwordEncoder.encode(req.password()), now);
        appUserRepository.save(user);
        token.markUsed(now);
        inviteTokenRepository.save(token);

        AdminUserDto after = AdminUserDto.from(user);
        auditService.record("ACCEPT_INVITE", "APP_USER", user.getId(), before, after);
        return after;
    }

    @Transactional
    public AdminUserDto updateUserRole(UUID userId, Role role, Authentication auth) {
        requireAdmin(auth);
        AppUser user =
                appUserRepository
                        .findById(userId)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND,
                                                "USER_NOT_FOUND",
                                                "User not found"));
        if (user.getRole() == Role.ADMIN && role != Role.ADMIN && user.isActive()) {
            ensureAnotherActiveAdminExists(userId);
        }
        AdminUserDto before = AdminUserDto.from(user);
        user.updateRole(role, clock.instant());
        AdminUserDto after = AdminUserDto.from(appUserRepository.save(user));
        auditService.record("UPDATE_ROLE", "APP_USER", userId, before, after);
        return after;
    }

    @Transactional
    public AdminUserDto updateUserStatus(UUID userId, boolean active, Authentication auth) {
        requireAdmin(auth);
        AppUser user =
                appUserRepository
                        .findById(userId)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND,
                                                "USER_NOT_FOUND",
                                                "User not found"));
        if (user.getRole() == Role.ADMIN && user.isActive() && !active) {
            ensureAnotherActiveAdminExists(userId);
        }
        AdminUserDto before = AdminUserDto.from(user);
        user.updateActive(active, clock.instant());
        AdminUserDto after = AdminUserDto.from(appUserRepository.save(user));
        auditService.record(active ? "ACTIVATE" : "DEACTIVATE", "APP_USER", userId, before, after);
        return after;
    }

    // --- Audit Log ---
    @Transactional(readOnly = true)
    public PageResponse<AuditLogDto> listAuditLogs(
            LocalDate from,
            LocalDate to,
            UUID actorUserId,
            String action,
            String entityType,
            int page,
            int size,
            Authentication auth) {
        requireAdmin(auth);
        Map<UUID, String> userNames =
                appUserRepository.findAll().stream()
                        .collect(Collectors.toMap(AppUser::getId, AppUser::getFullName));

        Instant fromInst = from != null ? from.atStartOfDay(QuietHours.IST).toInstant() : null;
        Instant toInst = to != null ? to.plusDays(1).atStartOfDay(QuietHours.IST).toInstant() : null;
        String normAction = action == null ? "" : action.trim().toUpperCase(Locale.ROOT);
        String normEntity = entityType == null ? "" : entityType.trim().toUpperCase(Locale.ROOT);

        List<AuditLogDto> filtered =
                auditLogRepository.findAll().stream()
                        .filter(a -> fromInst == null || !a.getCreatedAt().isBefore(fromInst))
                        .filter(a -> toInst == null || a.getCreatedAt().isBefore(toInst))
                        .filter(a -> actorUserId == null || actorUserId.equals(a.getActorUserId()))
                        .filter(a -> normAction.isEmpty() || "ALL".equals(normAction) || a.getAction().equalsIgnoreCase(normAction))
                        .filter(a -> normEntity.isEmpty() || "ALL".equals(normEntity) || a.getEntityType().equalsIgnoreCase(normEntity))
                        .sorted(Comparator.comparing(AuditLog::getCreatedAt).reversed())
                        .map(
                                a ->
                                        new AuditLogDto(
                                                a.getId(),
                                                a.getActorUserId(),
                                                a.getActorUserId() != null
                                                        ? userNames.getOrDefault(
                                                                a.getActorUserId(), "System")
                                                        : "System",
                                                a.getAction(),
                                                a.getEntityType(),
                                                a.getEntityId(),
                                                a.getBeforeJson(),
                                                a.getAfterJson(),
                                                a.getCreatedAt()))
                        .toList();

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        int start = Math.min(safePage * safeSize, filtered.size());
        int end = Math.min(start + safeSize, filtered.size());
        return PageResponse.from(
                new PageImpl<>(
                        filtered.subList(start, end),
                        PageRequest.of(safePage, safeSize),
                        filtered.size()));
    }

    @Transactional(readOnly = true)
    public AuditLogDto getAuditLog(UUID id, Authentication auth) {
        requireAdmin(auth);
        AuditLog log =
                auditLogRepository
                        .findById(id)
                        .orElseThrow(
                                () ->
                                        new BusinessException(
                                                HttpStatus.NOT_FOUND,
                                                "AUDIT_NOT_FOUND",
                                                "Audit log entry not found"));
        String actorName =
                log.getActorUserId() != null
                        ? appUserRepository
                                .findById(log.getActorUserId())
                                .map(AppUser::getFullName)
                                .orElse("System")
                        : "System";
        return new AuditLogDto(
                log.getId(),
                log.getActorUserId(),
                actorName,
                log.getAction(),
                log.getEntityType(),
                log.getEntityId(),
                log.getBeforeJson(),
                log.getAfterJson(),
                log.getCreatedAt());
    }

    private void ensureAnotherActiveAdminExists(UUID excludedUserId) {
        long otherActiveAdmins =
                appUserRepository.findAll().stream()
                        .filter(
                                u ->
                                        !u.getId().equals(excludedUserId)
                                                && u.isActive()
                                                && u.getRole() == Role.ADMIN)
                        .count();
        if (otherActiveAdmins == 0) {
            throw new BusinessException(
                    HttpStatus.CONFLICT,
                    "LAST_ADMIN_PROTECTED",
                    "Cannot deactivate or demote the last active admin");
        }
    }

    private Integer[] toReminderArray(List<Integer> list) {
        if (list == null || list.isEmpty()) {
            return new Integer[] {30, 15, 7, 1};
        }
        return list.stream().distinct().sorted(Comparator.reverseOrder()).toArray(Integer[]::new);
    }

    private void requireAdmin(Authentication auth) {
        if (!permissionService.canManageSettings(auth)) {
            throw new AccessDeniedException("Admin access required");
        }
    }

    public record InviteResult(AdminUserDto user, Instant expiresAt) {}
}
