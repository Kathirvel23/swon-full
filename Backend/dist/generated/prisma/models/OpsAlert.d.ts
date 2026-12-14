import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type OpsAlertModel = runtime.Types.Result.DefaultSelection<Prisma.$OpsAlertPayload>;
export type AggregateOpsAlert = {
    _count: OpsAlertCountAggregateOutputType | null;
    _avg: OpsAlertAvgAggregateOutputType | null;
    _sum: OpsAlertSumAggregateOutputType | null;
    _min: OpsAlertMinAggregateOutputType | null;
    _max: OpsAlertMaxAggregateOutputType | null;
};
export type OpsAlertAvgAggregateOutputType = {
    id: number | null;
    occurrences: number | null;
};
export type OpsAlertSumAggregateOutputType = {
    id: bigint | null;
    occurrences: number | null;
};
export type OpsAlertMinAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    dedupeKey: string | null;
    code: string | null;
    severity: string | null;
    status: string | null;
    summary: string | null;
    occurrences: number | null;
    firstSeenAt: Date | null;
    lastSeenAt: Date | null;
    notifiedAt: Date | null;
    resolvedAt: Date | null;
};
export type OpsAlertMaxAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    dedupeKey: string | null;
    code: string | null;
    severity: string | null;
    status: string | null;
    summary: string | null;
    occurrences: number | null;
    firstSeenAt: Date | null;
    lastSeenAt: Date | null;
    notifiedAt: Date | null;
    resolvedAt: Date | null;
};
export type OpsAlertCountAggregateOutputType = {
    id: number;
    publicId: number;
    dedupeKey: number;
    code: number;
    severity: number;
    status: number;
    summary: number;
    payload: number;
    occurrences: number;
    firstSeenAt: number;
    lastSeenAt: number;
    notifiedAt: number;
    resolvedAt: number;
    _all: number;
};
export type OpsAlertAvgAggregateInputType = {
    id?: true;
    occurrences?: true;
};
export type OpsAlertSumAggregateInputType = {
    id?: true;
    occurrences?: true;
};
export type OpsAlertMinAggregateInputType = {
    id?: true;
    publicId?: true;
    dedupeKey?: true;
    code?: true;
    severity?: true;
    status?: true;
    summary?: true;
    occurrences?: true;
    firstSeenAt?: true;
    lastSeenAt?: true;
    notifiedAt?: true;
    resolvedAt?: true;
};
export type OpsAlertMaxAggregateInputType = {
    id?: true;
    publicId?: true;
    dedupeKey?: true;
    code?: true;
    severity?: true;
    status?: true;
    summary?: true;
    occurrences?: true;
    firstSeenAt?: true;
    lastSeenAt?: true;
    notifiedAt?: true;
    resolvedAt?: true;
};
export type OpsAlertCountAggregateInputType = {
    id?: true;
    publicId?: true;
    dedupeKey?: true;
    code?: true;
    severity?: true;
    status?: true;
    summary?: true;
    payload?: true;
    occurrences?: true;
    firstSeenAt?: true;
    lastSeenAt?: true;
    notifiedAt?: true;
    resolvedAt?: true;
    _all?: true;
};
export type OpsAlertAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.OpsAlertWhereInput;
    orderBy?: Prisma.OpsAlertOrderByWithRelationInput | Prisma.OpsAlertOrderByWithRelationInput[];
    cursor?: Prisma.OpsAlertWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | OpsAlertCountAggregateInputType;
    _avg?: OpsAlertAvgAggregateInputType;
    _sum?: OpsAlertSumAggregateInputType;
    _min?: OpsAlertMinAggregateInputType;
    _max?: OpsAlertMaxAggregateInputType;
};
export type GetOpsAlertAggregateType<T extends OpsAlertAggregateArgs> = {
    [P in keyof T & keyof AggregateOpsAlert]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregateOpsAlert[P]> : Prisma.GetScalarType<T[P], AggregateOpsAlert[P]>;
};
export type OpsAlertGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.OpsAlertWhereInput;
    orderBy?: Prisma.OpsAlertOrderByWithAggregationInput | Prisma.OpsAlertOrderByWithAggregationInput[];
    by: Prisma.OpsAlertScalarFieldEnum[] | Prisma.OpsAlertScalarFieldEnum;
    having?: Prisma.OpsAlertScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: OpsAlertCountAggregateInputType | true;
    _avg?: OpsAlertAvgAggregateInputType;
    _sum?: OpsAlertSumAggregateInputType;
    _min?: OpsAlertMinAggregateInputType;
    _max?: OpsAlertMaxAggregateInputType;
};
export type OpsAlertGroupByOutputType = {
    id: bigint;
    publicId: string;
    dedupeKey: string;
    code: string;
    severity: string;
    status: string;
    summary: string;
    payload: runtime.JsonValue | null;
    occurrences: number;
    firstSeenAt: Date;
    lastSeenAt: Date;
    notifiedAt: Date | null;
    resolvedAt: Date | null;
    _count: OpsAlertCountAggregateOutputType | null;
    _avg: OpsAlertAvgAggregateOutputType | null;
    _sum: OpsAlertSumAggregateOutputType | null;
    _min: OpsAlertMinAggregateOutputType | null;
    _max: OpsAlertMaxAggregateOutputType | null;
};
export type GetOpsAlertGroupByPayload<T extends OpsAlertGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<OpsAlertGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof OpsAlertGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], OpsAlertGroupByOutputType[P]> : Prisma.GetScalarType<T[P], OpsAlertGroupByOutputType[P]>;
}>>;
export type OpsAlertWhereInput = {
    AND?: Prisma.OpsAlertWhereInput | Prisma.OpsAlertWhereInput[];
    OR?: Prisma.OpsAlertWhereInput[];
    NOT?: Prisma.OpsAlertWhereInput | Prisma.OpsAlertWhereInput[];
    id?: Prisma.BigIntFilter<"OpsAlert"> | bigint | number;
    publicId?: Prisma.StringFilter<"OpsAlert"> | string;
    dedupeKey?: Prisma.StringFilter<"OpsAlert"> | string;
    code?: Prisma.StringFilter<"OpsAlert"> | string;
    severity?: Prisma.StringFilter<"OpsAlert"> | string;
    status?: Prisma.StringFilter<"OpsAlert"> | string;
    summary?: Prisma.StringFilter<"OpsAlert"> | string;
    payload?: Prisma.JsonNullableFilter<"OpsAlert">;
    occurrences?: Prisma.IntFilter<"OpsAlert"> | number;
    firstSeenAt?: Prisma.DateTimeFilter<"OpsAlert"> | Date | string;
    lastSeenAt?: Prisma.DateTimeFilter<"OpsAlert"> | Date | string;
    notifiedAt?: Prisma.DateTimeNullableFilter<"OpsAlert"> | Date | string | null;
    resolvedAt?: Prisma.DateTimeNullableFilter<"OpsAlert"> | Date | string | null;
};
export type OpsAlertOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    dedupeKey?: Prisma.SortOrder;
    code?: Prisma.SortOrder;
    severity?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    summary?: Prisma.SortOrder;
    payload?: Prisma.SortOrderInput | Prisma.SortOrder;
    occurrences?: Prisma.SortOrder;
    firstSeenAt?: Prisma.SortOrder;
    lastSeenAt?: Prisma.SortOrder;
    notifiedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    resolvedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    _relevance?: Prisma.OpsAlertOrderByRelevanceInput;
};
export type OpsAlertWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number;
    publicId?: string;
    dedupeKey?: string;
    AND?: Prisma.OpsAlertWhereInput | Prisma.OpsAlertWhereInput[];
    OR?: Prisma.OpsAlertWhereInput[];
    NOT?: Prisma.OpsAlertWhereInput | Prisma.OpsAlertWhereInput[];
    code?: Prisma.StringFilter<"OpsAlert"> | string;
    severity?: Prisma.StringFilter<"OpsAlert"> | string;
    status?: Prisma.StringFilter<"OpsAlert"> | string;
    summary?: Prisma.StringFilter<"OpsAlert"> | string;
    payload?: Prisma.JsonNullableFilter<"OpsAlert">;
    occurrences?: Prisma.IntFilter<"OpsAlert"> | number;
    firstSeenAt?: Prisma.DateTimeFilter<"OpsAlert"> | Date | string;
    lastSeenAt?: Prisma.DateTimeFilter<"OpsAlert"> | Date | string;
    notifiedAt?: Prisma.DateTimeNullableFilter<"OpsAlert"> | Date | string | null;
    resolvedAt?: Prisma.DateTimeNullableFilter<"OpsAlert"> | Date | string | null;
}, "id" | "publicId" | "dedupeKey">;
export type OpsAlertOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    dedupeKey?: Prisma.SortOrder;
    code?: Prisma.SortOrder;
    severity?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    summary?: Prisma.SortOrder;
    payload?: Prisma.SortOrderInput | Prisma.SortOrder;
    occurrences?: Prisma.SortOrder;
    firstSeenAt?: Prisma.SortOrder;
    lastSeenAt?: Prisma.SortOrder;
    notifiedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    resolvedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    _count?: Prisma.OpsAlertCountOrderByAggregateInput;
    _avg?: Prisma.OpsAlertAvgOrderByAggregateInput;
    _max?: Prisma.OpsAlertMaxOrderByAggregateInput;
    _min?: Prisma.OpsAlertMinOrderByAggregateInput;
    _sum?: Prisma.OpsAlertSumOrderByAggregateInput;
};
export type OpsAlertScalarWhereWithAggregatesInput = {
    AND?: Prisma.OpsAlertScalarWhereWithAggregatesInput | Prisma.OpsAlertScalarWhereWithAggregatesInput[];
    OR?: Prisma.OpsAlertScalarWhereWithAggregatesInput[];
    NOT?: Prisma.OpsAlertScalarWhereWithAggregatesInput | Prisma.OpsAlertScalarWhereWithAggregatesInput[];
    id?: Prisma.BigIntWithAggregatesFilter<"OpsAlert"> | bigint | number;
    publicId?: Prisma.StringWithAggregatesFilter<"OpsAlert"> | string;
    dedupeKey?: Prisma.StringWithAggregatesFilter<"OpsAlert"> | string;
    code?: Prisma.StringWithAggregatesFilter<"OpsAlert"> | string;
    severity?: Prisma.StringWithAggregatesFilter<"OpsAlert"> | string;
    status?: Prisma.StringWithAggregatesFilter<"OpsAlert"> | string;
    summary?: Prisma.StringWithAggregatesFilter<"OpsAlert"> | string;
    payload?: Prisma.JsonNullableWithAggregatesFilter<"OpsAlert">;
    occurrences?: Prisma.IntWithAggregatesFilter<"OpsAlert"> | number;
    firstSeenAt?: Prisma.DateTimeWithAggregatesFilter<"OpsAlert"> | Date | string;
    lastSeenAt?: Prisma.DateTimeWithAggregatesFilter<"OpsAlert"> | Date | string;
    notifiedAt?: Prisma.DateTimeNullableWithAggregatesFilter<"OpsAlert"> | Date | string | null;
    resolvedAt?: Prisma.DateTimeNullableWithAggregatesFilter<"OpsAlert"> | Date | string | null;
};
export type OpsAlertCreateInput = {
    id?: bigint | number;
    publicId?: string;
    dedupeKey: string;
    code: string;
    severity?: string;
    status?: string;
    summary: string;
    payload?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    occurrences?: number;
    firstSeenAt?: Date | string;
    lastSeenAt?: Date | string;
    notifiedAt?: Date | string | null;
    resolvedAt?: Date | string | null;
};
export type OpsAlertUncheckedCreateInput = {
    id?: bigint | number;
    publicId?: string;
    dedupeKey: string;
    code: string;
    severity?: string;
    status?: string;
    summary: string;
    payload?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    occurrences?: number;
    firstSeenAt?: Date | string;
    lastSeenAt?: Date | string;
    notifiedAt?: Date | string | null;
    resolvedAt?: Date | string | null;
};
export type OpsAlertUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    dedupeKey?: Prisma.StringFieldUpdateOperationsInput | string;
    code?: Prisma.StringFieldUpdateOperationsInput | string;
    severity?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    summary?: Prisma.StringFieldUpdateOperationsInput | string;
    payload?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    occurrences?: Prisma.IntFieldUpdateOperationsInput | number;
    firstSeenAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    lastSeenAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    notifiedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
};
export type OpsAlertUncheckedUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    dedupeKey?: Prisma.StringFieldUpdateOperationsInput | string;
    code?: Prisma.StringFieldUpdateOperationsInput | string;
    severity?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    summary?: Prisma.StringFieldUpdateOperationsInput | string;
    payload?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    occurrences?: Prisma.IntFieldUpdateOperationsInput | number;
    firstSeenAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    lastSeenAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    notifiedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
};
export type OpsAlertCreateManyInput = {
    id?: bigint | number;
    publicId?: string;
    dedupeKey: string;
    code: string;
    severity?: string;
    status?: string;
    summary: string;
    payload?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    occurrences?: number;
    firstSeenAt?: Date | string;
    lastSeenAt?: Date | string;
    notifiedAt?: Date | string | null;
    resolvedAt?: Date | string | null;
};
export type OpsAlertUpdateManyMutationInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    dedupeKey?: Prisma.StringFieldUpdateOperationsInput | string;
    code?: Prisma.StringFieldUpdateOperationsInput | string;
    severity?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    summary?: Prisma.StringFieldUpdateOperationsInput | string;
    payload?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    occurrences?: Prisma.IntFieldUpdateOperationsInput | number;
    firstSeenAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    lastSeenAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    notifiedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
};
export type OpsAlertUncheckedUpdateManyInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    dedupeKey?: Prisma.StringFieldUpdateOperationsInput | string;
    code?: Prisma.StringFieldUpdateOperationsInput | string;
    severity?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    summary?: Prisma.StringFieldUpdateOperationsInput | string;
    payload?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    occurrences?: Prisma.IntFieldUpdateOperationsInput | number;
    firstSeenAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    lastSeenAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    notifiedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    resolvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
};
export type OpsAlertOrderByRelevanceInput = {
    fields: Prisma.OpsAlertOrderByRelevanceFieldEnum | Prisma.OpsAlertOrderByRelevanceFieldEnum[];
    sort: Prisma.SortOrder;
    search: string;
};
export type OpsAlertCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    dedupeKey?: Prisma.SortOrder;
    code?: Prisma.SortOrder;
    severity?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    summary?: Prisma.SortOrder;
    payload?: Prisma.SortOrder;
    occurrences?: Prisma.SortOrder;
    firstSeenAt?: Prisma.SortOrder;
    lastSeenAt?: Prisma.SortOrder;
    notifiedAt?: Prisma.SortOrder;
    resolvedAt?: Prisma.SortOrder;
};
export type OpsAlertAvgOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    occurrences?: Prisma.SortOrder;
};
export type OpsAlertMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    dedupeKey?: Prisma.SortOrder;
    code?: Prisma.SortOrder;
    severity?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    summary?: Prisma.SortOrder;
    occurrences?: Prisma.SortOrder;
    firstSeenAt?: Prisma.SortOrder;
    lastSeenAt?: Prisma.SortOrder;
    notifiedAt?: Prisma.SortOrder;
    resolvedAt?: Prisma.SortOrder;
};
export type OpsAlertMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    dedupeKey?: Prisma.SortOrder;
    code?: Prisma.SortOrder;
    severity?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    summary?: Prisma.SortOrder;
    occurrences?: Prisma.SortOrder;
    firstSeenAt?: Prisma.SortOrder;
    lastSeenAt?: Prisma.SortOrder;
    notifiedAt?: Prisma.SortOrder;
    resolvedAt?: Prisma.SortOrder;
};
export type OpsAlertSumOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    occurrences?: Prisma.SortOrder;
};
export type OpsAlertSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    publicId?: boolean;
    dedupeKey?: boolean;
    code?: boolean;
    severity?: boolean;
    status?: boolean;
    summary?: boolean;
    payload?: boolean;
    occurrences?: boolean;
    firstSeenAt?: boolean;
    lastSeenAt?: boolean;
    notifiedAt?: boolean;
    resolvedAt?: boolean;
}, ExtArgs["result"]["opsAlert"]>;
export type OpsAlertSelectScalar = {
    id?: boolean;
    publicId?: boolean;
    dedupeKey?: boolean;
    code?: boolean;
    severity?: boolean;
    status?: boolean;
    summary?: boolean;
    payload?: boolean;
    occurrences?: boolean;
    firstSeenAt?: boolean;
    lastSeenAt?: boolean;
    notifiedAt?: boolean;
    resolvedAt?: boolean;
};
export type OpsAlertOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "publicId" | "dedupeKey" | "code" | "severity" | "status" | "summary" | "payload" | "occurrences" | "firstSeenAt" | "lastSeenAt" | "notifiedAt" | "resolvedAt", ExtArgs["result"]["opsAlert"]>;
export type $OpsAlertPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "OpsAlert";
    objects: {};
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: bigint;
        publicId: string;
        dedupeKey: string;
        code: string;
        severity: string;
        status: string;
        summary: string;
        payload: runtime.JsonValue | null;
        occurrences: number;
        firstSeenAt: Date;
        lastSeenAt: Date;
        notifiedAt: Date | null;
        resolvedAt: Date | null;
    }, ExtArgs["result"]["opsAlert"]>;
    composites: {};
};
export type OpsAlertGetPayload<S extends boolean | null | undefined | OpsAlertDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$OpsAlertPayload, S>;
export type OpsAlertCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<OpsAlertFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: OpsAlertCountAggregateInputType | true;
};
export interface OpsAlertDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['OpsAlert'];
        meta: {
            name: 'OpsAlert';
        };
    };
    findUnique<T extends OpsAlertFindUniqueArgs>(args: Prisma.SelectSubset<T, OpsAlertFindUniqueArgs<ExtArgs>>): Prisma.Prisma__OpsAlertClient<runtime.Types.Result.GetResult<Prisma.$OpsAlertPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends OpsAlertFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, OpsAlertFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__OpsAlertClient<runtime.Types.Result.GetResult<Prisma.$OpsAlertPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends OpsAlertFindFirstArgs>(args?: Prisma.SelectSubset<T, OpsAlertFindFirstArgs<ExtArgs>>): Prisma.Prisma__OpsAlertClient<runtime.Types.Result.GetResult<Prisma.$OpsAlertPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends OpsAlertFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, OpsAlertFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__OpsAlertClient<runtime.Types.Result.GetResult<Prisma.$OpsAlertPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends OpsAlertFindManyArgs>(args?: Prisma.SelectSubset<T, OpsAlertFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$OpsAlertPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends OpsAlertCreateArgs>(args: Prisma.SelectSubset<T, OpsAlertCreateArgs<ExtArgs>>): Prisma.Prisma__OpsAlertClient<runtime.Types.Result.GetResult<Prisma.$OpsAlertPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends OpsAlertCreateManyArgs>(args?: Prisma.SelectSubset<T, OpsAlertCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    delete<T extends OpsAlertDeleteArgs>(args: Prisma.SelectSubset<T, OpsAlertDeleteArgs<ExtArgs>>): Prisma.Prisma__OpsAlertClient<runtime.Types.Result.GetResult<Prisma.$OpsAlertPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends OpsAlertUpdateArgs>(args: Prisma.SelectSubset<T, OpsAlertUpdateArgs<ExtArgs>>): Prisma.Prisma__OpsAlertClient<runtime.Types.Result.GetResult<Prisma.$OpsAlertPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends OpsAlertDeleteManyArgs>(args?: Prisma.SelectSubset<T, OpsAlertDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends OpsAlertUpdateManyArgs>(args: Prisma.SelectSubset<T, OpsAlertUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    upsert<T extends OpsAlertUpsertArgs>(args: Prisma.SelectSubset<T, OpsAlertUpsertArgs<ExtArgs>>): Prisma.Prisma__OpsAlertClient<runtime.Types.Result.GetResult<Prisma.$OpsAlertPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends OpsAlertCountArgs>(args?: Prisma.Subset<T, OpsAlertCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], OpsAlertCountAggregateOutputType> : number>;
    aggregate<T extends OpsAlertAggregateArgs>(args: Prisma.Subset<T, OpsAlertAggregateArgs>): Prisma.PrismaPromise<GetOpsAlertAggregateType<T>>;
    groupBy<T extends OpsAlertGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: OpsAlertGroupByArgs['orderBy'];
    } : {
        orderBy?: OpsAlertGroupByArgs['orderBy'];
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
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, OpsAlertGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetOpsAlertGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: OpsAlertFieldRefs;
}
export interface Prisma__OpsAlertClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface OpsAlertFieldRefs {
    readonly id: Prisma.FieldRef<"OpsAlert", 'BigInt'>;
    readonly publicId: Prisma.FieldRef<"OpsAlert", 'String'>;
    readonly dedupeKey: Prisma.FieldRef<"OpsAlert", 'String'>;
    readonly code: Prisma.FieldRef<"OpsAlert", 'String'>;
    readonly severity: Prisma.FieldRef<"OpsAlert", 'String'>;
    readonly status: Prisma.FieldRef<"OpsAlert", 'String'>;
    readonly summary: Prisma.FieldRef<"OpsAlert", 'String'>;
    readonly payload: Prisma.FieldRef<"OpsAlert", 'Json'>;
    readonly occurrences: Prisma.FieldRef<"OpsAlert", 'Int'>;
    readonly firstSeenAt: Prisma.FieldRef<"OpsAlert", 'DateTime'>;
    readonly lastSeenAt: Prisma.FieldRef<"OpsAlert", 'DateTime'>;
    readonly notifiedAt: Prisma.FieldRef<"OpsAlert", 'DateTime'>;
    readonly resolvedAt: Prisma.FieldRef<"OpsAlert", 'DateTime'>;
}
export type OpsAlertFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsAlertSelect<ExtArgs> | null;
    omit?: Prisma.OpsAlertOmit<ExtArgs> | null;
    where: Prisma.OpsAlertWhereUniqueInput;
};
export type OpsAlertFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsAlertSelect<ExtArgs> | null;
    omit?: Prisma.OpsAlertOmit<ExtArgs> | null;
    where: Prisma.OpsAlertWhereUniqueInput;
};
export type OpsAlertFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsAlertSelect<ExtArgs> | null;
    omit?: Prisma.OpsAlertOmit<ExtArgs> | null;
    where?: Prisma.OpsAlertWhereInput;
    orderBy?: Prisma.OpsAlertOrderByWithRelationInput | Prisma.OpsAlertOrderByWithRelationInput[];
    cursor?: Prisma.OpsAlertWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.OpsAlertScalarFieldEnum | Prisma.OpsAlertScalarFieldEnum[];
};
export type OpsAlertFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsAlertSelect<ExtArgs> | null;
    omit?: Prisma.OpsAlertOmit<ExtArgs> | null;
    where?: Prisma.OpsAlertWhereInput;
    orderBy?: Prisma.OpsAlertOrderByWithRelationInput | Prisma.OpsAlertOrderByWithRelationInput[];
    cursor?: Prisma.OpsAlertWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.OpsAlertScalarFieldEnum | Prisma.OpsAlertScalarFieldEnum[];
};
export type OpsAlertFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsAlertSelect<ExtArgs> | null;
    omit?: Prisma.OpsAlertOmit<ExtArgs> | null;
    where?: Prisma.OpsAlertWhereInput;
    orderBy?: Prisma.OpsAlertOrderByWithRelationInput | Prisma.OpsAlertOrderByWithRelationInput[];
    cursor?: Prisma.OpsAlertWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.OpsAlertScalarFieldEnum | Prisma.OpsAlertScalarFieldEnum[];
};
export type OpsAlertCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsAlertSelect<ExtArgs> | null;
    omit?: Prisma.OpsAlertOmit<ExtArgs> | null;
    data: Prisma.XOR<Prisma.OpsAlertCreateInput, Prisma.OpsAlertUncheckedCreateInput>;
};
export type OpsAlertCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.OpsAlertCreateManyInput | Prisma.OpsAlertCreateManyInput[];
    skipDuplicates?: boolean;
};
export type OpsAlertUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsAlertSelect<ExtArgs> | null;
    omit?: Prisma.OpsAlertOmit<ExtArgs> | null;
    data: Prisma.XOR<Prisma.OpsAlertUpdateInput, Prisma.OpsAlertUncheckedUpdateInput>;
    where: Prisma.OpsAlertWhereUniqueInput;
};
export type OpsAlertUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.OpsAlertUpdateManyMutationInput, Prisma.OpsAlertUncheckedUpdateManyInput>;
    where?: Prisma.OpsAlertWhereInput;
    limit?: number;
};
export type OpsAlertUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsAlertSelect<ExtArgs> | null;
    omit?: Prisma.OpsAlertOmit<ExtArgs> | null;
    where: Prisma.OpsAlertWhereUniqueInput;
    create: Prisma.XOR<Prisma.OpsAlertCreateInput, Prisma.OpsAlertUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.OpsAlertUpdateInput, Prisma.OpsAlertUncheckedUpdateInput>;
};
export type OpsAlertDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsAlertSelect<ExtArgs> | null;
    omit?: Prisma.OpsAlertOmit<ExtArgs> | null;
    where: Prisma.OpsAlertWhereUniqueInput;
};
export type OpsAlertDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.OpsAlertWhereInput;
    limit?: number;
};
export type OpsAlertDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsAlertSelect<ExtArgs> | null;
    omit?: Prisma.OpsAlertOmit<ExtArgs> | null;
};
