export declare const SETTLEMENT_COLUMNS: readonly ["settlement_id", "settlement_date", "utr", "provider_transaction_id", "gross_paise", "fee_paise", "tax_paise", "net_paise", "currency"];
export interface SettlementRow {
    providerTransactionId: string;
    grossPaise: bigint;
    feePaise: bigint;
    taxPaise: bigint;
    netPaise: bigint;
    utr: string | null;
    duplicateInFile: boolean;
    arithmeticNote: string | null;
}
export interface ParsedSettlement {
    settlementId: string;
    settlementDate: Date;
    utr: string | null;
    currency: string;
    rows: SettlementRow[];
    totals: {
        grossPaise: bigint;
        feePaise: bigint;
        taxPaise: bigint;
        netPaise: bigint;
    };
}
export declare function parseSettlementCsv(text: string): ParsedSettlement;
