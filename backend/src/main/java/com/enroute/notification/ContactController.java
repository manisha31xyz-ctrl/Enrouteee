package com.enroute.notification;

import com.enroute.common.web.MessageResponse;
import com.enroute.config.AppProperties;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/contact")
@Tag(name = "Support", description = "Public support contact form")
public class ContactController {

    private final ContactMessageRepository contacts;
    private final NotificationService notifications;
    private final AppProperties properties;

    public ContactController(ContactMessageRepository contacts,
                             NotificationService notifications,
                             AppProperties properties) {
        this.contacts = contacts;
        this.notifications = notifications;
        this.properties = properties;
    }

    @PostMapping
    @Operation(summary = "Submit the support contact form")
    public MessageResponse submit(@Valid @RequestBody ContactRequest request) {
        ContactMessage message = new ContactMessage();
        message.setName(request.name().trim());
        message.setEmail(request.email().trim());
        message.setSubject(request.subject().trim());
        message.setMessage(request.message().trim());
        contacts.save(message);

        String adminEmail = properties.getAdmin().getEmail();
        if (StringUtils.hasText(adminEmail)) {
            notifications.sendEmail(null, adminEmail, "SUPPORT_CONTACT",
                    "New support message: " + message.getSubject(),
                    "From: " + message.getName() + " <" + message.getEmail() + ">\n\n" + message.getMessage(),
                    null);
        }
        return MessageResponse.of("Thanks for reaching out — our team will get back to you shortly.");
    }
}
