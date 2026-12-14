import 'server-only';

export type MandiRecord = {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  minPrice: number | null;
  maxPrice: number | null;
  modalPrice: number | null;
  date: string;
};

type MandiResponse = {
  records?: Record<string, unknown>[];
  total?: number | string;
};

export type MandiQuery = {
  state?: string;
  district?: string;
  commodity?: string;
};

export type MandiResult = {
  records: MandiRecord[];
  source: 'data.gov.in' | 'cache';
  fetchedAt: string;
  warning?: string;
};

const cache = new Map<string, MandiResult>();
const CACHE_TTL_MS = 15 * 60 * 1000;
const PAGE_SIZE = 1000;

function titleCase(value: string) {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/(^|[\s/.-])([a-z])/g, (_match, separator: string, letter: string) => `${separator}${letter.toUpperCase()}`)
    .replace(/\b(and|of|the)\b/g, (word, offset: number) => offset === 0 ? word[0].toUpperCase() + word.slice(1) : word);
}

function text(record: Record<string, unknown>, names: string[]) {
  const key = Object.keys(record).find((candidate) => names.some((name) => candidate.toLowerCase().replace(/[^a-z]/g, '') === name.toLowerCase().replace(/[^a-z]/g, '')));
  return key ? String(record[key] ?? '').trim() : '';
}

function price(record: Record<string, unknown>, names: string[]) {
  const value = text(record, names);
  const parsed = Number(value.replace(/[^0-9.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : null;
}

function normalize(record: Record<string, unknown>): MandiRecord {
  return {
    state: text(record, ['State']),
    district: text(record, ['District']),
    market: text(record, ['Market', 'Market Name']),
    commodity: text(record, ['Commodity', 'Crop']),
    variety: text(record, ['Variety']),
    minPrice: price(record, ['Min Price', 'Min Price (Rs./Quintal)']),
    maxPrice: price(record, ['Max Price', 'Max Price (Rs./Quintal)']),
    modalPrice: price(record, ['Modal Price', 'Modal Price (Rs./Quintal)']),
    date: text(record, ['Arrival Date', 'Price Date', 'Date']),
  };
}

export async function fetchMandiPrices(query: MandiQuery): Promise<MandiResult> {
  const apiKey = process.env.DATA_GOV_API_KEY;
  const resourceId = process.env.DATA_GOV_MANDI_RESOURCE_ID;
  const normalizedQuery = {
    state: query.state ? titleCase(query.state) : undefined,
    district: query.district ? titleCase(query.district) : undefined,
    commodity: query.commodity ? titleCase(query.commodity) : undefined,
  };
  const cacheKey = JSON.stringify(normalizedQuery);
  const cached = cache.get(cacheKey);

  if (!apiKey || !resourceId) {
    if (cached) return { ...cached, source: 'cache', warning: 'Live API credentials are not configured. Showing the last successful result.' };
    throw new Error('Mandi data is not configured. Add DATA_GOV_API_KEY and DATA_GOV_MANDI_RESOURCE_ID to .env.local.');
  }

  if (cached && Date.now() - new Date(cached.fetchedAt).getTime() < CACHE_TTL_MS) {
    return { ...cached, source: 'cache' };
  }

  const params = new URLSearchParams({ 'api-key': apiKey, format: 'json', limit: String(PAGE_SIZE) });
  if (normalizedQuery.state) params.set('filters[state]', normalizedQuery.state);
  if (normalizedQuery.district) params.set('filters[district]', normalizedQuery.district);
  if (normalizedQuery.commodity) params.set('filters[commodity]', normalizedQuery.commodity);

  try {
    const records: Record<string, unknown>[] = [];
    let offset = 0;
    let total: number | undefined;

    while (true) {
      params.set('offset', String(offset));
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10_000);
      let payload: MandiResponse;
      try {
        const response = await fetch(`https://api.data.gov.in/resource/${resourceId}?${params.toString()}`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        if (!response.ok) throw new Error(`Official mandi service returned ${response.status}`);
        payload = await response.json() as MandiResponse;
      } finally {
        clearTimeout(timeout);
      }

      const pageRecords = payload.records ?? [];
      records.push(...pageRecords);
      offset += pageRecords.length;
      const reportedTotal = Number(payload.total);
      if (Number.isFinite(reportedTotal)) total = reportedTotal;

      if (!pageRecords.length || (total !== undefined && offset >= total) || (total === undefined && pageRecords.length < PAGE_SIZE)) {
        break;
      }
    }

    const normalizedRecords = records.map(normalize).filter((record) => record.market || record.commodity);
    const result: MandiResult = { records: normalizedRecords, source: 'data.gov.in', fetchedAt: new Date().toISOString() };
    cache.set(cacheKey, result);
    return result;
  } catch (error) {
    if (cached) return { ...cached, source: 'cache', warning: 'Live mandi data is temporarily unavailable. Showing the last successful result.' };
    throw error instanceof Error ? error : new Error('Mandi data is temporarily unavailable.');
  }
}
