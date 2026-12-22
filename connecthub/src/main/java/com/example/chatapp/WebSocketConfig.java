package com.example.chatapp;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.*;
import org.springframework.messaging.simp.config.*;
import org.springframework.messaging.simp.stomp.*;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.web.socket.config.annotation.*;
@Configuration @EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {
    @Override public void registerStompEndpoints(StompEndpointRegistry r) { r.addEndpoint("/ws"); }
    @Override public void configureMessageBroker(MessageBrokerRegistry r) {
        r.setApplicationDestinationPrefixes("/app");
        r.enableSimpleBroker("/topic", "/queue");
    }
    // Clients may send only to /app, so nobody can fake another user's message
    @Override public void configureClientInboundChannel(ChannelRegistration reg) {
        reg.interceptors(new ChannelInterceptor() {
            @Override public org.springframework.messaging.Message<?> preSend(
                    org.springframework.messaging.Message<?> m, MessageChannel c) {
                var h = StompHeaderAccessor.wrap(m);
                if (StompCommand.SEND.equals(h.getCommand())
                        && (h.getDestination() == null || !h.getDestination().startsWith("/app/"))) return null;
                return m;
            }
        });
    }
}
