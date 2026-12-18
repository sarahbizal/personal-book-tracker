#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/90e4c42db5add0f8391e851c5fa0beabf608f074c580561ebfbb338dfe58099a/contract';
import endContract from '../../snapshots/90e4c42db5add0f8391e851c5fa0beabf608f074c580561ebfbb338dfe58099a/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/ca5004837708868c8f4a6066a89b6d26e41e070f79f13fc69cc3cb423bec67c8/contract';
import startContract from '../../snapshots/ca5004837708868c8f4a6066a89b6d26e41e070f79f13fc69cc3cb423bec67c8/contract.json' with { type: 'json' };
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
        table: 'series',
        columns: [
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('rating', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id'], { name: 'series_pkey' }),
          checkExpression('series_rating_check', '((rating >= 1) AND (rating <= 5))'),
        ],
      }),
      this.addColumn({
        schema: 'public',
        table: 'books',
        column: col('series_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'books',
        column: col('series_position', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'books',
        constraint: 'books_series_position_check',
        expression: '(series_position > (0)::double precision)',
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'books',
        constraint: 'books_series_position_needs_series_check',
        expression: '((series_position IS NULL) OR (series_id IS NOT NULL))',
      }),
      this.addUnique({
        schema: 'public',
        table: 'series',
        constraint: 'series_name_key',
        columns: ['name'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'books',
        index: 'books_series_id_idx_57e32972',
        columns: ['series_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'books',
        foreignKey: {
          name: 'books_series_id_fkey',
          columns: ['series_id'],
          references: { schema: 'public', table: 'series', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
