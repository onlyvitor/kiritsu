#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/595c2e7a5f00950a7698051d89e95ca949bda3e75cbdae71386dfba09d66b97a/contract';
import endContract from '../../snapshots/595c2e7a5f00950a7698051d89e95ca949bda3e75cbdae71386dfba09d66b97a/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/69c1b9f9dd0077bb01aa362cdb213cd7ee18e87ec84b7c25aea3747b59788e81/contract';
import startContract from '../../snapshots/69c1b9f9dd0077bb01aa362cdb213cd7ee18e87ec84b7c25aea3747b59788e81/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropDefault({ schema: 'public', table: 'User', column: 'id' }),
      this.alterColumnType({
        schema: 'public',
        table: 'User',
        column: 'id',
        type: 'uuid',
        using: 'gen_random_uuid()',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
