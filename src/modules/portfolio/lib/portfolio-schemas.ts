import { z } from "zod";
import { stripJk } from "@/lib/utils/symbol";

const SYMBOL_REGEX = /^[A-Z0-9]{2,6}$/;
const MAX_LOTS = 1_000_000_000;

/** Normalisasi simbol IDX: buang ".JK", uppercase, validasi format. */
export const portfolioSymbolSchema = z
  .string()
  .transform((value) => stripJk(value.trim()).toUpperCase())
  .refine((value) => SYMBOL_REGEX.test(value), {
    message: "Kode saham tidak valid",
  });

const lotsSchema = z
  .number({ message: "Jumlah lot tidak valid" })
  .int("Jumlah lot harus bilangan bulat")
  .min(1, "Jumlah lot minimal 1")
  .max(MAX_LOTS, "Jumlah lot terlalu besar");

const avgPriceSchema = z
  .number({ message: "Harga rata-rata tidak valid" })
  .gt(0, "Harga rata-rata harus lebih dari 0")
  .refine((value) => Number.isFinite(value), {
    message: "Harga rata-rata tidak valid",
  });

const sellPriceSchema = z
  .number({ message: "Harga jual tidak valid" })
  .gt(0, "Harga jual harus lebih dari 0")
  .refine((value) => Number.isFinite(value), {
    message: "Harga jual tidak valid",
  });

/** Fee opsional; kosong/undefined = 0 (pakai default broker di server). */
const feePercentSchema = z
  .number({ message: "Fee tidak valid" })
  .min(0, "Fee harus antara 0% dan 10%")
  .max(10, "Fee harus antara 0% dan 10%")
  .refine(
    (value) =>
      Number.isFinite(value) && Math.abs(Math.round(value * 10_000) - value * 10_000) < 1e-6,
    { message: "Fee maksimal 4 desimal" },
  );

export const brokerNameSchema = z
  .string({ message: "Nama broker wajib diisi" })
  .trim()
  .min(1, "Nama broker wajib diisi")
  .max(50, "Nama broker maksimal 50 karakter");

// BUY: tepat satu dari brokerId / newBrokerName.
export const buyHoldingSchema = z
  .object({
    symbol: portfolioSymbolSchema,
    lots: lotsSchema,
    avgPrice: avgPriceSchema,
    brokerId: z.string().min(1, "Broker tidak valid").optional(),
    newBrokerName: brokerNameSchema.optional(),
    feePercent: feePercentSchema.optional(),
  })
  .refine((value) => Boolean(value.brokerId) !== Boolean(value.newBrokerName), {
    message: "Pilih broker atau isi nama broker baru",
  });

// SELL: selalu per broker.
export const sellHoldingSchema = z.object({
  symbol: portfolioSymbolSchema,
  brokerId: z.string().min(1, "Broker wajib dipilih"),
  lots: lotsSchema,
  price: sellPriceSchema,
  feePercent: feePercentSchema.optional(),
});

// EDIT (koreksi manual, tanpa transaksi).
export const editHoldingSchema = z.object({
  id: z.string().min(1, "ID holding tidak valid"),
  lots: lotsSchema,
  avgPrice: avgPriceSchema,
  brokerId: z.string().min(1, "Broker wajib dipilih"),
});

export const deleteHoldingSchema = z.object({
  id: z.string().min(1, "ID holding tidak valid"),
});

export const createBrokerSchema = z.object({
  name: brokerNameSchema,
  buyFeePercent: feePercentSchema.default(0),
  sellFeePercent: feePercentSchema.default(0),
});

export const updateBrokerSchema = createBrokerSchema.extend({
  id: z.string().min(1, "ID broker tidak valid"),
});

export const deleteBrokerSchema = z.object({
  id: z.string().min(1, "ID broker tidak valid"),
});

// Query opsional "?symbol=BBRI"; kosong tidak di-parse sebagai simbol.
export const symbolQuerySchema = z.object({ symbol: portfolioSymbolSchema });

export type BuyHoldingInput = z.infer<typeof buyHoldingSchema>;
export type SellHoldingInput = z.infer<typeof sellHoldingSchema>;
export type EditHoldingInput = z.infer<typeof editHoldingSchema>;
export type CreateBrokerInput = z.infer<typeof createBrokerSchema>;
export type UpdateBrokerInput = z.infer<typeof updateBrokerSchema>;
