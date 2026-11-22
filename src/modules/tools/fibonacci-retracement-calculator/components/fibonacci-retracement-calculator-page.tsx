"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip,
} from "recharts";
import { ToolPageLayout } from "@/modules/tools";
import { computeFibLevels } from "@/modules/tools/fibonacci-retracement-calculator/lib/fibonacci";
import type { FibLevel } from "@/modules/tools/fibonacci-retracement-calculator/lib/fibonacci";

const formatPrice = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n);

const accordionItems = [
  {
    title: "Apa itu Fibonacci Retracement?",
    content: "Fibonacci Retracement adalah metode analisis teknikal yang menggunakan rasio matematika dari deret Fibonacci untuk mengidentifikasi area kemungkinan koreksi atau pembalikan harga. Level umum yang digunakan adalah 23.6%, 38.2%, 50%, 61.8%, dan 78.6%.",
  },
  {
    title: "Bagaimana cara menggunakan Fibonacci Retracement Calculator?",
    content: "Masukkan harga tertinggi (High) dan terendah (Low) dari pergerakan saham. Kalkulator akan otomatis menampilkan level-level retracement Fibonacci berdasarkan data tersebut. Hasilnya bisa digunakan untuk melihat area potensi support dan resistance.",
  },
  {
    title: "Apa manfaat menggunakan Fibonacci Retracement?",
    content: "Fibonacci Retracement membantu trader dan investor menentukan area entry, target harga, dan stop-loss secara lebih strategis. Dengan memahami level-level Fibonacci, kamu dapat menganalisis peluang pembalikan harga dan mengoptimalkan strategi trading.",
  },
];

export default function FibonacciRetracementCalculatorPage() {
  const [high, setHigh] = useState<string>("");
  const [low, setLow] = useState<string>("");
  const [trend, setTrend] = useState<string>("uptrend");
  const [levels, setLevels] = useState<FibLevel[]>([]);

  useEffect(() => {
    setLevels(computeFibLevels(high, low, trend));
  }, [high, low, trend]);

  return (
    <ToolPageLayout
      title="Fibonacci Retracement Calculator"
      description="Hitung level-level Fibonacci retracement untuk analisis teknikal saham. Identifikasi area potensi support dan resistance berdasarkan rasio Fibonacci."
      tags={["Kalkulator"]}
      aboutTitle="Tentang Fibonacci Retracement Calculator"
      aboutDescription="Fibonacci Retracement adalah metode analisis teknikal yang menggunakan rasio matematika dari deret Fibonacci untuk mengidentifikasi area kemungkinan koreksi atau pembalikan harga. Level umum yang digunakan adalah 23.6%, 38.2%, 50%, 61.8%, dan 78.6%."
      accordionItems={accordionItems}
    >
      <div className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-(--shadow-soft) space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-muted">Harga Tertinggi</label>
            <input type="text" inputMode="numeric" placeholder="Contoh: 15000"
              className="mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)"
              value={high} onChange={(e) => setHigh(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted">Harga Terendah</label>
            <input type="text" inputMode="numeric" placeholder="Contoh: 12000"
              className="mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)"
              value={low} onChange={(e) => setLow(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted">Arah Tren</label>
            <select value={trend} onChange={(e) => setTrend(e.target.value)}
              className="mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)"
            >
              <option value="uptrend">Uptrend (naik)</option>
              <option value="downtrend">Downtrend (turun)</option>
            </select>
          </div>
        </div>
      </div>

      {levels.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-(--shadow-soft) space-y-6"
        >
          <h2 className="text-lg font-bold text-foreground mb-2">Hasil Perhitungan</h2>

          <div className="overflow-hidden rounded-xl border border-(--border)">
            <table className="w-full text-sm">
              <thead className="bg-(--surface-strong) text-muted">
                <tr>
                  <th className="p-2 text-left">Level (%)</th>
                  <th className="p-2 text-left">Deskripsi</th>
                  <th className="p-2 text-left">Harga</th>
                </tr>
              </thead>
              <tbody className="text-foreground">
                {levels.map((f, i) => {
                  const color = trend === "uptrend"
                    ? f.ratio <= 0.382 ? "text-green-500" : f.ratio >= 0.618 ? "text-red-500" : ""
                    : f.ratio >= 0.618 ? "text-green-500" : f.ratio <= 0.382 ? "text-red-500" : "";
                  return (
                    <tr key={i} className="border-t border-(--border)">
                      <td className="p-2">{f.level}%</td>
                      <td className="p-2">{f.description}</td>
                      <td className={`p-2 font-semibold ${color}`}>{formatPrice(f.price)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={levels} margin={{ top: 20, right: 30, left: 20, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-300 dark:stroke-gray-700" />
                <XAxis dataKey="level" tick={{ fill: "#888" }} label={{ value: "Level (%)", position: "insideBottom", offset: -5, fill: "#888" }} />
                <YAxis domain={["auto", "auto"]} tick={{ fill: "#888" }} label={{ value: "Harga", angle: -90, position: "insideLeft", offset: 0, fill: "#888" }} />
                <Tooltip />
                <Line type="monotone" dataKey="price" stroke="#6366f1" strokeWidth={2} dot={{ r: 5, fill: "#6366f1" }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      )}
    </ToolPageLayout>
  );
}
