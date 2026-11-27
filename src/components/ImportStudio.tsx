import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  FileSpreadsheet,
  FolderOpen,
  ImagePlus,
  Link2,
  PlusCircle,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ColumnMapping,
  HonorRecord,
  ParsedSpreadsheetResult,
  SpreadsheetFieldKey,
  UnlinkedPhoto,
} from '../types/archive';
import { processImageFileToDataUrl } from '../utils/archiveDb';
import { computePhotoMatchSuggestions } from '../utils/photoMatcher';
import {
  buildRecordsFromParsedRows,
  downloadSpreadsheetTemplate,
  parseSpreadsheetFile,
  SPREADSHEET_FIELDS,
} from '../utils/spreadsheet';

interface ImportStudioProps {
  records: HonorRecord[];
  unlinkedPhotos: UnlinkedPhoto[];
  onImportRecords: (newRecords: HonorRecord[], mode: 'append' | 'replace') => void;
  onAddUnlinkedPhotos: (photos: UnlinkedPhoto[]) => void;
  onRemoveUnlinkedPhoto: (photoId: string) => void;
  onClearUnlinkedPhotos: () => void;
  onBindPhotosToRecord: (photoIds: string[], recordId: string) => void;
  onCreateRecordFromPhoto: (photo: UnlinkedPhoto) => void;
  onResetToSample: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const ImportStudio: React.FC<ImportStudioProps> = ({
  records,
  unlinkedPhotos,
  onImportRecords,
  onAddUnlinkedPhotos,
  onRemoveUnlinkedPhoto,
  onClearUnlinkedPhotos,
  onBindPhotosToRecord,
  onCreateRecordFromPhoto,
  onResetToSample,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<'spreadsheet' | 'photos'>('spreadsheet');

  // Spreadsheet state
  const [parsedSheet, setParsedSheet] = useState<ParsedSpreadsheetResult | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({
    year: '',
    date: '',
    eventName: '',
    organizerHead: '',
    division: '',
    rank: '',
  });
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [sheetBusy, setSheetBusy] = useState(false);
  const sheetInputRef = useRef<HTMLInputElement>(null);

  // Photo batch state
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoProgress, setPhotoProgress] = useState<{ done: number; total: number } | null>(null);
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[]>([]);
  const [recordSearch, setRecordSearch] = useState('');
  const [onlyUnphotographedRecords, setOnlyUnphotographedRecords] = useState(false);
  const photoFilesInputRef = useRef<HTMLInputElement>(null);
  const photoFolderInputRef = useRef<HTMLInputElement>(null);

  const handleSpreadsheetFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setSheetBusy(true);
    try {
      const result = await parseSpreadsheetFile(file);
      setParsedSheet(result);
      setMapping(result.suggestedMapping);
      onNotify(`已成功解析試算表「${file.name}」，共讀取 ${result.rows.length} 筆資料列。`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '試算表解析失敗，請檢查檔案格式。', 'error');
    } finally {
      setSheetBusy(false);
    }
  };

  const handleConfirmSpreadsheetImport = () => {
    if (!parsedSheet) return;
    if (!mapping.eventName && !mapping.rank) {
      onNotify('請至少指定「賽事全銜」或「名次」對應欄位。', 'error');
      return;
    }
    const startingIdx = importMode === 'replace' ? 0 : records.length;
    const generated = buildRecordsFromParsedRows(parsedSheet.rows, mapping, startingIdx);
    if (generated.length === 0) {
      onNotify('對應結果未產生有效資料列，請重新確認欄位對應。', 'error');
      return;
    }
    onImportRecords(generated, importMode);
    setParsedSheet(null);
    onNotify(
      `已${importMode === 'replace' ? '更新並匯入' : '新增併入'} ${generated.length} 筆獎盃獎牌紀錄！`,
      'success'
    );
  };

