#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/a3e722740182ed398aa5b89278041f2d6df7c29c29a6db7cd4ca05814e96b606/contract';
import endContract from '../../snapshots/a3e722740182ed398aa5b89278041f2d6df7c29c29a6db7cd4ca05814e96b606/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/d2006768d077ea80b8af1808a1ef5261f7f7d7a6dc06bdca2831e8d68398387f/contract';
import startContract from '../../snapshots/d2006768d077ea80b8af1808a1ef5261f7f7d7a6dc06bdca2831e8d68398387f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createIndex({
        schema: 'public',
        table: 'OrganizationGroupMember',
        index: 'OrganizationGroupMember_userId_organizationId_idx_d777e15d',
        columns: ['userId', 'organizationId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'OrganizationGroupMember',
        foreignKey: {
          name: 'OrganizationGroupMember_userId_organizationId_fkey',
          columns: ['userId', 'organizationId'],
          references: {
            schema: 'public',
            table: 'OrganizationMember',
            columns: ['userId', 'organizationId'],
          },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
