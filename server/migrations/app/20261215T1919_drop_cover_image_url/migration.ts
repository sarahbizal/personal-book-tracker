#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/647dce4f3b3d7d8212e98dc0f903a8dcaa48976d0d3a8730afe831848d4c87ea/contract';
import endContract from '../../snapshots/647dce4f3b3d7d8212e98dc0f903a8dcaa48976d0d3a8730afe831848d4c87ea/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/e38cb7bc8f8faf96bfebfb9669f5ae73fcb2dae953246d4d76e436b6b660cc47/contract';
import startContract from '../../snapshots/e38cb7bc8f8faf96bfebfb9669f5ae73fcb2dae953246d4d76e436b6b660cc47/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [this.dropColumn({ schema: 'public', table: 'books', column: 'cover_image_url' })];
  }
}

MigrationCLI.run(import.meta.url, M);
