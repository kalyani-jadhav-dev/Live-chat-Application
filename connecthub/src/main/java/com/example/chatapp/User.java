package com.example.chatapp;
import jakarta.persistence.*;
@Entity @Table(name = "users")
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(unique = true, nullable = false) private String username;
    @Column(nullable = false) private String password;
    private String name;
    private String about;
    @Column(columnDefinition = "text") private String photo;
    public String getName() { return name == null ? username : name; }
    public String getAbout() { return about == null ? "" : about; }
    public String getPhoto() { return photo == null ? "" : photo; }
    public void updateProfile(String name, String about, String photo) {
        this.name = name; this.about = about; this.photo = photo;
    }
    protected User() {}
    public User(String username, String password) { this.username = username; this.password = password; }
    public String getUsername() { return username; }
    public String getPassword() { return password; }
}
