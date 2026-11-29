package com.saferoute.feedback.service;

import com.saferoute.feedback.dto.FeedbackRequest;
import com.saferoute.feedback.dto.StatsDto;
import com.saferoute.feedback.dto.UpdateFeedbackRequest;
import com.saferoute.feedback.entity.Feedback;
import com.saferoute.feedback.entity.TypeCible;
import com.saferoute.feedback.repository.FeedbackRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.TreeMap;

@Service
@RequiredArgsConstructor
public class FeedbackService {

    private final FeedbackRepository repo;
    private final TargetVerifier verifier;

    @Transactional
    public Feedback create(String userId, FeedbackRequest r) {
        if (repo.existsByUserIdAndTypeCibleAndCibleId(userId, r.typeCible(), r.cibleId()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "vous avez déjà donné un avis sur cette cible");
        verifier.verify(r.typeCible(), r.cibleId());
        Feedback f = new Feedback();
        f.setUserId(userId);
        f.setTypeCible(r.typeCible());
        f.setCibleId(r.cibleId());
        f.setNote(r.note());
        f.setCommentaire(r.commentaire());
        f.setDate(LocalDateTime.now());
        return repo.save(f);
    }

    @Transactional(readOnly = true)
    public Page<Feedback> list(TypeCible type, String cibleId, Pageable p) {
        return repo.search(type, cibleId, p);
    }

    @Transactional(readOnly = true)
    public Feedback get(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "avis introuvable"));
    }

    @Transactional
    public Feedback update(Long id, String userId, UpdateFeedbackRequest r) {
        Feedback f = get(id);
        if (!f.getUserId().equals(userId))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "seul l'auteur peut modifier son avis");
        f.setNote(r.note());
        f.setCommentaire(r.commentaire());
        return f;
    }

    @Transactional
    public void delete(Long id, String userId, boolean admin) {
        Feedback f = get(id);
        if (!admin && !f.getUserId().equals(userId))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "seul l'auteur ou un ADMIN peut supprimer cet avis");
        repo.delete(f);
    }

    @Transactional(readOnly = true)
    public StatsDto stats(TypeCible type, String cibleId) {
        Map<Integer, Long> repartition = new TreeMap<>();
        for (int n = 1; n <= 5; n++) repartition.put(n, 0L);
        long nombre = 0, somme = 0;
        for (FeedbackRepository.NoteCount nc : repo.distribution(type, cibleId)) {
            repartition.put(nc.getNote(), nc.getTotal());
            nombre += nc.getTotal();
            somme += (long) nc.getNote() * nc.getTotal();
        }
        double moyenne = nombre == 0 ? 0 : Math.round(somme * 100.0 / nombre) / 100.0;
        return new StatsDto(type, cibleId, moyenne, nombre, repartition);
    }
}
