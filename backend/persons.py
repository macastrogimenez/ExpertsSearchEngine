import os
from typing import Any

import psycopg


def get_person_data(person_uuid: str) -> list[dict[str, Any]]:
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
                    p.firstname,
                    p.lastname,
                    p.email,
                    p.jobtitle
                FROM prod.person p
                WHERE p.uuid = %s
                """,
                (person_uuid,),
            )

            rows = cur.fetchall()

    return [
        {
            "first_name": row[0] or "",
            "last_name": row[1] or "",
            "email": row[2] or "",
            "job_title": row[3] or "",
        }
        for row in rows
    ]
