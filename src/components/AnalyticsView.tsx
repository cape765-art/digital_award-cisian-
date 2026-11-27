import React, { useMemo } from 'react';
import { HonorRecord } from '../types/archive';
import { classifyRankTier } from '../utils/spreadsheet';

interface AnalyticsViewProps {
  records: HonorRecord[];
  onSelectRecord: (record: HonorRecord) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ records, onSelectRecord }) => {
  const yearStats = useMemo(() => {
    const map = new Map<string, { year: string; total: number; top: number; withPhoto: number; items: HonorRecord[] }>();
    for (const r of records) {
      const y = r.year || '未標註';
      const entry = map.get(y) || { year: y, total: 0, top: 0, withPhoto: 0, items: [] };
      entry.total += 1;
      if (classifyRankTier(r.rank) === 'top') entry.top += 1;
      if (r.photos.length > 0) entry.withPhoto += 1;
      entry.items.push(r);
      map.set(y, entry);
    }
    return Array.from(map.values()).sort((a, b) => {
      const na = parseInt(a.year, 10);
      const nb = parseInt(b.year, 10);
      if (!isNaN(na) && !isNaN(nb)) return nb - na;
      return b.year.localeCompare(a.year, 'zh-Hant');
    });
  }, [records]);

  const maxYearTotal = useMemo(
    () => Math.max(1, ...yearStats.map((s) => s.total)),
    [yearStats]
  );

  const tierSummary = useMemo(() => {
    const counts = { top: 0, second: 0, third: 0, merit: 0, other: 0 };
    records.forEach((r) => {
      counts[classifyRankTier(r.rank)] += 1;
    });
    return [
      { label: '冠軍 / 第一名 / 特優', count: counts.top, color: '#8A611C' },
      { label: '亞軍 / 第二名 / 優等', count: counts.second, color: '#1E3A8A' },
      { label: '季軍 / 第三名 / 甲等', count: counts.third, color: '#475569' },
      { label: '佳作 / 優勝 / 入選等', count: counts.merit + counts.other, color: '#78716C' },
    ];
  }, [records]);

  const organizerStats = useMemo(() => {
    const map = new Map<string, number>();
    records.forEach((r) => {
      const key = r.organizerHead.trim() || '未登載';
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [records]);

  return (
    <section className="max-w-[1320px] mx-auto px-4 sm:px-8 py-10 space-y-10">
      <div className="pb-6 border-b border-[#E4DDD0]">
        <p className="text-xs tracking-[0.18em] text-[#78716C] uppercase">
          CHRONOLOGICAL STATISTICS & TIMELINE
        </p>
        <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
          歷年榮譽統計與編年表
        </h2>
        <p className="text-sm text-[#57534E] mt-1">
          依現行典藏資料庫即時彙算歷年獲獎數量、名次等第分佈與主辦首長頒獎紀錄。
        </p>
      </div>

      {/* Top Analytical Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Year-by-year Horizontal Bars */}
        <div className="lg:col-span-7 bg-white border border-[#E4DDD0] p-6 rounded-sm">
          <h3 className="font-editorial text-lg font-semibold text-[#1C1917] mb-5">
            各年度獲獎件數與數位化進度
          </h3>
          {yearStats.length === 0 ? (
            <p className="text-sm text-[#78716C]">尚無統計資料。</p>
          ) : (
            <div className="space-y-4">
              {yearStats.map((stat) => {
                const widthPct = Math.round((stat.total / maxYearTotal) * 100);
                const photoPct = stat.total > 0 ? Math.round((stat.withPhoto / stat.total) * 100) : 0;
                return (
                  <div key={stat.year} className="space-y-1.5">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-mono-tabular font-semibold text-[#1C1917]">
                        {stat.year} 年度
                      </span>
                      <span className="font-mono-tabular text-[#57534E]">
                        共 {stat.total} 件 · 影像完成率 {photoPct}%
                      </span>
                    </div>
                    <div className="w-full h-3 bg-[#F3EFE6] rounded-xs overflow-hidden">
                      <div
                        className="h-full bg-[#1E3A8A]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Rank Tiers & Organizers */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E4DDD0] p-6 rounded-sm">
            <h3 className="font-editorial text-lg font-semibold text-[#1C1917] mb-4">
              獲獎名次層級分佈
            </h3>
            <dl className="divide-y divide-[#EFEAE0]">
              {tierSummary.map((tier) => (
                <div key={tier.label} className="py-3 flex items-center justify-between text-sm">
                  <dt className="text-[#44403C]">{tier.label}</dt>
                  <dd className="font-mono-tabular font-semibold" style={{ color: tier.color }}>
                    {tier.count} 件
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="bg-white border border-[#E4DDD0] p-6 rounded-sm">
            <h3 className="font-editorial text-lg font-semibold text-[#1C1917] mb-4">
              主辦首長／頒獎單位統計
            </h3>
            <dl className="divide-y divide-[#EFEAE0]">
              {organizerStats.map((org) => (
                <div key={org.name} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                  <dt className="text-[#44403C] truncate">{org.name}</dt>
                  <dd className="font-mono-tabular text-[#1C1917] font-medium shrink-0">
                    {org.count} 件
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Chronological Timeline */}
      <div className="pt-4">
        <h3 className="font-editorial text-xl font-semibold text-[#1C1917] mb-6">
          榮譽事蹟校史編年錄
        </h3>

        <div className="space-y-8">
          {yearStats.map((group) => (
            <div
              key={group.year}
              className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 pb-8 border-b border-[#E4DDD0] last:border-b-0"
            >
              <div className="md:col-span-3">
                <div className="font-mono-tabular text-2xl font-semibold text-[#1E3A8A]">
                  {group.year} 年度
                </div>
                <div className="text-xs text-[#78716C] mt-1 font-mono-tabular">
                  登錄 {group.total} 件 · 冠軍／特優 {group.top} 項
                </div>
              </div>

              <div className="md:col-span-9 divide-y divide-[#E4DDD0] bg-white border border-[#E4DDD0] rounded-sm">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectRecord(item)}
                    className="w-full text-left p-4 hover:bg-[#FAF7F0] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-mono-tabular text-[#78716C]">
                        {item.date} · {item.accessionCode} · {item.organizerHead}
                      </div>
                      <div className="text-sm font-medium text-[#1C1917] mt-0.5">
                        {item.eventName}
                      </div>
                      <div className="text-xs text-[#57534E] mt-0.5">{item.division}</div>
                    </div>
                    <div className="text-sm font-semibold text-[#8A611C] shrink-0">
                      {item.rank}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
