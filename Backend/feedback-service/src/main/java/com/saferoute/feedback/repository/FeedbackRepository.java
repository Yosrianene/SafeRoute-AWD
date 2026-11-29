package com.saferoute.feedback.repository;

import com.saferoute.feedback.entity.Feedback;
import com.saferoute.feedback.entity.TypeCible;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {

    boolean existsByUserIdAndTypeCibleAndCibleId(String userId, TypeCible typeCible, String cibleId);

    @Query("select f from Feedback f where (:type is null or f.typeCible = :type) and (:cible is null or f.cibleId = :cible)")
    Page<Feedback> search(@Param("type") TypeCible type, @Param("cible") String cibleId, Pageable pageable);

    interface NoteCount {
        Integer getNote();
        Long getTotal();
    }

    /** typeCible facultatif : sans lui, on compte les avis de tous les types pour ce cibleId. */
    @Query("select f.note as note, count(f) as total from Feedback f " +
           "where (:type is null or f.typeCible = :type) and f.cibleId = :cible group by f.note")
    List<NoteCount> distribution(@Param("type") TypeCible type, @Param("cible") String cibleId);
}
