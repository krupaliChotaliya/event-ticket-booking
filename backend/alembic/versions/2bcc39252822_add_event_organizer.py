"""add event organizer"""

import sqlalchemy as sa
from alembic import op

revision = "2bcc39252822"
down_revision = "da83971cfcc3"


def upgrade() -> None:
    op.add_column("events", sa.Column("organizer_id", sa.Integer(), sa.ForeignKey("users.id")))


def downgrade() -> None:
    op.drop_column("events", "organizer_id")
