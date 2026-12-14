import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type PaymentRefundAttemptModel = runtime.Types.Result.DefaultSelection<Prisma.$PaymentRefundAttemptPayload>;
export type AggregatePaymentRefundAttempt = {
    _count: PaymentRefundAttemptCountAggregateOutputType | null;
    _avg: PaymentRefundAttemptAvgAggregateOutputType | null;
    _sum: PaymentRefundAttemptSumAggregateOutputType | null;
    _min: PaymentRefundAttemptMinAggregateOutputType | null;
    _max: PaymentRefundAttemptMaxAggregateOutputType | null;
};
export type PaymentRefundAttemptAvgAggregateOutputType = {
    id: number | null;
    refundId: number | null;
    attemptNo: number | null;
};
export type PaymentRefundAttemptSumAggregateOutputType = {
    id: bigint | null;
    refundId: bigint | null;
    attemptNo: number | null;
};
export type PaymentRefundAttemptMinAggregateOutputType = {
    id: bigint | null;
    refundId: bigint | null;
    attemptNo: number | null;
    status: string | null;
    providerRef: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    createdAt: Date | null;
};
export type PaymentRefundAttemptMaxAggregateOutputType = {
    id: bigint | null;
    refundId: bigint | null;
    attemptNo: number | null;
    status: string | null;
    providerRef: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    createdAt: Date | null;
};
export type PaymentRefundAttemptCountAggregateOutputType = {
    id: number;
    refundId: number;
    attemptNo: number;
    status: number;
    providerRef: number;
    errorCode: number;
    errorMessage: number;
    createdAt: number;
    _all: number;
};
export type PaymentRefundAttemptAvgAggregateInputType = {
    id?: true;
    refundId?: true;
    attemptNo?: true;
};
export type PaymentRefundAttemptSumAggregateInputType = {
    id?: true;
    refundId?: true;
    attemptNo?: true;
};
export type PaymentRefundAttemptMinAggregateInputType = {
    id?: true;
    refundId?: true;
    attemptNo?: true;
    status?: true;
    providerRef?: true;
    errorCode?: true;
    errorMessage?: true;
    createdAt?: true;
};
export type PaymentRefundAttemptMaxAggregateInputType = {
    id?: true;
    refundId?: true;
    attemptNo?: true;
    status?: true;
    providerRef?: true;
    errorCode?: true;
    errorMessage?: true;
    createdAt?: true;
};
export type PaymentRefundAttemptCountAggregateInputType = {
    id?: true;
    refundId?: true;
    attemptNo?: true;
    status?: true;
    providerRef?: true;
    errorCode?: true;
    errorMessage?: true;
    createdAt?: true;
    _all?: true;
};
export type PaymentRefundAttemptAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.PaymentRefundAttemptWhereInput;
    orderBy?: Prisma.PaymentRefundAttemptOrderByWithRelationInput | Prisma.PaymentRefundAttemptOrderByWithRelationInput[];
    cursor?: Prisma.PaymentRefundAttemptWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | PaymentRefundAttemptCountAggregateInputType;
    _avg?: PaymentRefundAttemptAvgAggregateInputType;
    _sum?: PaymentRefundAttemptSumAggregateInputType;
    _min?: PaymentRefundAttemptMinAggregateInputType;
    _max?: PaymentRefundAttemptMaxAggregateInputType;
};
export type GetPaymentRefundAttemptAggregateType<T extends PaymentRefundAttemptAggregateArgs> = {
    [P in keyof T & keyof AggregatePaymentRefundAttempt]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregatePaymentRefundAttempt[P]> : Prisma.GetScalarType<T[P], AggregatePaymentRefundAttempt[P]>;
};
export type PaymentRefundAttemptGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.PaymentRefundAttemptWhereInput;
    orderBy?: Prisma.PaymentRefundAttemptOrderByWithAggregationInput | Prisma.PaymentRefundAttemptOrderByWithAggregationInput[];
    by: Prisma.PaymentRefundAttemptScalarFieldEnum[] | Prisma.PaymentRefundAttemptScalarFieldEnum;
    having?: Prisma.PaymentRefundAttemptScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: PaymentRefundAttemptCountAggregateInputType | true;
    _avg?: PaymentRefundAttemptAvgAggregateInputType;
    _sum?: PaymentRefundAttemptSumAggregateInputType;
    _min?: PaymentRefundAttemptMinAggregateInputType;
    _max?: PaymentRefundAttemptMaxAggregateInputType;
};
export type PaymentRefundAttemptGroupByOutputType = {
    id: bigint;
    refundId: bigint;
    attemptNo: number;
    status: string;
    providerRef: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    createdAt: Date;
    _count: PaymentRefundAttemptCountAggregateOutputType | null;
    _avg: PaymentRefundAttemptAvgAggregateOutputType | null;
    _sum: PaymentRefundAttemptSumAggregateOutputType | null;
    _min: PaymentRefundAttemptMinAggregateOutputType | null;
    _max: PaymentRefundAttemptMaxAggregateOutputType | null;
};
export type GetPaymentRefundAttemptGroupByPayload<T extends PaymentRefundAttemptGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<PaymentRefundAttemptGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof PaymentRefundAttemptGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], PaymentRefundAttemptGroupByOutputType[P]> : Prisma.GetScalarType<T[P], PaymentRefundAttemptGroupByOutputType[P]>;
}>>;
export type PaymentRefundAttemptWhereInput = {
    AND?: Prisma.PaymentRefundAttemptWhereInput | Prisma.PaymentRefundAttemptWhereInput[];
    OR?: Prisma.PaymentRefundAttemptWhereInput[];
    NOT?: Prisma.PaymentRefundAttemptWhereInput | Prisma.PaymentRefundAttemptWhereInput[];
    id?: Prisma.BigIntFilter<"PaymentRefundAttempt"> | bigint | number;
    refundId?: Prisma.BigIntFilter<"PaymentRefundAttempt"> | bigint | number;
    attemptNo?: Prisma.IntFilter<"PaymentRefundAttempt"> | number;
    status?: Prisma.StringFilter<"PaymentRefundAttempt"> | string;
    providerRef?: Prisma.StringNullableFilter<"PaymentRefundAttempt"> | string | null;
    errorCode?: Prisma.StringNullableFilter<"PaymentRefundAttempt"> | string | null;
    errorMessage?: Prisma.StringNullableFilter<"PaymentRefundAttempt"> | string | null;
    createdAt?: Prisma.DateTimeFilter<"PaymentRefundAttempt"> | Date | string;
    refund?: Prisma.XOR<Prisma.PaymentRefundScalarRelationFilter, Prisma.PaymentRefundWhereInput>;
};
export type PaymentRefundAttemptOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    refundId?: Prisma.SortOrder;
    attemptNo?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    providerRef?: Prisma.SortOrderInput | Prisma.SortOrder;
    errorCode?: Prisma.SortOrderInput | Prisma.SortOrder;
    errorMessage?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    refund?: Prisma.PaymentRefundOrderByWithRelationInput;
    _relevance?: Prisma.PaymentRefundAttemptOrderByRelevanceInput;
};
export type PaymentRefundAttemptWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number;
    refundId_attemptNo?: Prisma.PaymentRefundAttemptRefundIdAttemptNoCompoundUniqueInput;
    AND?: Prisma.PaymentRefundAttemptWhereInput | Prisma.PaymentRefundAttemptWhereInput[];
    OR?: Prisma.PaymentRefundAttemptWhereInput[];
    NOT?: Prisma.PaymentRefundAttemptWhereInput | Prisma.PaymentRefundAttemptWhereInput[];
    refundId?: Prisma.BigIntFilter<"PaymentRefundAttempt"> | bigint | number;
    attemptNo?: Prisma.IntFilter<"PaymentRefundAttempt"> | number;
    status?: Prisma.StringFilter<"PaymentRefundAttempt"> | string;
    providerRef?: Prisma.StringNullableFilter<"PaymentRefundAttempt"> | string | null;
    errorCode?: Prisma.StringNullableFilter<"PaymentRefundAttempt"> | string | null;
    errorMessage?: Prisma.StringNullableFilter<"PaymentRefundAttempt"> | string | null;
    createdAt?: Prisma.DateTimeFilter<"PaymentRefundAttempt"> | Date | string;
    refund?: Prisma.XOR<Prisma.PaymentRefundScalarRelationFilter, Prisma.PaymentRefundWhereInput>;
}, "id" | "refundId_attemptNo">;
export type PaymentRefundAttemptOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    refundId?: Prisma.SortOrder;
    attemptNo?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    providerRef?: Prisma.SortOrderInput | Prisma.SortOrder;
    errorCode?: Prisma.SortOrderInput | Prisma.SortOrder;
    errorMessage?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    _count?: Prisma.PaymentRefundAttemptCountOrderByAggregateInput;
    _avg?: Prisma.PaymentRefundAttemptAvgOrderByAggregateInput;
    _max?: Prisma.PaymentRefundAttemptMaxOrderByAggregateInput;
    _min?: Prisma.PaymentRefundAttemptMinOrderByAggregateInput;
    _sum?: Prisma.PaymentRefundAttemptSumOrderByAggregateInput;
};
export type PaymentRefundAttemptScalarWhereWithAggregatesInput = {
    AND?: Prisma.PaymentRefundAttemptScalarWhereWithAggregatesInput | Prisma.PaymentRefundAttemptScalarWhereWithAggregatesInput[];
    OR?: Prisma.PaymentRefundAttemptScalarWhereWithAggregatesInput[];
    NOT?: Prisma.PaymentRefundAttemptScalarWhereWithAggregatesInput | Prisma.PaymentRefundAttemptScalarWhereWithAggregatesInput[];
    id?: Prisma.BigIntWithAggregatesFilter<"PaymentRefundAttempt"> | bigint | number;
    refundId?: Prisma.BigIntWithAggregatesFilter<"PaymentRefundAttempt"> | bigint | number;
    attemptNo?: Prisma.IntWithAggregatesFilter<"PaymentRefundAttempt"> | number;
    status?: Prisma.StringWithAggregatesFilter<"PaymentRefundAttempt"> | string;
    providerRef?: Prisma.StringNullableWithAggregatesFilter<"PaymentRefundAttempt"> | string | null;
    errorCode?: Prisma.StringNullableWithAggregatesFilter<"PaymentRefundAttempt"> | string | null;
    errorMessage?: Prisma.StringNullableWithAggregatesFilter<"PaymentRefundAttempt"> | string | null;
    createdAt?: Prisma.DateTimeWithAggregatesFilter<"PaymentRefundAttempt"> | Date | string;
};
export type PaymentRefundAttemptCreateInput = {
    id?: bigint | number;
    attemptNo: number;
    status: string;
    providerRef?: string | null;
    errorCode?: string | null;
    errorMessage?: string | null;
    createdAt?: Date | string;
    refund: Prisma.PaymentRefundCreateNestedOneWithoutAttemptsLogInput;
};
export type PaymentRefundAttemptUncheckedCreateInput = {
    id?: bigint | number;
    refundId: bigint | number;
    attemptNo: number;
    status: string;
    providerRef?: string | null;
    errorCode?: string | null;
    errorMessage?: string | null;
    createdAt?: Date | string;
};
export type PaymentRefundAttemptUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    attemptNo?: Prisma.IntFieldUpdateOperationsInput | number;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRef?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorCode?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorMessage?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    refund?: Prisma.PaymentRefundUpdateOneRequiredWithoutAttemptsLogNestedInput;
};
export type PaymentRefundAttemptUncheckedUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    refundId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    attemptNo?: Prisma.IntFieldUpdateOperationsInput | number;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRef?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorCode?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorMessage?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PaymentRefundAttemptCreateManyInput = {
    id?: bigint | number;
    refundId: bigint | number;
    attemptNo: number;
    status: string;
    providerRef?: string | null;
    errorCode?: string | null;
    errorMessage?: string | null;
    createdAt?: Date | string;
};
export type PaymentRefundAttemptUpdateManyMutationInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    attemptNo?: Prisma.IntFieldUpdateOperationsInput | number;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRef?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorCode?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorMessage?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PaymentRefundAttemptUncheckedUpdateManyInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    refundId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    attemptNo?: Prisma.IntFieldUpdateOperationsInput | number;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRef?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorCode?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorMessage?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PaymentRefundAttemptListRelationFilter = {
    every?: Prisma.PaymentRefundAttemptWhereInput;
    some?: Prisma.PaymentRefundAttemptWhereInput;
    none?: Prisma.PaymentRefundAttemptWhereInput;
};
export type PaymentRefundAttemptOrderByRelationAggregateInput = {
    _count?: Prisma.SortOrder;
};
export type PaymentRefundAttemptOrderByRelevanceInput = {
    fields: Prisma.PaymentRefundAttemptOrderByRelevanceFieldEnum | Prisma.PaymentRefundAttemptOrderByRelevanceFieldEnum[];
    sort: Prisma.SortOrder;
    search: string;
};
export type PaymentRefundAttemptRefundIdAttemptNoCompoundUniqueInput = {
    refundId: bigint | number;
    attemptNo: number;
};
export type PaymentRefundAttemptCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    refundId?: Prisma.SortOrder;
    attemptNo?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    providerRef?: Prisma.SortOrder;
    errorCode?: Prisma.SortOrder;
    errorMessage?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type PaymentRefundAttemptAvgOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    refundId?: Prisma.SortOrder;
    attemptNo?: Prisma.SortOrder;
};
export type PaymentRefundAttemptMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    refundId?: Prisma.SortOrder;
    attemptNo?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    providerRef?: Prisma.SortOrder;
    errorCode?: Prisma.SortOrder;
    errorMessage?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type PaymentRefundAttemptMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    refundId?: Prisma.SortOrder;
    attemptNo?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    providerRef?: Prisma.SortOrder;
    errorCode?: Prisma.SortOrder;
    errorMessage?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type PaymentRefundAttemptSumOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    refundId?: Prisma.SortOrder;
    attemptNo?: Prisma.SortOrder;
};
export type PaymentRefundAttemptCreateNestedManyWithoutRefundInput = {
    create?: Prisma.XOR<Prisma.PaymentRefundAttemptCreateWithoutRefundInput, Prisma.PaymentRefundAttemptUncheckedCreateWithoutRefundInput> | Prisma.PaymentRefundAttemptCreateWithoutRefundInput[] | Prisma.PaymentRefundAttemptUncheckedCreateWithoutRefundInput[];
    connectOrCreate?: Prisma.PaymentRefundAttemptCreateOrConnectWithoutRefundInput | Prisma.PaymentRefundAttemptCreateOrConnectWithoutRefundInput[];
    createMany?: Prisma.PaymentRefundAttemptCreateManyRefundInputEnvelope;
    connect?: Prisma.PaymentRefundAttemptWhereUniqueInput | Prisma.PaymentRefundAttemptWhereUniqueInput[];
};
export type PaymentRefundAttemptUncheckedCreateNestedManyWithoutRefundInput = {
    create?: Prisma.XOR<Prisma.PaymentRefundAttemptCreateWithoutRefundInput, Prisma.PaymentRefundAttemptUncheckedCreateWithoutRefundInput> | Prisma.PaymentRefundAttemptCreateWithoutRefundInput[] | Prisma.PaymentRefundAttemptUncheckedCreateWithoutRefundInput[];
    connectOrCreate?: Prisma.PaymentRefundAttemptCreateOrConnectWithoutRefundInput | Prisma.PaymentRefundAttemptCreateOrConnectWithoutRefundInput[];
    createMany?: Prisma.PaymentRefundAttemptCreateManyRefundInputEnvelope;
    connect?: Prisma.PaymentRefundAttemptWhereUniqueInput | Prisma.PaymentRefundAttemptWhereUniqueInput[];
};
export type PaymentRefundAttemptUpdateManyWithoutRefundNestedInput = {
    create?: Prisma.XOR<Prisma.PaymentRefundAttemptCreateWithoutRefundInput, Prisma.PaymentRefundAttemptUncheckedCreateWithoutRefundInput> | Prisma.PaymentRefundAttemptCreateWithoutRefundInput[] | Prisma.PaymentRefundAttemptUncheckedCreateWithoutRefundInput[];
    connectOrCreate?: Prisma.PaymentRefundAttemptCreateOrConnectWithoutRefundInput | Prisma.PaymentRefundAttemptCreateOrConnectWithoutRefundInput[];
    upsert?: Prisma.PaymentRefundAttemptUpsertWithWhereUniqueWithoutRefundInput | Prisma.PaymentRefundAttemptUpsertWithWhereUniqueWithoutRefundInput[];
    createMany?: Prisma.PaymentRefundAttemptCreateManyRefundInputEnvelope;
    set?: Prisma.PaymentRefundAttemptWhereUniqueInput | Prisma.PaymentRefundAttemptWhereUniqueInput[];
    disconnect?: Prisma.PaymentRefundAttemptWhereUniqueInput | Prisma.PaymentRefundAttemptWhereUniqueInput[];
    delete?: Prisma.PaymentRefundAttemptWhereUniqueInput | Prisma.PaymentRefundAttemptWhereUniqueInput[];
    connect?: Prisma.PaymentRefundAttemptWhereUniqueInput | Prisma.PaymentRefundAttemptWhereUniqueInput[];
    update?: Prisma.PaymentRefundAttemptUpdateWithWhereUniqueWithoutRefundInput | Prisma.PaymentRefundAttemptUpdateWithWhereUniqueWithoutRefundInput[];
    updateMany?: Prisma.PaymentRefundAttemptUpdateManyWithWhereWithoutRefundInput | Prisma.PaymentRefundAttemptUpdateManyWithWhereWithoutRefundInput[];
    deleteMany?: Prisma.PaymentRefundAttemptScalarWhereInput | Prisma.PaymentRefundAttemptScalarWhereInput[];
};
export type PaymentRefundAttemptUncheckedUpdateManyWithoutRefundNestedInput = {
    create?: Prisma.XOR<Prisma.PaymentRefundAttemptCreateWithoutRefundInput, Prisma.PaymentRefundAttemptUncheckedCreateWithoutRefundInput> | Prisma.PaymentRefundAttemptCreateWithoutRefundInput[] | Prisma.PaymentRefundAttemptUncheckedCreateWithoutRefundInput[];
    connectOrCreate?: Prisma.PaymentRefundAttemptCreateOrConnectWithoutRefundInput | Prisma.PaymentRefundAttemptCreateOrConnectWithoutRefundInput[];
    upsert?: Prisma.PaymentRefundAttemptUpsertWithWhereUniqueWithoutRefundInput | Prisma.PaymentRefundAttemptUpsertWithWhereUniqueWithoutRefundInput[];
    createMany?: Prisma.PaymentRefundAttemptCreateManyRefundInputEnvelope;
    set?: Prisma.PaymentRefundAttemptWhereUniqueInput | Prisma.PaymentRefundAttemptWhereUniqueInput[];
    disconnect?: Prisma.PaymentRefundAttemptWhereUniqueInput | Prisma.PaymentRefundAttemptWhereUniqueInput[];
    delete?: Prisma.PaymentRefundAttemptWhereUniqueInput | Prisma.PaymentRefundAttemptWhereUniqueInput[];
    connect?: Prisma.PaymentRefundAttemptWhereUniqueInput | Prisma.PaymentRefundAttemptWhereUniqueInput[];
    update?: Prisma.PaymentRefundAttemptUpdateWithWhereUniqueWithoutRefundInput | Prisma.PaymentRefundAttemptUpdateWithWhereUniqueWithoutRefundInput[];
    updateMany?: Prisma.PaymentRefundAttemptUpdateManyWithWhereWithoutRefundInput | Prisma.PaymentRefundAttemptUpdateManyWithWhereWithoutRefundInput[];
    deleteMany?: Prisma.PaymentRefundAttemptScalarWhereInput | Prisma.PaymentRefundAttemptScalarWhereInput[];
};
export type PaymentRefundAttemptCreateWithoutRefundInput = {
    id?: bigint | number;
    attemptNo: number;
    status: string;
    providerRef?: string | null;
    errorCode?: string | null;
    errorMessage?: string | null;
    createdAt?: Date | string;
};
export type PaymentRefundAttemptUncheckedCreateWithoutRefundInput = {
    id?: bigint | number;
    attemptNo: number;
    status: string;
    providerRef?: string | null;
    errorCode?: string | null;
    errorMessage?: string | null;
    createdAt?: Date | string;
};
export type PaymentRefundAttemptCreateOrConnectWithoutRefundInput = {
    where: Prisma.PaymentRefundAttemptWhereUniqueInput;
    create: Prisma.XOR<Prisma.PaymentRefundAttemptCreateWithoutRefundInput, Prisma.PaymentRefundAttemptUncheckedCreateWithoutRefundInput>;
};
export type PaymentRefundAttemptCreateManyRefundInputEnvelope = {
    data: Prisma.PaymentRefundAttemptCreateManyRefundInput | Prisma.PaymentRefundAttemptCreateManyRefundInput[];
    skipDuplicates?: boolean;
};
export type PaymentRefundAttemptUpsertWithWhereUniqueWithoutRefundInput = {
    where: Prisma.PaymentRefundAttemptWhereUniqueInput;
    update: Prisma.XOR<Prisma.PaymentRefundAttemptUpdateWithoutRefundInput, Prisma.PaymentRefundAttemptUncheckedUpdateWithoutRefundInput>;
    create: Prisma.XOR<Prisma.PaymentRefundAttemptCreateWithoutRefundInput, Prisma.PaymentRefundAttemptUncheckedCreateWithoutRefundInput>;
};
export type PaymentRefundAttemptUpdateWithWhereUniqueWithoutRefundInput = {
    where: Prisma.PaymentRefundAttemptWhereUniqueInput;
    data: Prisma.XOR<Prisma.PaymentRefundAttemptUpdateWithoutRefundInput, Prisma.PaymentRefundAttemptUncheckedUpdateWithoutRefundInput>;
};
export type PaymentRefundAttemptUpdateManyWithWhereWithoutRefundInput = {
    where: Prisma.PaymentRefundAttemptScalarWhereInput;
    data: Prisma.XOR<Prisma.PaymentRefundAttemptUpdateManyMutationInput, Prisma.PaymentRefundAttemptUncheckedUpdateManyWithoutRefundInput>;
};
export type PaymentRefundAttemptScalarWhereInput = {
    AND?: Prisma.PaymentRefundAttemptScalarWhereInput | Prisma.PaymentRefundAttemptScalarWhereInput[];
    OR?: Prisma.PaymentRefundAttemptScalarWhereInput[];
    NOT?: Prisma.PaymentRefundAttemptScalarWhereInput | Prisma.PaymentRefundAttemptScalarWhereInput[];
    id?: Prisma.BigIntFilter<"PaymentRefundAttempt"> | bigint | number;
    refundId?: Prisma.BigIntFilter<"PaymentRefundAttempt"> | bigint | number;
    attemptNo?: Prisma.IntFilter<"PaymentRefundAttempt"> | number;
    status?: Prisma.StringFilter<"PaymentRefundAttempt"> | string;
    providerRef?: Prisma.StringNullableFilter<"PaymentRefundAttempt"> | string | null;
    errorCode?: Prisma.StringNullableFilter<"PaymentRefundAttempt"> | string | null;
    errorMessage?: Prisma.StringNullableFilter<"PaymentRefundAttempt"> | string | null;
    createdAt?: Prisma.DateTimeFilter<"PaymentRefundAttempt"> | Date | string;
};
export type PaymentRefundAttemptCreateManyRefundInput = {
    id?: bigint | number;
    attemptNo: number;
    status: string;
    providerRef?: string | null;
    errorCode?: string | null;
    errorMessage?: string | null;
    createdAt?: Date | string;
};
export type PaymentRefundAttemptUpdateWithoutRefundInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    attemptNo?: Prisma.IntFieldUpdateOperationsInput | number;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRef?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorCode?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorMessage?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PaymentRefundAttemptUncheckedUpdateWithoutRefundInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    attemptNo?: Prisma.IntFieldUpdateOperationsInput | number;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRef?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorCode?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorMessage?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PaymentRefundAttemptUncheckedUpdateManyWithoutRefundInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    attemptNo?: Prisma.IntFieldUpdateOperationsInput | number;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRef?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorCode?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    errorMessage?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PaymentRefundAttemptSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    refundId?: boolean;
    attemptNo?: boolean;
    status?: boolean;
    providerRef?: boolean;
    errorCode?: boolean;
    errorMessage?: boolean;
    createdAt?: boolean;
    refund?: boolean | Prisma.PaymentRefundDefaultArgs<ExtArgs>;
}, ExtArgs["result"]["paymentRefundAttempt"]>;
export type PaymentRefundAttemptSelectScalar = {
    id?: boolean;
    refundId?: boolean;
    attemptNo?: boolean;
    status?: boolean;
    providerRef?: boolean;
    errorCode?: boolean;
    errorMessage?: boolean;
    createdAt?: boolean;
};
export type PaymentRefundAttemptOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "refundId" | "attemptNo" | "status" | "providerRef" | "errorCode" | "errorMessage" | "createdAt", ExtArgs["result"]["paymentRefundAttempt"]>;
export type PaymentRefundAttemptInclude<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    refund?: boolean | Prisma.PaymentRefundDefaultArgs<ExtArgs>;
};
export type $PaymentRefundAttemptPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "PaymentRefundAttempt";
    objects: {
        refund: Prisma.$PaymentRefundPayload<ExtArgs>;
    };
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: bigint;
        refundId: bigint;
        attemptNo: number;
        status: string;
        providerRef: string | null;
        errorCode: string | null;
        errorMessage: string | null;
        createdAt: Date;
    }, ExtArgs["result"]["paymentRefundAttempt"]>;
    composites: {};
};
export type PaymentRefundAttemptGetPayload<S extends boolean | null | undefined | PaymentRefundAttemptDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$PaymentRefundAttemptPayload, S>;
export type PaymentRefundAttemptCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<PaymentRefundAttemptFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: PaymentRefundAttemptCountAggregateInputType | true;
};
export interface PaymentRefundAttemptDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['PaymentRefundAttempt'];
        meta: {
            name: 'PaymentRefundAttempt';
        };
    };
    findUnique<T extends PaymentRefundAttemptFindUniqueArgs>(args: Prisma.SelectSubset<T, PaymentRefundAttemptFindUniqueArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundAttemptClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundAttemptPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends PaymentRefundAttemptFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, PaymentRefundAttemptFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundAttemptClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundAttemptPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends PaymentRefundAttemptFindFirstArgs>(args?: Prisma.SelectSubset<T, PaymentRefundAttemptFindFirstArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundAttemptClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundAttemptPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends PaymentRefundAttemptFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, PaymentRefundAttemptFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundAttemptClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundAttemptPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends PaymentRefundAttemptFindManyArgs>(args?: Prisma.SelectSubset<T, PaymentRefundAttemptFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$PaymentRefundAttemptPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends PaymentRefundAttemptCreateArgs>(args: Prisma.SelectSubset<T, PaymentRefundAttemptCreateArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundAttemptClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundAttemptPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends PaymentRefundAttemptCreateManyArgs>(args?: Prisma.SelectSubset<T, PaymentRefundAttemptCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    delete<T extends PaymentRefundAttemptDeleteArgs>(args: Prisma.SelectSubset<T, PaymentRefundAttemptDeleteArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundAttemptClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundAttemptPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends PaymentRefundAttemptUpdateArgs>(args: Prisma.SelectSubset<T, PaymentRefundAttemptUpdateArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundAttemptClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundAttemptPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends PaymentRefundAttemptDeleteManyArgs>(args?: Prisma.SelectSubset<T, PaymentRefundAttemptDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends PaymentRefundAttemptUpdateManyArgs>(args: Prisma.SelectSubset<T, PaymentRefundAttemptUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    upsert<T extends PaymentRefundAttemptUpsertArgs>(args: Prisma.SelectSubset<T, PaymentRefundAttemptUpsertArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundAttemptClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundAttemptPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends PaymentRefundAttemptCountArgs>(args?: Prisma.Subset<T, PaymentRefundAttemptCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], PaymentRefundAttemptCountAggregateOutputType> : number>;
    aggregate<T extends PaymentRefundAttemptAggregateArgs>(args: Prisma.Subset<T, PaymentRefundAttemptAggregateArgs>): Prisma.PrismaPromise<GetPaymentRefundAttemptAggregateType<T>>;
    groupBy<T extends PaymentRefundAttemptGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: PaymentRefundAttemptGroupByArgs['orderBy'];
    } : {
        orderBy?: PaymentRefundAttemptGroupByArgs['orderBy'];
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
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, PaymentRefundAttemptGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPaymentRefundAttemptGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: PaymentRefundAttemptFieldRefs;
}
export interface Prisma__PaymentRefundAttemptClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    refund<T extends Prisma.PaymentRefundDefaultArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.PaymentRefundDefaultArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>;
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface PaymentRefundAttemptFieldRefs {
    readonly id: Prisma.FieldRef<"PaymentRefundAttempt", 'BigInt'>;
    readonly refundId: Prisma.FieldRef<"PaymentRefundAttempt", 'BigInt'>;
    readonly attemptNo: Prisma.FieldRef<"PaymentRefundAttempt", 'Int'>;
    readonly status: Prisma.FieldRef<"PaymentRefundAttempt", 'String'>;
    readonly providerRef: Prisma.FieldRef<"PaymentRefundAttempt", 'String'>;
    readonly errorCode: Prisma.FieldRef<"PaymentRefundAttempt", 'String'>;
    readonly errorMessage: Prisma.FieldRef<"PaymentRefundAttempt", 'String'>;
    readonly createdAt: Prisma.FieldRef<"PaymentRefundAttempt", 'DateTime'>;
}
export type PaymentRefundAttemptFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundAttemptOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundAttemptInclude<ExtArgs> | null;
    where: Prisma.PaymentRefundAttemptWhereUniqueInput;
};
export type PaymentRefundAttemptFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundAttemptOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundAttemptInclude<ExtArgs> | null;
    where: Prisma.PaymentRefundAttemptWhereUniqueInput;
};
export type PaymentRefundAttemptFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundAttemptOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundAttemptInclude<ExtArgs> | null;
    where?: Prisma.PaymentRefundAttemptWhereInput;
    orderBy?: Prisma.PaymentRefundAttemptOrderByWithRelationInput | Prisma.PaymentRefundAttemptOrderByWithRelationInput[];
    cursor?: Prisma.PaymentRefundAttemptWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.PaymentRefundAttemptScalarFieldEnum | Prisma.PaymentRefundAttemptScalarFieldEnum[];
};
export type PaymentRefundAttemptFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundAttemptOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundAttemptInclude<ExtArgs> | null;
    where?: Prisma.PaymentRefundAttemptWhereInput;
    orderBy?: Prisma.PaymentRefundAttemptOrderByWithRelationInput | Prisma.PaymentRefundAttemptOrderByWithRelationInput[];
    cursor?: Prisma.PaymentRefundAttemptWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.PaymentRefundAttemptScalarFieldEnum | Prisma.PaymentRefundAttemptScalarFieldEnum[];
};
export type PaymentRefundAttemptFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundAttemptOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundAttemptInclude<ExtArgs> | null;
    where?: Prisma.PaymentRefundAttemptWhereInput;
    orderBy?: Prisma.PaymentRefundAttemptOrderByWithRelationInput | Prisma.PaymentRefundAttemptOrderByWithRelationInput[];
    cursor?: Prisma.PaymentRefundAttemptWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.PaymentRefundAttemptScalarFieldEnum | Prisma.PaymentRefundAttemptScalarFieldEnum[];
};
export type PaymentRefundAttemptCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundAttemptOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundAttemptInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.PaymentRefundAttemptCreateInput, Prisma.PaymentRefundAttemptUncheckedCreateInput>;
};
export type PaymentRefundAttemptCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.PaymentRefundAttemptCreateManyInput | Prisma.PaymentRefundAttemptCreateManyInput[];
    skipDuplicates?: boolean;
};
export type PaymentRefundAttemptUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundAttemptOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundAttemptInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.PaymentRefundAttemptUpdateInput, Prisma.PaymentRefundAttemptUncheckedUpdateInput>;
    where: Prisma.PaymentRefundAttemptWhereUniqueInput;
};
export type PaymentRefundAttemptUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.PaymentRefundAttemptUpdateManyMutationInput, Prisma.PaymentRefundAttemptUncheckedUpdateManyInput>;
    where?: Prisma.PaymentRefundAttemptWhereInput;
    limit?: number;
};
export type PaymentRefundAttemptUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundAttemptOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundAttemptInclude<ExtArgs> | null;
    where: Prisma.PaymentRefundAttemptWhereUniqueInput;
    create: Prisma.XOR<Prisma.PaymentRefundAttemptCreateInput, Prisma.PaymentRefundAttemptUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.PaymentRefundAttemptUpdateInput, Prisma.PaymentRefundAttemptUncheckedUpdateInput>;
};
export type PaymentRefundAttemptDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundAttemptOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundAttemptInclude<ExtArgs> | null;
    where: Prisma.PaymentRefundAttemptWhereUniqueInput;
};
export type PaymentRefundAttemptDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.PaymentRefundAttemptWhereInput;
    limit?: number;
};
export type PaymentRefundAttemptDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundAttemptSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundAttemptOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundAttemptInclude<ExtArgs> | null;
};
