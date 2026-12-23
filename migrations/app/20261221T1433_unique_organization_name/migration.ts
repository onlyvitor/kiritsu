#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/65c8f0097677f76be27b37ee4c595b48727640fa64615fcc169b11fe5ebffbe4/contract';
import endContract from '../../snapshots/65c8f0097677f76be27b37ee4c595b48727640fa64615fcc169b11fe5ebffbe4/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/acca4aa5acf266b5b7abb6f2132a4e6bd4b1f45a352ef21babea04a6e0172b01/contract';
import startContract from '../../snapshots/acca4aa5acf266b5b7abb6f2132a4e6bd4b1f45a352ef21babea04a6e0172b01/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addUnique({
        schema: 'public',
        table: 'Organization',
        constraint: 'Organization_name_key',
        columns: ['name'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
