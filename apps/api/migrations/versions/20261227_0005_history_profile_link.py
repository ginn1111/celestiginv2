"""link history entries to their profile; record Overrides

Revision ID: 0005
Revises: 0004
Create Date: 2026-12-27
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # No foreign key: history outlives a deleted profile (and a cascade would be an UPDATE).
    op.add_column("suggestion_history", sa.Column("profile_id", sa.Uuid(), nullable=True))
    op.create_index("ix_suggestion_history_profile", "suggestion_history", ["profile_id", "seq"])
    op.drop_constraint("ck_suggestion_history_event", "suggestion_history")
    op.create_check_constraint(
        "ck_suggestion_history_event",
        "suggestion_history",
        "event IN ('suggestion', 'pick', 'override', 'looks_right', 'gold_silver_answer')",
    )
    # Best-effort backfill: a profile's own entry is the newest one that kept its original
    # Suggestion's Season. The append-only trigger is off for this one statement.
    op.execute("ALTER TABLE suggestion_history DISABLE TRIGGER suggestion_history_no_update")
    op.execute(
        """
        UPDATE suggestion_history h SET profile_id = p.id
        FROM season_profiles p
        WHERE h.event IN ('suggestion', 'pick')
          AND h.user_id = p.user_id
          AND h.season = p.suggested_season
          AND h.seq = (
              SELECT max(h2.seq) FROM suggestion_history h2
              WHERE h2.user_id = p.user_id AND h2.season = p.suggested_season
                AND h2.event IN ('suggestion', 'pick')
          )
        """
    )
    op.execute("ALTER TABLE suggestion_history ENABLE TRIGGER suggestion_history_no_update")


def downgrade() -> None:
    op.execute("DELETE FROM suggestion_history WHERE event = 'override'")
    op.drop_constraint("ck_suggestion_history_event", "suggestion_history")
    op.create_check_constraint(
        "ck_suggestion_history_event",
        "suggestion_history",
        "event IN ('suggestion', 'pick', 'looks_right', 'gold_silver_answer')",
    )
    op.drop_index("ix_suggestion_history_profile", table_name="suggestion_history")
    op.drop_column("suggestion_history", "profile_id")
