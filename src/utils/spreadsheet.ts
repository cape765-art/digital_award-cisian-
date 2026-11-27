import * as XLSX from 'xlsx';
import {
  ColumnMapping,
  HonorRecord,
  ParsedSpreadsheetResult,
  RankTier,
  SpreadsheetFieldKey,
} from '../types/archive';

export const SPREADSHEET_FIELDS: {
  key: SpreadsheetFieldKey;
  label: string;
  required: boolean;
  aliases: string[];
}[] = [
  {
    key: 'year',
    label: '年度',
    required: true,
    aliases: ['年度', '學年度', '年份', '年', 'year'],
  },
  {
    key: 'date',
    label: '日期',
    required: false,
    aliases: ['日期', '獲獎日期', '比賽日期', '頒獎日期', '時間', 'date'],
  },
  {
    key: 'eventName',
    label: '賽事全銜',
    required: true,
    aliases: ['賽事全銜', '賽事名稱', '比賽名稱', '競賽名稱', '活動名稱', '賽事', '名稱', 'event'],
  },
  {
    key: 'organizerHead',
    label: '主辦首長',
    required: false,
    aliases: ['主辦首長', '首長', '頒獎首長', '主辦單位', '主辦機關', '頒獎人', 'organizer'],
  },
  {
    key: 'division',
    label: '組別',
    required: false,
    aliases: ['組別', '參賽組別', '競賽組別', '項目組別', '組別項目', 'division'],
  },
  {
    key: 'rank',
    label: '名次',
    required: true,
    aliases: ['名次', '獎項', '成績', '等第', '獲獎名次', '獎別', 'rank'],
  },
];

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/[\s_　:：()（）]/g, '');
}

export function detectColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {
    year: '',
    date: '',
    eventName: '',
    organizerHead: '',
    division: '',
    rank: '',
  };

  for (const field of SPREADSHEET_FIELDS) {
    // 1. Exact normalized match
    let matched = headers.find((h) =>
      field.aliases.some((alias) => normalizeHeader(h) === normalizeHeader(alias))
    );
    // 2. Partial contains match
    if (!matched) {
      matched = headers.find((h) =>
        field.aliases.some((alias) => normalizeHeader(h).includes(normalizeHeader(alias)))
      );
    }
    if (matched) {
      mapping[field.key] = matched;
    }
  }

  return mapping;
}

function formatCellValue(value: unknown, isDateColumn = false): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date && !isNaN(value.getTime())) {
    const rocYear = value.getFullYear() - 1911;
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return rocYear > 0 ? `${rocYear}/${m}/${d}` : `${value.getFullYear()}/${m}/${d}`;
  }
  if (typeof value === 'number') {
    // Handle Excel serial dates when column looks like a date (typical range 25000 - 65000)
    if (isDateColumn && value > 25000 && value < 70000) {
      const parsed = XLSX.SSF.parse_date_code(value);
      if (parsed && parsed.y && parsed.m && parsed.d) {
        const rocYear = parsed.y - 1911;
        const m = String(parsed.m).padStart(2, '0');
        const d = String(parsed.d).padStart(2, '0');
        return rocYear > 0 ? `${rocYear}/${m}/${d}` : `${parsed.y}/${m}/${d}`;
      }
    }
    return String(value).trim();
  }
  return String(value).trim();
}

