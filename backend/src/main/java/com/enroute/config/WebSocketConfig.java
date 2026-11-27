package com.enroute.config;

import com.enroute.common.domain.Enums.UserRole;
import com.enroute.security.JwtService;
import com.enroute.security.Roles;
import com.enroute.tracking.TrackingSubscriptionAuthorizer;
import io.jsonwebtoken.Claims;
import org.springframework.context.annotation.Configuration;
import org.springframework.lang.NonNull;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

import java.security.Principal;
import java.util.List;

/**
 * STOMP-over-WebSocket configuration for live ride tracking.
 *
 * <p>Clients connect to {@code /ws}, then must present a valid access token as the
 * {@code Authorization: Bearer &lt;jwt&gt;} STOMP header on the {@code CONNECT} frame. The
 * interceptor below authenticates that frame and binds a {@link Principal} whose name is
 * the user id, so per-user destinations ({@code /user/queue/...}) and ownership checks in
 * the message handlers work without trusting anything the client sends in the body.
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    private final JwtService jwtService;
    private final TrackingSubscriptionAuthorizer subscriptionAuthorizer;

    public WebSocketConfig(JwtService jwtService, TrackingSubscriptionAuthorizer subscriptionAuthorizer) {
        this.jwtService = jwtService;
        this.subscriptionAuthorizer = subscriptionAuthorizer;
    }

    @Override
    public void registerStompEndpoints(@NonNull StompEndpointRegistry registry) {
        registry.addEndpoint("/ws").setAllowedOriginPatterns("*").withSockJS();
        registry.addEndpoint("/ws");
    }

    @Override
    public void configureMessageBroker(@NonNull MessageBrokerRegistry registry) {
        registry.setApplicationDestinationPrefixes("/app");
        registry.setUserDestinationPrefix("/user");
        registry.enableSimpleBroker("/topic", "/queue");
    }

    @Override
    public void configureClientInboundChannel(@NonNull ChannelRegistration registration) {
        registration.interceptors(new ChannelInterceptor() {
            @Override
            public Message<?> preSend(@NonNull Message<?> message, @NonNull MessageChannel channel) {
                StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
                if (accessor != null && StompCommand.CONNECT.equals(accessor.getCommand())) {
                    String header = accessor.getFirstNativeHeader("Authorization");
                    if (header == null || !header.startsWith("Bearer ")) {
                        throw new IllegalArgumentException("Missing Authorization header on WebSocket CONNECT");
                    }
                    String token = header.substring(7).trim();
                    Claims claims = jwtService.parse(token);
                    if (!JwtService.TYPE_ACCESS.equals(claims.get(JwtService.CLAIM_TYPE, String.class))) {
                        throw new IllegalArgumentException("An access token is required to open the WebSocket");
                    }
                    UserRole role = jwtService.role(claims);
                    List<SimpleGrantedAuthority> authorities = Roles.effective(role).stream()
                            .map(r -> new SimpleGrantedAuthority("ROLE_" + r.name()))
                            .toList();
                    String userId = jwtService.subjectId(claims).toString();
                    accessor.setUser(new UsernamePasswordAuthenticationToken(userId, null, authorities));
                } else if (accessor != null && StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
                    Principal user = accessor.getUser();
                    if (user == null) {
                        throw new IllegalArgumentException("Authentication required to subscribe");
                    }
                    if (!subscriptionAuthorizer.canSubscribe(user.getName(), accessor.getDestination())) {
                        throw new IllegalArgumentException("You are not authorized to track this ride");
                    }
                }
                return message;
            }
        });
    }
}
