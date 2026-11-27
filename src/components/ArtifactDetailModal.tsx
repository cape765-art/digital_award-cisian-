import React, { useEffect, useState } from 'react';
import { Award, Camera, Edit3, Star, Trash2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { HonorRecord } from '../types/archive';

interface ArtifactDetailModalProps {
  record: HonorRecord | null;
  onClose: () => void;
  onEdit: (record: HonorRecord) => void;
  onDelete: (recordId: string) => void;
  onAddPhotos: (recordId: string, files: FileList) => void;
  onRemovePhoto: (recordId: string, photoId: string) => void;
  onSetPrimaryPhoto: (recordId: string, photoId: string) => void;
}

export const ArtifactDetailModal: React.FC<ArtifactDetailModalProps> = ({
  record,
  onClose,
  onEdit,
  onDelete,
  onAddPhotos,
  onRemovePhoto,
  onSetPrimaryPhoto,
}) => {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setActivePhotoIndex(0);
    setZoomed(false);
  }, [record?.id]);

  useEffect(() => {
    if (!record) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [record, onClose]);

  if (!record) return null;

  const safeIndex = Math.min(activePhotoIndex, Math.max(0, record.photos.length - 1));
  const currentPhoto = record.photos[safeIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${record.eventName} 典藏詳情`}
      className="fixed inset-0 z-50 bg-[#1C1917]/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-[#FBF9F5] border border-[#D6CEBE] w-full max-w-5xl rounded-sm overflow-hidden shadow-xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="px-6 py-4 bg-white border-b border-[#E4DDD0] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs font-mono-tabular text-[#57534E]">
            <span className="font-semibold text-[#1E3A8A]">{record.accessionCode}</span>
            <span aria-hidden="true">·</span>
            <span>{record.year} 年度典藏文物</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(record)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1C1917] bg-[#F3EFE6] hover:bg-[#EAE3D5] rounded transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>編輯資料</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(record.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>刪除</span>
            </button>
            <button
              type="button"
              aria-label="關閉視窗"
              onClick={onClose}
              className="p-1.5 text-[#57534E] hover:text-[#1C1917] rounded cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Museum Artwork Viewer */}
          <div className="lg:col-span-7 bg-[#EFEAE0] border-b lg:border-b-0 lg:border-r border-[#E4DDD0] p-5 sm:p-6 flex flex-col justify-between">
            <div className="relative aspect-[4/3] bg-[#E5DEC9] border border-[#D6CEBE] overflow-hidden flex items-center justify-center">
              {currentPhoto ? (
                <>
                  <img
                    src={currentPhoto.dataUrl}
                    alt={`${record.eventName} 實物照片`}
                    referrerPolicy="no-referrer"
                    onClick={() => setZoomed((z) => !z)}
                    className={`w-full h-full object-contain transition-transform duration-300 cursor-zoom-in ${
                      zoomed ? 'scale-150 cursor-zoom-out' : 'scale-100'
                    }`}
                  />
                  <button
                    type="button"
                    aria-label={zoomed ? '縮小檢視' : '放大檢視'}
                    onClick={() => setZoomed((z) => !z)}
                    className="absolute bottom-3 right-3 p-2 bg-[#1C1917]/75 text-white rounded hover:bg-[#1C1917] transition-colors cursor-pointer"
                  >
                    {zoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
                  </button>
                </>
              ) : (
                <div className="text-center p-8">
                  <Award className="w-12 h-12 text-[#A89F8D] mx-auto mb-3 stroke-[1.25]" />
                  <p className="text-sm text-[#57534E]">尚未上傳獎盃或獎牌實物影像</p>
                </div>
              )}
            </div>

            {/* Photo Caption & Thumbnail Strip */}
            <div className="mt-4 space-y-3">
              {currentPhoto && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
                  <span className="font-mono-tabular truncate max-w-xs">
                    {currentPhoto.filename}
                  </span>
                  <div className="flex items-center gap-3">
                    {safeIndex !== 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onSetPrimaryPhoto(record.id, currentPhoto.id);
                          setActivePhotoIndex(0);
                        }}
                        className="inline-flex items-center gap-1 text-[#1E3A8A] hover:underline cursor-pointer"
                      >
                        <Star className="w-3 h-3" />
                        <span>設為封面主圖</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemovePhoto(record.id, currentPhoto.id)}
                      className="text-red-700 hover:underline cursor-pointer"
                    >
                      移除此照片
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {record.photos.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setActivePhotoIndex(idx);
                      setZoomed(false);
                    }}
                    className={`w-16 h-12 shrink-0 border overflow-hidden rounded-xs cursor-pointer ${
                      idx === safeIndex
                        ? 'border-[#1E3A8A] ring-2 ring-[#1E3A8A]/25'
                        : 'border-[#D6CEBE] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={p.dataUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}

                <label className="h-12 px-3 shrink-0 border border-dashed border-[#A89F8D] bg-white/80 hover:bg-white rounded-xs flex items-center gap-1.5 text-xs text-[#1E3A8A] cursor-pointer transition-colors">
                  <Camera className="w-3.5 h-3.5" />
                  <span>新增照片</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        onAddPhotos(record.id, e.target.files);
                        e.target.value = '';
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Right: Accession Metadata Grid */}
          <div className="lg:col-span-5 p-6 sm:p-8 bg-white flex flex-col justify-between">
            <div>
              <div className="text-xs tracking-[0.16em] text-[#78716C] uppercase">
                {record.category || '榮譽事蹟典藏'}
              </div>
              <h2 className="mt-2 font-editorial text-2xl font-semibold text-[#1C1917] leading-snug">
                {record.eventName}
              </h2>

              <dl className="mt-6 divide-y divide-[#EFEAE0] border-t border-b border-[#E4DDD0] text-sm">
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#78716C] shrink-0">典藏編號</dt>
                  <dd className="font-mono-tabular font-medium text-[#1C1917] text-right">
                    {record.accessionCode}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#78716C] shrink-0">年度</dt>
                  <dd className="font-mono-tabular text-[#1C1917] text-right">
                    {record.year} 年度
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#78716C] shrink-0">日期</dt>
                  <dd className="font-mono-tabular text-[#1C1917] text-right">
                    {record.date}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#78716C] shrink-0">主辦首長</dt>
                  <dd className="text-[#1C1917] text-right">{record.organizerHead}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#78716C] shrink-0">組別</dt>
                  <dd className="text-[#1C1917] text-right">{record.division}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#78716C] shrink-0">名次</dt>
                  <dd className="font-semibold text-[#8A611C] text-right">{record.rank}</dd>
                </div>
              </dl>

              <div className="mt-6">
                <div className="text-xs font-medium text-[#78716C] mb-1.5">
                  典藏紀要與說明
                </div>
                <p className="text-sm leading-relaxed text-[#44403C]">
                  {record.notes || '尚未登錄額外獲獎師生或指導紀要，可點擊右上方「編輯資料」補充。'}
                </p>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-[#EFEAE0] text-[11px] text-[#78716C] font-mono-tabular">
              宜蘭縣員山鄉七賢國民小學榮譽事蹟數位典藏館
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
