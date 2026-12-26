"""suggestion history

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-27
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "suggestion_history",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("seq", sa.BigInteger(), sa.Identity(), nullable=False, unique=True),
        sa.Column(
            "user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
        ),
        sa.Column("event", sa.String(24), nullable=False),
        sa.Column("ref_id", sa.Uuid(), sa.ForeignKey("suggestion_history.id"), nullable=True),
        sa.Column("source", sa.String(16), nullable=True),
        sa.Column("suggestion_input", postgresql.JSONB(), nullable=True),
        sa.Column("axes", postgresql.JSONB(), nullable=True),
        sa.Column("season", sa.String(32), nullable=True),
        sa.Column("candidates", postgresql.JSONB(), nullable=True),
        sa.Column("payload", postgresql.JSONB(), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "event IN ('suggestion', 'pick', 'looks_right', 'gold_silver_answer')",
            name="ck_suggestion_history_event",
        ),
        sa.CheckConstraint(
            "source IS NULL OR source IN ('quiz', 'selfie')", name="ck_suggestion_history_source"
        ),
    )
    op.create_index("ix_suggestion_history_user_seq", "suggestion_history", ["user_id", "seq"])
    # Append-only: rows may be inserted (and deleted with their user) but never changed.
    op.execute(
        """
        CREATE FUNCTION suggestion_history_no_update() RETURNS trigger AS $$
        BEGIN
            RAISE EXCEPTION 'suggestion_history is append-only';
        END;
        $$ LANGUAGE plpgsql
        """
    )
    op.execute(
        "CREATE TRIGGER suggestion_history_no_update BEFORE UPDATE ON suggestion_history"
        " FOR EACH ROW EXECUTE FUNCTION suggestion_history_no_update()"
    )


def downgrade() -> None:
    op.drop_table("suggestion_history")
    op.execute("DROP FUNCTION suggestion_history_no_update()")
