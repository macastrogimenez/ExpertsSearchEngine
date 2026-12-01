"""Evaluate document-type weights on filtered Milvus hits using known expert labels."""
from __future__ import annotations

import argparse
import csv
import json
import math
from collections import defaultdict
from itertools import product
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import urlopen

from evaluate_bm25 import known_positive_metrics, normalize_name

ROOT = Path(__file__).resolve().parents[1]
TYPES = ('paper', 'project', 'course')
METRICS = ('known_ndcg_at_k', 'known_mrr_at_k', 'known_recall_at_k', 'known_hits_at_k')


def retrieve(url, query):
    scores = defaultdict(lambda: defaultdict(dict))
    counts = {}
    for kind in TYPES:
        params = urlencode({'query': query, 'filter': kind})
        try:
            with urlopen(f'{url}/semanticSearchFiltered?{params}', timeout=60) as response:
                hits = json.load(response)
        except (HTTPError, URLError, TimeoutError) as exc:
            raise RuntimeError(f'{kind} retrieval failed for {query!r}: {exc}') from exc
        counts[kind] = len(hits)
        for hit in hits:
            score = float(hit['score'])
            if hit['documentType'] != kind or not math.isfinite(score):
                raise ValueError(f'Invalid {kind} hit for {query!r}: {hit}')
            doc_id = hit['documentId']
            for uid in set(hit['contributors']):
                documents = scores[uid][kind]
                documents[doc_id] = max(documents.get(doc_id, score), score)
    return counts, {
        uid: {kind: math.fsum(documents.values()) for kind, documents in by_type.items()}
        for uid, by_type in scores.items()
    }


def write_csv(path, rows, columns):
    with path.open('w', newline='', encoding='utf-8') as file:
        writer = csv.DictWriter(file, fieldnames=columns)
        writer.writeheader()
        writer.writerows(rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--queries', type=Path, default=ROOT / 'testing/test_queries_final.csv')
    parser.add_argument('--people', type=Path, default=ROOT / 'data collection/PureJSONs/persons.JSON',
                        help='Pure person export containing items with UUIDs and names')
    parser.add_argument('--url', default='http://localhost:8080', help='Embedding processor base URL')
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--top-k', type=int, default=10)
    parser.add_argument('--weights', type=float, nargs='+', default=[1, 2, 3],
                        help='Candidate multipliers applied independently to each document type')
    args = parser.parse_args()
    if args.top_k < 1 or any(not math.isfinite(w) or w <= 0 for w in args.weights):
        parser.error('top-k and weights must be finite and positive')

    with args.queries.open(encoding='utf-8-sig', newline='') as file:
        reader = csv.DictReader(file)
        if not {'query', 'query_type', 'expected_experts'}.issubset(reader.fieldnames or []):
            parser.error('CSV must contain query, query_type, expected_experts')
        queries = [(i, row) for i, row in enumerate(reader, 1) if row['query'].strip()]
    if not queries or any(not any(n.strip() for n in row['expected_experts'].split(';'))
                          for _, row in queries):
        parser.error('Each nonblank query must have at least one expected expert')

    people = {
        item['uuid']: ' '.join(filter(None, (item['name'].get('firstName'), item['name'].get('lastName'))))
        for item in json.loads(args.people.read_text(encoding='utf-8'))['items']
        if item.get('name')
    }
    weight_fields = [f'{kind}_weight' for kind in TYPES]
    configurations = [
        dict(zip(weight_fields, weights))
        for weights in product(sorted({1.0, *args.weights}), repeat=len(TYPES))
    ]
    count_fields = [f'retrieved_{kind}_count' for kind in TYPES]
    query_fields = ['query_id', 'query', 'query_type']
    ranking_fields = ['rank', 'expert_id', 'name', 'aggregate_score', 'known_positive']
    metrics, rankings, cache = [], [], {}
    unresolved = set()
    for processed, (qid, row) in enumerate(queries, 1):
        query = row['query'].strip()
        expected = {normalize_name(name) for name in row['expected_experts'].split(';') if name.strip()}
        if query not in cache:
            try:
                cache[query] = retrieve(args.url.rstrip('/'), query)
            except RuntimeError as exc:
                parser.exit(1, f'{exc}\n')
        counts, scores = cache[query]
        unresolved.update(uid for uid in scores if not people.get(uid))
        context = dict(query_id=qid, query=query, query_type=row['query_type'])
        for weights in configurations:
            totals = {
                uid: math.fsum(weights[f'{kind}_weight'] * by_type.get(kind, 0.0) for kind in TYPES)
                for uid, by_type in scores.items()
            }
            ranked = [
                dict(rank=rank, expert_id=uid, name=people.get(uid, ''), aggregate_score=totals[uid])
                for rank, uid in enumerate(sorted(totals, key=lambda uid: (-totals[uid], uid))[:args.top_k], 1)
            ]
            metrics.append({
                **context, **weights,
                **dict(zip(count_fields, (counts[kind] for kind in TYPES))),
                'expected_expert_count': len(expected),
                **known_positive_metrics(ranked, expected, args.top_k),
            })
            rankings.extend({
                **context, **weights, **expert,
                'known_positive': int(normalize_name(expert['name']) in expected),
            } for expert in ranked)
        if processed % 25 == 0 or processed == len(queries):
            print(f'Processed {processed}/{len(queries)} queries', flush=True)

    grouped = defaultdict(list)
    for row in metrics:
        key = tuple(row[field] for field in weight_fields)
        grouped[key, 'overall', ''].append(row)
        grouped[key, 'query_type', row['query_type']].append(row)
    summary = [
        {**dict(zip(weight_fields, weights)), 'scope': scope, 'query_type': query_type,
         'queries': len(rows), **{m: math.fsum(row[m] for row in rows) / len(rows) for m in METRICS}}
        for (weights, scope, query_type), rows in grouped.items()
    ]
    summary.sort(key=lambda row: (row['scope'], row['query_type'], -row['known_ndcg_at_k']))
    args.output.mkdir(parents=True, exist_ok=True)
    write_csv(args.output / 'summary.csv', summary,
              [*weight_fields, 'scope', 'query_type', 'queries', *METRICS])
    write_csv(args.output / 'metrics.csv', metrics,
              [*query_fields, *weight_fields, *count_fields, 'expected_expert_count', *METRICS])
    write_csv(args.output / 'rankings.csv', rankings, [*query_fields, *weight_fields, *ranking_fields])
    (args.output / 'run_config.json').write_text(json.dumps({
        'url': args.url, 'queries_file': str(args.queries), 'people_file': str(args.people),
        'queries': len(queries), 'unique_queries': len(cache), 'top_k': args.top_k,
        'configurations': configurations, 'unresolved_contributor_ids': sorted(unresolved),
        'aggregation': 'Sum of weighted cosine scores per expert over distinct type/ID documents',
        'labels': 'Incomplete known positives from expected_experts',
    }, indent=2) + '\n', encoding='utf-8')
    best = summary[0]
    best_weights = ', '.join(f'{field}={best[field]:g}' for field in weight_fields)
    print(f"Best overall nDCG@{args.top_k}: {best['known_ndcg_at_k']:.4f} ({best_weights})")
    if unresolved:
        print(f'{len(unresolved)} contributor IDs had no name in the person export. See run_config.json.')
    print(f'Results saved to {args.output.resolve()}')


if __name__ == '__main__':
    main()
