import { HonorRecord, UnlinkedPhoto } from '../types/archive';

export interface PhotoMatchSuggestion {
  photoId: string;
  recordId: string;
  score: number;
  reason: string;
}

/**
 * Computes smart match suggestions between uploaded photo filenames and honor records.
 * Looks for accession codes (e.g., QX-113-001), year numbers, event keywords, division, or rank.
 */
export function computePhotoMatchSuggestions(
  unlinkedPhotos: UnlinkedPhoto[],
  records: HonorRecord[]
): Map<string, PhotoMatchSuggestion> {
  const suggestions = new Map<string, PhotoMatchSuggestion>();

  for (const photo of unlinkedPhotos) {
    const cleanName = photo.filename
      .replace(/\.[^/.]+$/, '')
      .toLowerCase()
      .replace(/[_\-\s]+/g, ' ');

    let bestMatch: PhotoMatchSuggestion | null = null;

    for (const record of records) {
      let score = 0;
      const reasons: string[] = [];

      // 1. Exact accession code match
      if (record.accessionCode && cleanName.includes(record.accessionCode.toLowerCase())) {
        score += 100;
        reasons.push(`典藏編號吻合 (${record.accessionCode})`);
      }

      // 2. Year match
      const cleanYear = record.year.trim();
      if (cleanYear && cleanYear !== '未標註' && cleanName.includes(cleanYear)) {
        score += 25;
        reasons.push(`${cleanYear}年度`);
      }

      // 3. Tokenize event name (extract CJK 2+ char chunks & words)
      const eventTokens = record.eventName
        .replace(/[0-9年年度縣鄉鎮市國小組盃賽會第屆]/g, ' ')
        .split(/\s+/)
        .filter((t) => t.length >= 2);

      for (const token of eventTokens) {
        if (cleanName.includes(token.toLowerCase())) {
          score += 35;
          reasons.push(`賽事關鍵字「${token}」`);
        }
      }

      // 4. Rank match
      if (record.rank && cleanName.includes(record.rank.toLowerCase())) {
        score += 20;
        reasons.push(`名次「${record.rank}」`);
      }

      // 5. Division match
      const divTokens = record.division
        .replace(/國小|組/g, ' ')
        .split(/\s+/)
        .filter((t) => t.length >= 2);
      for (const dt of divTokens) {
        if (cleanName.includes(dt.toLowerCase())) {
          score += 15;
          reasons.push(`組別「${dt}」`);
        }
      }

      if (score >= 45 && (!bestMatch || score > bestMatch.score)) {
        bestMatch = {
          photoId: photo.id,
          recordId: record.id,
          score,
          reason: reasons.slice(0, 3).join(' · '),
        };
      }
    }

    if (bestMatch) {
      suggestions.set(photo.id, bestMatch);
    }
  }

  return suggestions;
}
