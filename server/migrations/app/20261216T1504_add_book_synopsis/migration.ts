#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/1437ccb2914da3c1ecaf4ff6ecb2b1d0406d58daa2af1b5dd6543230e2be3ab2/contract';
import startContract from '../../snapshots/1437ccb2914da3c1ecaf4ff6ecb2b1d0406d58daa2af1b5dd6543230e2be3ab2/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/517ce216a6b97727228793dad3d7f639dc07a6d45c48d104c479f3fe70a82852/contract';
import endContract from '../../snapshots/517ce216a6b97727228793dad3d7f639dc07a6d45c48d104c479f3fe70a82852/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'books',
        column: col('synopsis', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
