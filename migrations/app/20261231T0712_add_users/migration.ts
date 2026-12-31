#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/45be25e9d16719af79e31f09f7122fc2918a7cafbdb0c36986973c280df23806/contract';
import endContract from '../../snapshots/45be25e9d16719af79e31f09f7122fc2918a7cafbdb0c36986973c280df23806/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'users',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('googleId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('role', 'text', {
            notNull: true,
            default: lit('USER'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'users_email_normalized_a76abcf2',
            sql`email = lower(email) AND email !~ '[[:space:]]' AND email <> ''`,
          ),
          checkExpression('users_google_id_not_empty_0097b5d9', sql`"googleId" <> ''`),
          checkExpression('users_name_not_empty_0f4a8041', sql`name ~ '[^[:space:]]'`),
          checkExpression('users_role_check_5b1978b5', sql`"role" IN ('ADMIN', 'USER')`),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'users',
        constraint: 'users_email_key',
        columns: ['email'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'users',
        constraint: 'users_googleId_key',
        columns: ['googleId'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
