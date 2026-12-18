#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/02f2cfbfb45e1a33406f9169bfe6d8b00be75bb51ab04875d00446d3ab712358/contract';
import startContract from '../../snapshots/02f2cfbfb45e1a33406f9169bfe6d8b00be75bb51ab04875d00446d3ab712358/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/ca5004837708868c8f4a6066a89b6d26e41e070f79f13fc69cc3cb423bec67c8/contract';
import endContract from '../../snapshots/ca5004837708868c8f4a6066a89b6d26e41e070f79f13fc69cc3cb423bec67c8/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'ratings',
        column: col('disliked', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ratings',
        column: col('liked', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ratings',
        column: col('more_less', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
