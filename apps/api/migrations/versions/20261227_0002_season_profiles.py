"""season profiles

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-27
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "season_profiles",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column(
            "user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
        ),
        sa.Column("season", sa.String(32), nullable=False),
        sa.Column("found_by", sa.String(16), nullable=False),
        sa.Column("suggested_season", sa.String(32), nullable=False),
        sa.Column("suggestion_input", postgresql.JSONB(), nullable=False),
        sa.Column("axes", postgresql.JSONB(), nullable=False),
        sa.Column("nickname", sa.String(60), nullable=True),
        sa.Column("is_active", sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "last_used_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.UniqueConstraint("user_id", "season", name="uq_season_profiles_user_season"),
        sa.CheckConstraint("found_by IN ('quiz', 'selfie', 'override')", name="ck_found_by"),
    )
    op.create_index(
        "uq_season_profiles_one_active",
        "season_profiles",
        ["user_id"],
        unique=True,
        postgresql_where=sa.text("is_active"),
    )


def downgrade() -> None:
    op.drop_table("season_profiles")
