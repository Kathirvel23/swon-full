import { ApiError } from '../common/api-error.js';

/**
 * Provider-independent settlement CSV.
 *
 * The format is deliberately generic: it is what SWON can reconcile today, and a
 * Razorpay/other adapter can map its own export onto it later without touching
 * the matching or accounting code.
 *
 * Required header (order-insensitive, extra columns are rejected so a silently
 * changed export is caught):
 *
 *   settlement_id,settlement_date,utr,provider_transaction_id,gross_paise,fee_paise,tax_paise,net_paise,currency
 *
 * All money columns are integer paise. No decimals, no floats, no thousands
 * separators — a malformed amount is a rejected file, never a rounded one.
 */
export const SETTLEMENT_COLUMNS = [
  'settlement_id',
  'settlement_date',
  'utr',
  'provider_transaction_id',
  'gross_paise',
  'fee_paise',
  'tax_paise',
  'net_paise',
  'currency',
] as const;

export interface SettlementRow {
  providerTransactionId: string;
  grossPaise: bigint;
  feePaise: bigint;
  taxPaise: bigint;
  netPaise: bigint;
  utr: string | null;
  /** True when this reference appeared earlier in the same file. */
  duplicateInFile: boolean;
  /** Non-fatal inconsistencies the matcher must surface, not silently accept. */
  arithmeticNote: string | null;
}

export interface ParsedSettlement {
  settlementId: string;
  settlementDate: Date;
  utr: string | null;
  currency: string;
  rows: SettlementRow[];
  totals: { grossPaise: bigint; feePaise: bigint; taxPaise: bigint; netPaise: bigint };
}

const INTEGER = /^\d+$/;

function splitCsvLine(line: string): string[] {
  // The export is machine-generated and has no quoted commas; a quote is treated
  // as malformed rather than guessed at.
  return line.split(',').map((cell) => cell.trim());
}

function parsePaise(raw: string, column: string, rowNo: number): bigint {
  if (!INTEGER.test(raw)) {
    throw new ApiError(
      'VALIDATION_FAILED',
      `Row ${rowNo}: ${column} must be a whole number of paise (got "${raw}")`,
    );
  }
  return BigInt(raw);
}

export function parseSettlementCsv(text: string): ParsedSettlement {
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) throw new ApiError('VALIDATION_FAILED', 'The file has no data rows');
  if (lines.length > 5_001) throw new ApiError('VALIDATION_FAILED', 'At most 5000 rows per import');

  const header = splitCsvLine(lines[0]!).map((h) => h.toLowerCase());
  const missing = SETTLEMENT_COLUMNS.filter((c) => !header.includes(c));
  const extra = header.filter((h) => !(SETTLEMENT_COLUMNS as readonly string[]).includes(h));
  if (missing.length > 0 || extra.length > 0) {
    throw new ApiError(
      'VALIDATION_FAILED',
      `Unexpected columns — missing [${missing.join(', ')}], unexpected [${extra.join(', ')}]`,
    );
  }
  const at = (name: (typeof SETTLEMENT_COLUMNS)[number]) => header.indexOf(name);

  const rows: SettlementRow[] = [];
  const seen = new Set<string>();
  let settlementId = '';
  let settlementDate: Date | null = null;
  let utr: string | null = null;
  let currency = '';
  let gross = 0n;
  let fee = 0n;
  let tax = 0n;
  let net = 0n;

  for (let i = 1; i < lines.length; i += 1) {
    const rowNo = i + 1;
    const cells = splitCsvLine(lines[i]!);
    if (cells.length !== header.length) {
      throw new ApiError('VALIDATION_FAILED', `Row ${rowNo}: expected ${header.length} columns`);
    }
    const value = (name: (typeof SETTLEMENT_COLUMNS)[number]) => cells[at(name)] ?? '';

    const rowSettlementId = value('settlement_id');
    if (!rowSettlementId) throw new ApiError('VALIDATION_FAILED', `Row ${rowNo}: settlement_id is required`);
    if (settlementId && rowSettlementId !== settlementId) {
      throw new ApiError(
        'VALIDATION_FAILED',
        `Row ${rowNo}: file mixes settlement ids (${settlementId} and ${rowSettlementId}) — import one statement at a time`,
      );
    }
    settlementId = rowSettlementId;

    if (!settlementDate) {
      const raw = value('settlement_date');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        throw new ApiError('VALIDATION_FAILED', `Row ${rowNo}: settlement_date must be YYYY-MM-DD`);
      }
      const parsed = new Date(`${raw}T00:00:00.000Z`);
      if (Number.isNaN(parsed.getTime())) {
        throw new ApiError('VALIDATION_FAILED', `Row ${rowNo}: settlement_date is not a real date`);
      }
      settlementDate = parsed;
    }

    const rowCurrency = (value('currency') || 'INR').toUpperCase();
    if (!/^[A-Z]{3}$/.test(rowCurrency)) {
      throw new ApiError('VALIDATION_FAILED', `Row ${rowNo}: currency must be a 3-letter code`);
    }
    if (currency && rowCurrency !== currency) {
      throw new ApiError('VALIDATION_FAILED', `Row ${rowNo}: file mixes currencies (${currency}, ${rowCurrency})`);
    }
    currency = rowCurrency;

    const reference = value('provider_transaction_id');
    if (!reference) throw new ApiError('VALIDATION_FAILED', `Row ${rowNo}: provider_transaction_id is required`);

    const grossPaise = parsePaise(value('gross_paise'), 'gross_paise', rowNo);
    const feePaise = parsePaise(value('fee_paise') || '0', 'fee_paise', rowNo);
    const taxPaise = parsePaise(value('tax_paise') || '0', 'tax_paise', rowNo);
    const netPaise = parsePaise(value('net_paise'), 'net_paise', rowNo);

    if (netPaise <= 0n) throw new ApiError('VALIDATION_FAILED', `Row ${rowNo}: net_paise must be positive`);
    if (feePaise + taxPaise > grossPaise) {
      throw new ApiError('VALIDATION_FAILED', `Row ${rowNo}: fees exceed the gross amount`);
    }

    const duplicateInFile = seen.has(reference);
    seen.add(reference);

    const expectedNet = grossPaise - feePaise - taxPaise;
    const arithmeticNote =
      expectedNet === netPaise ? null : `gross − fee − tax = ${expectedNet}, statement says ${netPaise}`;

    rows.push({
      providerTransactionId: reference,
      grossPaise,
      feePaise,
      taxPaise,
      netPaise,
      utr: value('utr') || null,
      duplicateInFile,
      arithmeticNote,
    });

    gross += grossPaise;
    fee += feePaise;
    tax += taxPaise;
    net += netPaise;
    utr = utr ?? (value('utr') || null);
  }

  if (!settlementId || !settlementDate || !currency) {
    throw new ApiError('VALIDATION_FAILED', 'The file has no usable rows');
  }

  return {
    settlementId,
    settlementDate,
    utr,
    currency,
    rows,
    totals: { grossPaise: gross, feePaise: fee, taxPaise: tax, netPaise: net },
  };
}
