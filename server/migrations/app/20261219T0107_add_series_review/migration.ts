#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/90e4c42db5add0f8391e851c5fa0beabf608f074c580561ebfbb338dfe58099a/contract';
import startContract from '../../snapshots/90e4c42db5add0f8391e851c5fa0beabf608f074c580561ebfbb338dfe58099a/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/9e991226f89cf1d95fd5ff94201c011848b67531eca5e2a5c4d4145d360f599f/contract';
import endContract from '../../snapshots/9e991226f89cf1d95fd5ff94201c011848b67531eca5e2a5c4d4145d360f599f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'series',
        column: col('review', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
