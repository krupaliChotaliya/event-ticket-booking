"""add email verification"""

import sqlalchemy as sa
from alembic import op

revision = "8fdff987ceb6"
down_revision = "e77d6a1df6a6"


def upgrade() -> None:
    # Existing users count as verified.
    op.add_column("users", sa.Column("email_verified", sa.Boolean(), nullable=False, server_default=sa.true()))
    op.add_column("users", sa.Column("code_hash", sa.String(255)))
    op.add_column("users", sa.Column("code_expires_at", sa.DateTime(timezone=True)))
    op.add_column("users", sa.Column("code_attempts", sa.Integer(), nullable=False, server_default="0"))


def downgrade() -> None:
    for column in ("code_attempts", "code_expires_at", "code_hash", "email_verified"):
        op.drop_column("users", column)
