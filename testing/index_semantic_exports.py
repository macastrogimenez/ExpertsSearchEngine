"""Build the separate academic_documents_exports Milvus collection from repository exports."""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
from collections import Counter, defaultdict
from pathlib import Path
from urllib.request import Request, urlopen

from evaluate_bm25 import normalize_name

DATA = Path(__file__).resolve().parents[1] / 'data collection'
COLLECTION = 'academic_documents_exports'


def read_csv(path):
    with path.open(encoding='utf-8-sig', newline='') as file:
        yield from csv.DictReader(file)


def byte_limit(text, limit):
    return text.encode('utf-8')[:limit].decode('utf-8', errors='ignore')


def documents(people):
    for kind, filename, links, link_doc, link_person, text_fields in (
        ('paper', 'paper.csv', 'paperContributors.csv', 'paperUUID', 'expertUUID',
         ('title', 'subtitle', 'abstract')),
        ('project', 'project.csv', 'projectParticipants.csv', 'ProjectUUID', 'PersonUUID',
         ('title', 'description')),
    ):
        contributors = defaultdict(set)
        for link in read_csv(DATA / 'CsvForDB' / links):
            uid = link[link_person].strip()
            if uid in people:
                contributors[link[link_doc].strip()].add(uid)
        for row in read_csv(DATA / 'CsvForDB' / filename):
            uid = row['uuid'].strip()
            if contributors[uid] and row['title'].strip():
                yield kind, uid, {field: row[field].strip() for field in text_fields}, contributors[uid]

    by_name = defaultdict(set)
    for uid, name in people.items():
        by_name[normalize_name(name)].add(uid)
    courses = defaultdict(set)
    for row in read_csv(DATA / 'learnit_scraper/learnit_courses.csv'):
        teachers = by_name.get(normalize_name(row['Teacher']), ())
        if len(teachers) == 1 and row['Course Name'].strip():
            key = tuple(row[field].strip() for field in ('Course Name', 'Semester', 'Abstract', 'Description'))
            courses[key].update(teachers)
    for key, teachers in courses.items():
        title, _, abstract, description = key
        uid = hashlib.sha256(json.dumps(key).encode()).hexdigest()
        yield 'course', uid, dict(title=title, abstract=abstract, description=description), teachers


def post(url, payload, milvus=False):
    headers = {'Content-Type': 'application/json'}
    with urlopen(Request(url, data=json.dumps(payload).encode(), headers=headers), timeout=180) as response:
        result = json.load(response)
    if milvus and result.get('code') != 0:
        raise RuntimeError(f'Milvus rejected request: {result}')
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ollama-url', default='http://localhost:11435')
    parser.add_argument('--milvus-url', default='http://localhost:19530')
    parser.add_argument('--batch-size', type=int, default=64)
    args = parser.parse_args()
    if args.batch_size < 1:
        parser.error('batch size must be positive')

    people = {
        person['uuid']: ' '.join(filter(None, (person['name'].get('firstName'), person['name'].get('lastName'))))
        for person in json.loads((DATA / 'PureJSONs/persons.JSON').read_text(encoding='utf-8'))['items']
        if person.get('name')
    }
    corpus = list(documents(people))
    print('Export documents by type:', dict(Counter(doc[0] for doc in corpus)), flush=True)

    vector_api = args.milvus_url.rstrip('/') + '/v2/vectordb'
    post(vector_api + '/collections/describe', {'collectionName': COLLECTION}, milvus=True)
    for start in range(0, len(corpus), args.batch_size):
        batch = corpus[start:start + args.batch_size]
        inputs = ['search_document: \n' + '\n'.join(f'{key}: {value}' for key, value in fields.items())
                  for _, _, fields, _ in batch]
        embeddings = post(args.ollama_url.rstrip('/') + '/api/embed',
                          {'model': 'nomic-embed-text', 'input': inputs})['embeddings']
        if len(embeddings) != len(batch):
            raise RuntimeError(f'Expected {len(batch)} embeddings, received {len(embeddings)}')
        rows = [
            dict(id=f'{kind}:{uid}', document_id=uid, document_type=kind,
                 title=byte_limit(fields['title'], 256),
                 snippet=byte_limit(fields.get('abstract') or fields.get('description') or '', 4000),
                 contributors=sorted(contributors), embeddings=embedding)
            for (kind, uid, fields, contributors), embedding in zip(batch, embeddings)
        ]
        result = post(vector_api + '/entities/upsert',
                      {'collectionName': COLLECTION, 'data': rows}, milvus=True)
        if result['data']['upsertCount'] != len(rows):
            raise RuntimeError('Milvus upsert count did not match the batch size')
        end = start + len(rows)
        if start // args.batch_size % 10 == 0 or end == len(corpus):
            print(f'Indexed {end}/{len(corpus)}', flush=True)


if __name__ == '__main__':
    main()