  const handlePhotoFilesUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      onNotify('未偵測到圖片檔案（支援 JPG、PNG、WEBP 等格式）。', 'error');
      return;
    }

    setPhotoBusy(true);
    setPhotoProgress({ done: 0, total: imageFiles.length });
    const processed: UnlinkedPhoto[] = [];

    for (let i = 0; i < imageFiles.length; i++) {
      const file = imageFiles[i];
      try {
        const dataUrl = await processImageFileToDataUrl(file);
        processed.push({
          id: `up-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          dataUrl,
          filename: file.name,
          uploadedAt: new Date().toISOString(),
        });
      } catch {
        // skip unreadable file
      }
      setPhotoProgress({ done: i + 1, total: imageFiles.length });
    }

    if (processed.length > 0) {
      onAddUnlinkedPhotos(processed);
      onNotify(`已成功匯入 ${processed.length} 張獎盃獎牌照片至待配對匣。`, 'success');
    } else {
      onNotify('照片讀取失敗，請確認檔案未損毀。', 'error');
    }

    setPhotoBusy(false);
    setPhotoProgress(null);
  };

  const matchSuggestions = useMemo(
    () => computePhotoMatchSuggestions(unlinkedPhotos, records),
    [unlinkedPhotos, records]
  );

  const filteredTargetRecords = useMemo(() => {
    const q = recordSearch.trim().toLowerCase();
    return records.filter((r) => {
      if (onlyUnphotographedRecords && r.photos.length > 0) return false;
      if (!q) return true;
      return (
        r.accessionCode.toLowerCase().includes(q) ||
        r.year.toLowerCase().includes(q) ||
        r.eventName.toLowerCase().includes(q) ||
        r.division.toLowerCase().includes(q) ||
        r.rank.toLowerCase().includes(q) ||
        r.organizerHead.toLowerCase().includes(q)
      );
    });
  }, [records, recordSearch, onlyUnphotographedRecords]);

  const toggleSelectPhoto = (id: string) => {
    setSelectedPhotoIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApplyAllSuggestions = () => {
    if (matchSuggestions.size === 0) return;
    const groupedByRecord = new Map<string, string[]>();
    matchSuggestions.forEach((suggestion) => {
      const existing = groupedByRecord.get(suggestion.recordId) || [];
      existing.push(suggestion.photoId);
      groupedByRecord.set(suggestion.recordId, existing);
    });
    let totalBound = 0;
    groupedByRecord.forEach((photoIds, recordId) => {
      onBindPhotosToRecord(photoIds, recordId);
      totalBound += photoIds.length;
    });
    setSelectedPhotoIds([]);
    onNotify(`已自動完成 ${totalBound} 張照片與對應榮譽紀錄的配對綁定！`, 'success');
  };

  return (
    <section className="max-w-[1320px] mx-auto px-4 sm:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4DDD0]">
        <div>
          <p className="text-xs tracking-[0.18em] text-[#78716C] uppercase">
            CURATORIAL INGESTION WORKBENCH
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
            試算表與影像批次匯入中心
          </h2>
          <p className="text-sm text-[#57534E] mt-1">
            將已整理的獎盃獎牌統計試算表（Excel / CSV）與實物照片大量匯入，並透過智慧配對建立完整數位典藏。
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onResetToSample}
            className="px-3.5 py-2 text-xs font-medium text-[#57534E] bg-white border border-[#D6CEBE] hover:text-[#1C1917] hover:bg-[#F3EFE6] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            還原示範展品
          </button>
        </div>
      </div>

      {/* Mode Switch Tabs */}
      <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-[#E4DDD0] pb-4">
        <button
          type="button"
          onClick={() => setActiveTab('spreadsheet')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'spreadsheet'
              ? 'bg-[#1E3A8A] text-white'
              : 'bg-[#F3EFE6] text-[#44403C] hover:bg-[#EAE3D5]'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>步驟一：匯入統計試算表（Excel / CSV）</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('photos')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'photos'
              ? 'bg-[#1E3A8A] text-white'
              : 'bg-[#F3EFE6] text-[#44403C] hover:bg-[#EAE3D5]'
          }`}
        >
          <ImagePlus className="w-4 h-4" />
          <span>
            步驟二：匯入獎盃獎牌照片與配對
            {unlinkedPhotos.length > 0 ? `（待配對 ${unlinkedPhotos.length} 張）` : ''}
          </span>
        </button>
      </div>

      {/* TAB 1: SPREADSHEET IMPORT */}
      {activeTab === 'spreadsheet' && (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Dropzone */}
            <div className="lg:col-span-7 bg-white border border-[#E4DDD0] p-6 sm:p-8 rounded-sm">
              <div className="flex items-start justify-between gap-4 mb-5">
                <div>
                  <h3 className="font-editorial text-xl font-semibold text-[#1C1917]">
                    上傳獎盃獎牌統計試算表
                  </h3>
                  <p className="text-xs text-[#78716C] mt-1">
                    支援 Microsoft Excel (.xlsx, .xls) 與逗號分隔檔案 (.csv)，系統將自動辨識六大標準欄位。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={downloadSpreadsheetTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E3A8A] bg-[#1E3A8A]/8 hover:bg-[#1E3A8A]/14 rounded border border-[#1E3A8A]/20 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>下載標準範本 (.xlsx)</span>
                </button>
              </div>

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleSpreadsheetFiles(e.dataTransfer.files);
                }}
                onClick={() => sheetInputRef.current?.click()}
                className="border border-dashed border-[#BDB3A0] bg-[#FAF7F0] hover:bg-[#F3EFE6] transition-colors rounded-sm p-10 text-center cursor-pointer"
              >
                <FileSpreadsheet className="w-10 h-10 text-[#8A611C] mx-auto mb-3 stroke-[1.5]" />
                <p className="text-sm font-medium text-[#1C1917]">
                  {sheetBusy ? '正在解析試算表內容...' : '拖曳試算表檔案至此，或點擊選擇檔案'}
                </p>
                <p className="text-xs text-[#78716C] mt-1.5">
                  建議欄位：年度、日期、賽事全銜、主辦首長、組別、名次
                </p>
                <input
                  ref={sheetInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="sr-only"
                  onChange={(e) => {
                    handleSpreadsheetFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>

            {/* Instructions Sidebar */}
            <div className="lg:col-span-5 bg-[#F7F4EC] border border-[#E4DDD0] p-6 rounded-sm space-y-4">
              <h4 className="font-editorial text-base font-semibold text-[#1C1917]">
                試算表欄位對應說明
              </h4>
              <p className="text-xs leading-relaxed text-[#57534E]">
                若您現有的試算表標題名稱略有不同（例如「比賽名稱」或「年份」），上傳後可於下方欄位對應表手動調整，無須先行修改原始 Excel 檔案。
              </p>
              <dl className="divide-y divide-[#E4DDD0] text-xs border-t border-[#E4DDD0]">
                {SPREADSHEET_FIELDS.map((f) => (
                  <div key={f.key} className="py-2.5 flex items-baseline justify-between gap-4">
                    <dt className="font-medium text-[#1C1917] shrink-0">{f.label}</dt>
                    <dd className="text-[#78716C] text-right">
                      {f.key === 'year' && '例：113、112（民國年或西元年）'}
                      {f.key === 'date' && '例：113/05/18 或 Excel 日期格式'}
                      {f.key === 'eventName' && '賽事完整名稱'}
                      {f.key === 'organizerHead' && '頒獎或主辦機關首長職稱姓名'}
                      {f.key === 'division' && '國小男童組、團體合唱組等'}
                      {f.key === 'rank' && '冠軍、第一名、特優、優等、季軍等'}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* Column Mapping & Preview */}
          {parsedSheet && (
            <div className="bg-white border border-[#E4DDD0] p-6 sm:p-8 rounded-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E4DDD0]">
                <div>
                  <h3 className="font-editorial text-lg font-semibold text-[#1C1917]">
                    確認欄位對應與資料預覽 — {parsedSheet.fileName}
                  </h3>
                  <p className="text-xs text-[#78716C] mt-0.5">
                    工作表「{parsedSheet.sheetName}」共 {parsedSheet.rows.length} 筆待匯入紀錄
                  </p>
                </div>

                <div className="inline-flex items-center p-1 bg-[#EFEAE0] rounded-md border border-[#E4DDD0]">
                  <button
                    type="button"
                    onClick={() => setImportMode('append')}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      importMode === 'append'
                        ? 'bg-white text-[#1C1917]'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    新增併入現有館藏
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      importMode === 'replace'
                        ? 'bg-white text-[#1C1917]'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    清空並覆蓋現有館藏
                  </button>
                </div>
              </div>

              {/* 6-Field Column Mapping Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {SPREADSHEET_FIELDS.map((field) => (
                  <div key={field.key} className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#44403C]">
                      {field.label}
                      {field.required && <span className="text-[#8A611C] ml-1">*</span>}
                    </label>
                    <select
                      value={mapping[field.key]}
                      onChange={(e) =>
                        setMapping((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
                    >
                      <option value="">（略過此欄位）</option>
                      {parsedSheet.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              {/* Live Preview Table */}
              <div>
                <div className="text-xs font-medium text-[#57534E] mb-2">
                  前 5 筆資料預覽：
                </div>
                <div className="overflow-x-auto border border-[#E4DDD0]">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F7F4EC] border-b border-[#E4DDD0] text-[#57534E]">
                        <th className="py-2.5 px-3">年度</th>
                        <th className="py-2.5 px-3">日期</th>
                        <th className="py-2.5 px-3">賽事全銜</th>
                        <th className="py-2.5 px-3">主辦首長</th>
                        <th className="py-2.5 px-3">組別</th>
                        <th className="py-2.5 px-3">名次</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEAE0]">
                      {parsedSheet.rows.slice(0, 5).map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 px-3 font-mono-tabular">
                            {mapping.year ? row[mapping.year] || '—' : '—'}
                          </td>
                          <td className="py-2.5 px-3 font-mono-tabular">
                            {mapping.date ? row[mapping.date] || '—' : '—'}
                          </td>
                          <td className="py-2.5 px-3 font-medium text-[#1C1917]">
                            {mapping.eventName ? row[mapping.eventName] || '—' : '—'}
                          </td>
                          <td className="py-2.5 px-3">
                            {mapping.organizerHead ? row[mapping.organizerHead] || '—' : '—'}
                          </td>
                          <td className="py-2.5 px-3">
                            {mapping.division ? row[mapping.division] || '—' : '—'}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-[#8A611C]">
                            {mapping.rank ? row[mapping.rank] || '—' : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setParsedSheet(null)}
                  className="px-4 py-2 text-sm text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                >
                  取消匯入
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSpreadsheetImport}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172D6B] rounded-md transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>確認匯入 {parsedSheet.rows.length} 筆紀錄</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PHOTO BATCH IMPORT & LINKING */}
      {activeTab === 'photos' && (
        <div className="mt-8 space-y-8">
          {/* Upload Area */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handlePhotoFilesUpload(e.dataTransfer.files);
            }}
            className="bg-white border border-dashed border-[#BDB3A0] p-8 rounded-sm text-center"
          >
            <Upload className="w-9 h-9 text-[#1E3A8A] mx-auto mb-3 stroke-[1.5]" />
            <h3 className="font-editorial text-lg font-semibold text-[#1C1917]">
              大量匯入現有獎盃、獎牌數位照片
            </h3>
            <p className="text-xs text-[#78716C] mt-1 max-w-lg mx-auto">
              可一次拖曳多張照片或直接選取整個「獎盃照片資料夾」。若檔名包含年度、賽事關鍵字或典藏編號（如 <span className="font-mono-tabular">113_縣長盃_籃球.jpg</span>），系統將自動建議對應紀錄。
            </p>

            {photoProgress && (
              <div className="mt-4 max-w-xs mx-auto">
                <div className="text-xs text-[#1E3A8A] font-mono-tabular mb-1">
                  正在處理影像：{photoProgress.done} / {photoProgress.total}
                </div>
                <div className="w-full h-1.5 bg-[#EFEAE0] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1E3A8A] transition-all"
                    style={{
                      width: `${Math.round((photoProgress.done / photoProgress.total) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={photoBusy}
                onClick={() => photoFilesInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172D6B] rounded-md transition-colors cursor-pointer disabled:opacity-60"
              >
                <ImagePlus className="w-4 h-4" />
                <span>選擇多張照片檔案</span>
              </button>

              <button
                type="button"
                disabled={photoBusy}
                onClick={() => photoFolderInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1C1917] bg-[#F3EFE6] hover:bg-[#EAE3D5] border border-[#D6CEBE] rounded-md transition-colors cursor-pointer disabled:opacity-60"
              >
                <FolderOpen className="w-4 h-4 text-[#8A611C]" />
                <span>匯入整個照片資料夾</span>
              </button>
            </div>

            <input
              ref={photoFilesInputRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => {
                handlePhotoFilesUpload(e.target.files);
                e.target.value = '';
              }}
            />
            <input
              ref={photoFolderInputRef}
              type="file"
              accept="image/*"
              multiple
              webkitdirectory=""
              className="sr-only"
              onChange={(e) => {
                handlePhotoFilesUpload(e.target.files);
                e.target.value = '';
              }}
            />
          </div>

          {/* Photo Pairing Workbench */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Unlinked Photos Tray */}
            <div className="lg:col-span-6 bg-white border border-[#E4DDD0] rounded-sm p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E4DDD0]">
                <div>
                  <h4 className="font-editorial text-base font-semibold text-[#1C1917]">
                    待配對照片匣 ({unlinkedPhotos.length})
                  </h4>
                  <p className="text-xs text-[#78716C]">
                    點選一張或多張照片後，於右側點選目標榮譽紀錄完成綁定
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {matchSuggestions.size > 0 && (
                    <button
                      type="button"
                      onClick={handleApplyAllSuggestions}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#8A611C] hover:bg-[#704E15] rounded cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>一鍵套用 {matchSuggestions.size} 組智慧配對</span>
                    </button>
                  )}
                  {unlinkedPhotos.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearUnlinkedPhotos}
                      className="px-2.5 py-1.5 text-xs text-[#78716C] hover:text-red-700 cursor-pointer"
                    >
                      清空
                    </button>
                  )}
                </div>
              </div>

              {unlinkedPhotos.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#78716C]">
                  目前待配對照片匣為空，請由上方匯入獎盃獎牌照片。
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[540px] overflow-y-auto pr-1">
                  {unlinkedPhotos.map((photo) => {
                    const isSelected = selectedPhotoIds.includes(photo.id);
                    const suggestion = matchSuggestions.get(photo.id);
                    const suggestedRec = suggestion
                      ? records.find((r) => r.id === suggestion.recordId)
                      : undefined;

                    return (
                      <div
                        key={photo.id}
                        className={`border rounded-sm overflow-hidden flex flex-col transition-colors ${
                          isSelected
                            ? 'border-[#1E3A8A] ring-2 ring-[#1E3A8A]/20 bg-[#1E3A8A]/5'
                            : 'border-[#E4DDD0] bg-[#FAF7F0]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleSelectPhoto(photo.id)}
                          className="relative aspect-[4/3] w-full bg-[#EFEAE0] overflow-hidden cursor-pointer"
                        >
                          <img
                            src={photo.dataUrl}
                            alt={photo.filename}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {isSelected && (
                            <span className="absolute top-2 right-2 w-6 h-6 bg-[#1E3A8A] text-white rounded-full flex items-center justify-center">
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </button>

                        <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                          <div className="text-[11px] font-mono-tabular text-[#44403C] truncate" title={photo.filename}>
                            {photo.filename}
                          </div>

                          {suggestedRec && suggestion && (
                            <button
                              type="button"
                              onClick={() => {
                                onBindPhotosToRecord([photo.id], suggestedRec.id);
                                setSelectedPhotoIds((prev) => prev.filter((id) => id !== photo.id));
                                onNotify(`已將「${photo.filename}」配對至「${suggestedRec.eventName}」`, 'success');
                              }}
                              className="text-left p-1.5 bg-white border border-[#8A611C]/35 hover:border-[#8A611C] rounded text-[11px] text-[#1C1917] cursor-pointer"
                            >
                              <div className="font-medium text-[#8A611C] truncate">
                                建議：{suggestedRec.accessionCode}
                              </div>
                              <div className="text-[#57534E] truncate">{suggestedRec.eventName}</div>
                            </button>
                          )}

                          <div className="flex items-center justify-between pt-1 border-t border-[#E4DDD0]">
                            <button
                              type="button"
                              onClick={() => onCreateRecordFromPhoto(photo)}
                              className="inline-flex items-center gap-1 text-[11px] text-[#1E3A8A] hover:underline cursor-pointer"
                            >
                              <PlusCircle className="w-3 h-3" />
                              <span>建立新紀錄</span>
                            </button>
                            <button
                              type="button"
                              aria-label="移除待配對照片"
                              onClick={() => onRemoveUnlinkedPhoto(photo.id)}
                              className="text-[#78716C] hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Target Honor Records */}
            <div className="lg:col-span-6 bg-white border border-[#E4DDD0] rounded-sm p-5">
              <div className="pb-4 border-b border-[#E4DDD0] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-editorial text-base font-semibold text-[#1C1917]">
                    典藏紀錄索引（點選即可綁定已選照片）
                  </h4>
                  {selectedPhotoIds.length > 0 && (
                    <span className="text-xs font-medium text-[#1E3A8A] font-mono-tabular">
                      已選取 {selectedPhotoIds.length} 張照片
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={recordSearch}
                      onChange={(e) => setRecordSearch(e.target.value)}
                      placeholder="搜尋賽事名稱、年度、組別..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAF7F0] border border-[#D6CEBE] rounded text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#57534E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyUnphotographedRecords}
                      onChange={(e) => setOnlyUnphotographedRecords(e.target.checked)}
                      className="accent-[#1E3A8A]"
                    />
                    <span>僅顯示缺照片紀錄</span>
                  </label>
                </div>
              </div>

              <div className="mt-4 divide-y divide-[#EFEAE0] max-h-[520px] overflow-y-auto pr-1">
                {filteredTargetRecords.map((record) => (
                  <div
                    key={record.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-[#78716C]">
                        <span>{record.accessionCode}</span>
                        <span>·</span>
                        <span>{record.year} 年度</span>
                        <span>·</span>
                        <span>{record.photos.length > 0 ? `已有 ${record.photos.length} 張照片` : '尚無照片'}</span>
                      </div>
                      <div className="text-sm font-medium text-[#1C1917] truncate mt-0.5">
                        {record.eventName}
                      </div>
                      <div className="text-xs text-[#57534E] truncate">
                        {record.division} · <span className="text-[#8A611C] font-medium">{record.rank}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={selectedPhotoIds.length === 0}
                      onClick={() => {
                        onBindPhotosToRecord(selectedPhotoIds, record.id);
                        onNotify(
                          `已將 ${selectedPhotoIds.length} 張照片綁定至「${record.eventName}」`,
                          'success'
                        );
                        setSelectedPhotoIds([]);
                      }}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                        selectedPhotoIds.length > 0
                          ? 'bg-[#1E3A8A] text-white hover:bg-[#172D6B] cursor-pointer'
                          : 'bg-[#F3EFE6] text-[#A8A29E] cursor-not-allowed'
                      }`}
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>綁定照片</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
