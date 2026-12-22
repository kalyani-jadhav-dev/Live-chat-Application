package com.example.chatapp;
import java.security.Principal;
import java.util.*;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.user.SimpUserRegistry;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
@RestController
public class ChatController {
    record Incoming(String recipient, String content) {}
    private final UserRepository users;
    private final MessageRepository messages;
    private final SimpMessagingTemplate broker;
    private final SimpUserRegistry online;
    private final PasswordEncoder encoder;
    ChatController(UserRepository u, MessageRepository m, SimpMessagingTemplate b, SimpUserRegistry o, PasswordEncoder e) {
        users = u; messages = m; broker = b; online = o; encoder = e;
    }
    @PostMapping("/register")
    ResponseEntity<Void> register(@RequestParam String username, @RequestParam String password) {
        String result = "registered";
        if (!username.matches("\\w{3,20}") || password.length() < 6 || password.length() > 60
                || users.findByUsername(username).isPresent()) result = "invalid";
        else users.save(new User(username, encoder.encode(password)));
        return ResponseEntity.status(302).header("Location", "/login.html?" + result).build();
    }
    @GetMapping("/api/me") Map<String, String> me(Principal p) { return Map.of("username", p.getName()); }
    @GetMapping("/api/users") List<Map<String, Object>> list() {
        return users.findAll().stream().map(u -> Map.<String, Object>of(
            "username", u.getUsername(), "name", u.getName(),
            "about", u.getAbout(), "photo", u.getPhoto(), "online", online.getUser(u.getUsername()) != null)).toList();
    }
    record Profile(String name, String about, String photo) {}
    @PostMapping("/api/profile")
    ResponseEntity<Void> profile(@RequestBody Profile in, Principal p) {
        if (in.name() == null || in.name().isBlank() || in.name().length() > 40
                || in.about() == null || in.about().length() > 140
                || in.photo() == null || in.photo().length() > 60000
                || !(in.photo().isEmpty() || in.photo().matches("data:image/jpeg;base64,[A-Za-z0-9+/=]+")))
            return ResponseEntity.badRequest().build();
        User u = users.findByUsername(p.getName()).orElseThrow();
        u.updateProfile(in.name().trim(), in.about().trim(), in.photo());
        users.save(u);
        return ResponseEntity.ok().build();
    }
    @GetMapping("/api/messages") List<Message> history(@RequestParam(required = false) String with, Principal p) {
        var list = new ArrayList<>(with == null ? messages.findTop50ByRecipientIsNullOrderByIdDesc()
                                                : messages.conversation(p.getName(), with));
        Collections.reverse(list);
        return list;
    }
    @MessageMapping("/send")
    void send(Incoming in, Principal p) {
        if (in.content() == null || in.content().isBlank() || in.content().length() > 1000) return;
        if (in.recipient() != null && users.findByUsername(in.recipient()).isEmpty()) return;
        Message m = messages.save(new Message(p.getName(), in.recipient(), in.content().trim()));
        if (in.recipient() == null) broker.convertAndSend("/topic/public", m);
        else {
            broker.convertAndSendToUser(in.recipient(), "/queue/messages", m);
            if (!in.recipient().equals(p.getName())) broker.convertAndSendToUser(p.getName(), "/queue/messages", m);
        }
    }
    @MessageMapping("/typing")
    void typing(Incoming in, Principal p) {
        var body = Map.of("sender", p.getName(), "group", in.recipient() == null);
        if (in.recipient() == null) broker.convertAndSend("/topic/typing", body);
        else broker.convertAndSendToUser(in.recipient(), "/queue/typing", body);
    }
}
