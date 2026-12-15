import os
from typing import Any

import psycopg


def get_papers_by_person(person_uuid: str) -> list[dict[str, Any]]:
    with psycopg.connect(
        host=os.environ["DB_HOST"],
        dbname=os.environ["DB_NAME"],
        user=os.environ["DB_USERNAME"],
        password=os.environ["DB_PASSWORD"],
        port=os.environ.get("DB_PORT", "5432"),
        sslmode=os.environ.get("DB_SSLMODE", "prefer"),
    ) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    p.title,
                    p.subtitle,
                    p.year,
                    p.abstract,
                    p.file_url,
                    p.uuid
                FROM prod.paper p
                JOIN prod.paper_contributors pc
                    ON pc.paper_uuid = p.uuid
                WHERE pc.person_uuid = %s
                """,
                (person_uuid,),
            )

            rows = cur.fetchall()

    return [
        {
            "title": row[0],
            "subtitle": row[1] or "",
            "year": row[2] if row[2] is not None else "",
            "abstract": row[3] or "",
            "file_url": row[4] or "",
            "uuid": row[5] or "",
        }
        for row in rows
    ]
