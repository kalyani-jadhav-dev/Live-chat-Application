package com.example.chatapp;
import java.util.List;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
public interface MessageRepository extends JpaRepository<Message, Long> {
    List<Message> findTop50ByRecipientIsNullOrderByIdDesc();
    @Query("select m from Message m where (m.sender=:a and m.recipient=:b) or (m.sender=:b and m.recipient=:a) order by m.id desc limit 50")
    List<Message> conversation(@Param("a") String a, @Param("b") String b);
}
