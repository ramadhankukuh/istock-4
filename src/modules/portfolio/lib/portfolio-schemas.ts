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

export const addHoldingSchema = z.object({
  symbol: portfolioSymbolSchema,
  lots: z
    .number({ message: "Jumlah lot tidak valid" })
    .int("Jumlah lot harus bilangan bulat")
    .min(1, "Jumlah lot minimal 1")
    .max(MAX_LOTS, "Jumlah lot terlalu besar"),
  avgPrice: z
    .number({ message: "Harga rata-rata tidak valid" })
    .gt(0, "Harga rata-rata harus lebih dari 0")
    .refine((value) => Number.isFinite(value), {
      message: "Harga rata-rata tidak valid",
    }),
});

export const updateHoldingSchema = z.object({
  id: z.string().min(1, "ID holding tidak valid"),
  lots: z
    .number({ message: "Jumlah lot tidak valid" })
    .int("Jumlah lot harus bilangan bulat")
    .min(1, "Jumlah lot minimal 1")
    .max(MAX_LOTS, "Jumlah lot terlalu besar"),
  avgPrice: z
    .number({ message: "Harga rata-rata tidak valid" })
    .gt(0, "Harga rata-rata harus lebih dari 0")
    .refine((value) => Number.isFinite(value), {
      message: "Harga rata-rata tidak valid",
    }),
});

export const deleteHoldingSchema = z.object({
  id: z.string().min(1, "ID holding tidak valid"),
});

export type AddHoldingInput = z.infer<typeof addHoldingSchema>;
export type UpdateHoldingInput = z.infer<typeof updateHoldingSchema>;
