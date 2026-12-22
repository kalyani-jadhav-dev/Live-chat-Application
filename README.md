# ConnectHub: Live Chat Application

A real-time chat application built with Spring Boot, WebSocket, React and PostgreSQL.

## Features

- Account registration and login (passwords hashed with BCrypt)
- Group chat and private one-to-one chat
- Online status, typing indicator and unread message counts
- Saved chat history (latest 50 messages per chat)
- Editable profile with name, about and photo
- People search
- Responsive, animated UI

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Java 17, Spring Boot 3.5, Spring Security, Spring Data JPA |
| Real-time | WebSocket with STOMP |
| Frontend | React 18 and HTM (loaded from a CDN), CSS |
| Database | PostgreSQL |
| Build | Maven |

## How it works

1. Login and chat history use HTTP.
2. Live messages travel over a WebSocket connection (`/ws`).
3. The server saves each message to PostgreSQL, then delivers it to the recipients.

## Run locally

**Requirements:** JDK 17 or newer, Maven, PostgreSQL and an internet connection.

1. Create the database:

   ```sql
   CREATE DATABASE chatapp;
   ```

2. Open a terminal in the folder that contains `pom.xml`.

3. Set your database password and start the app (PowerShell):

   ```powershell
   $env:DB_PASSWORD='your_postgres_password'
   mvn spring-boot:run
   ```

4. Open http://localhost:8080.

To try the chat, create two accounts and log in to one in a normal window and the other in a private window.

## Future improvements

- CSRF protection and login rate limiting
- File and image sharing
- Message deletion and read receipts
- Deployment with HTTPS

## Author

Kalyani Jadhav ([@kalyani-jadhav-dev](https://github.com/kalyani-jadhav-dev))
