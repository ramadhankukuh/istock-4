import { sql } from "drizzle-orm";
import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { user } from "./auth";

export const portfolioBroker = sqliteTable(
  "portfolio_broker",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Nama tampilan; kunci unik ada di nameKey (case-insensitive, spasi rapi).
    name: text("name").notNull(),
    nameKey: text("name_key").notNull(),
    buyFeePercent: real("buy_fee_percent").notNull().default(0),
    sellFeePercent: real("sell_fee_percent").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [uniqueIndex("portfolio_broker_user_name_key_idx").on(t.userId, t.nameKey)],
);

export const portfolioHolding = sqliteTable(
  "portfolio_holding",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Simbol IDX tanpa .JK, uppercase ("BBCA").
    symbol: text("symbol").notNull(),
    brokerId: text("broker_id")
      .notNull()
      .references(() => portfolioBroker.id, { onDelete: "restrict" }),
    lots: integer("lots").notNull(),
    avgPrice: real("avg_price").notNull(),
    // Akumulasi nominal fee beli posisi (rupiah); dipakai di P/L bersih.
    costFee: real("cost_fee").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    uniqueIndex("portfolio_holding_user_symbol_broker_idx").on(
      t.userId,
      t.symbol,
      t.brokerId,
    ),
  ],
);

export const portfolioTransaction = sqliteTable(
  "portfolio_transaction",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    symbol: text("symbol").notNull(),
    // FK longgar: broker dihapus → null; nama tetap ada sebagai snapshot.
    brokerId: text("broker_id").references(() => portfolioBroker.id, {
      onDelete: "set null",
    }),
    brokerName: text("broker_name").notNull(),
    side: text("side").notNull(),
    lots: integer("lots").notNull(),
    price: real("price").notNull(),
    // Snapshot nominal fee transaksi (rupiah); setting broker tak mengubah riwayat.
    feeAmount: real("fee_amount").notNull().default(0),
    avgPriceAtSell: real("avg_price_at_sell"),
    realizedPnl: real("realized_pnl"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    index("portfolio_transaction_user_symbol_idx").on(t.userId, t.symbol),
    index("portfolio_transaction_user_created_idx").on(t.userId, t.createdAt),
  ],
);
