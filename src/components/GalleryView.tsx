import React, { useMemo, useState } from 'react';
import { Award, Camera, ImagePlus, LayoutGrid, List, Plus, Search } from 'lucide-react';
import { HonorRecord } from '../types/archive';
import { classifyRankTier } from '../utils/spreadsheet';

interface GalleryViewProps {
  records: HonorRecord[];
  onSelectRecord: (record: HonorRecord) => void;
  onAddNewRecord: () => void;
  onGoToImport: () => void;
  onQuickAttachPhoto: (recordId: string, files: FileList) => void;
}

export const GalleryView: React.FC<GalleryViewProps> = ({
  records,
  onSelectRecord,
  onAddNewRecord,
  onGoToImport,
  onQuickAttachPhoto,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedRankTier, setSelectedRankTier] = useState<string>('all');
  const [photoFilter, setPhotoFilter] = useState<'all' | 'has_photo' | 'no_photo'>('all');
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');

  const availableYears = useMemo(() => {
    const years = Array.from(new Set(records.map((r) => r.year).filter(Boolean)));
    return years.sort((a, b) => {
      const na = parseInt(a, 10);
      const nb = parseInt(b, 10);
      if (!isNaN(na) && !isNaN(nb)) return nb - na;
      return b.localeCompare(a, 'zh-Hant');
    });
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records
      .filter((r) => {
        if (selectedYear !== 'all' && r.year !== selectedYear) return false;
        if (selectedRankTier !== 'all' && classifyRankTier(r.rank) !== selectedRankTier) {
          return false;
        }
        if (photoFilter === 'has_photo' && r.photos.length === 0) return false;
        if (photoFilter === 'no_photo' && r.photos.length > 0) return false;
        if (!q) return true;
        return (
          r.eventName.toLowerCase().includes(q) ||
          r.organizerHead.toLowerCase().includes(q) ||
          r.division.toLowerCase().includes(q) ||
          r.rank.toLowerCase().includes(q) ||
          r.accessionCode.toLowerCase().includes(q) ||
          r.year.toLowerCase().includes(q) ||
          (r.notes || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const ya = parseInt(a.year, 10) || 0;
        const yb = parseInt(b.year, 10) || 0;
        if (yb !== ya) return yb - ya;
        return b.date.localeCompare(a.date);
      });
  }, [records, searchQuery, selectedYear, selectedRankTier, photoFilter]);

  return (
    <section id="gallery-section" className="max-w-[1320px] mx-auto px-4 sm:px-8 py-10">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4DDD0]">
        <div>
          <p className="text-xs tracking-[0.18em] text-[#78716C] uppercase">
            CURATED EXHIBITION CATALOG
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
            榮譽典藏展櫃
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onAddNewRecord}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#1C1917] bg-white border border-[#D6CEBE] hover:bg-[#F3EFE6] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>新增單筆榮譽</span>
          </button>
          <button
            type="button"
            onClick={onGoToImport}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#1E3A8A] bg-[#1E3A8A]/8 hover:bg-[#1E3A8A]/14 border border-[#1E3A8A]/20 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>批次匯入照片與試算表</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E4DDD0]">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜尋賽事全銜、主辦首長、組別或典藏編號..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <select
            aria-label="篩選年度"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
          >
            <option value="all">全部年度</option>
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr} 年度
              </option>
            ))}
          </select>

          <select
            aria-label="篩選名次等級"
            value={selectedRankTier}
            onChange={(e) => setSelectedRankTier(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
          >
            <option value="all">全部名次</option>
            <option value="top">冠軍 / 第一名 / 特優</option>
            <option value="second">亞軍 / 第二名 / 優等</option>
            <option value="third">季軍 / 第三名 / 甲等</option>
            <option value="merit">佳作 / 優勝 / 其他</option>
          </select>
        </div>

        <div className="flex items-center justify-between lg:justify-end gap-3">
          {/* Interactive Segmented Filter Control */}
          <div className="inline-flex items-center p-1 bg-[#EFEAE0] rounded-md border border-[#E4DDD0]">
            <button
              type="button"
              onClick={() => setPhotoFilter('all')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                photoFilter === 'all'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              全部 ({records.length})
            </button>
            <button
              type="button"
              onClick={() => setPhotoFilter('has_photo')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                photoFilter === 'has_photo'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              已附影像
            </button>
            <button
              type="button"
              onClick={() => setPhotoFilter('no_photo')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                photoFilter === 'no_photo'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              待補照片
            </button>
          </div>

          {/* Layout Toggle */}
          <div className="inline-flex items-center p-1 bg-[#EFEAE0] rounded-md border border-[#E4DDD0]">
            <button
              type="button"
              aria-label="展櫃格狀檢視"
              onClick={() => setLayoutMode('grid')}
              className={`p-1.5 rounded transition-colors cursor-pointer ${
                layoutMode === 'grid'
                  ? 'bg-white text-[#1C1917]'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="清單目錄檢視"
              onClick={() => setLayoutMode('list')}
              className={`p-1.5 rounded transition-colors cursor-pointer ${
                layoutMode === 'list'
                  ? 'bg-white text-[#1C1917]'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="py-4 flex items-center justify-between text-xs text-[#78716C]">
        <span>
          顯示 <strong className="font-mono-tabular text-[#1C1917]">{filteredRecords.length}</strong> 件典藏紀錄
        </span>
        {(searchQuery || selectedYear !== 'all' || selectedRankTier !== 'all' || photoFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedYear('all');
              setSelectedRankTier('all');
              setPhotoFilter('all');
            }}
            className="text-[#1E3A8A] hover:underline cursor-pointer"
          >
            清除篩選條件
          </button>
        )}
      </div>

      {/* Empty State */}
      {filteredRecords.length === 0 ? (
        <div className="py-16 px-6 text-center bg-white border border-[#E4DDD0] rounded-sm">
          <Award className="w-10 h-10 text-[#A89F8D] mx-auto mb-3 stroke-[1.5]" />
          <h3 className="font-editorial text-lg font-medium text-[#1C1917]">
            查無符合條件的典藏紀錄
          </h3>
          <p className="text-sm text-[#78716C] mt-1 max-w-md mx-auto">
            請調整搜尋關鍵字或篩選條件，或前往「批次匯入」上傳現有統計試算表與獎盃獎牌照片。
          </p>
        </div>
      ) : layoutMode === 'grid' ? (
        /* Museum Catalog Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRecords.map((record) => {
            const coverPhoto = record.photos[0];
            return (
              <article
                key={record.id}
                className="group bg-white border border-[#E4DDD0] rounded-sm overflow-hidden flex flex-col transition-colors hover:border-[#BDB3A0]"
              >
                {/* 4:3 Museum Display Plinth Image Slot */}
                <div className="relative aspect-[4/3] bg-[#F3EFE6] border-b border-[#E4DDD0] overflow-hidden">
                  {coverPhoto ? (
                    <button
                      type="button"
                      onClick={() => onSelectRecord(record)}
                      className="w-full h-full block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A]"
                    >
                      <img
                        src={coverPhoto.dataUrl}
                        alt={`${record.eventName} ${record.rank} 典藏照片`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                      />
                    </button>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#F7F4EC] to-[#EFEAE0]">
                      <Award className="w-10 h-10 text-[#A89F8D] stroke-[1.25] mb-2.5" />
                      <p className="text-xs text-[#78716C] mb-3">
                        此筆紀錄尚未建置實物影像
                      </p>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E3A8A] bg-white border border-[#D6CEBE] hover:border-[#1E3A8A] rounded cursor-pointer transition-colors">
                        <Camera className="w-3.5 h-3.5" />
                        <span>立即上傳照片</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="sr-only"
                          onChange={(e) => {
                            if (e.target.files && e.target.files.length > 0) {
                              onQuickAttachPhoto(record.id, e.target.files);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>
                    </div>
                  )}
                </div>

                {/* Unboxed Curatorial Card Body */}
                <div
                  onClick={() => onSelectRecord(record)}
                  className="p-5 flex-1 flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    {/* Zero-Pill Metadata Line */}
                    <div className="flex items-center gap-2 text-xs text-[#78716C] font-mono-tabular">
                      <span>{record.accessionCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{record.year} 年度</span>
                      <span aria-hidden="true">·</span>
                      <span>{record.date}</span>
                    </div>

                    <h3 className="mt-2 font-editorial text-lg font-semibold leading-snug text-[#1C1917] group-hover:text-[#1E3A8A] transition-colors line-clamp-2">
                      {record.eventName}
                    </h3>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#F0ECE1] space-y-1.5 text-xs text-[#57534E]">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[#78716C] shrink-0">獲獎名次</span>
                      <span className="font-semibold text-[#8A611C] text-right truncate">
                        {record.rank}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[#78716C] shrink-0">參賽組別</span>
                      <span className="text-[#1C1917] text-right truncate">
                        {record.division}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[#78716C] shrink-0">主辦首長</span>
                      <span className="text-[#44403C] text-right truncate">
                        {record.organizerHead}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Editorial List View */
        <div className="bg-white border border-[#E4DDD0] divide-y divide-[#E4DDD0]">
          {filteredRecords.map((record) => {
            const coverPhoto = record.photos[0];
            return (
              <div
                key={record.id}
                onClick={() => onSelectRecord(record)}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 hover:bg-[#FAF7F0] transition-colors cursor-pointer"
              >
                <div className="w-24 h-18 bg-[#F3EFE6] border border-[#E4DDD0] shrink-0 overflow-hidden flex items-center justify-center">
                  {coverPhoto ? (
                    <img
                      src={coverPhoto.dataUrl}
                      alt={record.eventName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Award className="w-6 h-6 text-[#A89F8D] stroke-[1.25]" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C] font-mono-tabular">
                    <span>{record.accessionCode}</span>
                    <span aria-hidden="true">·</span>
                    <span>{record.year} 年度</span>
                    <span aria-hidden="true">·</span>
                    <span>{record.date}</span>
                    {record.photos.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>附影像 {record.photos.length} 張</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-1 font-editorial text-base sm:text-lg font-semibold text-[#1C1917] truncate">
                    {record.eventName}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#57534E]">
                    <span>組別：{record.division}</span>
                    <span>主辦首長：{record.organizerHead}</span>
                  </div>
                </div>

                <div className="sm:text-right shrink-0">
                  <div className="text-sm font-semibold text-[#8A611C]">{record.rank}</div>
                  <div className="text-xs text-[#78716C] mt-0.5">{record.category || '榮譽事蹟'}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
