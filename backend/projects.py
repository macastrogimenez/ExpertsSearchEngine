import os
from typing import Any

import psycopg


def get_projects_by_person(person_uuid: str) -> list[dict[str, Any]]:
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
                    p.period_start_date,
                    p.period_end_date,
                    p.description,
                    p.uuid
                FROM prod.project p
                JOIN prod.project_participants pp
                    ON pp.project_uuid = p.uuid
                WHERE pp.person_uuid = %s
                """,
                (person_uuid,),
            )

            rows = cur.fetchall()

    return [
        {
            "title": row[0] or "",
            "period_start_date": row[1] or "",
            "period_end_date": row[2] or "",
            "description": row[3] or "",
            "uuid": row[4] or "",
        }
        for row in rows
    ]
