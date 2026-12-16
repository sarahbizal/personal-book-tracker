#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/02f2cfbfb45e1a33406f9169bfe6d8b00be75bb51ab04875d00446d3ab712358/contract';
import endContract from '../../snapshots/02f2cfbfb45e1a33406f9169bfe6d8b00be75bb51ab04875d00446d3ab712358/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/517ce216a6b97727228793dad3d7f639dc07a6d45c48d104c479f3fe70a82852/contract';
import startContract from '../../snapshots/517ce216a6b97727228793dad3d7f639dc07a6d45c48d104c479f3fe70a82852/contract.json' with { type: 'json' };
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
        table: 'book_tags',
        columns: [
          col('book_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('tag_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['book_id', 'tag_id'], { name: 'book_tags_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'tags',
        columns: [
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id'], { name: 'tags_pkey' }),
          checkExpression(
            'tags_type_check',
            "(type = ANY (ARRAY['season'::text, 'trope'::text, 'mood'::text, 'author identity'::text]))",
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'tags',
        constraint: 'tags_type_name_key',
        columns: ['type', 'name'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'book_tags',
        index: 'book_tags_tag_id_idx_94b47830',
        columns: ['tag_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'book_tags',
        foreignKey: {
          name: 'book_tags_book_id_fkey',
          columns: ['book_id'],
          references: { schema: 'public', table: 'books', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'book_tags',
        foreignKey: {
          name: 'book_tags_tag_id_fkey',
          columns: ['tag_id'],
          references: { schema: 'public', table: 'tags', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
