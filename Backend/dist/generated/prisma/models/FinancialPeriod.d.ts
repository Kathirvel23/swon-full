import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type FinancialPeriodModel = runtime.Types.Result.DefaultSelection<Prisma.$FinancialPeriodPayload>;
export type AggregateFinancialPeriod = {
    _count: FinancialPeriodCountAggregateOutputType | null;
    _avg: FinancialPeriodAvgAggregateOutputType | null;
    _sum: FinancialPeriodSumAggregateOutputType | null;
    _min: FinancialPeriodMinAggregateOutputType | null;
    _max: FinancialPeriodMaxAggregateOutputType | null;
};
export type FinancialPeriodAvgAggregateOutputType = {
    id: number | null;
    reviewedByAccountId: number | null;
    closedByAccountId: number | null;
};
export type FinancialPeriodSumAggregateOutputType = {
    id: bigint | null;
    reviewedByAccountId: bigint | null;
    closedByAccountId: bigint | null;
};
export type FinancialPeriodMinAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    periodKey: string | null;
    startAt: Date | null;
    endAt: Date | null;
    status: string | null;
    integrityStatus: string | null;
    reviewedByAccountId: bigint | null;
    reviewedAt: Date | null;
    closedByAccountId: bigint | null;
    closedAt: Date | null;
    createdAt: Date | null;
    updatedAt: Date | null;
};
export type FinancialPeriodMaxAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    periodKey: string | null;
    startAt: Date | null;
    endAt: Date | null;
    status: string | null;
    integrityStatus: string | null;
    reviewedByAccountId: bigint | null;
    reviewedAt: Date | null;
    closedByAccountId: bigint | null;
    closedAt: Date | null;
    createdAt: Date | null;
    updatedAt: Date | null;
};
export type FinancialPeriodCountAggregateOutputType = {
    id: number;
    publicId: number;
    periodKey: number;
    startAt: number;
    endAt: number;
    status: number;
    totals: number;
    exceptions: number;
    integrityStatus: number;
    reviewedByAccountId: number;
    reviewedAt: number;
    closedByAccountId: number;
    closedAt: number;
    createdAt: number;
    updatedAt: number;
    _all: number;
};
export type FinancialPeriodAvgAggregateInputType = {
    id?: true;
    reviewedByAccountId?: true;
    closedByAccountId?: true;
};
export type FinancialPeriodSumAggregateInputType = {
    id?: true;
    reviewedByAccountId?: true;
    closedByAccountId?: true;
};
export type FinancialPeriodMinAggregateInputType = {
    id?: true;
    publicId?: true;
    periodKey?: true;
    startAt?: true;
    endAt?: true;
    status?: true;
    integrityStatus?: true;
    reviewedByAccountId?: true;
    reviewedAt?: true;
    closedByAccountId?: true;
    closedAt?: true;
    createdAt?: true;
    updatedAt?: true;
};
export type FinancialPeriodMaxAggregateInputType = {
    id?: true;
    publicId?: true;
    periodKey?: true;
    startAt?: true;
    endAt?: true;
    status?: true;
    integrityStatus?: true;
    reviewedByAccountId?: true;
    reviewedAt?: true;
    closedByAccountId?: true;
    closedAt?: true;
    createdAt?: true;
    updatedAt?: true;
};
export type FinancialPeriodCountAggregateInputType = {
    id?: true;
    publicId?: true;
    periodKey?: true;
    startAt?: true;
    endAt?: true;
    status?: true;
    totals?: true;
    exceptions?: true;
    integrityStatus?: true;
    reviewedByAccountId?: true;
    reviewedAt?: true;
    closedByAccountId?: true;
    closedAt?: true;
    createdAt?: true;
    updatedAt?: true;
    _all?: true;
};
export type FinancialPeriodAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.FinancialPeriodWhereInput;
    orderBy?: Prisma.FinancialPeriodOrderByWithRelationInput | Prisma.FinancialPeriodOrderByWithRelationInput[];
    cursor?: Prisma.FinancialPeriodWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | FinancialPeriodCountAggregateInputType;
    _avg?: FinancialPeriodAvgAggregateInputType;
    _sum?: FinancialPeriodSumAggregateInputType;
    _min?: FinancialPeriodMinAggregateInputType;
    _max?: FinancialPeriodMaxAggregateInputType;
};
export type GetFinancialPeriodAggregateType<T extends FinancialPeriodAggregateArgs> = {
    [P in keyof T & keyof AggregateFinancialPeriod]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregateFinancialPeriod[P]> : Prisma.GetScalarType<T[P], AggregateFinancialPeriod[P]>;
};
export type FinancialPeriodGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.FinancialPeriodWhereInput;
    orderBy?: Prisma.FinancialPeriodOrderByWithAggregationInput | Prisma.FinancialPeriodOrderByWithAggregationInput[];
    by: Prisma.FinancialPeriodScalarFieldEnum[] | Prisma.FinancialPeriodScalarFieldEnum;
    having?: Prisma.FinancialPeriodScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: FinancialPeriodCountAggregateInputType | true;
    _avg?: FinancialPeriodAvgAggregateInputType;
    _sum?: FinancialPeriodSumAggregateInputType;
    _min?: FinancialPeriodMinAggregateInputType;
    _max?: FinancialPeriodMaxAggregateInputType;
};
export type FinancialPeriodGroupByOutputType = {
    id: bigint;
    publicId: string;
    periodKey: string;
    startAt: Date;
    endAt: Date;
    status: string;
    totals: runtime.JsonValue | null;
    exceptions: runtime.JsonValue | null;
    integrityStatus: string | null;
    reviewedByAccountId: bigint | null;
    reviewedAt: Date | null;
    closedByAccountId: bigint | null;
    closedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    _count: FinancialPeriodCountAggregateOutputType | null;
    _avg: FinancialPeriodAvgAggregateOutputType | null;
    _sum: FinancialPeriodSumAggregateOutputType | null;
    _min: FinancialPeriodMinAggregateOutputType | null;
    _max: FinancialPeriodMaxAggregateOutputType | null;
};
export type GetFinancialPeriodGroupByPayload<T extends FinancialPeriodGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<FinancialPeriodGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof FinancialPeriodGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], FinancialPeriodGroupByOutputType[P]> : Prisma.GetScalarType<T[P], FinancialPeriodGroupByOutputType[P]>;
}>>;
export type FinancialPeriodWhereInput = {
    AND?: Prisma.FinancialPeriodWhereInput | Prisma.FinancialPeriodWhereInput[];
    OR?: Prisma.FinancialPeriodWhereInput[];
    NOT?: Prisma.FinancialPeriodWhereInput | Prisma.FinancialPeriodWhereInput[];
    id?: Prisma.BigIntFilter<"FinancialPeriod"> | bigint | number;
    publicId?: Prisma.StringFilter<"FinancialPeriod"> | string;
    periodKey?: Prisma.StringFilter<"FinancialPeriod"> | string;
    startAt?: Prisma.DateTimeFilter<"FinancialPeriod"> | Date | string;
    endAt?: Prisma.DateTimeFilter<"FinancialPeriod"> | Date | string;
    status?: Prisma.StringFilter<"FinancialPeriod"> | string;
    totals?: Prisma.JsonNullableFilter<"FinancialPeriod">;
    exceptions?: Prisma.JsonNullableFilter<"FinancialPeriod">;
    integrityStatus?: Prisma.StringNullableFilter<"FinancialPeriod"> | string | null;
    reviewedByAccountId?: Prisma.BigIntNullableFilter<"FinancialPeriod"> | bigint | number | null;
    reviewedAt?: Prisma.DateTimeNullableFilter<"FinancialPeriod"> | Date | string | null;
    closedByAccountId?: Prisma.BigIntNullableFilter<"FinancialPeriod"> | bigint | number | null;
    closedAt?: Prisma.DateTimeNullableFilter<"FinancialPeriod"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"FinancialPeriod"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"FinancialPeriod"> | Date | string;
};
export type FinancialPeriodOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    periodKey?: Prisma.SortOrder;
    startAt?: Prisma.SortOrder;
    endAt?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    totals?: Prisma.SortOrderInput | Prisma.SortOrder;
    exceptions?: Prisma.SortOrderInput | Prisma.SortOrder;
    integrityStatus?: Prisma.SortOrderInput | Prisma.SortOrder;
    reviewedByAccountId?: Prisma.SortOrderInput | Prisma.SortOrder;
    reviewedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    closedByAccountId?: Prisma.SortOrderInput | Prisma.SortOrder;
    closedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
    _relevance?: Prisma.FinancialPeriodOrderByRelevanceInput;
};
export type FinancialPeriodWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number;
    publicId?: string;
    periodKey?: string;
    AND?: Prisma.FinancialPeriodWhereInput | Prisma.FinancialPeriodWhereInput[];
    OR?: Prisma.FinancialPeriodWhereInput[];
    NOT?: Prisma.FinancialPeriodWhereInput | Prisma.FinancialPeriodWhereInput[];
    startAt?: Prisma.DateTimeFilter<"FinancialPeriod"> | Date | string;
    endAt?: Prisma.DateTimeFilter<"FinancialPeriod"> | Date | string;
    status?: Prisma.StringFilter<"FinancialPeriod"> | string;
    totals?: Prisma.JsonNullableFilter<"FinancialPeriod">;
    exceptions?: Prisma.JsonNullableFilter<"FinancialPeriod">;
    integrityStatus?: Prisma.StringNullableFilter<"FinancialPeriod"> | string | null;
    reviewedByAccountId?: Prisma.BigIntNullableFilter<"FinancialPeriod"> | bigint | number | null;
    reviewedAt?: Prisma.DateTimeNullableFilter<"FinancialPeriod"> | Date | string | null;
    closedByAccountId?: Prisma.BigIntNullableFilter<"FinancialPeriod"> | bigint | number | null;
    closedAt?: Prisma.DateTimeNullableFilter<"FinancialPeriod"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"FinancialPeriod"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"FinancialPeriod"> | Date | string;
}, "id" | "publicId" | "periodKey">;
export type FinancialPeriodOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    periodKey?: Prisma.SortOrder;
    startAt?: Prisma.SortOrder;
    endAt?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    totals?: Prisma.SortOrderInput | Prisma.SortOrder;
    exceptions?: Prisma.SortOrderInput | Prisma.SortOrder;
    integrityStatus?: Prisma.SortOrderInput | Prisma.SortOrder;
    reviewedByAccountId?: Prisma.SortOrderInput | Prisma.SortOrder;
    reviewedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    closedByAccountId?: Prisma.SortOrderInput | Prisma.SortOrder;
    closedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
    _count?: Prisma.FinancialPeriodCountOrderByAggregateInput;
    _avg?: Prisma.FinancialPeriodAvgOrderByAggregateInput;
    _max?: Prisma.FinancialPeriodMaxOrderByAggregateInput;
    _min?: Prisma.FinancialPeriodMinOrderByAggregateInput;
    _sum?: Prisma.FinancialPeriodSumOrderByAggregateInput;
};
export type FinancialPeriodScalarWhereWithAggregatesInput = {
    AND?: Prisma.FinancialPeriodScalarWhereWithAggregatesInput | Prisma.FinancialPeriodScalarWhereWithAggregatesInput[];
    OR?: Prisma.FinancialPeriodScalarWhereWithAggregatesInput[];
    NOT?: Prisma.FinancialPeriodScalarWhereWithAggregatesInput | Prisma.FinancialPeriodScalarWhereWithAggregatesInput[];
    id?: Prisma.BigIntWithAggregatesFilter<"FinancialPeriod"> | bigint | number;
    publicId?: Prisma.StringWithAggregatesFilter<"FinancialPeriod"> | string;
    periodKey?: Prisma.StringWithAggregatesFilter<"FinancialPeriod"> | string;
    startAt?: Prisma.DateTimeWithAggregatesFilter<"FinancialPeriod"> | Date | string;
    endAt?: Prisma.DateTimeWithAggregatesFilter<"FinancialPeriod"> | Date | string;
    status?: Prisma.StringWithAggregatesFilter<"FinancialPeriod"> | string;
    totals?: Prisma.JsonNullableWithAggregatesFilter<"FinancialPeriod">;
    exceptions?: Prisma.JsonNullableWithAggregatesFilter<"FinancialPeriod">;
    integrityStatus?: Prisma.StringNullableWithAggregatesFilter<"FinancialPeriod"> | string | null;
    reviewedByAccountId?: Prisma.BigIntNullableWithAggregatesFilter<"FinancialPeriod"> | bigint | number | null;
    reviewedAt?: Prisma.DateTimeNullableWithAggregatesFilter<"FinancialPeriod"> | Date | string | null;
    closedByAccountId?: Prisma.BigIntNullableWithAggregatesFilter<"FinancialPeriod"> | bigint | number | null;
    closedAt?: Prisma.DateTimeNullableWithAggregatesFilter<"FinancialPeriod"> | Date | string | null;
    createdAt?: Prisma.DateTimeWithAggregatesFilter<"FinancialPeriod"> | Date | string;
    updatedAt?: Prisma.DateTimeWithAggregatesFilter<"FinancialPeriod"> | Date | string;
};
export type FinancialPeriodCreateInput = {
    id?: bigint | number;
    publicId?: string;
    periodKey: string;
    startAt: Date | string;
    endAt: Date | string;
    status?: string;
    totals?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    exceptions?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    integrityStatus?: string | null;
    reviewedByAccountId?: bigint | number | null;
    reviewedAt?: Date | string | null;
    closedByAccountId?: bigint | number | null;
    closedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type FinancialPeriodUncheckedCreateInput = {
    id?: bigint | number;
    publicId?: string;
    periodKey: string;
    startAt: Date | string;
    endAt: Date | string;
    status?: string;
    totals?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    exceptions?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    integrityStatus?: string | null;
    reviewedByAccountId?: bigint | number | null;
    reviewedAt?: Date | string | null;
    closedByAccountId?: bigint | number | null;
    closedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type FinancialPeriodUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    periodKey?: Prisma.StringFieldUpdateOperationsInput | string;
    startAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    endAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    totals?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    exceptions?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    integrityStatus?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    reviewedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    reviewedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    closedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    closedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type FinancialPeriodUncheckedUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    periodKey?: Prisma.StringFieldUpdateOperationsInput | string;
    startAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    endAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    totals?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    exceptions?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    integrityStatus?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    reviewedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    reviewedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    closedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    closedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type FinancialPeriodCreateManyInput = {
    id?: bigint | number;
    publicId?: string;
    periodKey: string;
    startAt: Date | string;
    endAt: Date | string;
    status?: string;
    totals?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    exceptions?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    integrityStatus?: string | null;
    reviewedByAccountId?: bigint | number | null;
    reviewedAt?: Date | string | null;
    closedByAccountId?: bigint | number | null;
    closedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type FinancialPeriodUpdateManyMutationInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    periodKey?: Prisma.StringFieldUpdateOperationsInput | string;
    startAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    endAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    totals?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    exceptions?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    integrityStatus?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    reviewedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    reviewedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    closedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    closedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type FinancialPeriodUncheckedUpdateManyInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    periodKey?: Prisma.StringFieldUpdateOperationsInput | string;
    startAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    endAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    totals?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    exceptions?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    integrityStatus?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    reviewedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    reviewedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    closedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    closedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type FinancialPeriodOrderByRelevanceInput = {
    fields: Prisma.FinancialPeriodOrderByRelevanceFieldEnum | Prisma.FinancialPeriodOrderByRelevanceFieldEnum[];
    sort: Prisma.SortOrder;
    search: string;
};
export type FinancialPeriodCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    periodKey?: Prisma.SortOrder;
    startAt?: Prisma.SortOrder;
    endAt?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    totals?: Prisma.SortOrder;
    exceptions?: Prisma.SortOrder;
    integrityStatus?: Prisma.SortOrder;
    reviewedByAccountId?: Prisma.SortOrder;
    reviewedAt?: Prisma.SortOrder;
    closedByAccountId?: Prisma.SortOrder;
    closedAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type FinancialPeriodAvgOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    reviewedByAccountId?: Prisma.SortOrder;
    closedByAccountId?: Prisma.SortOrder;
};
export type FinancialPeriodMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    periodKey?: Prisma.SortOrder;
    startAt?: Prisma.SortOrder;
    endAt?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    integrityStatus?: Prisma.SortOrder;
    reviewedByAccountId?: Prisma.SortOrder;
    reviewedAt?: Prisma.SortOrder;
    closedByAccountId?: Prisma.SortOrder;
    closedAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type FinancialPeriodMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    periodKey?: Prisma.SortOrder;
    startAt?: Prisma.SortOrder;
    endAt?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    integrityStatus?: Prisma.SortOrder;
    reviewedByAccountId?: Prisma.SortOrder;
    reviewedAt?: Prisma.SortOrder;
    closedByAccountId?: Prisma.SortOrder;
    closedAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type FinancialPeriodSumOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    reviewedByAccountId?: Prisma.SortOrder;
    closedByAccountId?: Prisma.SortOrder;
};
export type FinancialPeriodSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    publicId?: boolean;
    periodKey?: boolean;
    startAt?: boolean;
    endAt?: boolean;
    status?: boolean;
    totals?: boolean;
    exceptions?: boolean;
    integrityStatus?: boolean;
    reviewedByAccountId?: boolean;
    reviewedAt?: boolean;
    closedByAccountId?: boolean;
    closedAt?: boolean;
    createdAt?: boolean;
    updatedAt?: boolean;
}, ExtArgs["result"]["financialPeriod"]>;
export type FinancialPeriodSelectScalar = {
    id?: boolean;
    publicId?: boolean;
    periodKey?: boolean;
    startAt?: boolean;
    endAt?: boolean;
    status?: boolean;
    totals?: boolean;
    exceptions?: boolean;
    integrityStatus?: boolean;
    reviewedByAccountId?: boolean;
    reviewedAt?: boolean;
    closedByAccountId?: boolean;
    closedAt?: boolean;
    createdAt?: boolean;
    updatedAt?: boolean;
};
export type FinancialPeriodOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "publicId" | "periodKey" | "startAt" | "endAt" | "status" | "totals" | "exceptions" | "integrityStatus" | "reviewedByAccountId" | "reviewedAt" | "closedByAccountId" | "closedAt" | "createdAt" | "updatedAt", ExtArgs["result"]["financialPeriod"]>;
export type $FinancialPeriodPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "FinancialPeriod";
    objects: {};
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: bigint;
        publicId: string;
        periodKey: string;
        startAt: Date;
        endAt: Date;
        status: string;
        totals: runtime.JsonValue | null;
        exceptions: runtime.JsonValue | null;
        integrityStatus: string | null;
        reviewedByAccountId: bigint | null;
        reviewedAt: Date | null;
        closedByAccountId: bigint | null;
        closedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }, ExtArgs["result"]["financialPeriod"]>;
    composites: {};
};
export type FinancialPeriodGetPayload<S extends boolean | null | undefined | FinancialPeriodDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$FinancialPeriodPayload, S>;
export type FinancialPeriodCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<FinancialPeriodFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: FinancialPeriodCountAggregateInputType | true;
};
export interface FinancialPeriodDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['FinancialPeriod'];
        meta: {
            name: 'FinancialPeriod';
        };
    };
    findUnique<T extends FinancialPeriodFindUniqueArgs>(args: Prisma.SelectSubset<T, FinancialPeriodFindUniqueArgs<ExtArgs>>): Prisma.Prisma__FinancialPeriodClient<runtime.Types.Result.GetResult<Prisma.$FinancialPeriodPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends FinancialPeriodFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, FinancialPeriodFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__FinancialPeriodClient<runtime.Types.Result.GetResult<Prisma.$FinancialPeriodPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends FinancialPeriodFindFirstArgs>(args?: Prisma.SelectSubset<T, FinancialPeriodFindFirstArgs<ExtArgs>>): Prisma.Prisma__FinancialPeriodClient<runtime.Types.Result.GetResult<Prisma.$FinancialPeriodPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends FinancialPeriodFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, FinancialPeriodFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__FinancialPeriodClient<runtime.Types.Result.GetResult<Prisma.$FinancialPeriodPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends FinancialPeriodFindManyArgs>(args?: Prisma.SelectSubset<T, FinancialPeriodFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$FinancialPeriodPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends FinancialPeriodCreateArgs>(args: Prisma.SelectSubset<T, FinancialPeriodCreateArgs<ExtArgs>>): Prisma.Prisma__FinancialPeriodClient<runtime.Types.Result.GetResult<Prisma.$FinancialPeriodPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends FinancialPeriodCreateManyArgs>(args?: Prisma.SelectSubset<T, FinancialPeriodCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    delete<T extends FinancialPeriodDeleteArgs>(args: Prisma.SelectSubset<T, FinancialPeriodDeleteArgs<ExtArgs>>): Prisma.Prisma__FinancialPeriodClient<runtime.Types.Result.GetResult<Prisma.$FinancialPeriodPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends FinancialPeriodUpdateArgs>(args: Prisma.SelectSubset<T, FinancialPeriodUpdateArgs<ExtArgs>>): Prisma.Prisma__FinancialPeriodClient<runtime.Types.Result.GetResult<Prisma.$FinancialPeriodPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends FinancialPeriodDeleteManyArgs>(args?: Prisma.SelectSubset<T, FinancialPeriodDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends FinancialPeriodUpdateManyArgs>(args: Prisma.SelectSubset<T, FinancialPeriodUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    upsert<T extends FinancialPeriodUpsertArgs>(args: Prisma.SelectSubset<T, FinancialPeriodUpsertArgs<ExtArgs>>): Prisma.Prisma__FinancialPeriodClient<runtime.Types.Result.GetResult<Prisma.$FinancialPeriodPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends FinancialPeriodCountArgs>(args?: Prisma.Subset<T, FinancialPeriodCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], FinancialPeriodCountAggregateOutputType> : number>;
    aggregate<T extends FinancialPeriodAggregateArgs>(args: Prisma.Subset<T, FinancialPeriodAggregateArgs>): Prisma.PrismaPromise<GetFinancialPeriodAggregateType<T>>;
    groupBy<T extends FinancialPeriodGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: FinancialPeriodGroupByArgs['orderBy'];
    } : {
        orderBy?: FinancialPeriodGroupByArgs['orderBy'];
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
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, FinancialPeriodGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetFinancialPeriodGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: FinancialPeriodFieldRefs;
}
export interface Prisma__FinancialPeriodClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface FinancialPeriodFieldRefs {
    readonly id: Prisma.FieldRef<"FinancialPeriod", 'BigInt'>;
    readonly publicId: Prisma.FieldRef<"FinancialPeriod", 'String'>;
    readonly periodKey: Prisma.FieldRef<"FinancialPeriod", 'String'>;
    readonly startAt: Prisma.FieldRef<"FinancialPeriod", 'DateTime'>;
    readonly endAt: Prisma.FieldRef<"FinancialPeriod", 'DateTime'>;
    readonly status: Prisma.FieldRef<"FinancialPeriod", 'String'>;
    readonly totals: Prisma.FieldRef<"FinancialPeriod", 'Json'>;
    readonly exceptions: Prisma.FieldRef<"FinancialPeriod", 'Json'>;
    readonly integrityStatus: Prisma.FieldRef<"FinancialPeriod", 'String'>;
    readonly reviewedByAccountId: Prisma.FieldRef<"FinancialPeriod", 'BigInt'>;
    readonly reviewedAt: Prisma.FieldRef<"FinancialPeriod", 'DateTime'>;
    readonly closedByAccountId: Prisma.FieldRef<"FinancialPeriod", 'BigInt'>;
    readonly closedAt: Prisma.FieldRef<"FinancialPeriod", 'DateTime'>;
    readonly createdAt: Prisma.FieldRef<"FinancialPeriod", 'DateTime'>;
    readonly updatedAt: Prisma.FieldRef<"FinancialPeriod", 'DateTime'>;
}
export type FinancialPeriodFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.FinancialPeriodSelect<ExtArgs> | null;
    omit?: Prisma.FinancialPeriodOmit<ExtArgs> | null;
    where: Prisma.FinancialPeriodWhereUniqueInput;
};
export type FinancialPeriodFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.FinancialPeriodSelect<ExtArgs> | null;
    omit?: Prisma.FinancialPeriodOmit<ExtArgs> | null;
    where: Prisma.FinancialPeriodWhereUniqueInput;
};
export type FinancialPeriodFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.FinancialPeriodSelect<ExtArgs> | null;
    omit?: Prisma.FinancialPeriodOmit<ExtArgs> | null;
    where?: Prisma.FinancialPeriodWhereInput;
    orderBy?: Prisma.FinancialPeriodOrderByWithRelationInput | Prisma.FinancialPeriodOrderByWithRelationInput[];
    cursor?: Prisma.FinancialPeriodWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.FinancialPeriodScalarFieldEnum | Prisma.FinancialPeriodScalarFieldEnum[];
};
export type FinancialPeriodFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.FinancialPeriodSelect<ExtArgs> | null;
    omit?: Prisma.FinancialPeriodOmit<ExtArgs> | null;
    where?: Prisma.FinancialPeriodWhereInput;
    orderBy?: Prisma.FinancialPeriodOrderByWithRelationInput | Prisma.FinancialPeriodOrderByWithRelationInput[];
    cursor?: Prisma.FinancialPeriodWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.FinancialPeriodScalarFieldEnum | Prisma.FinancialPeriodScalarFieldEnum[];
};
export type FinancialPeriodFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.FinancialPeriodSelect<ExtArgs> | null;
    omit?: Prisma.FinancialPeriodOmit<ExtArgs> | null;
    where?: Prisma.FinancialPeriodWhereInput;
    orderBy?: Prisma.FinancialPeriodOrderByWithRelationInput | Prisma.FinancialPeriodOrderByWithRelationInput[];
    cursor?: Prisma.FinancialPeriodWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.FinancialPeriodScalarFieldEnum | Prisma.FinancialPeriodScalarFieldEnum[];
};
export type FinancialPeriodCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.FinancialPeriodSelect<ExtArgs> | null;
    omit?: Prisma.FinancialPeriodOmit<ExtArgs> | null;
    data: Prisma.XOR<Prisma.FinancialPeriodCreateInput, Prisma.FinancialPeriodUncheckedCreateInput>;
};
export type FinancialPeriodCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.FinancialPeriodCreateManyInput | Prisma.FinancialPeriodCreateManyInput[];
    skipDuplicates?: boolean;
};
export type FinancialPeriodUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.FinancialPeriodSelect<ExtArgs> | null;
    omit?: Prisma.FinancialPeriodOmit<ExtArgs> | null;
    data: Prisma.XOR<Prisma.FinancialPeriodUpdateInput, Prisma.FinancialPeriodUncheckedUpdateInput>;
    where: Prisma.FinancialPeriodWhereUniqueInput;
};
export type FinancialPeriodUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.FinancialPeriodUpdateManyMutationInput, Prisma.FinancialPeriodUncheckedUpdateManyInput>;
    where?: Prisma.FinancialPeriodWhereInput;
    limit?: number;
};
export type FinancialPeriodUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.FinancialPeriodSelect<ExtArgs> | null;
    omit?: Prisma.FinancialPeriodOmit<ExtArgs> | null;
    where: Prisma.FinancialPeriodWhereUniqueInput;
    create: Prisma.XOR<Prisma.FinancialPeriodCreateInput, Prisma.FinancialPeriodUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.FinancialPeriodUpdateInput, Prisma.FinancialPeriodUncheckedUpdateInput>;
};
export type FinancialPeriodDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.FinancialPeriodSelect<ExtArgs> | null;
    omit?: Prisma.FinancialPeriodOmit<ExtArgs> | null;
    where: Prisma.FinancialPeriodWhereUniqueInput;
};
export type FinancialPeriodDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.FinancialPeriodWhereInput;
    limit?: number;
};
export type FinancialPeriodDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.FinancialPeriodSelect<ExtArgs> | null;
    omit?: Prisma.FinancialPeriodOmit<ExtArgs> | null;
};
