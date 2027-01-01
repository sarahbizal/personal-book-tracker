#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/4920ab60f841e2f3faa3517a7521e16deaa6909894bde453716997b36ed56f56/contract';
import endContract from '../../snapshots/4920ab60f841e2f3faa3517a7521e16deaa6909894bde453716997b36ed56f56/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/9e991226f89cf1d95fd5ff94201c011848b67531eca5e2a5c4d4145d360f599f/contract';
import startContract from '../../snapshots/9e991226f89cf1d95fd5ff94201c011848b67531eca5e2a5c4d4145d360f599f/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  primaryKey,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'quotes',
        columns: [
          col('book_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('page', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('text', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id'], { name: 'quotes_pkey' }),
          checkExpression('quotes_page_check', '(page > 0)'),
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'quotes',
        index: 'quotes_book_id_idx_abfe80f1',
        columns: ['book_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'quotes',
        foreignKey: {
          name: 'quotes_book_id_fkey',
          columns: ['book_id'],
          references: { schema: 'public', table: 'books', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
