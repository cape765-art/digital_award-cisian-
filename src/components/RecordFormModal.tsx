import React, { useEffect, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { HonorPhoto, HonorRecord } from '../types/archive';
import { processImageFileToDataUrl } from '../utils/archiveDb';
import { generateAccessionCode, inferCategoryFromEvent } from '../utils/spreadsheet';

interface RecordFormModalProps {
  isOpen: boolean;
  editingRecord: HonorRecord | null;
  initialPhoto?: { dataUrl: string; filename: string } | null;
  nextSequenceNumber: number;
  onClose: () => void;
  onSave: (record: HonorRecord, isNew: boolean) => void;
}

export const RecordFormModal: React.FC<RecordFormModalProps> = ({
  isOpen,
  editingRecord,
  initialPhoto,
  nextSequenceNumber,
  onClose,
  onSave,
}) => {
  const [year, setYear] = useState('113');
  const [date, setDate] = useState('');
  const [eventName, setEventName] = useState('');
  const [organizerHead, setOrganizerHead] = useState('');
  const [division, setDivision] = useState('');
  const [rank, setRank] = useState('');
  const [category, setCategory] = useState('體育競賽');
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<HonorPhoto[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    if (editingRecord) {
      setYear(editingRecord.year);
      setDate(editingRecord.date);
      setEventName(editingRecord.eventName);
      setOrganizerHead(editingRecord.organizerHead);
      setDivision(editingRecord.division);
      setRank(editingRecord.rank);
      setCategory(editingRecord.category || inferCategoryFromEvent(editingRecord.eventName, editingRecord.division));
      setNotes(editingRecord.notes || '');
      setPhotos(editingRecord.photos);
    } else {
      setYear('113');
      setDate('');
      setEventName('');
      setOrganizerHead('');
      setDivision('');
      setRank('');
      setCategory('體育競賽');
      setNotes('');
      setPhotos(
        initialPhoto
          ? [
              {
                id: `ph-${Date.now()}`,
                dataUrl: initialPhoto.dataUrl,
                filename: initialPhoto.filename,
                addedAt: new Date().toISOString(),
              },
            ]
          : []
      );
    }
  }, [isOpen, editingRecord, initialPhoto]);

  if (!isOpen) return null;

  const handlePhotoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: HonorPhoto[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const dataUrl = await processImageFileToDataUrl(file);
      added.push({
        id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        dataUrl,
        filename: file.name,
        addedAt: new Date().toISOString(),
      });
    }
    setPhotos((prev) => [...prev, ...added]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventName.trim() || !rank.trim()) return;
    const now = new Date().toISOString();
    const cleanYear = year.trim() || '113';

    const record: HonorRecord = {
      id: editingRecord ? editingRecord.id : `rec-${Date.now()}`,
      accessionCode: editingRecord
        ? editingRecord.accessionCode
        : generateAccessionCode(cleanYear, nextSequenceNumber),
      year: cleanYear,
      date: date.trim() || `${cleanYear}/--/--`,
      eventName: eventName.trim(),
      organizerHead: organizerHead.trim() || '未登載',
      division: division.trim() || '一般組',
      rank: rank.trim(),
      category: category || inferCategoryFromEvent(eventName, division),
      notes: notes.trim(),
      photos,
      createdAt: editingRecord ? editingRecord.createdAt : now,
      updatedAt: now,
    };

    onSave(record, !editingRecord);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingRecord ? '編輯榮譽典藏紀錄' : '新增榮譽典藏紀錄'}
      className="fixed inset-0 z-50 bg-[#1C1917]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-[#FBF9F5] border border-[#D6CEBE] w-full max-w-2xl rounded-sm shadow-xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-white border-b border-[#E4DDD0] flex items-center justify-between">
          <h3 className="font-editorial text-lg font-semibold text-[#1C1917]">
            {editingRecord ? `編輯典藏紀錄 (${editingRecord.accessionCode})` : '新增單筆榮譽典藏'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#44403C] mb-1">
                年度 <span className="text-[#8A611C]">*</span>
              </label>
              <input
                type="text"
                required
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="例：113"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#44403C] mb-1">日期</label>
              <input
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="例：113/05/18"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              賽事全銜 <span className="text-[#8A611C]">*</span>
            </label>
            <input
              type="text"
              required
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              placeholder="請輸入完整比賽或表揚名稱"
              className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#44403C] mb-1">主辦首長</label>
              <input
                type="text"
                value={organizerHead}
                onChange={(e) => setOrganizerHead(e.target.value)}
                placeholder="例：宜蘭縣長 林姿妙"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#44403C] mb-1">組別</label>
              <input
                type="text"
                value={division}
                onChange={(e) => setDivision(e.target.value)}
                placeholder="例：國小男童組"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#44403C] mb-1">
                名次 <span className="text-[#8A611C]">*</span>
              </label>
              <input
                type="text"
                required
                value={rank}
                onChange={(e) => setRank(e.target.value)}
                placeholder="例：冠軍、第一名、特優"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#44403C] mb-1">典藏分類</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              >
                <option value="體育競賽">體育競賽</option>
                <option value="藝文音樂">藝文音樂</option>
                <option value="科學探究">科學探究</option>
                <option value="語文閱讀">語文閱讀</option>
                <option value="校務與綜合榮譽">校務與綜合榮譽</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              典藏紀要 / 獲獎師生備註
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="可記錄參賽學生、指導教師或獎盃材質保存狀況..."
              className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          {/* Photo Attachments */}
          <div>
            <div className="text-xs font-medium text-[#44403C] mb-2">
              隨附獎盃／獎牌照片 ({photos.length})
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {photos.map((p) => (
                <div key={p.id} className="relative w-20 h-16 border border-[#D6CEBE] rounded-xs overflow-hidden">
                  <img
                    src={p.dataUrl}
                    alt={p.filename}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setPhotos((prev) => prev.filter((item) => item.id !== p.id))}
                    className="absolute top-0.5 right-0.5 w-5 h-5 bg-[#1C1917]/80 text-white rounded-full flex items-center justify-center text-xs cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ))}
              <label className="h-16 px-4 border border-dashed border-[#BDB3A0] bg-white hover:bg-[#F3EFE6] rounded-xs flex items-center gap-1.5 text-xs text-[#1E3A8A] cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                <span>附加照片</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    handlePhotoUpload(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E4DDD0] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-[#57534E] hover:text-[#1C1917] cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172D6B] rounded-md transition-colors cursor-pointer"
            >
              儲存典藏紀錄
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
