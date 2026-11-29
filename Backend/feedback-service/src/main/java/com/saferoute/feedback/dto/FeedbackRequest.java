package com.saferoute.feedback.dto;

import com.saferoute.feedback.entity.TypeCible;
import jakarta.validation.constraints.*;

public record FeedbackRequest(@NotNull TypeCible typeCible,
                              @NotBlank @Size(max = 36) String cibleId,
                              @NotNull @Min(1) @Max(5) Integer note,
                              @Size(max = 500) String commentaire) {
}
