import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type PayoutJobModel = runtime.Types.Result.DefaultSelection<Prisma.$PayoutJobPayload>;
export type AggregatePayoutJob = {
    _count: PayoutJobCountAggregateOutputType | null;
    _avg: PayoutJobAvgAggregateOutputType | null;
    _sum: PayoutJobSumAggregateOutputType | null;
    _min: PayoutJobMinAggregateOutputType | null;
    _max: PayoutJobMaxAggregateOutputType | null;
};
export type PayoutJobAvgAggregateOutputType = {
    id: number | null;
    payoutId: number | null;
    attempts: number | null;
};
export type PayoutJobSumAggregateOutputType = {
    id: bigint | null;
    payoutId: bigint | null;
    attempts: number | null;
};
export type PayoutJobMinAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    payoutId: bigint | null;
    status: string | null;
    attempts: number | null;
    nextAttemptAt: Date | null;
    lastError: string | null;
    lockedAt: Date | null;
    lockedBy: string | null;
    createdAt: Date | null;
    updatedAt: Date | null;
};
export type PayoutJobMaxAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    payoutId: bigint | null;
    status: string | null;
    attempts: number | null;
    nextAttemptAt: Date | null;
    lastError: string | null;
    lockedAt: Date | null;
    lockedBy: string | null;
    createdAt: Date | null;
    updatedAt: Date | null;
};
export type PayoutJobCountAggregateOutputType = {
    id: number;
    publicId: number;
    payoutId: number;
    status: number;
    attempts: number;
    nextAttemptAt: number;
    lastError: number;
    lockedAt: number;
    lockedBy: number;
    createdAt: number;
    updatedAt: number;
    _all: number;
};
export type PayoutJobAvgAggregateInputType = {
    id?: true;
    payoutId?: true;
    attempts?: true;
};
export type PayoutJobSumAggregateInputType = {
    id?: true;
    payoutId?: true;
    attempts?: true;
};
export type PayoutJobMinAggregateInputType = {
    id?: true;
    publicId?: true;
    payoutId?: true;
    status?: true;
    attempts?: true;
    nextAttemptAt?: true;
    lastError?: true;
    lockedAt?: true;
    lockedBy?: true;
    createdAt?: true;
    updatedAt?: true;
};
export type PayoutJobMaxAggregateInputType = {
    id?: true;
    publicId?: true;
    payoutId?: true;
    status?: true;
    attempts?: true;
    nextAttemptAt?: true;
    lastError?: true;
    lockedAt?: true;
    lockedBy?: true;
    createdAt?: true;
    updatedAt?: true;
};
export type PayoutJobCountAggregateInputType = {
    id?: true;
    publicId?: true;
    payoutId?: true;
    status?: true;
    attempts?: true;
    nextAttemptAt?: true;
    lastError?: true;
    lockedAt?: true;
    lockedBy?: true;
    createdAt?: true;
    updatedAt?: true;
    _all?: true;
};
export type PayoutJobAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.PayoutJobWhereInput;
    orderBy?: Prisma.PayoutJobOrderByWithRelationInput | Prisma.PayoutJobOrderByWithRelationInput[];
    cursor?: Prisma.PayoutJobWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | PayoutJobCountAggregateInputType;
    _avg?: PayoutJobAvgAggregateInputType;
    _sum?: PayoutJobSumAggregateInputType;
    _min?: PayoutJobMinAggregateInputType;
    _max?: PayoutJobMaxAggregateInputType;
};
export type GetPayoutJobAggregateType<T extends PayoutJobAggregateArgs> = {
    [P in keyof T & keyof AggregatePayoutJob]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregatePayoutJob[P]> : Prisma.GetScalarType<T[P], AggregatePayoutJob[P]>;
};
export type PayoutJobGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.PayoutJobWhereInput;
    orderBy?: Prisma.PayoutJobOrderByWithAggregationInput | Prisma.PayoutJobOrderByWithAggregationInput[];
    by: Prisma.PayoutJobScalarFieldEnum[] | Prisma.PayoutJobScalarFieldEnum;
    having?: Prisma.PayoutJobScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: PayoutJobCountAggregateInputType | true;
    _avg?: PayoutJobAvgAggregateInputType;
    _sum?: PayoutJobSumAggregateInputType;
    _min?: PayoutJobMinAggregateInputType;
    _max?: PayoutJobMaxAggregateInputType;
};
export type PayoutJobGroupByOutputType = {
    id: bigint;
    publicId: string;
    payoutId: bigint;
    status: string;
    attempts: number;
    nextAttemptAt: Date;
    lastError: string | null;
    lockedAt: Date | null;
    lockedBy: string | null;
    createdAt: Date;
    updatedAt: Date;
    _count: PayoutJobCountAggregateOutputType | null;
    _avg: PayoutJobAvgAggregateOutputType | null;
    _sum: PayoutJobSumAggregateOutputType | null;
    _min: PayoutJobMinAggregateOutputType | null;
    _max: PayoutJobMaxAggregateOutputType | null;
};
export type GetPayoutJobGroupByPayload<T extends PayoutJobGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<PayoutJobGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof PayoutJobGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], PayoutJobGroupByOutputType[P]> : Prisma.GetScalarType<T[P], PayoutJobGroupByOutputType[P]>;
}>>;
export type PayoutJobWhereInput = {
    AND?: Prisma.PayoutJobWhereInput | Prisma.PayoutJobWhereInput[];
    OR?: Prisma.PayoutJobWhereInput[];
    NOT?: Prisma.PayoutJobWhereInput | Prisma.PayoutJobWhereInput[];
    id?: Prisma.BigIntFilter<"PayoutJob"> | bigint | number;
    publicId?: Prisma.StringFilter<"PayoutJob"> | string;
    payoutId?: Prisma.BigIntFilter<"PayoutJob"> | bigint | number;
    status?: Prisma.StringFilter<"PayoutJob"> | string;
    attempts?: Prisma.IntFilter<"PayoutJob"> | number;
    nextAttemptAt?: Prisma.DateTimeFilter<"PayoutJob"> | Date | string;
    lastError?: Prisma.StringNullableFilter<"PayoutJob"> | string | null;
    lockedAt?: Prisma.DateTimeNullableFilter<"PayoutJob"> | Date | string | null;
    lockedBy?: Prisma.StringNullableFilter<"PayoutJob"> | string | null;
    createdAt?: Prisma.DateTimeFilter<"PayoutJob"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"PayoutJob"> | Date | string;
    payout?: Prisma.XOR<Prisma.PayoutScalarRelationFilter, Prisma.PayoutWhereInput>;
};
export type PayoutJobOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    payoutId?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    attempts?: Prisma.SortOrder;
    nextAttemptAt?: Prisma.SortOrder;
    lastError?: Prisma.SortOrderInput | Prisma.SortOrder;
    lockedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    lockedBy?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
    payout?: Prisma.PayoutOrderByWithRelationInput;
    _relevance?: Prisma.PayoutJobOrderByRelevanceInput;
};
export type PayoutJobWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number;
    publicId?: string;
    payoutId?: bigint | number;
    AND?: Prisma.PayoutJobWhereInput | Prisma.PayoutJobWhereInput[];
    OR?: Prisma.PayoutJobWhereInput[];
    NOT?: Prisma.PayoutJobWhereInput | Prisma.PayoutJobWhereInput[];
    status?: Prisma.StringFilter<"PayoutJob"> | string;
    attempts?: Prisma.IntFilter<"PayoutJob"> | number;
    nextAttemptAt?: Prisma.DateTimeFilter<"PayoutJob"> | Date | string;
    lastError?: Prisma.StringNullableFilter<"PayoutJob"> | string | null;
    lockedAt?: Prisma.DateTimeNullableFilter<"PayoutJob"> | Date | string | null;
    lockedBy?: Prisma.StringNullableFilter<"PayoutJob"> | string | null;
    createdAt?: Prisma.DateTimeFilter<"PayoutJob"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"PayoutJob"> | Date | string;
    payout?: Prisma.XOR<Prisma.PayoutScalarRelationFilter, Prisma.PayoutWhereInput>;
}, "id" | "publicId" | "payoutId">;
export type PayoutJobOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    payoutId?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    attempts?: Prisma.SortOrder;
    nextAttemptAt?: Prisma.SortOrder;
    lastError?: Prisma.SortOrderInput | Prisma.SortOrder;
    lockedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    lockedBy?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
    _count?: Prisma.PayoutJobCountOrderByAggregateInput;
    _avg?: Prisma.PayoutJobAvgOrderByAggregateInput;
    _max?: Prisma.PayoutJobMaxOrderByAggregateInput;
    _min?: Prisma.PayoutJobMinOrderByAggregateInput;
    _sum?: Prisma.PayoutJobSumOrderByAggregateInput;
};
export type PayoutJobScalarWhereWithAggregatesInput = {
    AND?: Prisma.PayoutJobScalarWhereWithAggregatesInput | Prisma.PayoutJobScalarWhereWithAggregatesInput[];
    OR?: Prisma.PayoutJobScalarWhereWithAggregatesInput[];
    NOT?: Prisma.PayoutJobScalarWhereWithAggregatesInput | Prisma.PayoutJobScalarWhereWithAggregatesInput[];
    id?: Prisma.BigIntWithAggregatesFilter<"PayoutJob"> | bigint | number;
    publicId?: Prisma.StringWithAggregatesFilter<"PayoutJob"> | string;
    payoutId?: Prisma.BigIntWithAggregatesFilter<"PayoutJob"> | bigint | number;
    status?: Prisma.StringWithAggregatesFilter<"PayoutJob"> | string;
    attempts?: Prisma.IntWithAggregatesFilter<"PayoutJob"> | number;
    nextAttemptAt?: Prisma.DateTimeWithAggregatesFilter<"PayoutJob"> | Date | string;
    lastError?: Prisma.StringNullableWithAggregatesFilter<"PayoutJob"> | string | null;
    lockedAt?: Prisma.DateTimeNullableWithAggregatesFilter<"PayoutJob"> | Date | string | null;
    lockedBy?: Prisma.StringNullableWithAggregatesFilter<"PayoutJob"> | string | null;
    createdAt?: Prisma.DateTimeWithAggregatesFilter<"PayoutJob"> | Date | string;
    updatedAt?: Prisma.DateTimeWithAggregatesFilter<"PayoutJob"> | Date | string;
};
export type PayoutJobCreateInput = {
    id?: bigint | number;
    publicId?: string;
    status?: string;
    attempts?: number;
    nextAttemptAt?: Date | string;
    lastError?: string | null;
    lockedAt?: Date | string | null;
    lockedBy?: string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    payout: Prisma.PayoutCreateNestedOneWithoutJobInput;
};
export type PayoutJobUncheckedCreateInput = {
    id?: bigint | number;
    publicId?: string;
    payoutId: bigint | number;
    status?: string;
    attempts?: number;
    nextAttemptAt?: Date | string;
    lastError?: string | null;
    lockedAt?: Date | string | null;
    lockedBy?: string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type PayoutJobUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    attempts?: Prisma.IntFieldUpdateOperationsInput | number;
    nextAttemptAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    lastError?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    lockedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    lockedBy?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    payout?: Prisma.PayoutUpdateOneRequiredWithoutJobNestedInput;
};
export type PayoutJobUncheckedUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    payoutId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    attempts?: Prisma.IntFieldUpdateOperationsInput | number;
    nextAttemptAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    lastError?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    lockedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    lockedBy?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PayoutJobCreateManyInput = {
    id?: bigint | number;
    publicId?: string;
    payoutId: bigint | number;
    status?: string;
    attempts?: number;
    nextAttemptAt?: Date | string;
    lastError?: string | null;
    lockedAt?: Date | string | null;
    lockedBy?: string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type PayoutJobUpdateManyMutationInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    attempts?: Prisma.IntFieldUpdateOperationsInput | number;
    nextAttemptAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    lastError?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    lockedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    lockedBy?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PayoutJobUncheckedUpdateManyInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    payoutId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    attempts?: Prisma.IntFieldUpdateOperationsInput | number;
    nextAttemptAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    lastError?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    lockedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    lockedBy?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PayoutJobNullableScalarRelationFilter = {
    is?: Prisma.PayoutJobWhereInput | null;
    isNot?: Prisma.PayoutJobWhereInput | null;
};
export type PayoutJobOrderByRelevanceInput = {
    fields: Prisma.PayoutJobOrderByRelevanceFieldEnum | Prisma.PayoutJobOrderByRelevanceFieldEnum[];
    sort: Prisma.SortOrder;
    search: string;
};
export type PayoutJobCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    payoutId?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    attempts?: Prisma.SortOrder;
    nextAttemptAt?: Prisma.SortOrder;
    lastError?: Prisma.SortOrder;
    lockedAt?: Prisma.SortOrder;
    lockedBy?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type PayoutJobAvgOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    payoutId?: Prisma.SortOrder;
    attempts?: Prisma.SortOrder;
};
export type PayoutJobMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    payoutId?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    attempts?: Prisma.SortOrder;
    nextAttemptAt?: Prisma.SortOrder;
    lastError?: Prisma.SortOrder;
    lockedAt?: Prisma.SortOrder;
    lockedBy?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type PayoutJobMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    payoutId?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    attempts?: Prisma.SortOrder;
    nextAttemptAt?: Prisma.SortOrder;
    lastError?: Prisma.SortOrder;
    lockedAt?: Prisma.SortOrder;
    lockedBy?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type PayoutJobSumOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    payoutId?: Prisma.SortOrder;
    attempts?: Prisma.SortOrder;
};
export type PayoutJobCreateNestedOneWithoutPayoutInput = {
    create?: Prisma.XOR<Prisma.PayoutJobCreateWithoutPayoutInput, Prisma.PayoutJobUncheckedCreateWithoutPayoutInput>;
    connectOrCreate?: Prisma.PayoutJobCreateOrConnectWithoutPayoutInput;
    connect?: Prisma.PayoutJobWhereUniqueInput;
};
export type PayoutJobUncheckedCreateNestedOneWithoutPayoutInput = {
    create?: Prisma.XOR<Prisma.PayoutJobCreateWithoutPayoutInput, Prisma.PayoutJobUncheckedCreateWithoutPayoutInput>;
    connectOrCreate?: Prisma.PayoutJobCreateOrConnectWithoutPayoutInput;
    connect?: Prisma.PayoutJobWhereUniqueInput;
};
export type PayoutJobUpdateOneWithoutPayoutNestedInput = {
    create?: Prisma.XOR<Prisma.PayoutJobCreateWithoutPayoutInput, Prisma.PayoutJobUncheckedCreateWithoutPayoutInput>;
    connectOrCreate?: Prisma.PayoutJobCreateOrConnectWithoutPayoutInput;
    upsert?: Prisma.PayoutJobUpsertWithoutPayoutInput;
    disconnect?: Prisma.PayoutJobWhereInput | boolean;
    delete?: Prisma.PayoutJobWhereInput | boolean;
    connect?: Prisma.PayoutJobWhereUniqueInput;
    update?: Prisma.XOR<Prisma.XOR<Prisma.PayoutJobUpdateToOneWithWhereWithoutPayoutInput, Prisma.PayoutJobUpdateWithoutPayoutInput>, Prisma.PayoutJobUncheckedUpdateWithoutPayoutInput>;
};
export type PayoutJobUncheckedUpdateOneWithoutPayoutNestedInput = {
    create?: Prisma.XOR<Prisma.PayoutJobCreateWithoutPayoutInput, Prisma.PayoutJobUncheckedCreateWithoutPayoutInput>;
    connectOrCreate?: Prisma.PayoutJobCreateOrConnectWithoutPayoutInput;
    upsert?: Prisma.PayoutJobUpsertWithoutPayoutInput;
    disconnect?: Prisma.PayoutJobWhereInput | boolean;
    delete?: Prisma.PayoutJobWhereInput | boolean;
    connect?: Prisma.PayoutJobWhereUniqueInput;
    update?: Prisma.XOR<Prisma.XOR<Prisma.PayoutJobUpdateToOneWithWhereWithoutPayoutInput, Prisma.PayoutJobUpdateWithoutPayoutInput>, Prisma.PayoutJobUncheckedUpdateWithoutPayoutInput>;
};
export type PayoutJobCreateWithoutPayoutInput = {
    id?: bigint | number;
    publicId?: string;
    status?: string;
    attempts?: number;
    nextAttemptAt?: Date | string;
    lastError?: string | null;
    lockedAt?: Date | string | null;
    lockedBy?: string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type PayoutJobUncheckedCreateWithoutPayoutInput = {
    id?: bigint | number;
    publicId?: string;
    status?: string;
    attempts?: number;
    nextAttemptAt?: Date | string;
    lastError?: string | null;
    lockedAt?: Date | string | null;
    lockedBy?: string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type PayoutJobCreateOrConnectWithoutPayoutInput = {
    where: Prisma.PayoutJobWhereUniqueInput;
    create: Prisma.XOR<Prisma.PayoutJobCreateWithoutPayoutInput, Prisma.PayoutJobUncheckedCreateWithoutPayoutInput>;
};
export type PayoutJobUpsertWithoutPayoutInput = {
    update: Prisma.XOR<Prisma.PayoutJobUpdateWithoutPayoutInput, Prisma.PayoutJobUncheckedUpdateWithoutPayoutInput>;
    create: Prisma.XOR<Prisma.PayoutJobCreateWithoutPayoutInput, Prisma.PayoutJobUncheckedCreateWithoutPayoutInput>;
    where?: Prisma.PayoutJobWhereInput;
};
export type PayoutJobUpdateToOneWithWhereWithoutPayoutInput = {
    where?: Prisma.PayoutJobWhereInput;
    data: Prisma.XOR<Prisma.PayoutJobUpdateWithoutPayoutInput, Prisma.PayoutJobUncheckedUpdateWithoutPayoutInput>;
};
export type PayoutJobUpdateWithoutPayoutInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    attempts?: Prisma.IntFieldUpdateOperationsInput | number;
    nextAttemptAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    lastError?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    lockedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    lockedBy?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PayoutJobUncheckedUpdateWithoutPayoutInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    attempts?: Prisma.IntFieldUpdateOperationsInput | number;
    nextAttemptAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    lastError?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    lockedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    lockedBy?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PayoutJobSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    publicId?: boolean;
    payoutId?: boolean;
    status?: boolean;
    attempts?: boolean;
    nextAttemptAt?: boolean;
    lastError?: boolean;
    lockedAt?: boolean;
    lockedBy?: boolean;
    createdAt?: boolean;
    updatedAt?: boolean;
    payout?: boolean | Prisma.PayoutDefaultArgs<ExtArgs>;
}, ExtArgs["result"]["payoutJob"]>;
export type PayoutJobSelectScalar = {
    id?: boolean;
    publicId?: boolean;
    payoutId?: boolean;
    status?: boolean;
    attempts?: boolean;
    nextAttemptAt?: boolean;
    lastError?: boolean;
    lockedAt?: boolean;
    lockedBy?: boolean;
    createdAt?: boolean;
    updatedAt?: boolean;
};
export type PayoutJobOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "publicId" | "payoutId" | "status" | "attempts" | "nextAttemptAt" | "lastError" | "lockedAt" | "lockedBy" | "createdAt" | "updatedAt", ExtArgs["result"]["payoutJob"]>;
export type PayoutJobInclude<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    payout?: boolean | Prisma.PayoutDefaultArgs<ExtArgs>;
};
export type $PayoutJobPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "PayoutJob";
    objects: {
        payout: Prisma.$PayoutPayload<ExtArgs>;
    };
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: bigint;
        publicId: string;
        payoutId: bigint;
        status: string;
        attempts: number;
        nextAttemptAt: Date;
        lastError: string | null;
        lockedAt: Date | null;
        lockedBy: string | null;
        createdAt: Date;
        updatedAt: Date;
    }, ExtArgs["result"]["payoutJob"]>;
    composites: {};
};
export type PayoutJobGetPayload<S extends boolean | null | undefined | PayoutJobDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$PayoutJobPayload, S>;
export type PayoutJobCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<PayoutJobFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: PayoutJobCountAggregateInputType | true;
};
export interface PayoutJobDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['PayoutJob'];
        meta: {
            name: 'PayoutJob';
        };
    };
    findUnique<T extends PayoutJobFindUniqueArgs>(args: Prisma.SelectSubset<T, PayoutJobFindUniqueArgs<ExtArgs>>): Prisma.Prisma__PayoutJobClient<runtime.Types.Result.GetResult<Prisma.$PayoutJobPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends PayoutJobFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, PayoutJobFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__PayoutJobClient<runtime.Types.Result.GetResult<Prisma.$PayoutJobPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends PayoutJobFindFirstArgs>(args?: Prisma.SelectSubset<T, PayoutJobFindFirstArgs<ExtArgs>>): Prisma.Prisma__PayoutJobClient<runtime.Types.Result.GetResult<Prisma.$PayoutJobPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends PayoutJobFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, PayoutJobFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__PayoutJobClient<runtime.Types.Result.GetResult<Prisma.$PayoutJobPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends PayoutJobFindManyArgs>(args?: Prisma.SelectSubset<T, PayoutJobFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$PayoutJobPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends PayoutJobCreateArgs>(args: Prisma.SelectSubset<T, PayoutJobCreateArgs<ExtArgs>>): Prisma.Prisma__PayoutJobClient<runtime.Types.Result.GetResult<Prisma.$PayoutJobPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends PayoutJobCreateManyArgs>(args?: Prisma.SelectSubset<T, PayoutJobCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    delete<T extends PayoutJobDeleteArgs>(args: Prisma.SelectSubset<T, PayoutJobDeleteArgs<ExtArgs>>): Prisma.Prisma__PayoutJobClient<runtime.Types.Result.GetResult<Prisma.$PayoutJobPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends PayoutJobUpdateArgs>(args: Prisma.SelectSubset<T, PayoutJobUpdateArgs<ExtArgs>>): Prisma.Prisma__PayoutJobClient<runtime.Types.Result.GetResult<Prisma.$PayoutJobPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends PayoutJobDeleteManyArgs>(args?: Prisma.SelectSubset<T, PayoutJobDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends PayoutJobUpdateManyArgs>(args: Prisma.SelectSubset<T, PayoutJobUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    upsert<T extends PayoutJobUpsertArgs>(args: Prisma.SelectSubset<T, PayoutJobUpsertArgs<ExtArgs>>): Prisma.Prisma__PayoutJobClient<runtime.Types.Result.GetResult<Prisma.$PayoutJobPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends PayoutJobCountArgs>(args?: Prisma.Subset<T, PayoutJobCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], PayoutJobCountAggregateOutputType> : number>;
    aggregate<T extends PayoutJobAggregateArgs>(args: Prisma.Subset<T, PayoutJobAggregateArgs>): Prisma.PrismaPromise<GetPayoutJobAggregateType<T>>;
    groupBy<T extends PayoutJobGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: PayoutJobGroupByArgs['orderBy'];
    } : {
        orderBy?: PayoutJobGroupByArgs['orderBy'];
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
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, PayoutJobGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPayoutJobGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: PayoutJobFieldRefs;
}
export interface Prisma__PayoutJobClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    payout<T extends Prisma.PayoutDefaultArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.PayoutDefaultArgs<ExtArgs>>): Prisma.Prisma__PayoutClient<runtime.Types.Result.GetResult<Prisma.$PayoutPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>;
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface PayoutJobFieldRefs {
    readonly id: Prisma.FieldRef<"PayoutJob", 'BigInt'>;
    readonly publicId: Prisma.FieldRef<"PayoutJob", 'String'>;
    readonly payoutId: Prisma.FieldRef<"PayoutJob", 'BigInt'>;
    readonly status: Prisma.FieldRef<"PayoutJob", 'String'>;
    readonly attempts: Prisma.FieldRef<"PayoutJob", 'Int'>;
    readonly nextAttemptAt: Prisma.FieldRef<"PayoutJob", 'DateTime'>;
    readonly lastError: Prisma.FieldRef<"PayoutJob", 'String'>;
    readonly lockedAt: Prisma.FieldRef<"PayoutJob", 'DateTime'>;
    readonly lockedBy: Prisma.FieldRef<"PayoutJob", 'String'>;
    readonly createdAt: Prisma.FieldRef<"PayoutJob", 'DateTime'>;
    readonly updatedAt: Prisma.FieldRef<"PayoutJob", 'DateTime'>;
}
export type PayoutJobFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutJobSelect<ExtArgs> | null;
    omit?: Prisma.PayoutJobOmit<ExtArgs> | null;
    include?: Prisma.PayoutJobInclude<ExtArgs> | null;
    where: Prisma.PayoutJobWhereUniqueInput;
};
export type PayoutJobFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutJobSelect<ExtArgs> | null;
    omit?: Prisma.PayoutJobOmit<ExtArgs> | null;
    include?: Prisma.PayoutJobInclude<ExtArgs> | null;
    where: Prisma.PayoutJobWhereUniqueInput;
};
export type PayoutJobFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutJobSelect<ExtArgs> | null;
    omit?: Prisma.PayoutJobOmit<ExtArgs> | null;
    include?: Prisma.PayoutJobInclude<ExtArgs> | null;
    where?: Prisma.PayoutJobWhereInput;
    orderBy?: Prisma.PayoutJobOrderByWithRelationInput | Prisma.PayoutJobOrderByWithRelationInput[];
    cursor?: Prisma.PayoutJobWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.PayoutJobScalarFieldEnum | Prisma.PayoutJobScalarFieldEnum[];
};
export type PayoutJobFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutJobSelect<ExtArgs> | null;
    omit?: Prisma.PayoutJobOmit<ExtArgs> | null;
    include?: Prisma.PayoutJobInclude<ExtArgs> | null;
    where?: Prisma.PayoutJobWhereInput;
    orderBy?: Prisma.PayoutJobOrderByWithRelationInput | Prisma.PayoutJobOrderByWithRelationInput[];
    cursor?: Prisma.PayoutJobWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.PayoutJobScalarFieldEnum | Prisma.PayoutJobScalarFieldEnum[];
};
export type PayoutJobFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutJobSelect<ExtArgs> | null;
    omit?: Prisma.PayoutJobOmit<ExtArgs> | null;
    include?: Prisma.PayoutJobInclude<ExtArgs> | null;
    where?: Prisma.PayoutJobWhereInput;
    orderBy?: Prisma.PayoutJobOrderByWithRelationInput | Prisma.PayoutJobOrderByWithRelationInput[];
    cursor?: Prisma.PayoutJobWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.PayoutJobScalarFieldEnum | Prisma.PayoutJobScalarFieldEnum[];
};
export type PayoutJobCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutJobSelect<ExtArgs> | null;
    omit?: Prisma.PayoutJobOmit<ExtArgs> | null;
    include?: Prisma.PayoutJobInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.PayoutJobCreateInput, Prisma.PayoutJobUncheckedCreateInput>;
};
export type PayoutJobCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.PayoutJobCreateManyInput | Prisma.PayoutJobCreateManyInput[];
    skipDuplicates?: boolean;
};
export type PayoutJobUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutJobSelect<ExtArgs> | null;
    omit?: Prisma.PayoutJobOmit<ExtArgs> | null;
    include?: Prisma.PayoutJobInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.PayoutJobUpdateInput, Prisma.PayoutJobUncheckedUpdateInput>;
    where: Prisma.PayoutJobWhereUniqueInput;
};
export type PayoutJobUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.PayoutJobUpdateManyMutationInput, Prisma.PayoutJobUncheckedUpdateManyInput>;
    where?: Prisma.PayoutJobWhereInput;
    limit?: number;
};
export type PayoutJobUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutJobSelect<ExtArgs> | null;
    omit?: Prisma.PayoutJobOmit<ExtArgs> | null;
    include?: Prisma.PayoutJobInclude<ExtArgs> | null;
    where: Prisma.PayoutJobWhereUniqueInput;
    create: Prisma.XOR<Prisma.PayoutJobCreateInput, Prisma.PayoutJobUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.PayoutJobUpdateInput, Prisma.PayoutJobUncheckedUpdateInput>;
};
export type PayoutJobDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutJobSelect<ExtArgs> | null;
    omit?: Prisma.PayoutJobOmit<ExtArgs> | null;
    include?: Prisma.PayoutJobInclude<ExtArgs> | null;
    where: Prisma.PayoutJobWhereUniqueInput;
};
export type PayoutJobDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.PayoutJobWhereInput;
    limit?: number;
};
export type PayoutJobDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutJobSelect<ExtArgs> | null;
    omit?: Prisma.PayoutJobOmit<ExtArgs> | null;
    include?: Prisma.PayoutJobInclude<ExtArgs> | null;
};
