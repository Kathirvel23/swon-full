import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type PayoutAttemptModel = runtime.Types.Result.DefaultSelection<Prisma.$PayoutAttemptPayload>;
export type AggregatePayoutAttempt = {
    _count: PayoutAttemptCountAggregateOutputType | null;
    _avg: PayoutAttemptAvgAggregateOutputType | null;
    _sum: PayoutAttemptSumAggregateOutputType | null;
    _min: PayoutAttemptMinAggregateOutputType | null;
    _max: PayoutAttemptMaxAggregateOutputType | null;
};
export type PayoutAttemptAvgAggregateOutputType = {
    id: number | null;
    payoutId: number | null;
    attemptNo: number | null;
};
export type PayoutAttemptSumAggregateOutputType = {
    id: bigint | null;
    payoutId: bigint | null;
    attemptNo: number | null;
};
export type PayoutAttemptMinAggregateOutputType = {
    id: bigint | null;
    payoutId: bigint | null;
    attemptNo: number | null;
    status: string | null;
    providerRef: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    createdAt: Date | null;
};
export type PayoutAttemptMaxAggregateOutputType = {
    id: bigint | null;
    payoutId: bigint | null;
    attemptNo: number | null;
    status: string | null;
    providerRef: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    createdAt: Date | null;
};
export type PayoutAttemptCountAggregateOutputType = {
    id: number;
    payoutId: number;
    attemptNo: number;
    status: number;
    providerRef: number;
    errorCode: number;
    errorMessage: number;
    createdAt: number;
    _all: number;
};
export type PayoutAttemptAvgAggregateInputType = {
    id?: true;
    payoutId?: true;
    attemptNo?: true;
};
export type PayoutAttemptSumAggregateInputType = {
    id?: true;
    payoutId?: true;
    attemptNo?: true;
};
export type PayoutAttemptMinAggregateInputType = {
    id?: true;
    payoutId?: true;
    attemptNo?: true;
    status?: true;
    providerRef?: true;
    errorCode?: true;
    errorMessage?: true;
    createdAt?: true;
};
export type PayoutAttemptMaxAggregateInputType = {
    id?: true;
    payoutId?: true;
    attemptNo?: true;
    status?: true;
    providerRef?: true;
    errorCode?: true;
    errorMessage?: true;
    createdAt?: true;
};
export type PayoutAttemptCountAggregateInputType = {
    id?: true;
    payoutId?: true;
    attemptNo?: true;
    status?: true;
    providerRef?: true;
    errorCode?: true;
    errorMessage?: true;
    createdAt?: true;
    _all?: true;
};
export type PayoutAttemptAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.PayoutAttemptWhereInput;
    orderBy?: Prisma.PayoutAttemptOrderByWithRelationInput | Prisma.PayoutAttemptOrderByWithRelationInput[];
    cursor?: Prisma.PayoutAttemptWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | PayoutAttemptCountAggregateInputType;
    _avg?: PayoutAttemptAvgAggregateInputType;
    _sum?: PayoutAttemptSumAggregateInputType;
    _min?: PayoutAttemptMinAggregateInputType;
    _max?: PayoutAttemptMaxAggregateInputType;
};
export type GetPayoutAttemptAggregateType<T extends PayoutAttemptAggregateArgs> = {
    [P in keyof T & keyof AggregatePayoutAttempt]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregatePayoutAttempt[P]> : Prisma.GetScalarType<T[P], AggregatePayoutAttempt[P]>;
};
export type PayoutAttemptGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.PayoutAttemptWhereInput;
    orderBy?: Prisma.PayoutAttemptOrderByWithAggregationInput | Prisma.PayoutAttemptOrderByWithAggregationInput[];
    by: Prisma.PayoutAttemptScalarFieldEnum[] | Prisma.PayoutAttemptScalarFieldEnum;
    having?: Prisma.PayoutAttemptScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: PayoutAttemptCountAggregateInputType | true;
    _avg?: PayoutAttemptAvgAggregateInputType;
    _sum?: PayoutAttemptSumAggregateInputType;
    _min?: PayoutAttemptMinAggregateInputType;
    _max?: PayoutAttemptMaxAggregateInputType;
};
export type PayoutAttemptGroupByOutputType = {
    id: bigint;
    payoutId: bigint;
    attemptNo: number;
    status: string;
    providerRef: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    createdAt: Date;
    _count: PayoutAttemptCountAggregateOutputType | null;
    _avg: PayoutAttemptAvgAggregateOutputType | null;
    _sum: PayoutAttemptSumAggregateOutputType | null;
    _min: PayoutAttemptMinAggregateOutputType | null;
    _max: PayoutAttemptMaxAggregateOutputType | null;
};
export type GetPayoutAttemptGroupByPayload<T extends PayoutAttemptGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<PayoutAttemptGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof PayoutAttemptGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], PayoutAttemptGroupByOutputType[P]> : Prisma.GetScalarType<T[P], PayoutAttemptGroupByOutputType[P]>;
}>>;
export type PayoutAttemptWhereInput = {
    AND?: Prisma.PayoutAttemptWhereInput | Prisma.PayoutAttemptWhereInput[];
    OR?: Prisma.PayoutAttemptWhereInput[];
    NOT?: Prisma.PayoutAttemptWhereInput | Prisma.PayoutAttemptWhereInput[];
    id?: Prisma.BigIntFilter<"PayoutAttempt"> | bigint | number;
    payoutId?: Prisma.BigIntFilter<"PayoutAttempt"> | bigint | number;
    attemptNo?: Prisma.IntFilter<"PayoutAttempt"> | number;
    status?: Prisma.StringFilter<"PayoutAttempt"> | string;
    providerRef?: Prisma.StringNullableFilter<"PayoutAttempt"> | string | null;
    errorCode?: Prisma.StringNullableFilter<"PayoutAttempt"> | string | null;
    errorMessage?: Prisma.StringNullableFilter<"PayoutAttempt"> | string | null;
    createdAt?: Prisma.DateTimeFilter<"PayoutAttempt"> | Date | string;
    payout?: Prisma.XOR<Prisma.PayoutScalarRelationFilter, Prisma.PayoutWhereInput>;
};
export type PayoutAttemptOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    payoutId?: Prisma.SortOrder;
    attemptNo?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    providerRef?: Prisma.SortOrderInput | Prisma.SortOrder;
    errorCode?: Prisma.SortOrderInput | Prisma.SortOrder;
    errorMessage?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    payout?: Prisma.PayoutOrderByWithRelationInput;
    _relevance?: Prisma.PayoutAttemptOrderByRelevanceInput;
};
export type PayoutAttemptWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number;
    payoutId_attemptNo?: Prisma.PayoutAttemptPayoutIdAttemptNoCompoundUniqueInput;
    AND?: Prisma.PayoutAttemptWhereInput | Prisma.PayoutAttemptWhereInput[];
    OR?: Prisma.PayoutAttemptWhereInput[];
    NOT?: Prisma.PayoutAttemptWhereInput | Prisma.PayoutAttemptWhereInput[];
    payoutId?: Prisma.BigIntFilter<"PayoutAttempt"> | bigint | number;
    attemptNo?: Prisma.IntFilter<"PayoutAttempt"> | number;
    status?: Prisma.StringFilter<"PayoutAttempt"> | string;
    providerRef?: Prisma.StringNullableFilter<"PayoutAttempt"> | string | null;
    errorCode?: Prisma.StringNullableFilter<"PayoutAttempt"> | string | null;
    errorMessage?: Prisma.StringNullableFilter<"PayoutAttempt"> | string | null;
    createdAt?: Prisma.DateTimeFilter<"PayoutAttempt"> | Date | string;
    payout?: Prisma.XOR<Prisma.PayoutScalarRelationFilter, Prisma.PayoutWhereInput>;
}, "id" | "payoutId_attemptNo">;
export type PayoutAttemptOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    payoutId?: Prisma.SortOrder;
    attemptNo?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    providerRef?: Prisma.SortOrderInput | Prisma.SortOrder;
    errorCode?: Prisma.SortOrderInput | Prisma.SortOrder;
    errorMessage?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    _count?: Prisma.PayoutAttemptCountOrderByAggregateInput;
    _avg?: Prisma.PayoutAttemptAvgOrderByAggregateInput;
    _max?: Prisma.PayoutAttemptMaxOrderByAggregateInput;
    _min?: Prisma.PayoutAttemptMinOrderByAggregateInput;
    _sum?: Prisma.PayoutAttemptSumOrderByAggregateInput;
};
export type PayoutAttemptScalarWhereWithAggregatesInput = {
    AND?: Prisma.PayoutAttemptScalarWhereWithAggregatesInput | Prisma.PayoutAttemptScalarWhereWithAggregatesInput[];
    OR?: Prisma.PayoutAttemptScalarWhereWithAggregatesInput[];
    NOT?: Prisma.PayoutAttemptScalarWhereWithAggregatesInput | Prisma.PayoutAttemptScalarWhereWithAggregatesInput[];
    id?: Prisma.BigIntWithAggregatesFilter<"PayoutAttempt"> | bigint | number;
    payoutId?: Prisma.BigIntWithAggregatesFilter<"PayoutAttempt"> | bigint | number;
    attemptNo?: Prisma.IntWithAggregatesFilter<"PayoutAttempt"> | number;
    status?: Prisma.StringWithAggregatesFilter<"PayoutAttempt"> | string;
    providerRef?: Prisma.StringNullableWithAggregatesFilter<"PayoutAttempt"> | string | null;
    errorCode?: Prisma.StringNullableWithAggregatesFilter<"PayoutAttempt"> | string | null;
    errorMessage?: Prisma.StringNullableWithAggregatesFilter<"PayoutAttempt"> | string | null;
    createdAt?: Prisma.DateTimeWithAggregatesFilter<"PayoutAttempt"> | Date | string;
};
export type PayoutAttemptCreateInput = {
    id?: bigint | number;
    attemptNo: number;
    status: string;
    providerRef?: string | null;
    errorCode?: string | null;
    errorMessage?: string | null;
    createdAt?: Date | string;
    payout: Prisma.PayoutCreateNestedOneWithoutAttemptsLogInput;
};
export type PayoutAttemptUncheckedCreateInput = {
    id?: bigint | number;
    payoutId: bigint | number;
    attemptNo: number;
    status: string;
    providerRef?: string | null;
    errorCode?: string | null;
    errorMessage?: string | null;
    createdAt?: Date | string;
};
export type PayoutAttemptUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    attemptNo?: Prisma.IntFieldUpdateOperationsInput | number;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRef?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorCode?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorMessage?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    payout?: Prisma.PayoutUpdateOneRequiredWithoutAttemptsLogNestedInput;
};
export type PayoutAttemptUncheckedUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    payoutId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    attemptNo?: Prisma.IntFieldUpdateOperationsInput | number;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRef?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorCode?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorMessage?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PayoutAttemptCreateManyInput = {
    id?: bigint | number;
    payoutId: bigint | number;
    attemptNo: number;
    status: string;
    providerRef?: string | null;
    errorCode?: string | null;
    errorMessage?: string | null;
    createdAt?: Date | string;
};
export type PayoutAttemptUpdateManyMutationInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    attemptNo?: Prisma.IntFieldUpdateOperationsInput | number;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRef?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorCode?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorMessage?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PayoutAttemptUncheckedUpdateManyInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    payoutId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    attemptNo?: Prisma.IntFieldUpdateOperationsInput | number;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRef?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorCode?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorMessage?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PayoutAttemptListRelationFilter = {
    every?: Prisma.PayoutAttemptWhereInput;
    some?: Prisma.PayoutAttemptWhereInput;
    none?: Prisma.PayoutAttemptWhereInput;
};
export type PayoutAttemptOrderByRelationAggregateInput = {
    _count?: Prisma.SortOrder;
};
export type PayoutAttemptOrderByRelevanceInput = {
    fields: Prisma.PayoutAttemptOrderByRelevanceFieldEnum | Prisma.PayoutAttemptOrderByRelevanceFieldEnum[];
    sort: Prisma.SortOrder;
    search: string;
};
export type PayoutAttemptPayoutIdAttemptNoCompoundUniqueInput = {
    payoutId: bigint | number;
    attemptNo: number;
};
export type PayoutAttemptCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    payoutId?: Prisma.SortOrder;
    attemptNo?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    providerRef?: Prisma.SortOrder;
    errorCode?: Prisma.SortOrder;
    errorMessage?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type PayoutAttemptAvgOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    payoutId?: Prisma.SortOrder;
    attemptNo?: Prisma.SortOrder;
};
export type PayoutAttemptMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    payoutId?: Prisma.SortOrder;
    attemptNo?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    providerRef?: Prisma.SortOrder;
    errorCode?: Prisma.SortOrder;
    errorMessage?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type PayoutAttemptMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    payoutId?: Prisma.SortOrder;
    attemptNo?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    providerRef?: Prisma.SortOrder;
    errorCode?: Prisma.SortOrder;
    errorMessage?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type PayoutAttemptSumOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    payoutId?: Prisma.SortOrder;
    attemptNo?: Prisma.SortOrder;
};
export type PayoutAttemptCreateNestedManyWithoutPayoutInput = {
    create?: Prisma.XOR<Prisma.PayoutAttemptCreateWithoutPayoutInput, Prisma.PayoutAttemptUncheckedCreateWithoutPayoutInput> | Prisma.PayoutAttemptCreateWithoutPayoutInput[] | Prisma.PayoutAttemptUncheckedCreateWithoutPayoutInput[];
    connectOrCreate?: Prisma.PayoutAttemptCreateOrConnectWithoutPayoutInput | Prisma.PayoutAttemptCreateOrConnectWithoutPayoutInput[];
    createMany?: Prisma.PayoutAttemptCreateManyPayoutInputEnvelope;
    connect?: Prisma.PayoutAttemptWhereUniqueInput | Prisma.PayoutAttemptWhereUniqueInput[];
};
export type PayoutAttemptUncheckedCreateNestedManyWithoutPayoutInput = {
    create?: Prisma.XOR<Prisma.PayoutAttemptCreateWithoutPayoutInput, Prisma.PayoutAttemptUncheckedCreateWithoutPayoutInput> | Prisma.PayoutAttemptCreateWithoutPayoutInput[] | Prisma.PayoutAttemptUncheckedCreateWithoutPayoutInput[];
    connectOrCreate?: Prisma.PayoutAttemptCreateOrConnectWithoutPayoutInput | Prisma.PayoutAttemptCreateOrConnectWithoutPayoutInput[];
    createMany?: Prisma.PayoutAttemptCreateManyPayoutInputEnvelope;
    connect?: Prisma.PayoutAttemptWhereUniqueInput | Prisma.PayoutAttemptWhereUniqueInput[];
};
export type PayoutAttemptUpdateManyWithoutPayoutNestedInput = {
    create?: Prisma.XOR<Prisma.PayoutAttemptCreateWithoutPayoutInput, Prisma.PayoutAttemptUncheckedCreateWithoutPayoutInput> | Prisma.PayoutAttemptCreateWithoutPayoutInput[] | Prisma.PayoutAttemptUncheckedCreateWithoutPayoutInput[];
    connectOrCreate?: Prisma.PayoutAttemptCreateOrConnectWithoutPayoutInput | Prisma.PayoutAttemptCreateOrConnectWithoutPayoutInput[];
    upsert?: Prisma.PayoutAttemptUpsertWithWhereUniqueWithoutPayoutInput | Prisma.PayoutAttemptUpsertWithWhereUniqueWithoutPayoutInput[];
    createMany?: Prisma.PayoutAttemptCreateManyPayoutInputEnvelope;
    set?: Prisma.PayoutAttemptWhereUniqueInput | Prisma.PayoutAttemptWhereUniqueInput[];
    disconnect?: Prisma.PayoutAttemptWhereUniqueInput | Prisma.PayoutAttemptWhereUniqueInput[];
    delete?: Prisma.PayoutAttemptWhereUniqueInput | Prisma.PayoutAttemptWhereUniqueInput[];
    connect?: Prisma.PayoutAttemptWhereUniqueInput | Prisma.PayoutAttemptWhereUniqueInput[];
    update?: Prisma.PayoutAttemptUpdateWithWhereUniqueWithoutPayoutInput | Prisma.PayoutAttemptUpdateWithWhereUniqueWithoutPayoutInput[];
    updateMany?: Prisma.PayoutAttemptUpdateManyWithWhereWithoutPayoutInput | Prisma.PayoutAttemptUpdateManyWithWhereWithoutPayoutInput[];
    deleteMany?: Prisma.PayoutAttemptScalarWhereInput | Prisma.PayoutAttemptScalarWhereInput[];
};
export type PayoutAttemptUncheckedUpdateManyWithoutPayoutNestedInput = {
    create?: Prisma.XOR<Prisma.PayoutAttemptCreateWithoutPayoutInput, Prisma.PayoutAttemptUncheckedCreateWithoutPayoutInput> | Prisma.PayoutAttemptCreateWithoutPayoutInput[] | Prisma.PayoutAttemptUncheckedCreateWithoutPayoutInput[];
    connectOrCreate?: Prisma.PayoutAttemptCreateOrConnectWithoutPayoutInput | Prisma.PayoutAttemptCreateOrConnectWithoutPayoutInput[];
    upsert?: Prisma.PayoutAttemptUpsertWithWhereUniqueWithoutPayoutInput | Prisma.PayoutAttemptUpsertWithWhereUniqueWithoutPayoutInput[];
    createMany?: Prisma.PayoutAttemptCreateManyPayoutInputEnvelope;
    set?: Prisma.PayoutAttemptWhereUniqueInput | Prisma.PayoutAttemptWhereUniqueInput[];
    disconnect?: Prisma.PayoutAttemptWhereUniqueInput | Prisma.PayoutAttemptWhereUniqueInput[];
    delete?: Prisma.PayoutAttemptWhereUniqueInput | Prisma.PayoutAttemptWhereUniqueInput[];
    connect?: Prisma.PayoutAttemptWhereUniqueInput | Prisma.PayoutAttemptWhereUniqueInput[];
    update?: Prisma.PayoutAttemptUpdateWithWhereUniqueWithoutPayoutInput | Prisma.PayoutAttemptUpdateWithWhereUniqueWithoutPayoutInput[];
    updateMany?: Prisma.PayoutAttemptUpdateManyWithWhereWithoutPayoutInput | Prisma.PayoutAttemptUpdateManyWithWhereWithoutPayoutInput[];
    deleteMany?: Prisma.PayoutAttemptScalarWhereInput | Prisma.PayoutAttemptScalarWhereInput[];
};
export type PayoutAttemptCreateWithoutPayoutInput = {
    id?: bigint | number;
    attemptNo: number;
    status: string;
    providerRef?: string | null;
    errorCode?: string | null;
    errorMessage?: string | null;
    createdAt?: Date | string;
};
export type PayoutAttemptUncheckedCreateWithoutPayoutInput = {
    id?: bigint | number;
    attemptNo: number;
    status: string;
    providerRef?: string | null;
    errorCode?: string | null;
    errorMessage?: string | null;
    createdAt?: Date | string;
};
export type PayoutAttemptCreateOrConnectWithoutPayoutInput = {
    where: Prisma.PayoutAttemptWhereUniqueInput;
    create: Prisma.XOR<Prisma.PayoutAttemptCreateWithoutPayoutInput, Prisma.PayoutAttemptUncheckedCreateWithoutPayoutInput>;
};
export type PayoutAttemptCreateManyPayoutInputEnvelope = {
    data: Prisma.PayoutAttemptCreateManyPayoutInput | Prisma.PayoutAttemptCreateManyPayoutInput[];
    skipDuplicates?: boolean;
};
export type PayoutAttemptUpsertWithWhereUniqueWithoutPayoutInput = {
    where: Prisma.PayoutAttemptWhereUniqueInput;
    update: Prisma.XOR<Prisma.PayoutAttemptUpdateWithoutPayoutInput, Prisma.PayoutAttemptUncheckedUpdateWithoutPayoutInput>;
    create: Prisma.XOR<Prisma.PayoutAttemptCreateWithoutPayoutInput, Prisma.PayoutAttemptUncheckedCreateWithoutPayoutInput>;
};
export type PayoutAttemptUpdateWithWhereUniqueWithoutPayoutInput = {
    where: Prisma.PayoutAttemptWhereUniqueInput;
    data: Prisma.XOR<Prisma.PayoutAttemptUpdateWithoutPayoutInput, Prisma.PayoutAttemptUncheckedUpdateWithoutPayoutInput>;
};
export type PayoutAttemptUpdateManyWithWhereWithoutPayoutInput = {
    where: Prisma.PayoutAttemptScalarWhereInput;
    data: Prisma.XOR<Prisma.PayoutAttemptUpdateManyMutationInput, Prisma.PayoutAttemptUncheckedUpdateManyWithoutPayoutInput>;
};
export type PayoutAttemptScalarWhereInput = {
    AND?: Prisma.PayoutAttemptScalarWhereInput | Prisma.PayoutAttemptScalarWhereInput[];
    OR?: Prisma.PayoutAttemptScalarWhereInput[];
    NOT?: Prisma.PayoutAttemptScalarWhereInput | Prisma.PayoutAttemptScalarWhereInput[];
    id?: Prisma.BigIntFilter<"PayoutAttempt"> | bigint | number;
    payoutId?: Prisma.BigIntFilter<"PayoutAttempt"> | bigint | number;
    attemptNo?: Prisma.IntFilter<"PayoutAttempt"> | number;
    status?: Prisma.StringFilter<"PayoutAttempt"> | string;
    providerRef?: Prisma.StringNullableFilter<"PayoutAttempt"> | string | null;
    errorCode?: Prisma.StringNullableFilter<"PayoutAttempt"> | string | null;
    errorMessage?: Prisma.StringNullableFilter<"PayoutAttempt"> | string | null;
    createdAt?: Prisma.DateTimeFilter<"PayoutAttempt"> | Date | string;
};
export type PayoutAttemptCreateManyPayoutInput = {
    id?: bigint | number;
    attemptNo: number;
    status: string;
    providerRef?: string | null;
    errorCode?: string | null;
    errorMessage?: string | null;
    createdAt?: Date | string;
};
export type PayoutAttemptUpdateWithoutPayoutInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    attemptNo?: Prisma.IntFieldUpdateOperationsInput | number;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRef?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorCode?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorMessage?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PayoutAttemptUncheckedUpdateWithoutPayoutInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    attemptNo?: Prisma.IntFieldUpdateOperationsInput | number;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRef?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorCode?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorMessage?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PayoutAttemptUncheckedUpdateManyWithoutPayoutInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    attemptNo?: Prisma.IntFieldUpdateOperationsInput | number;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRef?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorCode?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorMessage?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PayoutAttemptSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    payoutId?: boolean;
    attemptNo?: boolean;
    status?: boolean;
    providerRef?: boolean;
    errorCode?: boolean;
    errorMessage?: boolean;
    createdAt?: boolean;
    payout?: boolean | Prisma.PayoutDefaultArgs<ExtArgs>;
}, ExtArgs["result"]["payoutAttempt"]>;
export type PayoutAttemptSelectScalar = {
    id?: boolean;
    payoutId?: boolean;
    attemptNo?: boolean;
    status?: boolean;
    providerRef?: boolean;
    errorCode?: boolean;
    errorMessage?: boolean;
    createdAt?: boolean;
};
export type PayoutAttemptOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "payoutId" | "attemptNo" | "status" | "providerRef" | "errorCode" | "errorMessage" | "createdAt", ExtArgs["result"]["payoutAttempt"]>;
export type PayoutAttemptInclude<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    payout?: boolean | Prisma.PayoutDefaultArgs<ExtArgs>;
};
export type $PayoutAttemptPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "PayoutAttempt";
    objects: {
        payout: Prisma.$PayoutPayload<ExtArgs>;
    };
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: bigint;
        payoutId: bigint;
        attemptNo: number;
        status: string;
        providerRef: string | null;
        errorCode: string | null;
        errorMessage: string | null;
        createdAt: Date;
    }, ExtArgs["result"]["payoutAttempt"]>;
    composites: {};
};
export type PayoutAttemptGetPayload<S extends boolean | null | undefined | PayoutAttemptDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$PayoutAttemptPayload, S>;
export type PayoutAttemptCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<PayoutAttemptFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: PayoutAttemptCountAggregateInputType | true;
};
export interface PayoutAttemptDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['PayoutAttempt'];
        meta: {
            name: 'PayoutAttempt';
        };
    };
    findUnique<T extends PayoutAttemptFindUniqueArgs>(args: Prisma.SelectSubset<T, PayoutAttemptFindUniqueArgs<ExtArgs>>): Prisma.Prisma__PayoutAttemptClient<runtime.Types.Result.GetResult<Prisma.$PayoutAttemptPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends PayoutAttemptFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, PayoutAttemptFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__PayoutAttemptClient<runtime.Types.Result.GetResult<Prisma.$PayoutAttemptPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends PayoutAttemptFindFirstArgs>(args?: Prisma.SelectSubset<T, PayoutAttemptFindFirstArgs<ExtArgs>>): Prisma.Prisma__PayoutAttemptClient<runtime.Types.Result.GetResult<Prisma.$PayoutAttemptPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends PayoutAttemptFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, PayoutAttemptFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__PayoutAttemptClient<runtime.Types.Result.GetResult<Prisma.$PayoutAttemptPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends PayoutAttemptFindManyArgs>(args?: Prisma.SelectSubset<T, PayoutAttemptFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$PayoutAttemptPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends PayoutAttemptCreateArgs>(args: Prisma.SelectSubset<T, PayoutAttemptCreateArgs<ExtArgs>>): Prisma.Prisma__PayoutAttemptClient<runtime.Types.Result.GetResult<Prisma.$PayoutAttemptPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends PayoutAttemptCreateManyArgs>(args?: Prisma.SelectSubset<T, PayoutAttemptCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    delete<T extends PayoutAttemptDeleteArgs>(args: Prisma.SelectSubset<T, PayoutAttemptDeleteArgs<ExtArgs>>): Prisma.Prisma__PayoutAttemptClient<runtime.Types.Result.GetResult<Prisma.$PayoutAttemptPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends PayoutAttemptUpdateArgs>(args: Prisma.SelectSubset<T, PayoutAttemptUpdateArgs<ExtArgs>>): Prisma.Prisma__PayoutAttemptClient<runtime.Types.Result.GetResult<Prisma.$PayoutAttemptPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends PayoutAttemptDeleteManyArgs>(args?: Prisma.SelectSubset<T, PayoutAttemptDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends PayoutAttemptUpdateManyArgs>(args: Prisma.SelectSubset<T, PayoutAttemptUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    upsert<T extends PayoutAttemptUpsertArgs>(args: Prisma.SelectSubset<T, PayoutAttemptUpsertArgs<ExtArgs>>): Prisma.Prisma__PayoutAttemptClient<runtime.Types.Result.GetResult<Prisma.$PayoutAttemptPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends PayoutAttemptCountArgs>(args?: Prisma.Subset<T, PayoutAttemptCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], PayoutAttemptCountAggregateOutputType> : number>;
    aggregate<T extends PayoutAttemptAggregateArgs>(args: Prisma.Subset<T, PayoutAttemptAggregateArgs>): Prisma.PrismaPromise<GetPayoutAttemptAggregateType<T>>;
    groupBy<T extends PayoutAttemptGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: PayoutAttemptGroupByArgs['orderBy'];
    } : {
        orderBy?: PayoutAttemptGroupByArgs['orderBy'];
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
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, PayoutAttemptGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPayoutAttemptGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: PayoutAttemptFieldRefs;
}
export interface Prisma__PayoutAttemptClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    payout<T extends Prisma.PayoutDefaultArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.PayoutDefaultArgs<ExtArgs>>): Prisma.Prisma__PayoutClient<runtime.Types.Result.GetResult<Prisma.$PayoutPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>;
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface PayoutAttemptFieldRefs {
    readonly id: Prisma.FieldRef<"PayoutAttempt", 'BigInt'>;
    readonly payoutId: Prisma.FieldRef<"PayoutAttempt", 'BigInt'>;
    readonly attemptNo: Prisma.FieldRef<"PayoutAttempt", 'Int'>;
    readonly status: Prisma.FieldRef<"PayoutAttempt", 'String'>;
    readonly providerRef: Prisma.FieldRef<"PayoutAttempt", 'String'>;
    readonly errorCode: Prisma.FieldRef<"PayoutAttempt", 'String'>;
    readonly errorMessage: Prisma.FieldRef<"PayoutAttempt", 'String'>;
    readonly createdAt: Prisma.FieldRef<"PayoutAttempt", 'DateTime'>;
}
export type PayoutAttemptFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PayoutAttemptOmit<ExtArgs> | null;
    include?: Prisma.PayoutAttemptInclude<ExtArgs> | null;
    where: Prisma.PayoutAttemptWhereUniqueInput;
};
export type PayoutAttemptFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PayoutAttemptOmit<ExtArgs> | null;
    include?: Prisma.PayoutAttemptInclude<ExtArgs> | null;
    where: Prisma.PayoutAttemptWhereUniqueInput;
};
export type PayoutAttemptFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PayoutAttemptOmit<ExtArgs> | null;
    include?: Prisma.PayoutAttemptInclude<ExtArgs> | null;
    where?: Prisma.PayoutAttemptWhereInput;
    orderBy?: Prisma.PayoutAttemptOrderByWithRelationInput | Prisma.PayoutAttemptOrderByWithRelationInput[];
    cursor?: Prisma.PayoutAttemptWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.PayoutAttemptScalarFieldEnum | Prisma.PayoutAttemptScalarFieldEnum[];
};
export type PayoutAttemptFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PayoutAttemptOmit<ExtArgs> | null;
    include?: Prisma.PayoutAttemptInclude<ExtArgs> | null;
    where?: Prisma.PayoutAttemptWhereInput;
    orderBy?: Prisma.PayoutAttemptOrderByWithRelationInput | Prisma.PayoutAttemptOrderByWithRelationInput[];
    cursor?: Prisma.PayoutAttemptWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.PayoutAttemptScalarFieldEnum | Prisma.PayoutAttemptScalarFieldEnum[];
};
export type PayoutAttemptFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PayoutAttemptOmit<ExtArgs> | null;
    include?: Prisma.PayoutAttemptInclude<ExtArgs> | null;
    where?: Prisma.PayoutAttemptWhereInput;
    orderBy?: Prisma.PayoutAttemptOrderByWithRelationInput | Prisma.PayoutAttemptOrderByWithRelationInput[];
    cursor?: Prisma.PayoutAttemptWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.PayoutAttemptScalarFieldEnum | Prisma.PayoutAttemptScalarFieldEnum[];
};
export type PayoutAttemptCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PayoutAttemptOmit<ExtArgs> | null;
    include?: Prisma.PayoutAttemptInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.PayoutAttemptCreateInput, Prisma.PayoutAttemptUncheckedCreateInput>;
};
export type PayoutAttemptCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.PayoutAttemptCreateManyInput | Prisma.PayoutAttemptCreateManyInput[];
    skipDuplicates?: boolean;
};
export type PayoutAttemptUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PayoutAttemptOmit<ExtArgs> | null;
    include?: Prisma.PayoutAttemptInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.PayoutAttemptUpdateInput, Prisma.PayoutAttemptUncheckedUpdateInput>;
    where: Prisma.PayoutAttemptWhereUniqueInput;
};
export type PayoutAttemptUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.PayoutAttemptUpdateManyMutationInput, Prisma.PayoutAttemptUncheckedUpdateManyInput>;
    where?: Prisma.PayoutAttemptWhereInput;
    limit?: number;
};
export type PayoutAttemptUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PayoutAttemptOmit<ExtArgs> | null;
    include?: Prisma.PayoutAttemptInclude<ExtArgs> | null;
    where: Prisma.PayoutAttemptWhereUniqueInput;
    create: Prisma.XOR<Prisma.PayoutAttemptCreateInput, Prisma.PayoutAttemptUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.PayoutAttemptUpdateInput, Prisma.PayoutAttemptUncheckedUpdateInput>;
};
export type PayoutAttemptDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PayoutAttemptOmit<ExtArgs> | null;
    include?: Prisma.PayoutAttemptInclude<ExtArgs> | null;
    where: Prisma.PayoutAttemptWhereUniqueInput;
};
export type PayoutAttemptDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.PayoutAttemptWhereInput;
    limit?: number;
};
export type PayoutAttemptDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PayoutAttemptOmit<ExtArgs> | null;
    include?: Prisma.PayoutAttemptInclude<ExtArgs> | null;
};
