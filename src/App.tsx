import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { AnalyticsView } from './components/AnalyticsView';
import { ArtifactDetailModal } from './components/ArtifactDetailModal';
import { GalleryView } from './components/GalleryView';
import { Header } from './components/Header';
import { HeroExhibition } from './components/HeroExhibition';
import { ImportStudio } from './components/ImportStudio';
import { LedgerView } from './components/LedgerView';
import { RecordFormModal } from './components/RecordFormModal';
import { INITIAL_HONOR_RECORDS } from './data/initialCatalog';
import { ArchiveView, HonorPhoto, HonorRecord, UnlinkedPhoto } from './types/archive';
import {
  loadArchiveFromDb,
  processImageFileToDataUrl,
  saveRecordsToDb,
  saveUnlinkedPhotosToDb,
} from './utils/archiveDb';
import { exportCatalogToExcel } from './utils/spreadsheet';

interface ToastState {
  message: string;
  type: 'success' | 'error';
}

interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}

export default function App() {
  const [activeView, setActiveView] = useState<ArchiveView>('gallery');
  const [records, setRecords] = useState<HonorRecord[]>(INITIAL_HONOR_RECORDS);
  const [unlinkedPhotos, setUnlinkedPhotos] = useState<UnlinkedPhoto[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Modals
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<HonorRecord | null>(null);
  const [creatingFromUnlinkedPhoto, setCreatingFromUnlinkedPhoto] = useState<UnlinkedPhoto | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const jsonRestoreInputRef = useRef<HTMLInputElement>(null);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Hydrate from IndexedDB
  useEffect(() => {
    let active = true;
    loadArchiveFromDb().then(({ records: savedRecords, unlinkedPhotos: savedUnlinked, initialized }) => {
      if (!active) return;
      if (initialized && savedRecords) {
        setRecords(savedRecords);
        setUnlinkedPhotos(savedUnlinked);
      } else {
        setRecords(INITIAL_HONOR_RECORDS);
        saveRecordsToDb(INITIAL_HONOR_RECORDS).catch(() => {});
      }
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist changes to IndexedDB
  useEffect(() => {
    if (!hydrated) return;
    saveRecordsToDb(records).catch(() => {});
  }, [records, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveUnlinkedPhotosToDb(unlinkedPhotos).catch(() => {});
  }, [unlinkedPhotos, hydrated]);

  const selectedRecord = records.find((r) => r.id === selectedRecordId) || null;

  const handleImportRecords = (newRecords: HonorRecord[], mode: 'append' | 'replace') => {
    if (mode === 'replace') {
      setRecords(newRecords);
    } else {
      setRecords((prev) => [...newRecords, ...prev]);
    }
    setActiveView('ledger');
  };

  const handleQuickAttachPhoto = async (recordId: string, files: FileList) => {
    const addedPhotos: HonorPhoto[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const dataUrl = await processImageFileToDataUrl(file);
        addedPhotos.push({
          id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          dataUrl,
          filename: file.name,
          addedAt: new Date().toISOString(),
        });
      } catch {
        // skip
      }
    }
    if (addedPhotos.length === 0) {
      notify('未能讀取有效的圖片檔案。', 'error');
      return;
    }
    setRecords((prev) =>
      prev.map((r) =>
        r.id === recordId
          ? { ...r, photos: [...r.photos, ...addedPhotos], updatedAt: new Date().toISOString() }
          : r
      )
    );
    notify(`已為此筆典藏新增 ${addedPhotos.length} 張照片。`, 'success');
  };

  const handleRemovePhotoFromRecord = (recordId: string, photoId: string) => {
    setRecords((prev) =>
      prev.map((r) =>
        r.id === recordId
          ? {
              ...r,
              photos: r.photos.filter((p) => p.id !== photoId),
              updatedAt: new Date().toISOString(),
            }
          : r
      )
    );
    notify('已移除該張照片。', 'success');
  };

  const handleSetPrimaryPhoto = (recordId: string, photoId: string) => {
    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== recordId) return r;
        const target = r.photos.find((p) => p.id === photoId);
        if (!target) return r;
        const rest = r.photos.filter((p) => p.id !== photoId);
        return { ...r, photos: [target, ...rest], updatedAt: new Date().toISOString() };
      })
    );
    notify('已更新封面主圖。', 'success');
  };

  const handleDeleteRecord = (recordId: string) => {
    const target = records.find((r) => r.id === recordId);
    setConfirmDialog({
      title: '確認刪除此筆榮譽典藏紀錄？',
      description: target
        ? `即將刪除「${target.eventName}（${target.accessionCode}）」及其隨附照片，刪除後無法復原。`
        : '即將刪除此筆紀錄。',
      confirmLabel: '確認刪除',
      onConfirm: () => {
        setRecords((prev) => prev.filter((r) => r.id !== recordId));
        if (selectedRecordId === recordId) setSelectedRecordId(null);
        setConfirmDialog(null);
        notify('已刪除該筆典藏紀錄。', 'success');
      },
    });
  };

  const handleSaveRecord = (record: HonorRecord, isNew: boolean) => {
    if (isNew) {
      setRecords((prev) => [record, ...prev]);
      if (creatingFromUnlinkedPhoto) {
        setUnlinkedPhotos((prev) =>
          prev.filter((p) => p.id !== creatingFromUnlinkedPhoto.id)
        );
        setCreatingFromUnlinkedPhoto(null);
      }
      notify(`已新增典藏紀錄「${record.eventName}」。`, 'success');
    } else {
      setRecords((prev) => prev.map((r) => (r.id === record.id ? record : r)));
      notify(`已更新典藏紀錄「${record.eventName}」。`, 'success');
    }
  };

  const handleBindPhotosToRecord = (photoIds: string[], recordId: string) => {
    const toBind = unlinkedPhotos.filter((p) => photoIds.includes(p.id));
    if (toBind.length === 0) return;

    const newHonorPhotos: HonorPhoto[] = toBind.map((p) => ({
      id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dataUrl: p.dataUrl,
      filename: p.filename,
      addedAt: new Date().toISOString(),
    }));

    setRecords((prev) =>
      prev.map((r) =>
        r.id === recordId
          ? {
              ...r,
              photos: [...r.photos, ...newHonorPhotos],
              updatedAt: new Date().toISOString(),
            }
          : r
      )
    );
    setUnlinkedPhotos((prev) => prev.filter((p) => !photoIds.includes(p.id)));
  };

  const handleResetToSample = () => {
    setConfirmDialog({
      title: '確認還原為初始示範展品？',
      description: '這將會清除目前本機瀏覽器內的所有自訂匯入資料與照片，並恢復初始展示館藏。',
      confirmLabel: '確認還原',
      onConfirm: () => {
        setRecords(INITIAL_HONOR_RECORDS);
        setUnlinkedPhotos([]);
        setConfirmDialog(null);
        notify('已還原為初始示範展品清冊。', 'success');
      },
    });
  };

  const handleExportJsonBackup = () => {
    const payload = {
      archiveTitle: '宜蘭縣員山鄉七賢國民小學榮譽事蹟數位典藏館',
      exportedAt: new Date().toISOString(),
      records,
      unlinkedPhotos,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `七賢國小榮譽典藏完整備份_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('已下載含影像之完整典藏 JSON 備份檔。', 'success');
  };

  const handleRestoreJsonBackup = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    try {
      const text = await files[0].text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.records)) {
        throw new Error('備份檔格式不正確。');
      }
      setRecords(parsed.records);
      setUnlinkedPhotos(Array.isArray(parsed.unlinkedPhotos) ? parsed.unlinkedPhotos : []);
      notify(`已從備份檔還原 ${parsed.records.length} 筆典藏紀錄。`, 'success');
    } catch {
      notify('無法還原備份檔，請確認為本館匯出的 JSON 備份檔案。', 'error');
    }
  };

  const navigateAndScrollTop = (view: ArchiveView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      <Header
        activeView={activeView}
        onSelectView={navigateAndScrollTop}
        onQuickImport={() => navigateAndScrollTop('import')}
      />

      <main className="flex-1">
        {activeView === 'gallery' && (
          <>
            <HeroExhibition
              records={records}
              unlinkedCount={unlinkedPhotos.length}
              onExploreGallery={() => {
                const el = document.getElementById('gallery-section');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              onGoToImport={() => navigateAndScrollTop('import')}
            />
            <GalleryView
              records={records}
              onSelectRecord={(rec) => setSelectedRecordId(rec.id)}
              onAddNewRecord={() => {
                setEditingRecord(null);
                setCreatingFromUnlinkedPhoto(null);
                setFormOpen(true);
              }}
              onGoToImport={() => navigateAndScrollTop('import')}
              onQuickAttachPhoto={handleQuickAttachPhoto}
            />
          </>
        )}

        {activeView === 'ledger' && (
          <LedgerView
            records={records}
            onSelectRecord={(rec) => setSelectedRecordId(rec.id)}
            onEditRecord={(rec) => {
              setEditingRecord(rec);
              setCreatingFromUnlinkedPhoto(null);
              setFormOpen(true);
            }}
            onDeleteRecord={handleDeleteRecord}
            onAddNewRecord={() => {
              setEditingRecord(null);
              setCreatingFromUnlinkedPhoto(null);
              setFormOpen(true);
            }}
            onQuickAttachPhoto={handleQuickAttachPhoto}
          />
        )}

        {activeView === 'import' && (
          <ImportStudio
            records={records}
            unlinkedPhotos={unlinkedPhotos}
            onImportRecords={handleImportRecords}
            onAddUnlinkedPhotos={(photos) =>
              setUnlinkedPhotos((prev) => [...photos, ...prev])
            }
            onRemoveUnlinkedPhoto={(id) =>
              setUnlinkedPhotos((prev) => prev.filter((p) => p.id !== id))
            }
            onClearUnlinkedPhotos={() => setUnlinkedPhotos([])}
            onBindPhotosToRecord={handleBindPhotosToRecord}
            onCreateRecordFromPhoto={(photo) => {
              setEditingRecord(null);
              setCreatingFromUnlinkedPhoto(photo);
              setFormOpen(true);
            }}
            onResetToSample={handleResetToSample}
            onNotify={notify}
          />
        )}

        {activeView === 'analytics' && (
          <AnalyticsView
            records={records}
            onSelectRecord={(rec) => setSelectedRecordId(rec.id)}
          />
        )}
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-[#E4DDD0] bg-[#F7F4EC] py-8 mt-12">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-[#57534E]">
          <div>
            <div className="font-editorial text-sm font-semibold text-[#1C1917]">
              宜蘭縣員山鄉七賢國民小學榮譽事蹟數位典藏館
            </div>
            <p className="mt-1 text-[#78716C]">
              資料與照片自動儲存於本機瀏覽器典藏資料庫，建議定期匯出清冊或完整備份保存。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => exportCatalogToExcel(records)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D6CEBE] hover:border-[#1E3A8A] text-[#1C1917] rounded transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>匯出 Excel 清冊</span>
            </button>
            <button
              type="button"
              onClick={handleExportJsonBackup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D6CEBE] hover:border-[#1E3A8A] text-[#1C1917] rounded transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>下載含照片完整備份 (.json)</span>
            </button>
            <button
              type="button"
              onClick={() => jsonRestoreInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D6CEBE] hover:border-[#1E3A8A] text-[#1C1917] rounded transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>還原備份檔</span>
            </button>
            <input
              ref={jsonRestoreInputRef}
              type="file"
              accept=".json"
              className="sr-only"
              onChange={(e) => {
                handleRestoreJsonBackup(e.target.files);
                e.target.value = '';
              }}
            />
          </div>
        </div>
      </footer>

      {/* Artifact Detail Modal */}
      <ArtifactDetailModal
        record={selectedRecord}
        onClose={() => setSelectedRecordId(null)}
        onEdit={(rec) => {
          setSelectedRecordId(null);
          setEditingRecord(rec);
          setCreatingFromUnlinkedPhoto(null);
          setFormOpen(true);
        }}
        onDelete={handleDeleteRecord}
        onAddPhotos={handleQuickAttachPhoto}
        onRemovePhoto={handleRemovePhotoFromRecord}
        onSetPrimaryPhoto={handleSetPrimaryPhoto}
      />

      {/* Record Create / Edit Modal */}
      <RecordFormModal
        isOpen={formOpen}
        editingRecord={editingRecord}
        initialPhoto={
          creatingFromUnlinkedPhoto
            ? {
                dataUrl: creatingFromUnlinkedPhoto.dataUrl,
                filename: creatingFromUnlinkedPhoto.filename,
              }
            : null
        }
        nextSequenceNumber={records.length + 1}
        onClose={() => {
          setFormOpen(false);
          setEditingRecord(null);
          setCreatingFromUnlinkedPhoto(null);
        }}
        onSave={handleSaveRecord}
      />

      {/* Confirmation Modal */}
      {confirmDialog && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#1C1917]/60 flex items-center justify-center p-4"
          onClick={() => setConfirmDialog(null)}
        >
          <div
            className="bg-white border border-[#D6CEBE] max-w-md w-full p-6 rounded-sm shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-editorial text-lg font-semibold text-[#1C1917]">
              {confirmDialog.title}
            </h3>
            <p className="mt-2 text-sm text-[#57534E] leading-relaxed">
              {confirmDialog.description}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 text-sm text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={confirmDialog.onConfirm}
                className="px-4 py-2 text-sm font-medium text-white bg-red-700 hover:bg-red-800 rounded transition-colors cursor-pointer"
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-sm shadow-lg border text-sm max-w-sm ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-[#1C1917] border-[#44403C] text-[#FBF9F5]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
