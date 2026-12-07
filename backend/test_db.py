"""Check database access using the same environment variables as the services."""

import os

import psycopg


def main():
    with psycopg.connect(
        host=os.environ["DB_HOST"],
        dbname=os.environ["DB_NAME"],
        user=os.environ["DB_USERNAME"],
        password=os.environ["DB_PASSWORD"],
        port=os.environ.get("DB_PORT", "5432"),
        sslmode=os.environ.get("DB_SSLMODE", "prefer"),
    ) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT uuid, papers
                FROM indexed_experts
                WHERE papers IS NOT NULL
                LIMIT 5
            """)
            rows = cur.fetchall()

    for row in rows:
        print(row)


if __name__ == "__main__":
    main()
