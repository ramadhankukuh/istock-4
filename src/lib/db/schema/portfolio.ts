import { sql } from "drizzle-orm";
import {
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { user } from "./auth";

export const portfolioHolding = sqliteTable(
  "portfolio_holding",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Simbol IDX tanpa .JK, uppercase ("BBCA").
    symbol: text("symbol").notNull(),
    lots: integer("lots").notNull(),
    avgPrice: real("avg_price").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [uniqueIndex("portfolio_holding_user_symbol_idx").on(t.userId, t.symbol)],
);
