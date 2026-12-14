import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type PaymentRefundModel = runtime.Types.Result.DefaultSelection<Prisma.$PaymentRefundPayload>;
export type AggregatePaymentRefund = {
    _count: PaymentRefundCountAggregateOutputType | null;
    _avg: PaymentRefundAvgAggregateOutputType | null;
    _sum: PaymentRefundSumAggregateOutputType | null;
    _min: PaymentRefundMinAggregateOutputType | null;
    _max: PaymentRefundMaxAggregateOutputType | null;
};
export type PaymentRefundAvgAggregateOutputType = {
    id: number | null;
    transactionId: number | null;
    amountPaise: number | null;
    attempts: number | null;
    requestedByAccountId: number | null;
};
export type PaymentRefundSumAggregateOutputType = {
    id: bigint | null;
    transactionId: bigint | null;
    amountPaise: bigint | null;
    attempts: number | null;
    requestedByAccountId: bigint | null;
};
export type PaymentRefundMinAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    transactionId: bigint | null;
    amountPaise: bigint | null;
    reason: string | null;
    status: string | null;
    providerRefundId: string | null;
    idempotencyKey: string | null;
    reconcileRequired: boolean | null;
    attempts: number | null;
    lastError: string | null;
    requestedByAccountId: bigint | null;
    createdAt: Date | null;
    processedAt: Date | null;
};
export type PaymentRefundMaxAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    transactionId: bigint | null;
    amountPaise: bigint | null;
    reason: string | null;
    status: string | null;
    providerRefundId: string | null;
    idempotencyKey: string | null;
    reconcileRequired: boolean | null;
    attempts: number | null;
    lastError: string | null;
    requestedByAccountId: bigint | null;
    createdAt: Date | null;
    processedAt: Date | null;
};
export type PaymentRefundCountAggregateOutputType = {
    id: number;
    publicId: number;
    transactionId: number;
    amountPaise: number;
    reason: number;
    status: number;
    providerRefundId: number;
    idempotencyKey: number;
    reconcileRequired: number;
    attempts: number;
    lastError: number;
    requestedByAccountId: number;
    createdAt: number;
    processedAt: number;
    _all: number;
};
export type PaymentRefundAvgAggregateInputType = {
    id?: true;
    transactionId?: true;
    amountPaise?: true;
    attempts?: true;
    requestedByAccountId?: true;
};
export type PaymentRefundSumAggregateInputType = {
    id?: true;
    transactionId?: true;
    amountPaise?: true;
    attempts?: true;
    requestedByAccountId?: true;
};
export type PaymentRefundMinAggregateInputType = {
    id?: true;
    publicId?: true;
    transactionId?: true;
    amountPaise?: true;
    reason?: true;
    status?: true;
    providerRefundId?: true;
    idempotencyKey?: true;
    reconcileRequired?: true;
    attempts?: true;
    lastError?: true;
    requestedByAccountId?: true;
    createdAt?: true;
    processedAt?: true;
};
export type PaymentRefundMaxAggregateInputType = {
    id?: true;
    publicId?: true;
    transactionId?: true;
    amountPaise?: true;
    reason?: true;
    status?: true;
    providerRefundId?: true;
    idempotencyKey?: true;
    reconcileRequired?: true;
    attempts?: true;
    lastError?: true;
    requestedByAccountId?: true;
    createdAt?: true;
    processedAt?: true;
};
export type PaymentRefundCountAggregateInputType = {
    id?: true;
    publicId?: true;
    transactionId?: true;
    amountPaise?: true;
    reason?: true;
    status?: true;
    providerRefundId?: true;
    idempotencyKey?: true;
    reconcileRequired?: true;
    attempts?: true;
    lastError?: true;
    requestedByAccountId?: true;
    createdAt?: true;
    processedAt?: true;
    _all?: true;
};
export type PaymentRefundAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.PaymentRefundWhereInput;
    orderBy?: Prisma.PaymentRefundOrderByWithRelationInput | Prisma.PaymentRefundOrderByWithRelationInput[];
    cursor?: Prisma.PaymentRefundWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | PaymentRefundCountAggregateInputType;
    _avg?: PaymentRefundAvgAggregateInputType;
    _sum?: PaymentRefundSumAggregateInputType;
    _min?: PaymentRefundMinAggregateInputType;
    _max?: PaymentRefundMaxAggregateInputType;
};
export type GetPaymentRefundAggregateType<T extends PaymentRefundAggregateArgs> = {
    [P in keyof T & keyof AggregatePaymentRefund]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregatePaymentRefund[P]> : Prisma.GetScalarType<T[P], AggregatePaymentRefund[P]>;
};
export type PaymentRefundGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.PaymentRefundWhereInput;
    orderBy?: Prisma.PaymentRefundOrderByWithAggregationInput | Prisma.PaymentRefundOrderByWithAggregationInput[];
    by: Prisma.PaymentRefundScalarFieldEnum[] | Prisma.PaymentRefundScalarFieldEnum;
    having?: Prisma.PaymentRefundScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: PaymentRefundCountAggregateInputType | true;
    _avg?: PaymentRefundAvgAggregateInputType;
    _sum?: PaymentRefundSumAggregateInputType;
    _min?: PaymentRefundMinAggregateInputType;
    _max?: PaymentRefundMaxAggregateInputType;
};
export type PaymentRefundGroupByOutputType = {
    id: bigint;
    publicId: string;
    transactionId: bigint;
    amountPaise: bigint;
    reason: string;
    status: string;
    providerRefundId: string | null;
    idempotencyKey: string;
    reconcileRequired: boolean;
    attempts: number;
    lastError: string | null;
    requestedByAccountId: bigint | null;
    createdAt: Date;
    processedAt: Date | null;
    _count: PaymentRefundCountAggregateOutputType | null;
    _avg: PaymentRefundAvgAggregateOutputType | null;
    _sum: PaymentRefundSumAggregateOutputType | null;
    _min: PaymentRefundMinAggregateOutputType | null;
    _max: PaymentRefundMaxAggregateOutputType | null;
};
export type GetPaymentRefundGroupByPayload<T extends PaymentRefundGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<PaymentRefundGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof PaymentRefundGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], PaymentRefundGroupByOutputType[P]> : Prisma.GetScalarType<T[P], PaymentRefundGroupByOutputType[P]>;
}>>;
export type PaymentRefundWhereInput = {
    AND?: Prisma.PaymentRefundWhereInput | Prisma.PaymentRefundWhereInput[];
    OR?: Prisma.PaymentRefundWhereInput[];
    NOT?: Prisma.PaymentRefundWhereInput | Prisma.PaymentRefundWhereInput[];
    id?: Prisma.BigIntFilter<"PaymentRefund"> | bigint | number;
    publicId?: Prisma.StringFilter<"PaymentRefund"> | string;
    transactionId?: Prisma.BigIntFilter<"PaymentRefund"> | bigint | number;
    amountPaise?: Prisma.BigIntFilter<"PaymentRefund"> | bigint | number;
    reason?: Prisma.StringFilter<"PaymentRefund"> | string;
    status?: Prisma.StringFilter<"PaymentRefund"> | string;
    providerRefundId?: Prisma.StringNullableFilter<"PaymentRefund"> | string | null;
    idempotencyKey?: Prisma.StringFilter<"PaymentRefund"> | string;
    reconcileRequired?: Prisma.BoolFilter<"PaymentRefund"> | boolean;
    attempts?: Prisma.IntFilter<"PaymentRefund"> | number;
    lastError?: Prisma.StringNullableFilter<"PaymentRefund"> | string | null;
    requestedByAccountId?: Prisma.BigIntNullableFilter<"PaymentRefund"> | bigint | number | null;
    createdAt?: Prisma.DateTimeFilter<"PaymentRefund"> | Date | string;
    processedAt?: Prisma.DateTimeNullableFilter<"PaymentRefund"> | Date | string | null;
    transaction?: Prisma.XOR<Prisma.PaymentTransactionScalarRelationFilter, Prisma.PaymentTransactionWhereInput>;
    attemptsLog?: Prisma.PaymentRefundAttemptListRelationFilter;
};
export type PaymentRefundOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    transactionId?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    reason?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    providerRefundId?: Prisma.SortOrderInput | Prisma.SortOrder;
    idempotencyKey?: Prisma.SortOrder;
    reconcileRequired?: Prisma.SortOrder;
    attempts?: Prisma.SortOrder;
    lastError?: Prisma.SortOrderInput | Prisma.SortOrder;
    requestedByAccountId?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    processedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    transaction?: Prisma.PaymentTransactionOrderByWithRelationInput;
    attemptsLog?: Prisma.PaymentRefundAttemptOrderByRelationAggregateInput;
    _relevance?: Prisma.PaymentRefundOrderByRelevanceInput;
};
export type PaymentRefundWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number;
    publicId?: string;
    transactionId?: bigint | number;
    idempotencyKey?: string;
    AND?: Prisma.PaymentRefundWhereInput | Prisma.PaymentRefundWhereInput[];
    OR?: Prisma.PaymentRefundWhereInput[];
    NOT?: Prisma.PaymentRefundWhereInput | Prisma.PaymentRefundWhereInput[];
    amountPaise?: Prisma.BigIntFilter<"PaymentRefund"> | bigint | number;
    reason?: Prisma.StringFilter<"PaymentRefund"> | string;
    status?: Prisma.StringFilter<"PaymentRefund"> | string;
    providerRefundId?: Prisma.StringNullableFilter<"PaymentRefund"> | string | null;
    reconcileRequired?: Prisma.BoolFilter<"PaymentRefund"> | boolean;
    attempts?: Prisma.IntFilter<"PaymentRefund"> | number;
    lastError?: Prisma.StringNullableFilter<"PaymentRefund"> | string | null;
    requestedByAccountId?: Prisma.BigIntNullableFilter<"PaymentRefund"> | bigint | number | null;
    createdAt?: Prisma.DateTimeFilter<"PaymentRefund"> | Date | string;
    processedAt?: Prisma.DateTimeNullableFilter<"PaymentRefund"> | Date | string | null;
    transaction?: Prisma.XOR<Prisma.PaymentTransactionScalarRelationFilter, Prisma.PaymentTransactionWhereInput>;
    attemptsLog?: Prisma.PaymentRefundAttemptListRelationFilter;
}, "id" | "publicId" | "transactionId" | "idempotencyKey">;
export type PaymentRefundOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    transactionId?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    reason?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    providerRefundId?: Prisma.SortOrderInput | Prisma.SortOrder;
    idempotencyKey?: Prisma.SortOrder;
    reconcileRequired?: Prisma.SortOrder;
    attempts?: Prisma.SortOrder;
    lastError?: Prisma.SortOrderInput | Prisma.SortOrder;
    requestedByAccountId?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    processedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    _count?: Prisma.PaymentRefundCountOrderByAggregateInput;
    _avg?: Prisma.PaymentRefundAvgOrderByAggregateInput;
    _max?: Prisma.PaymentRefundMaxOrderByAggregateInput;
    _min?: Prisma.PaymentRefundMinOrderByAggregateInput;
    _sum?: Prisma.PaymentRefundSumOrderByAggregateInput;
};
export type PaymentRefundScalarWhereWithAggregatesInput = {
    AND?: Prisma.PaymentRefundScalarWhereWithAggregatesInput | Prisma.PaymentRefundScalarWhereWithAggregatesInput[];
    OR?: Prisma.PaymentRefundScalarWhereWithAggregatesInput[];
    NOT?: Prisma.PaymentRefundScalarWhereWithAggregatesInput | Prisma.PaymentRefundScalarWhereWithAggregatesInput[];
    id?: Prisma.BigIntWithAggregatesFilter<"PaymentRefund"> | bigint | number;
    publicId?: Prisma.StringWithAggregatesFilter<"PaymentRefund"> | string;
    transactionId?: Prisma.BigIntWithAggregatesFilter<"PaymentRefund"> | bigint | number;
    amountPaise?: Prisma.BigIntWithAggregatesFilter<"PaymentRefund"> | bigint | number;
    reason?: Prisma.StringWithAggregatesFilter<"PaymentRefund"> | string;
    status?: Prisma.StringWithAggregatesFilter<"PaymentRefund"> | string;
    providerRefundId?: Prisma.StringNullableWithAggregatesFilter<"PaymentRefund"> | string | null;
    idempotencyKey?: Prisma.StringWithAggregatesFilter<"PaymentRefund"> | string;
    reconcileRequired?: Prisma.BoolWithAggregatesFilter<"PaymentRefund"> | boolean;
    attempts?: Prisma.IntWithAggregatesFilter<"PaymentRefund"> | number;
    lastError?: Prisma.StringNullableWithAggregatesFilter<"PaymentRefund"> | string | null;
    requestedByAccountId?: Prisma.BigIntNullableWithAggregatesFilter<"PaymentRefund"> | bigint | number | null;
    createdAt?: Prisma.DateTimeWithAggregatesFilter<"PaymentRefund"> | Date | string;
    processedAt?: Prisma.DateTimeNullableWithAggregatesFilter<"PaymentRefund"> | Date | string | null;
};
export type PaymentRefundCreateInput = {
    id?: bigint | number;
    publicId?: string;
    amountPaise: bigint | number;
    reason: string;
    status?: string;
    providerRefundId?: string | null;
    idempotencyKey: string;
    reconcileRequired?: boolean;
    attempts?: number;
    lastError?: string | null;
    requestedByAccountId?: bigint | number | null;
    createdAt?: Date | string;
    processedAt?: Date | string | null;
    transaction: Prisma.PaymentTransactionCreateNestedOneWithoutRefundInput;
    attemptsLog?: Prisma.PaymentRefundAttemptCreateNestedManyWithoutRefundInput;
};
export type PaymentRefundUncheckedCreateInput = {
    id?: bigint | number;
    publicId?: string;
    transactionId: bigint | number;
    amountPaise: bigint | number;
    reason: string;
    status?: string;
    providerRefundId?: string | null;
    idempotencyKey: string;
    reconcileRequired?: boolean;
    attempts?: number;
    lastError?: string | null;
    requestedByAccountId?: bigint | number | null;
    createdAt?: Date | string;
    processedAt?: Date | string | null;
    attemptsLog?: Prisma.PaymentRefundAttemptUncheckedCreateNestedManyWithoutRefundInput;
};
export type PaymentRefundUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRefundId?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    idempotencyKey?: Prisma.StringFieldUpdateOperationsInput | string;
    reconcileRequired?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    attempts?: Prisma.IntFieldUpdateOperationsInput | number;
    lastError?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    requestedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    processedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    transaction?: Prisma.PaymentTransactionUpdateOneRequiredWithoutRefundNestedInput;
    attemptsLog?: Prisma.PaymentRefundAttemptUpdateManyWithoutRefundNestedInput;
};
export type PaymentRefundUncheckedUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    transactionId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    amountPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRefundId?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    idempotencyKey?: Prisma.StringFieldUpdateOperationsInput | string;
    reconcileRequired?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    attempts?: Prisma.IntFieldUpdateOperationsInput | number;
    lastError?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    requestedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    processedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    attemptsLog?: Prisma.PaymentRefundAttemptUncheckedUpdateManyWithoutRefundNestedInput;
};
export type PaymentRefundCreateManyInput = {
    id?: bigint | number;
    publicId?: string;
    transactionId: bigint | number;
    amountPaise: bigint | number;
    reason: string;
    status?: string;
    providerRefundId?: string | null;
    idempotencyKey: string;
    reconcileRequired?: boolean;
    attempts?: number;
    lastError?: string | null;
    requestedByAccountId?: bigint | number | null;
    createdAt?: Date | string;
    processedAt?: Date | string | null;
};
export type PaymentRefundUpdateManyMutationInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRefundId?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    idempotencyKey?: Prisma.StringFieldUpdateOperationsInput | string;
    reconcileRequired?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    attempts?: Prisma.IntFieldUpdateOperationsInput | number;
    lastError?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    requestedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    processedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
};
export type PaymentRefundUncheckedUpdateManyInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    transactionId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    amountPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRefundId?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    idempotencyKey?: Prisma.StringFieldUpdateOperationsInput | string;
    reconcileRequired?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    attempts?: Prisma.IntFieldUpdateOperationsInput | number;
    lastError?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    requestedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    processedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
};
export type PaymentRefundNullableScalarRelationFilter = {
    is?: Prisma.PaymentRefundWhereInput | null;
    isNot?: Prisma.PaymentRefundWhereInput | null;
};
export type PaymentRefundOrderByRelevanceInput = {
    fields: Prisma.PaymentRefundOrderByRelevanceFieldEnum | Prisma.PaymentRefundOrderByRelevanceFieldEnum[];
    sort: Prisma.SortOrder;
    search: string;
};
export type PaymentRefundCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    transactionId?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    reason?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    providerRefundId?: Prisma.SortOrder;
    idempotencyKey?: Prisma.SortOrder;
    reconcileRequired?: Prisma.SortOrder;
    attempts?: Prisma.SortOrder;
    lastError?: Prisma.SortOrder;
    requestedByAccountId?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    processedAt?: Prisma.SortOrder;
};
export type PaymentRefundAvgOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    transactionId?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    attempts?: Prisma.SortOrder;
    requestedByAccountId?: Prisma.SortOrder;
};
export type PaymentRefundMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    transactionId?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    reason?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    providerRefundId?: Prisma.SortOrder;
    idempotencyKey?: Prisma.SortOrder;
    reconcileRequired?: Prisma.SortOrder;
    attempts?: Prisma.SortOrder;
    lastError?: Prisma.SortOrder;
    requestedByAccountId?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    processedAt?: Prisma.SortOrder;
};
export type PaymentRefundMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    transactionId?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    reason?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    providerRefundId?: Prisma.SortOrder;
    idempotencyKey?: Prisma.SortOrder;
    reconcileRequired?: Prisma.SortOrder;
    attempts?: Prisma.SortOrder;
    lastError?: Prisma.SortOrder;
    requestedByAccountId?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    processedAt?: Prisma.SortOrder;
};
export type PaymentRefundSumOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    transactionId?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    attempts?: Prisma.SortOrder;
    requestedByAccountId?: Prisma.SortOrder;
};
export type PaymentRefundScalarRelationFilter = {
    is?: Prisma.PaymentRefundWhereInput;
    isNot?: Prisma.PaymentRefundWhereInput;
};
export type PaymentRefundCreateNestedOneWithoutTransactionInput = {
    create?: Prisma.XOR<Prisma.PaymentRefundCreateWithoutTransactionInput, Prisma.PaymentRefundUncheckedCreateWithoutTransactionInput>;
    connectOrCreate?: Prisma.PaymentRefundCreateOrConnectWithoutTransactionInput;
    connect?: Prisma.PaymentRefundWhereUniqueInput;
};
export type PaymentRefundUncheckedCreateNestedOneWithoutTransactionInput = {
    create?: Prisma.XOR<Prisma.PaymentRefundCreateWithoutTransactionInput, Prisma.PaymentRefundUncheckedCreateWithoutTransactionInput>;
    connectOrCreate?: Prisma.PaymentRefundCreateOrConnectWithoutTransactionInput;
    connect?: Prisma.PaymentRefundWhereUniqueInput;
};
export type PaymentRefundUpdateOneWithoutTransactionNestedInput = {
    create?: Prisma.XOR<Prisma.PaymentRefundCreateWithoutTransactionInput, Prisma.PaymentRefundUncheckedCreateWithoutTransactionInput>;
    connectOrCreate?: Prisma.PaymentRefundCreateOrConnectWithoutTransactionInput;
    upsert?: Prisma.PaymentRefundUpsertWithoutTransactionInput;
    disconnect?: Prisma.PaymentRefundWhereInput | boolean;
    delete?: Prisma.PaymentRefundWhereInput | boolean;
    connect?: Prisma.PaymentRefundWhereUniqueInput;
    update?: Prisma.XOR<Prisma.XOR<Prisma.PaymentRefundUpdateToOneWithWhereWithoutTransactionInput, Prisma.PaymentRefundUpdateWithoutTransactionInput>, Prisma.PaymentRefundUncheckedUpdateWithoutTransactionInput>;
};
export type PaymentRefundUncheckedUpdateOneWithoutTransactionNestedInput = {
    create?: Prisma.XOR<Prisma.PaymentRefundCreateWithoutTransactionInput, Prisma.PaymentRefundUncheckedCreateWithoutTransactionInput>;
    connectOrCreate?: Prisma.PaymentRefundCreateOrConnectWithoutTransactionInput;
    upsert?: Prisma.PaymentRefundUpsertWithoutTransactionInput;
    disconnect?: Prisma.PaymentRefundWhereInput | boolean;
    delete?: Prisma.PaymentRefundWhereInput | boolean;
    connect?: Prisma.PaymentRefundWhereUniqueInput;
    update?: Prisma.XOR<Prisma.XOR<Prisma.PaymentRefundUpdateToOneWithWhereWithoutTransactionInput, Prisma.PaymentRefundUpdateWithoutTransactionInput>, Prisma.PaymentRefundUncheckedUpdateWithoutTransactionInput>;
};
export type PaymentRefundCreateNestedOneWithoutAttemptsLogInput = {
    create?: Prisma.XOR<Prisma.PaymentRefundCreateWithoutAttemptsLogInput, Prisma.PaymentRefundUncheckedCreateWithoutAttemptsLogInput>;
    connectOrCreate?: Prisma.PaymentRefundCreateOrConnectWithoutAttemptsLogInput;
    connect?: Prisma.PaymentRefundWhereUniqueInput;
};
export type PaymentRefundUpdateOneRequiredWithoutAttemptsLogNestedInput = {
    create?: Prisma.XOR<Prisma.PaymentRefundCreateWithoutAttemptsLogInput, Prisma.PaymentRefundUncheckedCreateWithoutAttemptsLogInput>;
    connectOrCreate?: Prisma.PaymentRefundCreateOrConnectWithoutAttemptsLogInput;
    upsert?: Prisma.PaymentRefundUpsertWithoutAttemptsLogInput;
    connect?: Prisma.PaymentRefundWhereUniqueInput;
    update?: Prisma.XOR<Prisma.XOR<Prisma.PaymentRefundUpdateToOneWithWhereWithoutAttemptsLogInput, Prisma.PaymentRefundUpdateWithoutAttemptsLogInput>, Prisma.PaymentRefundUncheckedUpdateWithoutAttemptsLogInput>;
};
export type PaymentRefundCreateWithoutTransactionInput = {
    id?: bigint | number;
    publicId?: string;
    amountPaise: bigint | number;
    reason: string;
    status?: string;
    providerRefundId?: string | null;
    idempotencyKey: string;
    reconcileRequired?: boolean;
    attempts?: number;
    lastError?: string | null;
    requestedByAccountId?: bigint | number | null;
    createdAt?: Date | string;
    processedAt?: Date | string | null;
    attemptsLog?: Prisma.PaymentRefundAttemptCreateNestedManyWithoutRefundInput;
};
export type PaymentRefundUncheckedCreateWithoutTransactionInput = {
    id?: bigint | number;
    publicId?: string;
    amountPaise: bigint | number;
    reason: string;
    status?: string;
    providerRefundId?: string | null;
    idempotencyKey: string;
    reconcileRequired?: boolean;
    attempts?: number;
    lastError?: string | null;
    requestedByAccountId?: bigint | number | null;
    createdAt?: Date | string;
    processedAt?: Date | string | null;
    attemptsLog?: Prisma.PaymentRefundAttemptUncheckedCreateNestedManyWithoutRefundInput;
};
export type PaymentRefundCreateOrConnectWithoutTransactionInput = {
    where: Prisma.PaymentRefundWhereUniqueInput;
    create: Prisma.XOR<Prisma.PaymentRefundCreateWithoutTransactionInput, Prisma.PaymentRefundUncheckedCreateWithoutTransactionInput>;
};
export type PaymentRefundUpsertWithoutTransactionInput = {
    update: Prisma.XOR<Prisma.PaymentRefundUpdateWithoutTransactionInput, Prisma.PaymentRefundUncheckedUpdateWithoutTransactionInput>;
    create: Prisma.XOR<Prisma.PaymentRefundCreateWithoutTransactionInput, Prisma.PaymentRefundUncheckedCreateWithoutTransactionInput>;
    where?: Prisma.PaymentRefundWhereInput;
};
export type PaymentRefundUpdateToOneWithWhereWithoutTransactionInput = {
    where?: Prisma.PaymentRefundWhereInput;
    data: Prisma.XOR<Prisma.PaymentRefundUpdateWithoutTransactionInput, Prisma.PaymentRefundUncheckedUpdateWithoutTransactionInput>;
};
export type PaymentRefundUpdateWithoutTransactionInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRefundId?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    idempotencyKey?: Prisma.StringFieldUpdateOperationsInput | string;
    reconcileRequired?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    attempts?: Prisma.IntFieldUpdateOperationsInput | number;
    lastError?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    requestedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    processedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    attemptsLog?: Prisma.PaymentRefundAttemptUpdateManyWithoutRefundNestedInput;
};
export type PaymentRefundUncheckedUpdateWithoutTransactionInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRefundId?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    idempotencyKey?: Prisma.StringFieldUpdateOperationsInput | string;
    reconcileRequired?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    attempts?: Prisma.IntFieldUpdateOperationsInput | number;
    lastError?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    requestedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    processedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    attemptsLog?: Prisma.PaymentRefundAttemptUncheckedUpdateManyWithoutRefundNestedInput;
};
export type PaymentRefundCreateWithoutAttemptsLogInput = {
    id?: bigint | number;
    publicId?: string;
    amountPaise: bigint | number;
    reason: string;
    status?: string;
    providerRefundId?: string | null;
    idempotencyKey: string;
    reconcileRequired?: boolean;
    attempts?: number;
    lastError?: string | null;
    requestedByAccountId?: bigint | number | null;
    createdAt?: Date | string;
    processedAt?: Date | string | null;
    transaction: Prisma.PaymentTransactionCreateNestedOneWithoutRefundInput;
};
export type PaymentRefundUncheckedCreateWithoutAttemptsLogInput = {
    id?: bigint | number;
    publicId?: string;
    transactionId: bigint | number;
    amountPaise: bigint | number;
    reason: string;
    status?: string;
    providerRefundId?: string | null;
    idempotencyKey: string;
    reconcileRequired?: boolean;
    attempts?: number;
    lastError?: string | null;
    requestedByAccountId?: bigint | number | null;
    createdAt?: Date | string;
    processedAt?: Date | string | null;
};
export type PaymentRefundCreateOrConnectWithoutAttemptsLogInput = {
    where: Prisma.PaymentRefundWhereUniqueInput;
    create: Prisma.XOR<Prisma.PaymentRefundCreateWithoutAttemptsLogInput, Prisma.PaymentRefundUncheckedCreateWithoutAttemptsLogInput>;
};
export type PaymentRefundUpsertWithoutAttemptsLogInput = {
    update: Prisma.XOR<Prisma.PaymentRefundUpdateWithoutAttemptsLogInput, Prisma.PaymentRefundUncheckedUpdateWithoutAttemptsLogInput>;
    create: Prisma.XOR<Prisma.PaymentRefundCreateWithoutAttemptsLogInput, Prisma.PaymentRefundUncheckedCreateWithoutAttemptsLogInput>;
    where?: Prisma.PaymentRefundWhereInput;
};
export type PaymentRefundUpdateToOneWithWhereWithoutAttemptsLogInput = {
    where?: Prisma.PaymentRefundWhereInput;
    data: Prisma.XOR<Prisma.PaymentRefundUpdateWithoutAttemptsLogInput, Prisma.PaymentRefundUncheckedUpdateWithoutAttemptsLogInput>;
};
export type PaymentRefundUpdateWithoutAttemptsLogInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRefundId?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    idempotencyKey?: Prisma.StringFieldUpdateOperationsInput | string;
    reconcileRequired?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    attempts?: Prisma.IntFieldUpdateOperationsInput | number;
    lastError?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    requestedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    processedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    transaction?: Prisma.PaymentTransactionUpdateOneRequiredWithoutRefundNestedInput;
};
export type PaymentRefundUncheckedUpdateWithoutAttemptsLogInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    transactionId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    amountPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    providerRefundId?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    idempotencyKey?: Prisma.StringFieldUpdateOperationsInput | string;
    reconcileRequired?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    attempts?: Prisma.IntFieldUpdateOperationsInput | number;
    lastError?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    requestedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    processedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
};
export type PaymentRefundCountOutputType = {
    attemptsLog: number;
};
export type PaymentRefundCountOutputTypeSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    attemptsLog?: boolean | PaymentRefundCountOutputTypeCountAttemptsLogArgs;
};
export type PaymentRefundCountOutputTypeDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundCountOutputTypeSelect<ExtArgs> | null;
};
export type PaymentRefundCountOutputTypeCountAttemptsLogArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.PaymentRefundAttemptWhereInput;
};
export type PaymentRefundSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    publicId?: boolean;
    transactionId?: boolean;
    amountPaise?: boolean;
    reason?: boolean;
    status?: boolean;
    providerRefundId?: boolean;
    idempotencyKey?: boolean;
    reconcileRequired?: boolean;
    attempts?: boolean;
    lastError?: boolean;
    requestedByAccountId?: boolean;
    createdAt?: boolean;
    processedAt?: boolean;
    transaction?: boolean | Prisma.PaymentTransactionDefaultArgs<ExtArgs>;
    attemptsLog?: boolean | Prisma.PaymentRefund$attemptsLogArgs<ExtArgs>;
    _count?: boolean | Prisma.PaymentRefundCountOutputTypeDefaultArgs<ExtArgs>;
}, ExtArgs["result"]["paymentRefund"]>;
export type PaymentRefundSelectScalar = {
    id?: boolean;
    publicId?: boolean;
    transactionId?: boolean;
    amountPaise?: boolean;
    reason?: boolean;
    status?: boolean;
    providerRefundId?: boolean;
    idempotencyKey?: boolean;
    reconcileRequired?: boolean;
    attempts?: boolean;
    lastError?: boolean;
    requestedByAccountId?: boolean;
    createdAt?: boolean;
    processedAt?: boolean;
};
export type PaymentRefundOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "publicId" | "transactionId" | "amountPaise" | "reason" | "status" | "providerRefundId" | "idempotencyKey" | "reconcileRequired" | "attempts" | "lastError" | "requestedByAccountId" | "createdAt" | "processedAt", ExtArgs["result"]["paymentRefund"]>;
export type PaymentRefundInclude<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    transaction?: boolean | Prisma.PaymentTransactionDefaultArgs<ExtArgs>;
    attemptsLog?: boolean | Prisma.PaymentRefund$attemptsLogArgs<ExtArgs>;
    _count?: boolean | Prisma.PaymentRefundCountOutputTypeDefaultArgs<ExtArgs>;
};
export type $PaymentRefundPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "PaymentRefund";
    objects: {
        transaction: Prisma.$PaymentTransactionPayload<ExtArgs>;
        attemptsLog: Prisma.$PaymentRefundAttemptPayload<ExtArgs>[];
    };
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: bigint;
        publicId: string;
        transactionId: bigint;
        amountPaise: bigint;
        reason: string;
        status: string;
        providerRefundId: string | null;
        idempotencyKey: string;
        reconcileRequired: boolean;
        attempts: number;
        lastError: string | null;
        requestedByAccountId: bigint | null;
        createdAt: Date;
        processedAt: Date | null;
    }, ExtArgs["result"]["paymentRefund"]>;
    composites: {};
};
export type PaymentRefundGetPayload<S extends boolean | null | undefined | PaymentRefundDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$PaymentRefundPayload, S>;
export type PaymentRefundCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<PaymentRefundFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: PaymentRefundCountAggregateInputType | true;
};
export interface PaymentRefundDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['PaymentRefund'];
        meta: {
            name: 'PaymentRefund';
        };
    };
    findUnique<T extends PaymentRefundFindUniqueArgs>(args: Prisma.SelectSubset<T, PaymentRefundFindUniqueArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends PaymentRefundFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, PaymentRefundFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends PaymentRefundFindFirstArgs>(args?: Prisma.SelectSubset<T, PaymentRefundFindFirstArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends PaymentRefundFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, PaymentRefundFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends PaymentRefundFindManyArgs>(args?: Prisma.SelectSubset<T, PaymentRefundFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$PaymentRefundPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends PaymentRefundCreateArgs>(args: Prisma.SelectSubset<T, PaymentRefundCreateArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends PaymentRefundCreateManyArgs>(args?: Prisma.SelectSubset<T, PaymentRefundCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    delete<T extends PaymentRefundDeleteArgs>(args: Prisma.SelectSubset<T, PaymentRefundDeleteArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends PaymentRefundUpdateArgs>(args: Prisma.SelectSubset<T, PaymentRefundUpdateArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends PaymentRefundDeleteManyArgs>(args?: Prisma.SelectSubset<T, PaymentRefundDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends PaymentRefundUpdateManyArgs>(args: Prisma.SelectSubset<T, PaymentRefundUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    upsert<T extends PaymentRefundUpsertArgs>(args: Prisma.SelectSubset<T, PaymentRefundUpsertArgs<ExtArgs>>): Prisma.Prisma__PaymentRefundClient<runtime.Types.Result.GetResult<Prisma.$PaymentRefundPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends PaymentRefundCountArgs>(args?: Prisma.Subset<T, PaymentRefundCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], PaymentRefundCountAggregateOutputType> : number>;
    aggregate<T extends PaymentRefundAggregateArgs>(args: Prisma.Subset<T, PaymentRefundAggregateArgs>): Prisma.PrismaPromise<GetPaymentRefundAggregateType<T>>;
    groupBy<T extends PaymentRefundGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: PaymentRefundGroupByArgs['orderBy'];
    } : {
        orderBy?: PaymentRefundGroupByArgs['orderBy'];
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
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, PaymentRefundGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPaymentRefundGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: PaymentRefundFieldRefs;
}
export interface Prisma__PaymentRefundClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    transaction<T extends Prisma.PaymentTransactionDefaultArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.PaymentTransactionDefaultArgs<ExtArgs>>): Prisma.Prisma__PaymentTransactionClient<runtime.Types.Result.GetResult<Prisma.$PaymentTransactionPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>;
    attemptsLog<T extends Prisma.PaymentRefund$attemptsLogArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.PaymentRefund$attemptsLogArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$PaymentRefundAttemptPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>;
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface PaymentRefundFieldRefs {
    readonly id: Prisma.FieldRef<"PaymentRefund", 'BigInt'>;
    readonly publicId: Prisma.FieldRef<"PaymentRefund", 'String'>;
    readonly transactionId: Prisma.FieldRef<"PaymentRefund", 'BigInt'>;
    readonly amountPaise: Prisma.FieldRef<"PaymentRefund", 'BigInt'>;
    readonly reason: Prisma.FieldRef<"PaymentRefund", 'String'>;
    readonly status: Prisma.FieldRef<"PaymentRefund", 'String'>;
    readonly providerRefundId: Prisma.FieldRef<"PaymentRefund", 'String'>;
    readonly idempotencyKey: Prisma.FieldRef<"PaymentRefund", 'String'>;
    readonly reconcileRequired: Prisma.FieldRef<"PaymentRefund", 'Boolean'>;
    readonly attempts: Prisma.FieldRef<"PaymentRefund", 'Int'>;
    readonly lastError: Prisma.FieldRef<"PaymentRefund", 'String'>;
    readonly requestedByAccountId: Prisma.FieldRef<"PaymentRefund", 'BigInt'>;
    readonly createdAt: Prisma.FieldRef<"PaymentRefund", 'DateTime'>;
    readonly processedAt: Prisma.FieldRef<"PaymentRefund", 'DateTime'>;
}
export type PaymentRefundFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundInclude<ExtArgs> | null;
    where: Prisma.PaymentRefundWhereUniqueInput;
};
export type PaymentRefundFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundInclude<ExtArgs> | null;
    where: Prisma.PaymentRefundWhereUniqueInput;
};
export type PaymentRefundFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundInclude<ExtArgs> | null;
    where?: Prisma.PaymentRefundWhereInput;
    orderBy?: Prisma.PaymentRefundOrderByWithRelationInput | Prisma.PaymentRefundOrderByWithRelationInput[];
    cursor?: Prisma.PaymentRefundWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.PaymentRefundScalarFieldEnum | Prisma.PaymentRefundScalarFieldEnum[];
};
export type PaymentRefundFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundInclude<ExtArgs> | null;
    where?: Prisma.PaymentRefundWhereInput;
    orderBy?: Prisma.PaymentRefundOrderByWithRelationInput | Prisma.PaymentRefundOrderByWithRelationInput[];
    cursor?: Prisma.PaymentRefundWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.PaymentRefundScalarFieldEnum | Prisma.PaymentRefundScalarFieldEnum[];
};
export type PaymentRefundFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundInclude<ExtArgs> | null;
    where?: Prisma.PaymentRefundWhereInput;
    orderBy?: Prisma.PaymentRefundOrderByWithRelationInput | Prisma.PaymentRefundOrderByWithRelationInput[];
    cursor?: Prisma.PaymentRefundWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.PaymentRefundScalarFieldEnum | Prisma.PaymentRefundScalarFieldEnum[];
};
export type PaymentRefundCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.PaymentRefundCreateInput, Prisma.PaymentRefundUncheckedCreateInput>;
};
export type PaymentRefundCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.PaymentRefundCreateManyInput | Prisma.PaymentRefundCreateManyInput[];
    skipDuplicates?: boolean;
};
export type PaymentRefundUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.PaymentRefundUpdateInput, Prisma.PaymentRefundUncheckedUpdateInput>;
    where: Prisma.PaymentRefundWhereUniqueInput;
};
export type PaymentRefundUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.PaymentRefundUpdateManyMutationInput, Prisma.PaymentRefundUncheckedUpdateManyInput>;
    where?: Prisma.PaymentRefundWhereInput;
    limit?: number;
};
export type PaymentRefundUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundInclude<ExtArgs> | null;
    where: Prisma.PaymentRefundWhereUniqueInput;
    create: Prisma.XOR<Prisma.PaymentRefundCreateInput, Prisma.PaymentRefundUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.PaymentRefundUpdateInput, Prisma.PaymentRefundUncheckedUpdateInput>;
};
export type PaymentRefundDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundInclude<ExtArgs> | null;
    where: Prisma.PaymentRefundWhereUniqueInput;
};
export type PaymentRefundDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.PaymentRefundWhereInput;
    limit?: number;
};
export type PaymentRefund$attemptsLogArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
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
export type PaymentRefundDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PaymentRefundSelect<ExtArgs> | null;
    omit?: Prisma.PaymentRefundOmit<ExtArgs> | null;
    include?: Prisma.PaymentRefundInclude<ExtArgs> | null;
};
