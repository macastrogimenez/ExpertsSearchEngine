package com.github.macastrogimenez.embeddingProcessor;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.google.gson.Gson;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class SemanticExpertRanking {
    private static final Map<String, Integer> WEIGHTS = Map.of("paper", 2, "project", 3, "course", 1);
    private static final int EVIDENCE_LIMIT = 3;

    private final Map<String, String> names;

    public SemanticExpertRanking(@Value("${SEMANTIC_PEOPLE_EXPORT:}") String exportPath) throws IOException {
        names = new HashMap<>();
        if (!exportPath.isBlank()) {
            try (var reader = Files.newBufferedReader(Path.of(exportPath))) {
                PersonExport people = new Gson().fromJson(reader, PersonExport.class);
                for (Person person : people.items()) {
                    if (person.name() != null) {
                        String fullName = (part(person.name().firstName()) + " "
                            + part(person.name().lastName())).trim();
                        if (!fullName.isEmpty()) {
                            names.put(person.uuid(), fullName);
                        }
                    }
                }
            }
        }
    }

    public Response rank(String query, List<VectorSearchResult> hits, int limit) {
        Map<String, Map<DocumentKey, VectorSearchResult>> documentsByExpert = new HashMap<>();
        for (VectorSearchResult hit : hits) {
            DocumentKey key = new DocumentKey(hit.documentType(), hit.documentId());
            for (String contributor : hit.contributors()) {
                documentsByExpert.computeIfAbsent(contributor, id -> new HashMap<>())
                    .merge(key, hit, (left, right) -> left.score() >= right.score() ? left : right);
            }
        }

        Comparator<VectorSearchResult> evidenceOrder = Comparator
            .comparingDouble(SemanticExpertRanking::weightedScore).reversed()
            .thenComparing(VectorSearchResult::documentType)
            .thenComparing(VectorSearchResult::documentId);
        List<Candidate> candidates = documentsByExpert.entrySet().stream()
            .map(entry -> {
                var documents = entry.getValue().values();
                double score = documents.stream().mapToDouble(SemanticExpertRanking::weightedScore).sum();
                List<Evidence> evidence = documents.stream().sorted(evidenceOrder).limit(EVIDENCE_LIMIT)
                    .map(hit -> new Evidence(hit.documentId(), hit.documentType(), hit.title(),
                        "no content".equals(hit.snippet()) ? null : hit.snippet()))
                    .toList();
                return new Candidate(entry.getKey(), score, evidence);
            })
            .sorted(Comparator.comparingDouble(Candidate::score).reversed().thenComparing(Candidate::id))
            .limit(limit)
            .toList();

        List<Expert> experts = new ArrayList<>(candidates.size());
        for (Candidate candidate : candidates) {
            experts.add(new Expert(candidate.id(), names.get(candidate.id()), experts.size() + 1,
                candidate.score(), candidate.evidence()));
        }
        return new Response(query, experts);
    }

    private static double weightedScore(VectorSearchResult hit) {
        return (double) hit.score() * WEIGHTS.get(hit.documentType());
    }

    private static String part(String value) {
        return value == null ? "" : value.trim();
    }

    public record Response(String query, List<Expert> experts) {}

    public record Expert(
        @JsonProperty("expert_id") String expertId,
        String name,
        int rank,
        @JsonProperty("aggregate_score") double aggregateScore,
        List<Evidence> evidence
    ) {}

    public record Evidence(
        @JsonProperty("document_id") String documentId,
        String type,
        String title,
        @JsonInclude(JsonInclude.Include.NON_EMPTY) String snippet
    ) {}

    private record DocumentKey(String type, String id) {}
    private record Candidate(String id, double score, List<Evidence> evidence) {}
    private record PersonExport(List<Person> items) {}
    private record Person(String uuid, Name name) {}
    private record Name(String firstName, String lastName) {}
}
