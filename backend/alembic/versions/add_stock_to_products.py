"""add stock to products

Revision ID: add_stock_to_products
Revises: e2cf66735a9b
Create Date: 2026-06-17 03:20:00

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'add_stock_to_products'
down_revision: Union[str, None] = 'e2cf66735a9b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # Add stock_actual and stock_minimo columns with server default 0
    op.add_column('productos', sa.Column('stock_actual', sa.Numeric(precision=12, scale=2), server_default='0.00', nullable=False))
    op.add_column('productos', sa.Column('stock_minimo', sa.Numeric(precision=12, scale=2), server_default='0.00', nullable=False))

def downgrade() -> None:
    op.drop_column('productos', 'stock_minimo')
    op.drop_column('productos', 'stock_actual')
