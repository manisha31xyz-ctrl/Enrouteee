package com.enroute.notification;

import com.enroute.common.domain.Enums.NotificationStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.UUID;

/**
 * Persists and dispatches outbound notifications (email / SMS).
 *
 * <p>When no provider is configured the notification is still recorded with status
 * {@link NotificationStatus#SKIPPED_NOT_CONFIGURED} so the intent is auditable and
 * nothing silently disappears. Deduplication uses the {@code dedup_key} unique column.
 *
 * <p>Both send methods join the caller's transaction (required propagation).
 * They must not run in a separate transaction because a notification is often created
 * for an entity that was just persisted (e.g. the welcome email for a brand-new user);
 * a {@code REQUIRES_NEW} transaction cannot see that uncommitted row and the
 * {@code notifications.user_id} foreign key would be violated on PostgreSQL.
 */
@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    public static final String CHANNEL_EMAIL = "EMAIL";
    public static final String CHANNEL_SMS = "SMS";

    private final NotificationRepository repository;
    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${spring.mail.username:}")
    private String mailFrom;

    public NotificationService(NotificationRepository repository, ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.repository = repository;
        this.mailSenderProvider = mailSenderProvider;
    }

    /**
     * Sends an email to {@code recipient} on behalf of {@code userId}.
     *
     * @param recipient the destination email address (never fabricated — always supplied by the caller)
     */
    @Transactional
    public Notification sendEmail(UUID userId, String recipient, String type, String subject, String body, String dedupKey) {
        if (dedupKey != null && repository.existsByDedupKey(dedupKey)) {
            return null;
        }
        Notification notification = new Notification();
        notification.setUserId(userId);
        notification.setChannel(CHANNEL_EMAIL);
        notification.setType(type);
        notification.setSubject(subject);
        notification.setBody(body);
        notification.setDedupKey(dedupKey);

        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (sender == null || !StringUtils.hasText(mailHost)) {
            notification.setStatus(NotificationStatus.SKIPPED_NOT_CONFIGURED);
            log.info("[email:skipped] to={} type={} subject={} :: {}", recipient, type, subject, body);
        } else if (!StringUtils.hasText(recipient)) {
            notification.setStatus(NotificationStatus.FAILED);
            log.warn("Email notification for user={} skipped: no recipient address", userId);
        } else {
            try {
                SimpleMailMessage message = new SimpleMailMessage();
                if (StringUtils.hasText(mailFrom)) {
                    message.setFrom(mailFrom);
                }
                message.setTo(recipient);
                message.setSubject(subject);
                message.setText(body);
                sender.send(message);
                notification.setStatus(NotificationStatus.SENT);
            } catch (RuntimeException ex) {
                log.warn("Failed to send email notification to user={}: {}", userId, ex.getMessage());
                notification.setStatus(NotificationStatus.FAILED);
            }
        }
        return repository.save(notification);
    }

    @Transactional
    public Notification sendSms(UUID userId, String type, String body, String dedupKey) {
        if (dedupKey != null && repository.existsByDedupKey(dedupKey)) {
            return null;
        }
        Notification notification = new Notification();
        notification.setUserId(userId);
        notification.setChannel(CHANNEL_SMS);
        notification.setType(type);
        notification.setBody(body);
        notification.setDedupKey(dedupKey);
        // SMS provider integration is configured via enroute.sms.*; when absent the
        // intent is recorded but not transmitted.
        notification.setStatus(NotificationStatus.SKIPPED_NOT_CONFIGURED);
        log.info("[sms:skipped] to user={} type={} :: {}", userId, type, body);
        return repository.save(notification);
    }
}
