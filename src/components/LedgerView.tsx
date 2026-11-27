import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Camera, Download, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { HonorRecord } from '../types/archive';
import { exportCatalogToExcel } from '../utils/spreadsheet';

interface LedgerViewProps {
  records: HonorRecord[];
  onSelectRecord: (record: HonorRecord) => void;
  onEditRecord: (record: HonorRecord) => void;
  onDeleteRecord: (recordId: string) => void;
  onAddNewRecord: () => void;
  onQuickAttachPhoto: (recordId: string, files: FileList) => void;
}

type SortKey = 'accessionCode' | 'year' | 'date' | 'eventName' | 'organizerHead' | 'division' | 'rank';

export const LedgerView: React.FC<LedgerViewProps> = ({
  records,
  onSelectRecord,
  onEditRecord,
  onDeleteRecord,
  onAddNewRecord,
  onQuickAttachPhoto,
}) => {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('year');
  const [sortAsc, setSortAsc] = useState(false);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === 'eventName' || key === 'accessionCode');
    }
  };

  const sortedRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = records.filter((r) => {
      if (!q) return true;
      return (
        r.accessionCode.toLowerCase().includes(q) ||
        r.year.toLowerCase().includes(q) ||
        r.date.toLowerCase().includes(q) ||
        r.eventName.toLowerCase().includes(q) ||
        r.organizerHead.toLowerCase().includes(q) ||
        r.division.toLowerCase().includes(q) ||
        r.rank.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'year') {
        const na = parseInt(a.year, 10) || 0;
        const nb = parseInt(b.year, 10) || 0;
        cmp = na - nb || a.date.localeCompare(b.date);
      } else {
        cmp = (a[sortKey] || '').localeCompare(b[sortKey] || '', 'zh-Hant');
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [records, search, sortKey, sortAsc]);

  return (
    <section className="max-w-[1320px] mx-auto px-4 sm:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4DDD0]">
        <div>
          <p className="text-xs tracking-[0.18em] text-[#78716C] uppercase">
            ARCHIVAL HONORS LEDGER
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
            歷年獎盃獎牌統計名錄
          </h2>
          <p className="text-sm text-[#57534E] mt-1">
            完整收錄試算表六大核心欄位（年度、日期、賽事全銜、主辦首長、組別、名次）與影像典藏對照表。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onAddNewRecord}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#1C1917] bg-white border border-[#D6CEBE] hover:bg-[#F3EFE6] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>新增紀錄</span>
          </button>
          <button
            type="button"
            onClick={() => exportCatalogToExcel(records)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172D6B] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>匯出完整清冊 (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Ledger Search Bar */}
      <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="篩選名錄（賽事、首長、組別、名次、年度）..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1E3A8A]"
          />
        </div>
        <div className="text-xs text-[#78716C] font-mono-tabular">
          共 {sortedRecords.length} 筆紀錄
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-[#E4DDD0] rounded-sm overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[960px]">
          <thead>
            <tr className="bg-[#F7F4EC] border-b border-[#E4DDD0] text-xs font-medium text-[#57534E]">
              {[
                { key: 'accessionCode' as SortKey, label: '典藏編號', width: 'w-28' },
                { key: 'year' as SortKey, label: '年度', width: 'w-20' },
                { key: 'date' as SortKey, label: '日期', width: 'w-28' },
                { key: 'eventName' as SortKey, label: '賽事全銜', width: 'min-w-[240px]' },
                { key: 'organizerHead' as SortKey, label: '主辦首長', width: 'w-44' },
                { key: 'division' as SortKey, label: '組別', width: 'w-40' },
                { key: 'rank' as SortKey, label: '名次', width: 'w-28' },
              ].map((col) => (
                <th key={col.key} className={`py-3 px-3.5 ${col.width}`}>
                  <button
                    type="button"
                    onClick={() => handleSort(col.key)}
                    className="inline-flex items-center gap-1 hover:text-[#1C1917] cursor-pointer whitespace-nowrap"
                  >
                    <span>{col.label}</span>
                    <ArrowUpDown className="w-3 h-3 text-[#A8A29E]" />
                  </button>
                </th>
              ))}
              <th className="py-3 px-3.5 w-28">典藏影像</th>
              <th className="py-3 px-3.5 w-28 text-right">管理操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEAE0] text-sm">
            {sortedRecords.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-sm text-[#78716C]">
                  查無符合篩選條件的統計名錄資料。
                </td>
              </tr>
            ) : (
              sortedRecords.map((record) => (
                <tr
                  key={record.id}
                  className="hover:bg-[#FAF7F0] transition-colors"
                >
                  <td className="py-3 px-3.5 font-mono-tabular text-xs text-[#57534E] whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onSelectRecord(record)}
                      className="hover:text-[#1E3A8A] hover:underline cursor-pointer"
                    >
                      {record.accessionCode}
                    </button>
                  </td>
                  <td className="py-3 px-3.5 font-mono-tabular text-[#1C1917] whitespace-nowrap">
                    {record.year}
                  </td>
                  <td className="py-3 px-3.5 font-mono-tabular text-xs text-[#57534E] whitespace-nowrap">
                    {record.date}
                  </td>
                  <td className="py-3 px-3.5">
                    <button
                      type="button"
                      onClick={() => onSelectRecord(record)}
                      className="text-left font-medium text-[#1C1917] hover:text-[#1E3A8A] transition-colors cursor-pointer"
                    >
                      {record.eventName}
                    </button>
                  </td>
                  <td className="py-3 px-3.5 text-[#44403C]">
                    {record.organizerHead}
                  </td>
                  <td className="py-3 px-3.5 text-[#44403C]">
                    {record.division}
                  </td>
                  <td className="py-3 px-3.5 font-semibold text-[#8A611C] whitespace-nowrap">
                    {record.rank}
                  </td>
                  <td className="py-3 px-3.5">
                    {record.photos.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => onSelectRecord(record)}
                        className="inline-flex items-center gap-2 text-xs text-[#1E3A8A] hover:underline cursor-pointer"
                      >
                        <img
                          src={record.photos[0].dataUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 object-cover border border-[#D6CEBE] rounded-xs"
                        />
                        <span className="font-mono-tabular">{record.photos.length}張</span>
                      </button>
                    ) : (
                      <label className="inline-flex items-center gap-1 text-xs text-[#78716C] hover:text-[#1E3A8A] cursor-pointer">
                        <Camera className="w-3.5 h-3.5" />
                        <span>補傳</span>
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
                    )}
                  </td>
                  <td className="py-3 px-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        title="編輯紀錄"
                        onClick={() => onEditRecord(record)}
                        className="p-1.5 text-[#57534E] hover:text-[#1E3A8A] hover:bg-[#EFEAE0] rounded transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        title="刪除紀錄"
                        onClick={() => onDeleteRecord(record.id)}
                        className="p-1.5 text-[#57534E] hover:text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
