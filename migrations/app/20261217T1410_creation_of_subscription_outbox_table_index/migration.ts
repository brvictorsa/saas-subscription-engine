#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/2ae9ee5336a4bbd8da7c2015c50fcbc771176c02169a6edebe463461f535bbd5/contract';
import startContract from '../../snapshots/2ae9ee5336a4bbd8da7c2015c50fcbc771176c02169a6edebe463461f535bbd5/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/65450db713d0916d69e8a94f458cc5bda8dbc56af35efb5ffaf93c0caab1f751/contract';
import endContract from '../../snapshots/65450db713d0916d69e8a94f458cc5bda8dbc56af35efb5ffaf93c0caab1f751/contract.json' with { type: 'json' };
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

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'subscription_outbox',
        columns: [
          col('aggregate_id', 'character varying(255)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('aggregate_type', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('event_type', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('locked_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('locked_by', 'character varying(150)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('payload', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('published_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('retry_count', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('pending'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'subscription_outbox_status_check_0790520b',
            sql`"status" IN ('pending', 'published', 'failed')`,
          ),
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'subscription_outbox',
        index: 'idx_subscription_outbox_aggregate_id_e07a2b46',
        columns: ['aggregate_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'subscription_outbox',
        index: 'idx_subscription_outbox_status_created_at_1bbe8adf',
        columns: ['status', 'created_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'subscription_outbox',
        index: 'idx_subscription_outbox_status_locked_at_aba4e192',
        columns: ['status', 'locked_at'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