export async function parseSpreadsheetFile(file: File): Promise<ParsedSpreadsheetResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('試算表內找不到任何工作表。');
  }
  const sheet = workbook.Sheets[sheetName];
  const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  if (!rawMatrix || rawMatrix.length < 2) {
    throw new Error('試算表資料不足，請確認包含標題列與至少一筆資料列。');
  }

  // Locate the header row (first row with >= 2 non-empty cells, prioritizing rows containing '賽事' or '年度')
  let headerRowIndex = 0;
  for (let i = 0; i < Math.min(rawMatrix.length, 6); i++) {
    const row = rawMatrix[i] || [];
    const nonEmpty = row.map((c) => String(c ?? '').trim()).filter(Boolean);
    const hasKeyword = nonEmpty.some((cell) =>
      ['年度', '賽事', '名次', '組別', '首長', '日期'].some((kw) => cell.includes(kw))
    );
    if (hasKeyword && nonEmpty.length >= 2) {
      headerRowIndex = i;
      break;
    }
    if (nonEmpty.length >= 3 && headerRowIndex === 0) {
      headerRowIndex = i;
    }
  }

  const headerRow = rawMatrix[headerRowIndex] || [];
  const headers: string[] = [];
  const colIndices: number[] = [];

  headerRow.forEach((cell, idx) => {
    const label = String(cell ?? '').trim() || `欄位 ${idx + 1}`;
    // Avoid empty trailing columns
    const hasAnyDataInCol = rawMatrix
      .slice(headerRowIndex + 1)
      .some((r) => String((r || [])[idx] ?? '').trim() !== '');
    if (String(cell ?? '').trim() !== '' || hasAnyDataInCol) {
      headers.push(label);
      colIndices.push(idx);
    }
  });

  if (headers.length === 0) {
    throw new Error('無法辨識試算表欄位標題。');
  }

  const suggestedMapping = detectColumnMapping(headers);
  const rows: Record<string, string>[] = [];

  for (let r = headerRowIndex + 1; r < rawMatrix.length; r++) {
    const rawRow = rawMatrix[r] || [];
    const obj: Record<string, string> = {};
    let hasContent = false;
    headers.forEach((header, idx) => {
      const colIdx = colIndices[idx];
      const looksLikeDate =
        header.includes('日期') || header.toLowerCase().includes('date');
      const val = formatCellValue(rawRow[colIdx], looksLikeDate);
      if (val) hasContent = true;
      obj[header] = val;
    });
    if (hasContent) {
      rows.push(obj);
    }
  }

  return {
    headers,
    rows,
    fileName: file.name,
    sheetName,
    suggestedMapping,
  };
}

export function inferCategoryFromEvent(eventName: string, division = ''): string {
  const text = `${eventName} ${division}`;
  if (/籃球|田徑|躲避球|羽球|桌球|足球|棒球|壘球|游泳|運動|體育|接力|拔河|健身操|樂樂棒/.test(text)) {
    return '體育競賽';
  }
  if (/音樂|合唱|直笛|美術|繪畫|書法|美展|舞蹈|戲劇|鄉土歌謠|藝術|國樂|管樂|薩克斯風/.test(text)) {
    return '藝文音樂';
  }
  if (/科展|科學|數學|資訊|程式|機器人|創意|發明|積木/.test(text)) {
    return '科學探究';
  }
  if (/語文|朗讀|演說|作文|字音|閱讀|英語|母語|閩南語|客語/.test(text)) {
    return '語文閱讀';
  }
  return '校務與綜合榮譽';
}

export function classifyRankTier(rank: string): RankTier {
  const r = rank.trim();
  if (/冠軍|第一名|特優|金獎|金牌|首獎|1st/i.test(r)) return 'top';
  if (/亞軍|第二名|優等|銀獎|銀牌|2nd/i.test(r)) return 'second';
  if (/季軍|第三名|甲等|銅獎|銅牌|3rd/i.test(r)) return 'third';
  if (/殿軍|第四|第五|第六|佳作|入選|優勝/.test(r)) return 'merit';
  return 'other';
}

export function generateAccessionCode(year: string, sequenceNum: number): string {
  const cleanYear = year.replace(/[^\d]/g, '') || '000';
  return `QX-${cleanYear}-${String(sequenceNum).padStart(3, '0')}`;
}

