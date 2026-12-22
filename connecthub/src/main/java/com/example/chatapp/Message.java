package com.example.chatapp;
import jakarta.persistence.*;
import java.time.Instant;
@Entity @Table(name = "messages")
public class Message {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String sender;
    private String recipient; // null = group
    @Column(length = 1000) private String content;
    private Instant sentAt = Instant.now();
    protected Message() {}
    public Message(String sender, String recipient, String content) {
        this.sender = sender; this.recipient = recipient; this.content = content;
    }
    public Long getId() { return id; }
    public String getSender() { return sender; }
    public String getRecipient() { return recipient; }
    public String getContent() { return content; }
    public Instant getSentAt() { return sentAt; }
}
