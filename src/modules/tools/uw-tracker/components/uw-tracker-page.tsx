"use client";
import { useState, useMemo, useEffect } from "react";
import { Trophy, Handshake, Flame, Users, TrendingUp, ArrowUpCircle, ArrowDownCircle, LayoutGrid, List, AlertCircle } from "lucide-react";
import { ToolHeaderCard } from "@/modules/tools";
import { Accordion } from "@/components/ui/accordion";
import uwList from "@/modules/tools/uw-tracker/data/underwriters.json";
import detailIPO from "@/modules/tools/uw-tracker/data/ipo-details.json";
import IPOCard from "@/modules/tools/uw-tracker/components/ipo-card";
import IPOListView from "@/modules/tools/uw-tracker/components/ipo-list-view";
import { ipoData } from "@/modules/tools/uw-tracker/lib/build-ipo-data";
import { getIPOStatus } from "@/modules/tools/uw-tracker/lib/ipo-status";
import { formatDate } from "@/modules/tools/uw-tracker/lib/formatters";

function SectionTitle({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <h2 className="flex items-center gap-2 text-xl font-bold text-foreground mb-4">
      <Icon className="w-5 h-5 text-(--accent)" />
      {title}
    </h2>
  );
}

function UWRanking({ type, ipoData: ipos, uwList: uws }: { type: "best" | "most"; ipoData: any[]; uwList: any[] }) {
  const grouped: Record<string, any[]> = {};
  ipos.forEach((ipo) => { if (!grouped[ipo.UW]) grouped[ipo.UW] = []; grouped[ipo.UW].push(ipo); });
  const stats = Object.entries(grouped).map(([uw, list]) => {
    let validCount = 0, winCount = 0;
    list.forEach((ipo) => { const status = getIPOStatus(ipo); if (status) { validCount++; if (status === "ARA" || status === "CloseHijau") winCount++; } });
    return { uw, count: list.length, validCount, winRate: validCount > 0 ? (winCount / validCount) * 100 : 0 };
  });
  const sorted = type === "best"
    ? stats.filter((s) => s.validCount >= 2).sort((a, b) => b.winRate - a.winRate || b.validCount - a.validCount || b.count - a.count)
    : stats.sort((a, b) => b.count - a.count);
  const top3 = sorted.slice(0, 3);
  return (
    <div className="grid gap-3">
      {top3.map((s, i) => {
        const uwData = uws.find((u: any) => u.kode === s.uw);
        return (
          <div key={i} className="p-4 rounded-xl border border-(--border) bg-(--surface-strong) flex justify-between items-center">
            <div>
              <p className="font-bold text-foreground">{i + 1}. {s.uw}</p>
              <p className="text-sm text-muted">{uwData?.nama || "-"}</p>
            </div>
            <div className="text-right">
              {type === "best" ? (
                <p className="font-semibold text-green-600">{s.winRate.toFixed(0)}% <span className="text-xs text-muted">({s.validCount} IPO)</span></p>
              ) : (
                <p className="font-semibold text-(--accent)">{s.count} IPO</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function IPORanking({ type, ipoData: ipos }: { type: "oversub" | "shareholders"; ipoData: any[] }) {
  const uniqueIPO = Array.from(new Map(ipos.map((i) => [i.Code, i])).values());
  const ranking = type === "oversub"
    ? uniqueIPO.filter((i) => (i.OversubscriptionRatio || 0) > 0).sort((a, b) => (b.OversubscriptionRatio || 0) - (a.OversubscriptionRatio || 0)).slice(0, 3)
    : uniqueIPO.filter((i) => (i.ShareholdersThroughIPO || 0) > 0).sort((a, b) => (b.ShareholdersThroughIPO || 0) - (a.ShareholdersThroughIPO || 0)).slice(0, 3);
  return (
    <div className="grid gap-3">
      {ranking.map((ipo, i) => (
        <div key={ipo.Code} className="p-4 rounded-xl border border-(--border) bg-(--surface-strong) flex justify-between items-center">
          <div>
            <p className="font-bold text-foreground">{i + 1}. {ipo.Code}</p>
            <p className="text-sm text-muted">{ipo.CompanyName || "-"}</p>
          </div>
          <div className="text-right">
            <p className="font-semibold text-(--accent)">{type === "oversub" ? `${ipo.OversubscriptionRatio?.toFixed(2)}x` : (ipo.ShareholdersThroughIPO || 0).toLocaleString("id-ID")}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function IPOARAARBRanking({ type, ipoData: ipos, detailIPO: details }: { type: "ara" | "arb"; ipoData: any[]; detailIPO: any[] }) {
  const grouped: Record<string, any[]> = {};
  ipos.forEach((ipo) => { if (!grouped[ipo.Code]) grouped[ipo.Code] = []; grouped[ipo.Code].push(ipo); });
  const stats = Object.entries(grouped).map(([code]) => {
    const detail = details.find((d) => d["Ticker Code"] === code);
    const record = detail?.["Record"] || "";
    const matches = record.match(/\d+/g);
    const count = matches ? parseInt(matches[0], 10) : 0;
    const isMatch = type === "ara" ? record.toLowerCase().includes("ara") && !record.toLowerCase().includes("arb") : record.toLowerCase().includes("arb");
    if (!isMatch || count === 0) return null;
    const underwriters = detail?.["Underwriter(s)"] ? detail["Underwriter(s)"].split(",").map((uw: string) => uw.trim()) : [];
    return { code, company: detail?.["Company Name"] || "-", listingDate: detail?.["Listing Date"] || "", count, underwriters };
  }).filter(Boolean).sort((a: any, b: any) => b.count - a.count).slice(0, 3);
  return (
    <div className="grid gap-3">
      {(stats as any[]).map((ipo: any, i: number) => (
        <div key={i} className="flex justify-between items-center p-3 rounded-xl border border-(--border) bg-(--surface-strong)">
          <div>
            <p className="font-bold text-foreground flex items-center gap-2">
              {i + 1}. {ipo.code}
              <span className="text-[11px] text-muted">({formatDate(ipo.listingDate)})</span>
            </p>
            <p className="text-sm text-muted">{ipo.company}</p>
            {ipo.underwriters.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {ipo.underwriters.map((uw: string, idx: number) => (
                  <span key={idx} className="px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-200 rounded text-[10px]">{uw}</span>
                ))}
              </div>
            )}
          </div>
          <span className={`font-semibold ${type === "ara" ? "text-green-600" : "text-red-600"}`}>{ipo.count}x {type.toUpperCase()}</span>
        </div>
      ))}
    </div>
  );
}

export default function UwTrackerPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [error, setError] = useState("");
  const [uwMode, setUwMode] = useState<"all" | "uwOnly">("all");
  const [view, setView] = useState<"card" | "list">("card");
  const [ipoPerf, setIpoPerf] = useState<any[]>([]);
  const [loadingIpoPerf, setLoadingIpoPerf] = useState(true);

  useEffect(() => {
    Promise.resolve().then(() => setLoadingIpoPerf(true));
    fetch("/api/ipo-performance")
      .then((res) => res.json())
      .then((json) => { setIpoPerf(Array.isArray(json?.cache?.data) ? json.cache.data : Array.isArray(json?.data) ? json.data : []); })
      .finally(() => setLoadingIpoPerf(false));
  }, []);

  const totalData = useMemo(() => {
    let count = 0;
    (detailIPO as any[]).forEach((d) => {
      const underwriters = d["Underwriter(s)"] || "";
      if (underwriters && underwriters !== "-") count += underwriters.split(",").map((u: string) => u.trim()).filter(Boolean).length;
    });
    return count;
  }, []);

  const totalIPO = useMemo(() => new Set((detailIPO as any[]).map((d) => (d["Ticker Code"] || "").trim()).filter(Boolean)).size, []);

  const totalUW = uwList.length;

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (!/^[a-zA-Z0-9]*$/.test(value)) setError("Input hanya boleh huruf dan angka");
    else { setError(""); setSearchTerm(value); }
  };

  const sortedData = [...ipoData].sort((a, b) => new Date(b.ListingDate).getTime() - new Date(a.ListingDate).getTime());

  const filteredData = sortedData.filter((ipo) => {
    const matchUW = ipo.UW.toLowerCase() === searchTerm.toLowerCase();
    if (!matchUW) return false;
    if (uwMode === "all") return true;
    if (!ipo.ParticipantAdmin) return false;
    const adminCode = ipo.ParticipantAdmin.split("-")[0].trim();
    return adminCode.toLowerCase() === searchTerm.toLowerCase();
  });

  const accordionItems = [
    { title: "Apa itu UW Tracker?", content: "UW Tracker adalah alat yang menampilkan data dan aktivitas perusahaan sekuritas atau underwriter yang menangani IPO di Bursa Efek Indonesia." },
    { title: "Bagaimana cara menggunakan UW Tracker?", content: "Masukkan kode underwriter (contoh: HP) untuk melihat data IPO yang ditangani beserta performa harganya." },
    { title: "Apa manfaat menggunakan UW Tracker?", content: "Membantu investor memahami reputasi dan konsistensi underwriter di pasar IPO." },
  ];

  return (
    <div className="space-y-8">
      <ToolHeaderCard
        title="UW Tracker"
        description="Pantau dan analisis kinerja underwriter IPO di Bursa Efek Indonesia melalui data historis, performa harga pasca-listing, oversubscription, serta statistik win rate."
        breadcrumbs={[{ label: "Home", href: "/", isHome: true }, { label: "UW Tracker" }]}
        tags={["Analisis"]}
      />

      <div className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-(--shadow-soft) space-y-4">
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="block text-xs font-medium text-muted">Cari Kode Underwriter</label>
            <input type="text"
              className="mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring) uppercase"
              placeholder="Contoh: HP" value={searchTerm} onChange={handleSearch}
            />
            {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-muted">Filter</label>
            <div className="mt-1 flex w-full rounded-lg overflow-hidden border border-(--border)">
              <button onClick={() => setUwMode("all")}
                className={`flex-1 p-2 text-sm font-medium transition ${uwMode === "all" ? "bg-(--accent) text-(--accent-foreground)" : "bg-(--surface-strong) text-foreground"}`}
              >Admin + Penjamin</button>
              <button onClick={() => setUwMode("uwOnly")}
                className={`flex-1 p-2 text-sm font-medium transition ${uwMode === "uwOnly" ? "bg-(--accent) text-(--accent-foreground)" : "bg-(--surface-strong) text-foreground"}`}
              >Admin</button>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-(--border) bg-(--surface-strong) p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div><p className="text-muted">Total Data</p><p className="font-semibold text-foreground">{totalData}</p></div>
            <div><p className="text-muted">Total UW</p><p className="font-semibold text-foreground">{totalUW}</p></div>
            <div><p className="text-muted">Total IPO</p><p className="font-semibold text-foreground">{totalIPO}</p></div>
            <div><p className="text-muted">Menampilkan</p><p className="font-semibold text-foreground">{filteredData.length}</p></div>
          </div>
        </div>
      </div>

      {searchTerm !== "" && filteredData.length > 0 && (
        <div className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-(--shadow-soft)">
          {(() => {
            const uwData = uwList.find((u: any) => u.kode.toLowerCase() === searchTerm.toLowerCase());
            const uwName = uwData ? uwData.nama : "-";
            const uwLicense = uwData ? uwData.license : "-";
            const ipoList = filteredData;
            const statsCount: Record<string, number> = { ARA: 0, CloseHijau: 0, Stagnan: 0, CloseMerah: 0, ARB: 0 };
            let validCount = 0;
            ipoList.forEach((ipo) => { const status = getIPOStatus(ipo); if (status) { statsCount[status]++; validCount++; } });
            const winRate = validCount > 0 ? ((statsCount.ARA + statsCount.CloseHijau) / validCount * 100).toFixed(1) : "-";
            const stats = [
              { label: "ARA", value: statsCount.ARA },
              { label: "Close Hijau", value: statsCount.CloseHijau },
              { label: "Stagnan", value: statsCount.Stagnan },
              { label: "Close Merah", value: statsCount.CloseMerah },
              { label: "ARB", value: statsCount.ARB },
              { label: "Win Rate", value: winRate !== "-" ? `${winRate}%` : "-" },
            ];
            return (
              <>
                <h2 className="text-xl font-bold text-foreground mb-1">Performa UW: {searchTerm.toUpperCase()}</h2>
                <p className="text-sm text-muted mb-1">PT {uwName}</p>
                <p className="text-xs text-muted/60 mb-3">{uwLicense}</p>
                <div className="grid grid-cols-2 md:grid-cols-6 gap-4 text-sm mb-4">
                  {stats.map((stat) => (
                    <div key={stat.label} className="p-3 rounded-xl border border-(--border) bg-(--surface-strong) text-center">
                      <p className="text-muted text-xs">{stat.label}</p>
                      <p className="font-semibold text-foreground">{stat.value}</p>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted italic">Win Rate dihitung berdasarkan jumlah IPO yang ARA atau ditutup hijau di hari pertama.</p>
              </>
            );
          })()}
        </div>
      )}

      {searchTerm === "" ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl border border-(--border) bg-(--surface) shadow-(--shadow-soft)">
              <SectionTitle icon={Trophy} title="UW Terbaik (Win Rate)" />
              <UWRanking type="best" ipoData={ipoData} uwList={uwList} />
            </div>
            <div className="p-6 rounded-2xl border border-(--border) bg-(--surface) shadow-(--shadow-soft)">
              <SectionTitle icon={Handshake} title="UW Terbanyak Ngawal IPO" />
              <UWRanking type="most" ipoData={ipoData} uwList={uwList} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl border border-(--border) bg-(--surface) shadow-(--shadow-soft)">
              <SectionTitle icon={Flame} title="IPO Oversubs Terbesar" />
              <IPORanking type="oversub" ipoData={ipoData} />
            </div>
            <div className="p-6 rounded-2xl border border-(--border) bg-(--surface) shadow-(--shadow-soft)">
              <SectionTitle icon={Users} title="IPO Antrian Terbanyak (SID)" />
              <IPORanking type="shareholders" ipoData={ipoData} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl border border-(--border) bg-(--surface) shadow-(--shadow-soft)">
              <SectionTitle icon={ArrowUpCircle} title="IPO Paling Banyak ARA" />
              <IPOARAARBRanking type="ara" ipoData={ipoData} detailIPO={detailIPO} />
            </div>
            <div className="p-6 rounded-2xl border border-(--border) bg-(--surface) shadow-(--shadow-soft)">
              <SectionTitle icon={ArrowDownCircle} title="IPO Paling Banyak ARB" />
              <IPOARAARBRanking type="arb" ipoData={ipoData} detailIPO={detailIPO} />
            </div>
          </div>

          <div className="p-6 rounded-2xl border border-(--border) bg-(--surface) shadow-(--shadow-soft)">
            <SectionTitle icon={TrendingUp} title={`Performa IPO Tahun ${new Date().getFullYear()}`} />
            {loadingIpoPerf && <div className="flex items-center justify-center py-16 text-muted"><p>Memuat data IPO...</p></div>}
            {!loadingIpoPerf && ipoPerf.length === 0 && <div className="flex items-center justify-center py-16 text-muted"><p>Belum ada data IPO tahun {new Date().getFullYear()}</p></div>}
            {!loadingIpoPerf && ipoPerf.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto">
                {ipoPerf.map((x: any, i: number) => {
                  const detail = (detailIPO as any[]).find((d) => d["Ticker Code"] === x.code);
                  const underwriters = detail?.["Underwriter(s)"] ? detail["Underwriter(s)"].split(",").map((uw: string) => uw.trim()) : [];
                  const listingDate = detail?.["Listing Date"] ? formatDate(detail["Listing Date"]) : "-";
                  return (
                    <div key={i} className="flex justify-between items-center p-3 rounded-xl border border-(--border) bg-(--surface-strong)">
                      <div>
                        <p className="font-bold text-foreground flex items-center gap-2">{i + 1}. {x.code} <span className="text-[11px] text-muted">({listingDate})</span></p>
                        <p className="text-sm text-muted">{x.company?.length > 40 ? x.company.slice(0, 40) + "..." : x.company}</p>
                        {underwriters.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {underwriters.map((uw: string, idx: number) => (
                              <span key={idx} className="px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-200 rounded text-[10px]">{uw}</span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className={`px-3 py-1 rounded-md font-semibold text-sm ${
                        x.returnPct > 0 ? "bg-green-100 text-green-700 dark:bg-green-800 dark:text-green-200" :
                        x.returnPct < 0 ? "bg-red-100 text-red-700 dark:bg-red-800 dark:text-red-200" :
                        "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                      }`}>
                        {x.returnPct > 0 ? "+" : ""}{(x.returnPct * 100).toFixed(2)}%
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      ) : filteredData.length > 0 ? (
        <div className="rounded-2xl border border-(--border) bg-(--surface) shadow-(--shadow-soft) overflow-hidden">
          <div className="bg-(--surface) p-3 border-b border-(--border)">
            <div className="flex justify-center">
              <div className="flex gap-2 bg-(--surface-strong) rounded-xl p-1 border border-(--border) w-full md:w-auto md:px-2">
                <button onClick={() => setView("card")}
                  className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                    view === "card" ? "bg-(--surface) shadow text-(--accent)" : "text-muted"
                  }`}
                ><LayoutGrid className="w-4 h-4" /> Detail View</button>
                <button onClick={() => setView("list")}
                  className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                    view === "list" ? "bg-(--surface) shadow text-(--accent)" : "text-muted"
                  }`}
                ><List className="w-4 h-4" /> Simple View</button>
              </div>
            </div>
          </div>
          {view === "card" ? (
            <div className="grid gap-6 p-6 md:grid-cols-2 lg:grid-cols-2">
              {filteredData.map((ipo, idx) => <IPOCard key={idx} ipo={ipo} />)}
            </div>
          ) : (
            <IPOListView data={filteredData} />
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-(--border) bg-(--surface) shadow-(--shadow-soft) flex flex-col items-center justify-center py-24 text-muted">
          <AlertCircle className="w-10 h-10 mb-4" />
          <p className="text-sm font-medium">Tidak ada data ditemukan</p>
        </div>
      )}

      <div className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-(--shadow-soft) space-y-6">
        <div>
          <h2 className="text-xl font-bold text-foreground">Tentang UW Tracker</h2>
          <p className="text-sm text-muted mt-2">UW Tracker menampilkan data dan aktivitas perusahaan sekuritas atau underwriter yang menangani IPO di Bursa Efek Indonesia.</p>
        </div>
        <Accordion items={accordionItems} />
      </div>
    </div>
  );
}
