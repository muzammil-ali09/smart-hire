export function parsePagination(query = {}, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const rawPage = Number.parseInt(query.page, 10);
  const rawLimit = Number.parseInt(query.limit, 10);

  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, maxLimit) : defaultLimit;

  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

export function parseSort(sortParam, allowedFields = {}, defaultSort = { createdAt: -1 }) {
  if (!sortParam || typeof sortParam !== 'string') {
    return defaultSort;
  }

  const sort = {};
  const parts = sortParam.split(',').map((p) => p.trim()).filter(Boolean);

  for (const part of parts) {
    const isDesc = part.startsWith('-');
    const key = isDesc ? part.slice(1) : part;
    const mappedField = allowedFields[key];
    if (mappedField) {
      sort[mappedField] = isDesc ? -1 : 1;
    }
  }

  return Object.keys(sort).length > 0 ? sort : defaultSort;
}
