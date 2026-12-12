"""add event end time"""

import sqlalchemy as sa
from alembic import op

revision = "e77d6a1df6a6"
down_revision = "2bcc39252822"


def upgrade() -> None:
    op.add_column("events", sa.Column("ends_at", sa.DateTime(timezone=True)))
    op.execute("UPDATE events SET ends_at = starts_at + interval '3 hours'")  # existing events
    op.alter_column("events", "ends_at", nullable=False)


def downgrade() -> None:
    op.drop_column("events", "ends_at")
