export interface HonorPhoto {
  id: string;
  dataUrl: string;
  filename: string;
  caption?: string;
  addedAt: string;
}

export interface HonorRecord {
  id: string;
  accessionCode: string;
  year: string; // 年度
  date: string; // 日期
  eventName: string; // 賽事全銜
  organizerHead: string; // 主辦首長
  division: string; // 組別
  rank: string; // 名次
  category?: string; // 館藏分類 (自動判斷或自訂)
  notes?: string; // 典藏備註 / 獲獎師生紀要
  photos: HonorPhoto[];
  createdAt: string;
  updatedAt: string;
}

export interface UnlinkedPhoto {
  id: string;
  dataUrl: string;
  filename: string;
  uploadedAt: string;
}

export type SpreadsheetFieldKey =
  | 'year'
  | 'date'
  | 'eventName'
  | 'organizerHead'
  | 'division'
  | 'rank';

export type ColumnMapping = Record<SpreadsheetFieldKey, string>;

export type ArchiveView = 'gallery' | 'ledger' | 'import' | 'analytics';

export type RankTier = 'top' | 'second' | 'third' | 'merit' | 'other';

export interface ParsedSpreadsheetResult {
  headers: string[];
  rows: Record<string, string>[];
  fileName: string;
  sheetName: string;
  suggestedMapping: ColumnMapping;
}
