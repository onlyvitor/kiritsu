#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/65c8f0097677f76be27b37ee4c595b48727640fa64615fcc169b11fe5ebffbe4/contract';
import startContract from '../../snapshots/65c8f0097677f76be27b37ee4c595b48727640fa64615fcc169b11fe5ebffbe4/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/d2006768d077ea80b8af1808a1ef5261f7f7d7a6dc06bdca2831e8d68398387f/contract';
import endContract from '../../snapshots/d2006768d077ea80b8af1808a1ef5261f7f7d7a6dc06bdca2831e8d68398387f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Organization',
        column: col('version', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'OrganizationGroup',
        column: col('version', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
