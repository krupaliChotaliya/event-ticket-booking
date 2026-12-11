"""create events table"""

import sqlalchemy as sa
from alembic import op

revision = "05bb2542aa1b"
down_revision = "fddd2f133a7f"


def upgrade() -> None:
    op.create_table(
        "events",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("code", sa.String(50), nullable=False, unique=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("venue", sa.String(200), nullable=False),
        sa.Column("category", sa.String(20), nullable=False),
        sa.Column("starts_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ticket_price", sa.Numeric(10, 2), nullable=False),
        sa.Column("seats_available", sa.Integer(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("events")