export function buildRecordsFromParsedRows(
  rows: Record<string, string>[],
  mapping: ColumnMapping,
  startingIndex: number
): HonorRecord[] {
  const now = new Date().toISOString();
  const records: HonorRecord[] = [];

  rows.forEach((row, idx) => {
    const yearRaw = mapping.year ? (row[mapping.year] || '').trim() : '';
    const dateRaw = mapping.date ? (row[mapping.date] || '').trim() : '';
    const eventName = mapping.eventName ? (row[mapping.eventName] || '').trim() : '';
    const organizerHead = mapping.organizerHead ? (row[mapping.organizerHead] || '').trim() : '';
    const division = mapping.division ? (row[mapping.division] || '').trim() : '';
    const rank = mapping.rank ? (row[mapping.rank] || '').trim() : '';

    // Skip rows with neither eventName nor rank
    if (!eventName && !rank) return;

    // Derive year from date if year column was blank
    let year = yearRaw.replace(/學年度|年度|年/g, '').trim();
    if (!year && dateRaw) {
      const m = dateRaw.match(/^(\d{2,4})/);
      if (m) year = m[1];
    }
    if (!year) year = '未標註';

    const seq = startingIndex + records.length + 1;
    records.push({
      id: `rec-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      accessionCode: generateAccessionCode(year, seq),
      year,
      date: dateRaw || `${year}/--/--`,
      eventName: eventName || '未命名賽事紀錄',
      organizerHead: organizerHead || '未登載',
      division: division || '一般組',
      rank: rank || '榮譽獎項',
      category: inferCategoryFromEvent(eventName, division),
      photos: [],
      notes: '',
      createdAt: now,
      updatedAt: now,
    });
  });

  return records;
}

export function downloadSpreadsheetTemplate(): void {
  const sampleRows = [
    {
      年度: '113',
      日期: '113/05/18',
      賽事全銜: '113年宜蘭縣縣長盃國小籃球錦標賽',
      主辦首長: '宜蘭縣長 林姿妙',
      組別: '國小男童乙組',
      名次: '冠軍',
    },
    {
      年度: '113',
      日期: '113/04/12',
      賽事全銜: '宜蘭縣113年度中小學運動會田徑錦標賽',
      主辦首長: '宜蘭縣長 林姿妙',
      組別: '國小女童丙組400公尺接力',
      名次: '第三名',
    },
    {
      年度: '112',
      日期: '112/11/20',
      賽事全銜: '112學年度全國學生音樂比賽宜蘭縣初賽',
      主辦首長: '宜蘭縣政府教育處長 簡信斌',
      組別: '國小團體組直笛合奏',
      名次: '優等',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  ws['!cols'] = [
    { wch: 10 },
    { wch: 14 },
    { wch: 42 },
    { wch: 24 },
    { wch: 26 },
    { wch: 14 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '獎盃獎牌統計清冊');
  XLSX.writeFile(wb, '七賢國小獎盃獎牌統計試算表範本.xlsx');
}

export function exportCatalogToExcel(records: HonorRecord[]): void {
  const exportRows = records.map((r) => ({
    典藏編號: r.accessionCode,
    年度: r.year,
    日期: r.date,
    賽事全銜: r.eventName,
    主辦首長: r.organizerHead,
    組別: r.division,
    名次: r.rank,
    典藏分類: r.category || '',
    照片數量: r.photos.length,
    照片檔名清冊: r.photos.map((p) => p.filename).join('; '),
    備註: r.notes || '',
  }));

  const ws = XLSX.utils.json_to_sheet(exportRows);
  ws['!cols'] = [
    { wch: 14 },
    { wch: 10 },
    { wch: 14 },
    { wch: 40 },
    { wch: 22 },
    { wch: 24 },
    { wch: 14 },
    { wch: 14 },
    { wch: 10 },
    { wch: 32 },
    { wch: 28 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '榮譽事蹟數位典藏清冊');
  XLSX.writeFile(wb, `宜蘭縣員山鄉七賢國小榮譽事蹟典藏清冊_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
