import React from 'react';
import { ArrowRight, Upload } from 'lucide-react';
import { HERO_ARCHIVE_IMAGE } from '../data/initialCatalog';
import { HonorRecord } from '../types/archive';
import { classifyRankTier } from '../utils/spreadsheet';

interface HeroExhibitionProps {
  records: HonorRecord[];
  unlinkedCount: number;
  onExploreGallery: () => void;
  onGoToImport: () => void;
}

export const HeroExhibition: React.FC<HeroExhibitionProps> = ({
  records,
  unlinkedCount,
  onExploreGallery,
  onGoToImport,
}) => {
  const totalRecords = records.length;
  const photographedRecords = records.filter((r) => r.photos.length > 0).length;
  const totalPhotos = records.reduce((acc, r) => acc + r.photos.length, 0);
  const topRankCount = records.filter((r) => classifyRankTier(r.rank) === 'top').length;

  const numericYears = records
    .map((r) => parseInt(r.year.replace(/[^\d]/g, ''), 10))
    .filter((n) => !isNaN(n) && n > 0);
  const yearSpanLabel =
    numericYears.length > 0
      ? Math.min(...numericYears) === Math.max(...numericYears)
        ? `${Math.max(...numericYears)} 年度`
        : `${Math.min(...numericYears)} — ${Math.max(...numericYears)} 年度`
      : '尚未登錄';

  return (
    <section className="border-b border-[#E4DDD0] bg-[#FBF9F5]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 pt-10 pb-10 lg:pt-12 lg:pb-12">
        {/* Two-Column Editorial Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs tracking-[0.2em] text-[#78716C] uppercase font-medium mb-4">
                YILAN YUANSHAN CHISIAN ELEMENTARY SCHOOL · DIGITAL ARCHIVE
              </p>
              <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold leading-[1.25] text-[#1C1917] text-balance">
                宜蘭縣員山鄉七賢國民小學
                <br />
                榮譽事蹟數位典藏館
              </h1>
              <div className="w-16 h-[1px] bg-[#8A611C] my-6" />
              <p className="text-[15px] sm:text-base leading-[1.75] text-[#44403C] max-w-xl">
                完整典藏七賢學子歷年於體育競技、音樂藝文、語文科學與校務發展所獲之獎盃、獎牌與錦旗紀錄。整合實體文物攝影圖錄與年度統計試算表（年度、日期、賽事全銜、主辦首長、組別、名次），讓校史榮光得以長久保存與檢索。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 mt-8 pt-4">
              <button
                type="button"
                onClick={onExploreGallery}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172D6B] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>瀏覽典藏展櫃</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onGoToImport}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#1C1917] bg-[#F3EFE6] hover:bg-[#EAE3D5] border border-[#D6CEBE] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#8A611C]" />
                <span>匯入試算表與照片</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col">
            <figure className="flex-1 flex flex-col bg-[#F3EFE6] border border-[#E4DDD0] overflow-hidden rounded-sm">
              <div className="relative flex-1 min-h-[260px] lg:min-h-[340px] bg-[#E8E2D5]">
                <img
                  src={HERO_ARCHIVE_IMAGE}
                  alt="宜蘭縣員山鄉七賢國民小學榮譽陳列館實景"
                  referrerPolicy="no-referrer"
                  className="w-full h-full lg:absolute lg:inset-0 object-cover"
                />
              </div>
              <figcaption className="px-4 py-3 text-xs text-[#57534E] border-t border-[#E4DDD0] bg-[#FAF7F0] flex items-center justify-between gap-4">
                <span>圖 01 — 七賢國小校史榮譽陳列櫃典藏意象</span>
                <span className="font-mono-tabular text-[#78716C] shrink-0">
                  {unlinkedCount > 0 ? `待配對影像 ${unlinkedCount} 件` : '館藏索引即時同步'}
                </span>
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Full-Width 4-Column Operational Utility Ribbon */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-[#E4DDD0] bg-white divide-y lg:divide-y-0 divide-x divide-[#E4DDD0]">
          <div className="px-5 py-4">
            <div className="text-xs text-[#78716C] tracking-wide">典藏榮譽總件數</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-mono-tabular text-2xl font-semibold text-[#1C1917]">
                {totalRecords}
              </span>
              <span className="text-xs text-[#57534E]">件登錄事蹟</span>
            </div>
          </div>

          <div className="px-5 py-4">
            <div className="text-xs text-[#78716C] tracking-wide">已完成影像典藏</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-mono-tabular text-2xl font-semibold text-[#1E3A8A]">
                {photographedRecords}
              </span>
              <span className="text-xs text-[#57534E]">
                件（共 {totalPhotos} 張照片）
              </span>
            </div>
          </div>

          <div className="px-5 py-4">
            <div className="text-xs text-[#78716C] tracking-wide">典藏涵蓋年度</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-mono-tabular text-xl sm:text-2xl font-semibold text-[#1C1917]">
                {yearSpanLabel}
              </span>
            </div>
          </div>

          <div className="px-5 py-4">
            <div className="text-xs text-[#78716C] tracking-wide">冠軍／第一名／特優</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-mono-tabular text-2xl font-semibold text-[#8A611C]">
                {topRankCount}
              </span>
              <span className="text-xs text-[#57534E]">項最高榮譽</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
