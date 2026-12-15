import os
from typing import Any

import psycopg

def get_courses_by_person(person_uuid: str) -> list[dict[str, Any]]:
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
                    c.title,
                    c.semester,
                    c.language,
                    c.abstract,
                    c.description,
                    c.programme,
                    c.id
                FROM prod.course c
                JOIN prod.course_contributor cc
                    ON cc.course_id = c.id
                WHERE cc.person_uuid = %s
                """,
                (person_uuid,),
            )

            rows = cur.fetchall()

    return [
        {
            "title": row[0],
            "semester": row[1] or "",
            "language": row[2] or "",
            "abstract": row[3] or "",
            "description": row[4] or "",
            "programme": row[5] or "",
            "id": row[6] or ""
        }
        for row in rows
    ]
