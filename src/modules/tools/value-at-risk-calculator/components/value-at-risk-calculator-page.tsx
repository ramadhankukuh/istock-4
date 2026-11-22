"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ToolPageLayout } from "@/modules/tools";
import {
  calculateVar,
  formatCurrency,
  formatPercent,
  parseNum,
} from "@/modules/tools/value-at-risk-calculator/lib/value-at-risk";
import type { VarResult } from "@/modules/tools/value-at-risk-calculator/lib/value-at-risk";

const formatNumber = (n: string) => { const num = parseNum(n); return isNaN(num) ? n : new Intl.NumberFormat("id-ID").format(num); };

const accordionItems = [
  {
    title: "Apa itu Value at Risk (VaR)?",
    content: "Value at Risk (VaR) adalah metode statistik yang digunakan untuk memperkirakan potensi kerugian maksimum dari suatu aset atau portofolio dalam kondisi pasar normal selama periode waktu tertentu, dengan tingkat kepercayaan (confidence level) tertentu, seperti 95% atau 99%.",
  },
  {
    title: "Bagaimana cara menggunakan Value at Risk Calculator?",
    content: "Masukkan nilai portofolio, tingkat volatilitas (deviasi standar), periode waktu (dalam hari), dan tingkat kepercayaan yang diinginkan. Kalkulator akan menghitung estimasi potensi kerugian maksimum berdasarkan model VaR parametrik (variance-covariance) berbasis z-score.",
  },
  {
    title: "Apa manfaat menggunakan VaR Calculator?",
    content: "Dengan VaR Calculator, investor dapat memahami seberapa besar risiko yang dihadapi dalam investasi mereka. Alat ini berguna untuk manajemen risiko, evaluasi portofolio, serta pengambilan keputusan strategis dalam menjaga keseimbangan antara potensi keuntungan dan tingkat risiko.",
  },
];

export default function ValueAtRiskCalculatorPage() {
  const [portfolioValue, setPortfolioValue] = useState<string>("");
  const [confidence, setConfidence] = useState<string>("95");
  const [volatility, setVolatility] = useState<string>("");
  const [days, setDays] = useState<string>("");
  const [result, setResult] = useState<VarResult | null>(null);

  useEffect(() => {
    setResult(calculateVar(portfolioValue, volatility, days, confidence));
  }, [portfolioValue, volatility, days, confidence]);

  return (
    <ToolPageLayout
      title="Value at Risk (VaR) Calculator"
      description="Ukur potensi kerugian maksimum dari portofolio investasi Anda dalam jangka waktu tertentu dengan tingkat kepercayaan tertentu menggunakan Value at Risk (VaR) Calculator."
      tags={["Kalkulator"]}
      aboutTitle="Tentang Value at Risk (VaR) Calculator"
      aboutDescription="Value at Risk (VaR) Calculator membantu investor mengukur potensi kerugian maksimum dari portofolio investasi dalam periode waktu tertentu dengan tingkat kepercayaan tertentu. Alat ini menggunakan metode parametrik (variance-covariance) untuk menghitung estimasi risiko berdasarkan volatilitas dan z-score."
      accordionItems={accordionItems}
    >
      <div className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-(--shadow-soft) space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-muted">Nilai Portofolio (Rp)</label>
            <input type="text" inputMode="numeric" placeholder="Contoh: 10.000.000"
              className="mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)"
              value={portfolioValue}
              onChange={(e) => {
                const raw = e.target.value.replace(/[^\d]/g, "");
                setPortfolioValue(raw === "" ? "" : formatNumber(raw));
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted">Volatilitas (%) per hari</label>
            <input type="text" inputMode="decimal" placeholder="Contoh: 2.5"
              className="mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)"
              value={volatility} onChange={(e) => setVolatility(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted">Periode (hari)</label>
            <input type="text" inputMode="numeric" placeholder="Contoh: 5"
              className="mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)"
              value={days} onChange={(e) => setDays(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted">Tingkat Kepercayaan (%)</label>
            <select value={confidence} onChange={(e) => setConfidence(e.target.value)}
              className="mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)"
            >
              <option value="99">99%</option>
              <option value="95">95%</option>
              <option value="90">90%</option>
            </select>
          </div>
        </div>
      </div>

      {result && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-(--shadow-soft) space-y-5"
        >
          <h2 className="text-lg font-bold text-foreground mb-3">Hasil Perhitungan</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-sm">
            <div>
              <p className="text-muted">Nilai VaR</p>
              <p className="font-semibold text-(--accent) text-lg">{formatCurrency(result.value)}</p>
            </div>
            <div>
              <p className="text-muted">Persentase Risiko</p>
              <p className="font-semibold text-foreground">{formatPercent(result.percent)}</p>
            </div>
            <div>
              <p className="text-muted">Nilai Portofolio</p>
              <p className="font-semibold text-foreground">{formatCurrency(parseNum(portfolioValue))}</p>
            </div>
          </div>
          <div className="rounded-xl border border-(--border) bg-(--surface-strong) p-4 text-sm text-muted">
            {result.interpretation}
          </div>
        </motion.div>
      )}
    </ToolPageLayout>
  );
}
