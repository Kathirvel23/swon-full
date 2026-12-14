import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type LedgerIntegrityRunModel = runtime.Types.Result.DefaultSelection<Prisma.$LedgerIntegrityRunPayload>;
export type AggregateLedgerIntegrityRun = {
    _count: LedgerIntegrityRunCountAggregateOutputType | null;
    _avg: LedgerIntegrityRunAvgAggregateOutputType | null;
    _sum: LedgerIntegrityRunSumAggregateOutputType | null;
    _min: LedgerIntegrityRunMinAggregateOutputType | null;
    _max: LedgerIntegrityRunMaxAggregateOutputType | null;
};
export type LedgerIntegrityRunAvgAggregateOutputType = {
    id: number | null;
    eventsChecked: number | null;
    issueCount: number | null;
    triggeredByAccountId: number | null;
    durationMs: number | null;
};
export type LedgerIntegrityRunSumAggregateOutputType = {
    id: bigint | null;
    eventsChecked: number | null;
    issueCount: number | null;
    triggeredByAccountId: bigint | null;
    durationMs: number | null;
};
export type LedgerIntegrityRunMinAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    status: string | null;
    fromAt: Date | null;
    toAt: Date | null;
    eventsChecked: number | null;
    issueCount: number | null;
    triggeredByAccountId: bigint | null;
    source: string | null;
    durationMs: number | null;
    createdAt: Date | null;
};
export type LedgerIntegrityRunMaxAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    status: string | null;
    fromAt: Date | null;
    toAt: Date | null;
    eventsChecked: number | null;
    issueCount: number | null;
    triggeredByAccountId: bigint | null;
    source: string | null;
    durationMs: number | null;
    createdAt: Date | null;
};
export type LedgerIntegrityRunCountAggregateOutputType = {
    id: number;
    publicId: number;
    status: number;
    fromAt: number;
    toAt: number;
    eventsChecked: number;
    issueCount: number;
    report: number;
    triggeredByAccountId: number;
    source: number;
    durationMs: number;
    createdAt: number;
    _all: number;
};
export type LedgerIntegrityRunAvgAggregateInputType = {
    id?: true;
    eventsChecked?: true;
    issueCount?: true;
    triggeredByAccountId?: true;
    durationMs?: true;
};
export type LedgerIntegrityRunSumAggregateInputType = {
    id?: true;
    eventsChecked?: true;
    issueCount?: true;
    triggeredByAccountId?: true;
    durationMs?: true;
};
export type LedgerIntegrityRunMinAggregateInputType = {
    id?: true;
    publicId?: true;
    status?: true;
    fromAt?: true;
    toAt?: true;
    eventsChecked?: true;
    issueCount?: true;
    triggeredByAccountId?: true;
    source?: true;
    durationMs?: true;
    createdAt?: true;
};
export type LedgerIntegrityRunMaxAggregateInputType = {
    id?: true;
    publicId?: true;
    status?: true;
    fromAt?: true;
    toAt?: true;
    eventsChecked?: true;
    issueCount?: true;
    triggeredByAccountId?: true;
    source?: true;
    durationMs?: true;
    createdAt?: true;
};
export type LedgerIntegrityRunCountAggregateInputType = {
    id?: true;
    publicId?: true;
    status?: true;
    fromAt?: true;
    toAt?: true;
    eventsChecked?: true;
    issueCount?: true;
    report?: true;
    triggeredByAccountId?: true;
    source?: true;
    durationMs?: true;
    createdAt?: true;
    _all?: true;
};
export type LedgerIntegrityRunAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.LedgerIntegrityRunWhereInput;
    orderBy?: Prisma.LedgerIntegrityRunOrderByWithRelationInput | Prisma.LedgerIntegrityRunOrderByWithRelationInput[];
    cursor?: Prisma.LedgerIntegrityRunWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | LedgerIntegrityRunCountAggregateInputType;
    _avg?: LedgerIntegrityRunAvgAggregateInputType;
    _sum?: LedgerIntegrityRunSumAggregateInputType;
    _min?: LedgerIntegrityRunMinAggregateInputType;
    _max?: LedgerIntegrityRunMaxAggregateInputType;
};
export type GetLedgerIntegrityRunAggregateType<T extends LedgerIntegrityRunAggregateArgs> = {
    [P in keyof T & keyof AggregateLedgerIntegrityRun]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregateLedgerIntegrityRun[P]> : Prisma.GetScalarType<T[P], AggregateLedgerIntegrityRun[P]>;
};
export type LedgerIntegrityRunGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.LedgerIntegrityRunWhereInput;
    orderBy?: Prisma.LedgerIntegrityRunOrderByWithAggregationInput | Prisma.LedgerIntegrityRunOrderByWithAggregationInput[];
    by: Prisma.LedgerIntegrityRunScalarFieldEnum[] | Prisma.LedgerIntegrityRunScalarFieldEnum;
    having?: Prisma.LedgerIntegrityRunScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: LedgerIntegrityRunCountAggregateInputType | true;
    _avg?: LedgerIntegrityRunAvgAggregateInputType;
    _sum?: LedgerIntegrityRunSumAggregateInputType;
    _min?: LedgerIntegrityRunMinAggregateInputType;
    _max?: LedgerIntegrityRunMaxAggregateInputType;
};
export type LedgerIntegrityRunGroupByOutputType = {
    id: bigint;
    publicId: string;
    status: string;
    fromAt: Date | null;
    toAt: Date | null;
    eventsChecked: number;
    issueCount: number;
    report: runtime.JsonValue;
    triggeredByAccountId: bigint | null;
    source: string;
    durationMs: number | null;
    createdAt: Date;
    _count: LedgerIntegrityRunCountAggregateOutputType | null;
    _avg: LedgerIntegrityRunAvgAggregateOutputType | null;
    _sum: LedgerIntegrityRunSumAggregateOutputType | null;
    _min: LedgerIntegrityRunMinAggregateOutputType | null;
    _max: LedgerIntegrityRunMaxAggregateOutputType | null;
};
export type GetLedgerIntegrityRunGroupByPayload<T extends LedgerIntegrityRunGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<LedgerIntegrityRunGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof LedgerIntegrityRunGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], LedgerIntegrityRunGroupByOutputType[P]> : Prisma.GetScalarType<T[P], LedgerIntegrityRunGroupByOutputType[P]>;
}>>;
export type LedgerIntegrityRunWhereInput = {
    AND?: Prisma.LedgerIntegrityRunWhereInput | Prisma.LedgerIntegrityRunWhereInput[];
    OR?: Prisma.LedgerIntegrityRunWhereInput[];
    NOT?: Prisma.LedgerIntegrityRunWhereInput | Prisma.LedgerIntegrityRunWhereInput[];
    id?: Prisma.BigIntFilter<"LedgerIntegrityRun"> | bigint | number;
    publicId?: Prisma.StringFilter<"LedgerIntegrityRun"> | string;
    status?: Prisma.StringFilter<"LedgerIntegrityRun"> | string;
    fromAt?: Prisma.DateTimeNullableFilter<"LedgerIntegrityRun"> | Date | string | null;
    toAt?: Prisma.DateTimeNullableFilter<"LedgerIntegrityRun"> | Date | string | null;
    eventsChecked?: Prisma.IntFilter<"LedgerIntegrityRun"> | number;
    issueCount?: Prisma.IntFilter<"LedgerIntegrityRun"> | number;
    report?: Prisma.JsonFilter<"LedgerIntegrityRun">;
    triggeredByAccountId?: Prisma.BigIntNullableFilter<"LedgerIntegrityRun"> | bigint | number | null;
    source?: Prisma.StringFilter<"LedgerIntegrityRun"> | string;
    durationMs?: Prisma.IntNullableFilter<"LedgerIntegrityRun"> | number | null;
    createdAt?: Prisma.DateTimeFilter<"LedgerIntegrityRun"> | Date | string;
};
export type LedgerIntegrityRunOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    fromAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    toAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    eventsChecked?: Prisma.SortOrder;
    issueCount?: Prisma.SortOrder;
    report?: Prisma.SortOrder;
    triggeredByAccountId?: Prisma.SortOrderInput | Prisma.SortOrder;
    source?: Prisma.SortOrder;
    durationMs?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    _relevance?: Prisma.LedgerIntegrityRunOrderByRelevanceInput;
};
export type LedgerIntegrityRunWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number;
    publicId?: string;
    AND?: Prisma.LedgerIntegrityRunWhereInput | Prisma.LedgerIntegrityRunWhereInput[];
    OR?: Prisma.LedgerIntegrityRunWhereInput[];
    NOT?: Prisma.LedgerIntegrityRunWhereInput | Prisma.LedgerIntegrityRunWhereInput[];
    status?: Prisma.StringFilter<"LedgerIntegrityRun"> | string;
    fromAt?: Prisma.DateTimeNullableFilter<"LedgerIntegrityRun"> | Date | string | null;
    toAt?: Prisma.DateTimeNullableFilter<"LedgerIntegrityRun"> | Date | string | null;
    eventsChecked?: Prisma.IntFilter<"LedgerIntegrityRun"> | number;
    issueCount?: Prisma.IntFilter<"LedgerIntegrityRun"> | number;
    report?: Prisma.JsonFilter<"LedgerIntegrityRun">;
    triggeredByAccountId?: Prisma.BigIntNullableFilter<"LedgerIntegrityRun"> | bigint | number | null;
    source?: Prisma.StringFilter<"LedgerIntegrityRun"> | string;
    durationMs?: Prisma.IntNullableFilter<"LedgerIntegrityRun"> | number | null;
    createdAt?: Prisma.DateTimeFilter<"LedgerIntegrityRun"> | Date | string;
}, "id" | "publicId">;
export type LedgerIntegrityRunOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    fromAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    toAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    eventsChecked?: Prisma.SortOrder;
    issueCount?: Prisma.SortOrder;
    report?: Prisma.SortOrder;
    triggeredByAccountId?: Prisma.SortOrderInput | Prisma.SortOrder;
    source?: Prisma.SortOrder;
    durationMs?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    _count?: Prisma.LedgerIntegrityRunCountOrderByAggregateInput;
    _avg?: Prisma.LedgerIntegrityRunAvgOrderByAggregateInput;
    _max?: Prisma.LedgerIntegrityRunMaxOrderByAggregateInput;
    _min?: Prisma.LedgerIntegrityRunMinOrderByAggregateInput;
    _sum?: Prisma.LedgerIntegrityRunSumOrderByAggregateInput;
};
export type LedgerIntegrityRunScalarWhereWithAggregatesInput = {
    AND?: Prisma.LedgerIntegrityRunScalarWhereWithAggregatesInput | Prisma.LedgerIntegrityRunScalarWhereWithAggregatesInput[];
    OR?: Prisma.LedgerIntegrityRunScalarWhereWithAggregatesInput[];
    NOT?: Prisma.LedgerIntegrityRunScalarWhereWithAggregatesInput | Prisma.LedgerIntegrityRunScalarWhereWithAggregatesInput[];
    id?: Prisma.BigIntWithAggregatesFilter<"LedgerIntegrityRun"> | bigint | number;
    publicId?: Prisma.StringWithAggregatesFilter<"LedgerIntegrityRun"> | string;
    status?: Prisma.StringWithAggregatesFilter<"LedgerIntegrityRun"> | string;
    fromAt?: Prisma.DateTimeNullableWithAggregatesFilter<"LedgerIntegrityRun"> | Date | string | null;
    toAt?: Prisma.DateTimeNullableWithAggregatesFilter<"LedgerIntegrityRun"> | Date | string | null;
    eventsChecked?: Prisma.IntWithAggregatesFilter<"LedgerIntegrityRun"> | number;
    issueCount?: Prisma.IntWithAggregatesFilter<"LedgerIntegrityRun"> | number;
    report?: Prisma.JsonWithAggregatesFilter<"LedgerIntegrityRun">;
    triggeredByAccountId?: Prisma.BigIntNullableWithAggregatesFilter<"LedgerIntegrityRun"> | bigint | number | null;
    source?: Prisma.StringWithAggregatesFilter<"LedgerIntegrityRun"> | string;
    durationMs?: Prisma.IntNullableWithAggregatesFilter<"LedgerIntegrityRun"> | number | null;
    createdAt?: Prisma.DateTimeWithAggregatesFilter<"LedgerIntegrityRun"> | Date | string;
};
export type LedgerIntegrityRunCreateInput = {
    id?: bigint | number;
    publicId?: string;
    status: string;
    fromAt?: Date | string | null;
    toAt?: Date | string | null;
    eventsChecked: number;
    issueCount: number;
    report: Prisma.JsonNullValueInput | runtime.InputJsonValue;
    triggeredByAccountId?: bigint | number | null;
    source?: string;
    durationMs?: number | null;
    createdAt?: Date | string;
};
export type LedgerIntegrityRunUncheckedCreateInput = {
    id?: bigint | number;
    publicId?: string;
    status: string;
    fromAt?: Date | string | null;
    toAt?: Date | string | null;
    eventsChecked: number;
    issueCount: number;
    report: Prisma.JsonNullValueInput | runtime.InputJsonValue;
    triggeredByAccountId?: bigint | number | null;
    source?: string;
    durationMs?: number | null;
    createdAt?: Date | string;
};
export type LedgerIntegrityRunUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    fromAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    toAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    eventsChecked?: Prisma.IntFieldUpdateOperationsInput | number;
    issueCount?: Prisma.IntFieldUpdateOperationsInput | number;
    report?: Prisma.JsonNullValueInput | runtime.InputJsonValue;
    triggeredByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    source?: Prisma.StringFieldUpdateOperationsInput | string;
    durationMs?: Prisma.NullableIntFieldUpdateOperationsInput | number | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type LedgerIntegrityRunUncheckedUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    fromAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    toAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    eventsChecked?: Prisma.IntFieldUpdateOperationsInput | number;
    issueCount?: Prisma.IntFieldUpdateOperationsInput | number;
    report?: Prisma.JsonNullValueInput | runtime.InputJsonValue;
    triggeredByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    source?: Prisma.StringFieldUpdateOperationsInput | string;
    durationMs?: Prisma.NullableIntFieldUpdateOperationsInput | number | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type LedgerIntegrityRunCreateManyInput = {
    id?: bigint | number;
    publicId?: string;
    status: string;
    fromAt?: Date | string | null;
    toAt?: Date | string | null;
    eventsChecked: number;
    issueCount: number;
    report: Prisma.JsonNullValueInput | runtime.InputJsonValue;
    triggeredByAccountId?: bigint | number | null;
    source?: string;
    durationMs?: number | null;
    createdAt?: Date | string;
};
export type LedgerIntegrityRunUpdateManyMutationInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    fromAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    toAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    eventsChecked?: Prisma.IntFieldUpdateOperationsInput | number;
    issueCount?: Prisma.IntFieldUpdateOperationsInput | number;
    report?: Prisma.JsonNullValueInput | runtime.InputJsonValue;
    triggeredByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    source?: Prisma.StringFieldUpdateOperationsInput | string;
    durationMs?: Prisma.NullableIntFieldUpdateOperationsInput | number | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type LedgerIntegrityRunUncheckedUpdateManyInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    fromAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    toAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    eventsChecked?: Prisma.IntFieldUpdateOperationsInput | number;
    issueCount?: Prisma.IntFieldUpdateOperationsInput | number;
    report?: Prisma.JsonNullValueInput | runtime.InputJsonValue;
    triggeredByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    source?: Prisma.StringFieldUpdateOperationsInput | string;
    durationMs?: Prisma.NullableIntFieldUpdateOperationsInput | number | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type LedgerIntegrityRunOrderByRelevanceInput = {
    fields: Prisma.LedgerIntegrityRunOrderByRelevanceFieldEnum | Prisma.LedgerIntegrityRunOrderByRelevanceFieldEnum[];
    sort: Prisma.SortOrder;
    search: string;
};
export type LedgerIntegrityRunCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    fromAt?: Prisma.SortOrder;
    toAt?: Prisma.SortOrder;
    eventsChecked?: Prisma.SortOrder;
    issueCount?: Prisma.SortOrder;
    report?: Prisma.SortOrder;
    triggeredByAccountId?: Prisma.SortOrder;
    source?: Prisma.SortOrder;
    durationMs?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type LedgerIntegrityRunAvgOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    eventsChecked?: Prisma.SortOrder;
    issueCount?: Prisma.SortOrder;
    triggeredByAccountId?: Prisma.SortOrder;
    durationMs?: Prisma.SortOrder;
};
export type LedgerIntegrityRunMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    fromAt?: Prisma.SortOrder;
    toAt?: Prisma.SortOrder;
    eventsChecked?: Prisma.SortOrder;
    issueCount?: Prisma.SortOrder;
    triggeredByAccountId?: Prisma.SortOrder;
    source?: Prisma.SortOrder;
    durationMs?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type LedgerIntegrityRunMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    fromAt?: Prisma.SortOrder;
    toAt?: Prisma.SortOrder;
    eventsChecked?: Prisma.SortOrder;
    issueCount?: Prisma.SortOrder;
    triggeredByAccountId?: Prisma.SortOrder;
    source?: Prisma.SortOrder;
    durationMs?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type LedgerIntegrityRunSumOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    eventsChecked?: Prisma.SortOrder;
    issueCount?: Prisma.SortOrder;
    triggeredByAccountId?: Prisma.SortOrder;
    durationMs?: Prisma.SortOrder;
};
export type LedgerIntegrityRunSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    publicId?: boolean;
    status?: boolean;
    fromAt?: boolean;
    toAt?: boolean;
    eventsChecked?: boolean;
    issueCount?: boolean;
    report?: boolean;
    triggeredByAccountId?: boolean;
    source?: boolean;
    durationMs?: boolean;
    createdAt?: boolean;
}, ExtArgs["result"]["ledgerIntegrityRun"]>;
export type LedgerIntegrityRunSelectScalar = {
    id?: boolean;
    publicId?: boolean;
    status?: boolean;
    fromAt?: boolean;
    toAt?: boolean;
    eventsChecked?: boolean;
    issueCount?: boolean;
    report?: boolean;
    triggeredByAccountId?: boolean;
    source?: boolean;
    durationMs?: boolean;
    createdAt?: boolean;
};
export type LedgerIntegrityRunOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "publicId" | "status" | "fromAt" | "toAt" | "eventsChecked" | "issueCount" | "report" | "triggeredByAccountId" | "source" | "durationMs" | "createdAt", ExtArgs["result"]["ledgerIntegrityRun"]>;
export type $LedgerIntegrityRunPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "LedgerIntegrityRun";
    objects: {};
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: bigint;
        publicId: string;
        status: string;
        fromAt: Date | null;
        toAt: Date | null;
        eventsChecked: number;
        issueCount: number;
        report: runtime.JsonValue;
        triggeredByAccountId: bigint | null;
        source: string;
        durationMs: number | null;
        createdAt: Date;
    }, ExtArgs["result"]["ledgerIntegrityRun"]>;
    composites: {};
};
export type LedgerIntegrityRunGetPayload<S extends boolean | null | undefined | LedgerIntegrityRunDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$LedgerIntegrityRunPayload, S>;
export type LedgerIntegrityRunCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<LedgerIntegrityRunFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: LedgerIntegrityRunCountAggregateInputType | true;
};
export interface LedgerIntegrityRunDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['LedgerIntegrityRun'];
        meta: {
            name: 'LedgerIntegrityRun';
        };
    };
    findUnique<T extends LedgerIntegrityRunFindUniqueArgs>(args: Prisma.SelectSubset<T, LedgerIntegrityRunFindUniqueArgs<ExtArgs>>): Prisma.Prisma__LedgerIntegrityRunClient<runtime.Types.Result.GetResult<Prisma.$LedgerIntegrityRunPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends LedgerIntegrityRunFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, LedgerIntegrityRunFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__LedgerIntegrityRunClient<runtime.Types.Result.GetResult<Prisma.$LedgerIntegrityRunPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends LedgerIntegrityRunFindFirstArgs>(args?: Prisma.SelectSubset<T, LedgerIntegrityRunFindFirstArgs<ExtArgs>>): Prisma.Prisma__LedgerIntegrityRunClient<runtime.Types.Result.GetResult<Prisma.$LedgerIntegrityRunPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends LedgerIntegrityRunFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, LedgerIntegrityRunFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__LedgerIntegrityRunClient<runtime.Types.Result.GetResult<Prisma.$LedgerIntegrityRunPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends LedgerIntegrityRunFindManyArgs>(args?: Prisma.SelectSubset<T, LedgerIntegrityRunFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$LedgerIntegrityRunPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends LedgerIntegrityRunCreateArgs>(args: Prisma.SelectSubset<T, LedgerIntegrityRunCreateArgs<ExtArgs>>): Prisma.Prisma__LedgerIntegrityRunClient<runtime.Types.Result.GetResult<Prisma.$LedgerIntegrityRunPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends LedgerIntegrityRunCreateManyArgs>(args?: Prisma.SelectSubset<T, LedgerIntegrityRunCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    delete<T extends LedgerIntegrityRunDeleteArgs>(args: Prisma.SelectSubset<T, LedgerIntegrityRunDeleteArgs<ExtArgs>>): Prisma.Prisma__LedgerIntegrityRunClient<runtime.Types.Result.GetResult<Prisma.$LedgerIntegrityRunPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends LedgerIntegrityRunUpdateArgs>(args: Prisma.SelectSubset<T, LedgerIntegrityRunUpdateArgs<ExtArgs>>): Prisma.Prisma__LedgerIntegrityRunClient<runtime.Types.Result.GetResult<Prisma.$LedgerIntegrityRunPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends LedgerIntegrityRunDeleteManyArgs>(args?: Prisma.SelectSubset<T, LedgerIntegrityRunDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends LedgerIntegrityRunUpdateManyArgs>(args: Prisma.SelectSubset<T, LedgerIntegrityRunUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    upsert<T extends LedgerIntegrityRunUpsertArgs>(args: Prisma.SelectSubset<T, LedgerIntegrityRunUpsertArgs<ExtArgs>>): Prisma.Prisma__LedgerIntegrityRunClient<runtime.Types.Result.GetResult<Prisma.$LedgerIntegrityRunPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends LedgerIntegrityRunCountArgs>(args?: Prisma.Subset<T, LedgerIntegrityRunCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], LedgerIntegrityRunCountAggregateOutputType> : number>;
    aggregate<T extends LedgerIntegrityRunAggregateArgs>(args: Prisma.Subset<T, LedgerIntegrityRunAggregateArgs>): Prisma.PrismaPromise<GetLedgerIntegrityRunAggregateType<T>>;
    groupBy<T extends LedgerIntegrityRunGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: LedgerIntegrityRunGroupByArgs['orderBy'];
    } : {
        orderBy?: LedgerIntegrityRunGroupByArgs['orderBy'];
    }, OrderFields extends Prisma.ExcludeUnderscoreKeys<Prisma.Keys<Prisma.MaybeTupleToUnion<T['orderBy']>>>, ByFields extends Prisma.MaybeTupleToUnion<T['by']>, ByValid extends Prisma.Has<ByFields, OrderFields>, HavingFields extends Prisma.GetHavingFields<T['having']>, HavingValid extends Prisma.Has<ByFields, HavingFields>, ByEmpty extends T['by'] extends never[] ? Prisma.True : Prisma.False, InputErrors extends ByEmpty extends Prisma.True ? `Error: "by" must not be empty.` : HavingValid extends Prisma.False ? {
        [P in HavingFields]: P extends ByFields ? never : P extends string ? `Error: Field "${P}" used in "having" needs to be provided in "by".` : [
            Error,
            'Field ',
            P,
            ` in "having" needs to be provided in "by"`
        ];
    }[HavingFields] : 'take' extends Prisma.Keys<T> ? 'orderBy' extends Prisma.Keys<T> ? ByValid extends Prisma.True ? {} : {
        [P in OrderFields]: P extends ByFields ? never : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`;
    }[OrderFields] : 'Error: If you provide "take", you also need to provide "orderBy"' : 'skip' extends Prisma.Keys<T> ? 'orderBy' extends Prisma.Keys<T> ? ByValid extends Prisma.True ? {} : {
        [P in OrderFields]: P extends ByFields ? never : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`;
    }[OrderFields] : 'Error: If you provide "skip", you also need to provide "orderBy"' : ByValid extends Prisma.True ? {} : {
        [P in OrderFields]: P extends ByFields ? never : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`;
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, LedgerIntegrityRunGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetLedgerIntegrityRunGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: LedgerIntegrityRunFieldRefs;
}
export interface Prisma__LedgerIntegrityRunClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface LedgerIntegrityRunFieldRefs {
    readonly id: Prisma.FieldRef<"LedgerIntegrityRun", 'BigInt'>;
    readonly publicId: Prisma.FieldRef<"LedgerIntegrityRun", 'String'>;
    readonly status: Prisma.FieldRef<"LedgerIntegrityRun", 'String'>;
    readonly fromAt: Prisma.FieldRef<"LedgerIntegrityRun", 'DateTime'>;
    readonly toAt: Prisma.FieldRef<"LedgerIntegrityRun", 'DateTime'>;
    readonly eventsChecked: Prisma.FieldRef<"LedgerIntegrityRun", 'Int'>;
    readonly issueCount: Prisma.FieldRef<"LedgerIntegrityRun", 'Int'>;
    readonly report: Prisma.FieldRef<"LedgerIntegrityRun", 'Json'>;
    readonly triggeredByAccountId: Prisma.FieldRef<"LedgerIntegrityRun", 'BigInt'>;
    readonly source: Prisma.FieldRef<"LedgerIntegrityRun", 'String'>;
    readonly durationMs: Prisma.FieldRef<"LedgerIntegrityRun", 'Int'>;
    readonly createdAt: Prisma.FieldRef<"LedgerIntegrityRun", 'DateTime'>;
}
export type LedgerIntegrityRunFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerIntegrityRunSelect<ExtArgs> | null;
    omit?: Prisma.LedgerIntegrityRunOmit<ExtArgs> | null;
    where: Prisma.LedgerIntegrityRunWhereUniqueInput;
};
export type LedgerIntegrityRunFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerIntegrityRunSelect<ExtArgs> | null;
    omit?: Prisma.LedgerIntegrityRunOmit<ExtArgs> | null;
    where: Prisma.LedgerIntegrityRunWhereUniqueInput;
};
export type LedgerIntegrityRunFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerIntegrityRunSelect<ExtArgs> | null;
    omit?: Prisma.LedgerIntegrityRunOmit<ExtArgs> | null;
    where?: Prisma.LedgerIntegrityRunWhereInput;
    orderBy?: Prisma.LedgerIntegrityRunOrderByWithRelationInput | Prisma.LedgerIntegrityRunOrderByWithRelationInput[];
    cursor?: Prisma.LedgerIntegrityRunWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.LedgerIntegrityRunScalarFieldEnum | Prisma.LedgerIntegrityRunScalarFieldEnum[];
};
export type LedgerIntegrityRunFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerIntegrityRunSelect<ExtArgs> | null;
    omit?: Prisma.LedgerIntegrityRunOmit<ExtArgs> | null;
    where?: Prisma.LedgerIntegrityRunWhereInput;
    orderBy?: Prisma.LedgerIntegrityRunOrderByWithRelationInput | Prisma.LedgerIntegrityRunOrderByWithRelationInput[];
    cursor?: Prisma.LedgerIntegrityRunWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.LedgerIntegrityRunScalarFieldEnum | Prisma.LedgerIntegrityRunScalarFieldEnum[];
};
export type LedgerIntegrityRunFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerIntegrityRunSelect<ExtArgs> | null;
    omit?: Prisma.LedgerIntegrityRunOmit<ExtArgs> | null;
    where?: Prisma.LedgerIntegrityRunWhereInput;
    orderBy?: Prisma.LedgerIntegrityRunOrderByWithRelationInput | Prisma.LedgerIntegrityRunOrderByWithRelationInput[];
    cursor?: Prisma.LedgerIntegrityRunWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.LedgerIntegrityRunScalarFieldEnum | Prisma.LedgerIntegrityRunScalarFieldEnum[];
};
export type LedgerIntegrityRunCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerIntegrityRunSelect<ExtArgs> | null;
    omit?: Prisma.LedgerIntegrityRunOmit<ExtArgs> | null;
    data: Prisma.XOR<Prisma.LedgerIntegrityRunCreateInput, Prisma.LedgerIntegrityRunUncheckedCreateInput>;
};
export type LedgerIntegrityRunCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.LedgerIntegrityRunCreateManyInput | Prisma.LedgerIntegrityRunCreateManyInput[];
    skipDuplicates?: boolean;
};
export type LedgerIntegrityRunUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerIntegrityRunSelect<ExtArgs> | null;
    omit?: Prisma.LedgerIntegrityRunOmit<ExtArgs> | null;
    data: Prisma.XOR<Prisma.LedgerIntegrityRunUpdateInput, Prisma.LedgerIntegrityRunUncheckedUpdateInput>;
    where: Prisma.LedgerIntegrityRunWhereUniqueInput;
};
export type LedgerIntegrityRunUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.LedgerIntegrityRunUpdateManyMutationInput, Prisma.LedgerIntegrityRunUncheckedUpdateManyInput>;
    where?: Prisma.LedgerIntegrityRunWhereInput;
    limit?: number;
};
export type LedgerIntegrityRunUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerIntegrityRunSelect<ExtArgs> | null;
    omit?: Prisma.LedgerIntegrityRunOmit<ExtArgs> | null;
    where: Prisma.LedgerIntegrityRunWhereUniqueInput;
    create: Prisma.XOR<Prisma.LedgerIntegrityRunCreateInput, Prisma.LedgerIntegrityRunUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.LedgerIntegrityRunUpdateInput, Prisma.LedgerIntegrityRunUncheckedUpdateInput>;
};
export type LedgerIntegrityRunDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerIntegrityRunSelect<ExtArgs> | null;
    omit?: Prisma.LedgerIntegrityRunOmit<ExtArgs> | null;
    where: Prisma.LedgerIntegrityRunWhereUniqueInput;
};
export type LedgerIntegrityRunDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.LedgerIntegrityRunWhereInput;
    limit?: number;
};
export type LedgerIntegrityRunDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerIntegrityRunSelect<ExtArgs> | null;
    omit?: Prisma.LedgerIntegrityRunOmit<ExtArgs> | null;
};
