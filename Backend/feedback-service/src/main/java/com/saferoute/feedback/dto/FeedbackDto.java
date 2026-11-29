package com.saferoute.feedback.dto;

import com.saferoute.feedback.entity.Feedback;
import com.saferoute.feedback.entity.TypeCible;

import java.time.LocalDateTime;

public record FeedbackDto(Long id, String userId, TypeCible typeCible, String cibleId, int note,
                          String commentaire, LocalDateTime date) {
    public static FeedbackDto from(Feedback f) {
        return new FeedbackDto(f.getId(), f.getUserId(), f.getTypeCible(), f.getCibleId(), f.getNote(),
                f.getCommentaire(), f.getDate());
    }
}
