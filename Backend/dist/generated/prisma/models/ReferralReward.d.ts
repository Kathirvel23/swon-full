import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type ReferralRewardModel = runtime.Types.Result.DefaultSelection<Prisma.$ReferralRewardPayload>;
export type AggregateReferralReward = {
    _count: ReferralRewardCountAggregateOutputType | null;
    _avg: ReferralRewardAvgAggregateOutputType | null;
    _sum: ReferralRewardSumAggregateOutputType | null;
    _min: ReferralRewardMinAggregateOutputType | null;
    _max: ReferralRewardMaxAggregateOutputType | null;
};
export type ReferralRewardAvgAggregateOutputType = {
    id: number | null;
    referrerAccountId: number | null;
    refereeAccountId: number | null;
    amountPaise: number | null;
};
export type ReferralRewardSumAggregateOutputType = {
    id: bigint | null;
    referrerAccountId: bigint | null;
    refereeAccountId: bigint | null;
    amountPaise: number | null;
};
export type ReferralRewardMinAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    referrerAccountId: bigint | null;
    refereeAccountId: bigint | null;
    kind: string | null;
    status: string | null;
    amountPaise: number | null;
    approvedAt: Date | null;
    paidAt: Date | null;
    createdAt: Date | null;
    updatedAt: Date | null;
};
export type ReferralRewardMaxAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    referrerAccountId: bigint | null;
    refereeAccountId: bigint | null;
    kind: string | null;
    status: string | null;
    amountPaise: number | null;
    approvedAt: Date | null;
    paidAt: Date | null;
    createdAt: Date | null;
    updatedAt: Date | null;
};
export type ReferralRewardCountAggregateOutputType = {
    id: number;
    publicId: number;
    referrerAccountId: number;
    refereeAccountId: number;
    kind: number;
    status: number;
    amountPaise: number;
    approvedAt: number;
    paidAt: number;
    createdAt: number;
    updatedAt: number;
    _all: number;
};
export type ReferralRewardAvgAggregateInputType = {
    id?: true;
    referrerAccountId?: true;
    refereeAccountId?: true;
    amountPaise?: true;
};
export type ReferralRewardSumAggregateInputType = {
    id?: true;
    referrerAccountId?: true;
    refereeAccountId?: true;
    amountPaise?: true;
};
export type ReferralRewardMinAggregateInputType = {
    id?: true;
    publicId?: true;
    referrerAccountId?: true;
    refereeAccountId?: true;
    kind?: true;
    status?: true;
    amountPaise?: true;
    approvedAt?: true;
    paidAt?: true;
    createdAt?: true;
    updatedAt?: true;
};
export type ReferralRewardMaxAggregateInputType = {
    id?: true;
    publicId?: true;
    referrerAccountId?: true;
    refereeAccountId?: true;
    kind?: true;
    status?: true;
    amountPaise?: true;
    approvedAt?: true;
    paidAt?: true;
    createdAt?: true;
    updatedAt?: true;
};
export type ReferralRewardCountAggregateInputType = {
    id?: true;
    publicId?: true;
    referrerAccountId?: true;
    refereeAccountId?: true;
    kind?: true;
    status?: true;
    amountPaise?: true;
    approvedAt?: true;
    paidAt?: true;
    createdAt?: true;
    updatedAt?: true;
    _all?: true;
};
export type ReferralRewardAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.ReferralRewardWhereInput;
    orderBy?: Prisma.ReferralRewardOrderByWithRelationInput | Prisma.ReferralRewardOrderByWithRelationInput[];
    cursor?: Prisma.ReferralRewardWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | ReferralRewardCountAggregateInputType;
    _avg?: ReferralRewardAvgAggregateInputType;
    _sum?: ReferralRewardSumAggregateInputType;
    _min?: ReferralRewardMinAggregateInputType;
    _max?: ReferralRewardMaxAggregateInputType;
};
export type GetReferralRewardAggregateType<T extends ReferralRewardAggregateArgs> = {
    [P in keyof T & keyof AggregateReferralReward]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregateReferralReward[P]> : Prisma.GetScalarType<T[P], AggregateReferralReward[P]>;
};
export type ReferralRewardGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.ReferralRewardWhereInput;
    orderBy?: Prisma.ReferralRewardOrderByWithAggregationInput | Prisma.ReferralRewardOrderByWithAggregationInput[];
    by: Prisma.ReferralRewardScalarFieldEnum[] | Prisma.ReferralRewardScalarFieldEnum;
    having?: Prisma.ReferralRewardScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: ReferralRewardCountAggregateInputType | true;
    _avg?: ReferralRewardAvgAggregateInputType;
    _sum?: ReferralRewardSumAggregateInputType;
    _min?: ReferralRewardMinAggregateInputType;
    _max?: ReferralRewardMaxAggregateInputType;
};
export type ReferralRewardGroupByOutputType = {
    id: bigint;
    publicId: string;
    referrerAccountId: bigint;
    refereeAccountId: bigint;
    kind: string;
    status: string;
    amountPaise: number;
    approvedAt: Date | null;
    paidAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    _count: ReferralRewardCountAggregateOutputType | null;
    _avg: ReferralRewardAvgAggregateOutputType | null;
    _sum: ReferralRewardSumAggregateOutputType | null;
    _min: ReferralRewardMinAggregateOutputType | null;
    _max: ReferralRewardMaxAggregateOutputType | null;
};
export type GetReferralRewardGroupByPayload<T extends ReferralRewardGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<ReferralRewardGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof ReferralRewardGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], ReferralRewardGroupByOutputType[P]> : Prisma.GetScalarType<T[P], ReferralRewardGroupByOutputType[P]>;
}>>;
export type ReferralRewardWhereInput = {
    AND?: Prisma.ReferralRewardWhereInput | Prisma.ReferralRewardWhereInput[];
    OR?: Prisma.ReferralRewardWhereInput[];
    NOT?: Prisma.ReferralRewardWhereInput | Prisma.ReferralRewardWhereInput[];
    id?: Prisma.BigIntFilter<"ReferralReward"> | bigint | number;
    publicId?: Prisma.StringFilter<"ReferralReward"> | string;
    referrerAccountId?: Prisma.BigIntFilter<"ReferralReward"> | bigint | number;
    refereeAccountId?: Prisma.BigIntFilter<"ReferralReward"> | bigint | number;
    kind?: Prisma.StringFilter<"ReferralReward"> | string;
    status?: Prisma.StringFilter<"ReferralReward"> | string;
    amountPaise?: Prisma.IntFilter<"ReferralReward"> | number;
    approvedAt?: Prisma.DateTimeNullableFilter<"ReferralReward"> | Date | string | null;
    paidAt?: Prisma.DateTimeNullableFilter<"ReferralReward"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"ReferralReward"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"ReferralReward"> | Date | string;
    referrer?: Prisma.XOR<Prisma.AccountScalarRelationFilter, Prisma.AccountWhereInput>;
    referee?: Prisma.XOR<Prisma.AccountScalarRelationFilter, Prisma.AccountWhereInput>;
};
export type ReferralRewardOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    referrerAccountId?: Prisma.SortOrder;
    refereeAccountId?: Prisma.SortOrder;
    kind?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    approvedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    paidAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
    referrer?: Prisma.AccountOrderByWithRelationInput;
    referee?: Prisma.AccountOrderByWithRelationInput;
    _relevance?: Prisma.ReferralRewardOrderByRelevanceInput;
};
export type ReferralRewardWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number;
    publicId?: string;
    refereeAccountId_kind?: Prisma.ReferralRewardRefereeAccountIdKindCompoundUniqueInput;
    AND?: Prisma.ReferralRewardWhereInput | Prisma.ReferralRewardWhereInput[];
    OR?: Prisma.ReferralRewardWhereInput[];
    NOT?: Prisma.ReferralRewardWhereInput | Prisma.ReferralRewardWhereInput[];
    referrerAccountId?: Prisma.BigIntFilter<"ReferralReward"> | bigint | number;
    refereeAccountId?: Prisma.BigIntFilter<"ReferralReward"> | bigint | number;
    kind?: Prisma.StringFilter<"ReferralReward"> | string;
    status?: Prisma.StringFilter<"ReferralReward"> | string;
    amountPaise?: Prisma.IntFilter<"ReferralReward"> | number;
    approvedAt?: Prisma.DateTimeNullableFilter<"ReferralReward"> | Date | string | null;
    paidAt?: Prisma.DateTimeNullableFilter<"ReferralReward"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"ReferralReward"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"ReferralReward"> | Date | string;
    referrer?: Prisma.XOR<Prisma.AccountScalarRelationFilter, Prisma.AccountWhereInput>;
    referee?: Prisma.XOR<Prisma.AccountScalarRelationFilter, Prisma.AccountWhereInput>;
}, "id" | "publicId" | "refereeAccountId_kind">;
export type ReferralRewardOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    referrerAccountId?: Prisma.SortOrder;
    refereeAccountId?: Prisma.SortOrder;
    kind?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    approvedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    paidAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
    _count?: Prisma.ReferralRewardCountOrderByAggregateInput;
    _avg?: Prisma.ReferralRewardAvgOrderByAggregateInput;
    _max?: Prisma.ReferralRewardMaxOrderByAggregateInput;
    _min?: Prisma.ReferralRewardMinOrderByAggregateInput;
    _sum?: Prisma.ReferralRewardSumOrderByAggregateInput;
};
export type ReferralRewardScalarWhereWithAggregatesInput = {
    AND?: Prisma.ReferralRewardScalarWhereWithAggregatesInput | Prisma.ReferralRewardScalarWhereWithAggregatesInput[];
    OR?: Prisma.ReferralRewardScalarWhereWithAggregatesInput[];
    NOT?: Prisma.ReferralRewardScalarWhereWithAggregatesInput | Prisma.ReferralRewardScalarWhereWithAggregatesInput[];
    id?: Prisma.BigIntWithAggregatesFilter<"ReferralReward"> | bigint | number;
    publicId?: Prisma.StringWithAggregatesFilter<"ReferralReward"> | string;
    referrerAccountId?: Prisma.BigIntWithAggregatesFilter<"ReferralReward"> | bigint | number;
    refereeAccountId?: Prisma.BigIntWithAggregatesFilter<"ReferralReward"> | bigint | number;
    kind?: Prisma.StringWithAggregatesFilter<"ReferralReward"> | string;
    status?: Prisma.StringWithAggregatesFilter<"ReferralReward"> | string;
    amountPaise?: Prisma.IntWithAggregatesFilter<"ReferralReward"> | number;
    approvedAt?: Prisma.DateTimeNullableWithAggregatesFilter<"ReferralReward"> | Date | string | null;
    paidAt?: Prisma.DateTimeNullableWithAggregatesFilter<"ReferralReward"> | Date | string | null;
    createdAt?: Prisma.DateTimeWithAggregatesFilter<"ReferralReward"> | Date | string;
    updatedAt?: Prisma.DateTimeWithAggregatesFilter<"ReferralReward"> | Date | string;
};
export type ReferralRewardCreateInput = {
    id?: bigint | number;
    publicId?: string;
    kind: string;
    status?: string;
    amountPaise?: number;
    approvedAt?: Date | string | null;
    paidAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    referrer: Prisma.AccountCreateNestedOneWithoutReferralRewardsGivenInput;
    referee: Prisma.AccountCreateNestedOneWithoutReferralRewardsReceivedInput;
};
export type ReferralRewardUncheckedCreateInput = {
    id?: bigint | number;
    publicId?: string;
    referrerAccountId: bigint | number;
    refereeAccountId: bigint | number;
    kind: string;
    status?: string;
    amountPaise?: number;
    approvedAt?: Date | string | null;
    paidAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type ReferralRewardUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.IntFieldUpdateOperationsInput | number;
    approvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    paidAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    referrer?: Prisma.AccountUpdateOneRequiredWithoutReferralRewardsGivenNestedInput;
    referee?: Prisma.AccountUpdateOneRequiredWithoutReferralRewardsReceivedNestedInput;
};
export type ReferralRewardUncheckedUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    referrerAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    refereeAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.IntFieldUpdateOperationsInput | number;
    approvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    paidAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type ReferralRewardCreateManyInput = {
    id?: bigint | number;
    publicId?: string;
    referrerAccountId: bigint | number;
    refereeAccountId: bigint | number;
    kind: string;
    status?: string;
    amountPaise?: number;
    approvedAt?: Date | string | null;
    paidAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type ReferralRewardUpdateManyMutationInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.IntFieldUpdateOperationsInput | number;
    approvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    paidAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type ReferralRewardUncheckedUpdateManyInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    referrerAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    refereeAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.IntFieldUpdateOperationsInput | number;
    approvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    paidAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type ReferralRewardListRelationFilter = {
    every?: Prisma.ReferralRewardWhereInput;
    some?: Prisma.ReferralRewardWhereInput;
    none?: Prisma.ReferralRewardWhereInput;
};
export type ReferralRewardOrderByRelationAggregateInput = {
    _count?: Prisma.SortOrder;
};
export type ReferralRewardOrderByRelevanceInput = {
    fields: Prisma.ReferralRewardOrderByRelevanceFieldEnum | Prisma.ReferralRewardOrderByRelevanceFieldEnum[];
    sort: Prisma.SortOrder;
    search: string;
};
export type ReferralRewardRefereeAccountIdKindCompoundUniqueInput = {
    refereeAccountId: bigint | number;
    kind: string;
};
export type ReferralRewardCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    referrerAccountId?: Prisma.SortOrder;
    refereeAccountId?: Prisma.SortOrder;
    kind?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    approvedAt?: Prisma.SortOrder;
    paidAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type ReferralRewardAvgOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    referrerAccountId?: Prisma.SortOrder;
    refereeAccountId?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
};
export type ReferralRewardMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    referrerAccountId?: Prisma.SortOrder;
    refereeAccountId?: Prisma.SortOrder;
    kind?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    approvedAt?: Prisma.SortOrder;
    paidAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type ReferralRewardMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    referrerAccountId?: Prisma.SortOrder;
    refereeAccountId?: Prisma.SortOrder;
    kind?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    approvedAt?: Prisma.SortOrder;
    paidAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type ReferralRewardSumOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    referrerAccountId?: Prisma.SortOrder;
    refereeAccountId?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
};
export type ReferralRewardCreateNestedManyWithoutReferrerInput = {
    create?: Prisma.XOR<Prisma.ReferralRewardCreateWithoutReferrerInput, Prisma.ReferralRewardUncheckedCreateWithoutReferrerInput> | Prisma.ReferralRewardCreateWithoutReferrerInput[] | Prisma.ReferralRewardUncheckedCreateWithoutReferrerInput[];
    connectOrCreate?: Prisma.ReferralRewardCreateOrConnectWithoutReferrerInput | Prisma.ReferralRewardCreateOrConnectWithoutReferrerInput[];
    createMany?: Prisma.ReferralRewardCreateManyReferrerInputEnvelope;
    connect?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
};
export type ReferralRewardCreateNestedManyWithoutRefereeInput = {
    create?: Prisma.XOR<Prisma.ReferralRewardCreateWithoutRefereeInput, Prisma.ReferralRewardUncheckedCreateWithoutRefereeInput> | Prisma.ReferralRewardCreateWithoutRefereeInput[] | Prisma.ReferralRewardUncheckedCreateWithoutRefereeInput[];
    connectOrCreate?: Prisma.ReferralRewardCreateOrConnectWithoutRefereeInput | Prisma.ReferralRewardCreateOrConnectWithoutRefereeInput[];
    createMany?: Prisma.ReferralRewardCreateManyRefereeInputEnvelope;
    connect?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
};
export type ReferralRewardUncheckedCreateNestedManyWithoutReferrerInput = {
    create?: Prisma.XOR<Prisma.ReferralRewardCreateWithoutReferrerInput, Prisma.ReferralRewardUncheckedCreateWithoutReferrerInput> | Prisma.ReferralRewardCreateWithoutReferrerInput[] | Prisma.ReferralRewardUncheckedCreateWithoutReferrerInput[];
    connectOrCreate?: Prisma.ReferralRewardCreateOrConnectWithoutReferrerInput | Prisma.ReferralRewardCreateOrConnectWithoutReferrerInput[];
    createMany?: Prisma.ReferralRewardCreateManyReferrerInputEnvelope;
    connect?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
};
export type ReferralRewardUncheckedCreateNestedManyWithoutRefereeInput = {
    create?: Prisma.XOR<Prisma.ReferralRewardCreateWithoutRefereeInput, Prisma.ReferralRewardUncheckedCreateWithoutRefereeInput> | Prisma.ReferralRewardCreateWithoutRefereeInput[] | Prisma.ReferralRewardUncheckedCreateWithoutRefereeInput[];
    connectOrCreate?: Prisma.ReferralRewardCreateOrConnectWithoutRefereeInput | Prisma.ReferralRewardCreateOrConnectWithoutRefereeInput[];
    createMany?: Prisma.ReferralRewardCreateManyRefereeInputEnvelope;
    connect?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
};
export type ReferralRewardUpdateManyWithoutReferrerNestedInput = {
    create?: Prisma.XOR<Prisma.ReferralRewardCreateWithoutReferrerInput, Prisma.ReferralRewardUncheckedCreateWithoutReferrerInput> | Prisma.ReferralRewardCreateWithoutReferrerInput[] | Prisma.ReferralRewardUncheckedCreateWithoutReferrerInput[];
    connectOrCreate?: Prisma.ReferralRewardCreateOrConnectWithoutReferrerInput | Prisma.ReferralRewardCreateOrConnectWithoutReferrerInput[];
    upsert?: Prisma.ReferralRewardUpsertWithWhereUniqueWithoutReferrerInput | Prisma.ReferralRewardUpsertWithWhereUniqueWithoutReferrerInput[];
    createMany?: Prisma.ReferralRewardCreateManyReferrerInputEnvelope;
    set?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
    disconnect?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
    delete?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
    connect?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
    update?: Prisma.ReferralRewardUpdateWithWhereUniqueWithoutReferrerInput | Prisma.ReferralRewardUpdateWithWhereUniqueWithoutReferrerInput[];
    updateMany?: Prisma.ReferralRewardUpdateManyWithWhereWithoutReferrerInput | Prisma.ReferralRewardUpdateManyWithWhereWithoutReferrerInput[];
    deleteMany?: Prisma.ReferralRewardScalarWhereInput | Prisma.ReferralRewardScalarWhereInput[];
};
export type ReferralRewardUpdateManyWithoutRefereeNestedInput = {
    create?: Prisma.XOR<Prisma.ReferralRewardCreateWithoutRefereeInput, Prisma.ReferralRewardUncheckedCreateWithoutRefereeInput> | Prisma.ReferralRewardCreateWithoutRefereeInput[] | Prisma.ReferralRewardUncheckedCreateWithoutRefereeInput[];
    connectOrCreate?: Prisma.ReferralRewardCreateOrConnectWithoutRefereeInput | Prisma.ReferralRewardCreateOrConnectWithoutRefereeInput[];
    upsert?: Prisma.ReferralRewardUpsertWithWhereUniqueWithoutRefereeInput | Prisma.ReferralRewardUpsertWithWhereUniqueWithoutRefereeInput[];
    createMany?: Prisma.ReferralRewardCreateManyRefereeInputEnvelope;
    set?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
    disconnect?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
    delete?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
    connect?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
    update?: Prisma.ReferralRewardUpdateWithWhereUniqueWithoutRefereeInput | Prisma.ReferralRewardUpdateWithWhereUniqueWithoutRefereeInput[];
    updateMany?: Prisma.ReferralRewardUpdateManyWithWhereWithoutRefereeInput | Prisma.ReferralRewardUpdateManyWithWhereWithoutRefereeInput[];
    deleteMany?: Prisma.ReferralRewardScalarWhereInput | Prisma.ReferralRewardScalarWhereInput[];
};
export type ReferralRewardUncheckedUpdateManyWithoutReferrerNestedInput = {
    create?: Prisma.XOR<Prisma.ReferralRewardCreateWithoutReferrerInput, Prisma.ReferralRewardUncheckedCreateWithoutReferrerInput> | Prisma.ReferralRewardCreateWithoutReferrerInput[] | Prisma.ReferralRewardUncheckedCreateWithoutReferrerInput[];
    connectOrCreate?: Prisma.ReferralRewardCreateOrConnectWithoutReferrerInput | Prisma.ReferralRewardCreateOrConnectWithoutReferrerInput[];
    upsert?: Prisma.ReferralRewardUpsertWithWhereUniqueWithoutReferrerInput | Prisma.ReferralRewardUpsertWithWhereUniqueWithoutReferrerInput[];
    createMany?: Prisma.ReferralRewardCreateManyReferrerInputEnvelope;
    set?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
    disconnect?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
    delete?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
    connect?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
    update?: Prisma.ReferralRewardUpdateWithWhereUniqueWithoutReferrerInput | Prisma.ReferralRewardUpdateWithWhereUniqueWithoutReferrerInput[];
    updateMany?: Prisma.ReferralRewardUpdateManyWithWhereWithoutReferrerInput | Prisma.ReferralRewardUpdateManyWithWhereWithoutReferrerInput[];
    deleteMany?: Prisma.ReferralRewardScalarWhereInput | Prisma.ReferralRewardScalarWhereInput[];
};
export type ReferralRewardUncheckedUpdateManyWithoutRefereeNestedInput = {
    create?: Prisma.XOR<Prisma.ReferralRewardCreateWithoutRefereeInput, Prisma.ReferralRewardUncheckedCreateWithoutRefereeInput> | Prisma.ReferralRewardCreateWithoutRefereeInput[] | Prisma.ReferralRewardUncheckedCreateWithoutRefereeInput[];
    connectOrCreate?: Prisma.ReferralRewardCreateOrConnectWithoutRefereeInput | Prisma.ReferralRewardCreateOrConnectWithoutRefereeInput[];
    upsert?: Prisma.ReferralRewardUpsertWithWhereUniqueWithoutRefereeInput | Prisma.ReferralRewardUpsertWithWhereUniqueWithoutRefereeInput[];
    createMany?: Prisma.ReferralRewardCreateManyRefereeInputEnvelope;
    set?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
    disconnect?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
    delete?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
    connect?: Prisma.ReferralRewardWhereUniqueInput | Prisma.ReferralRewardWhereUniqueInput[];
    update?: Prisma.ReferralRewardUpdateWithWhereUniqueWithoutRefereeInput | Prisma.ReferralRewardUpdateWithWhereUniqueWithoutRefereeInput[];
    updateMany?: Prisma.ReferralRewardUpdateManyWithWhereWithoutRefereeInput | Prisma.ReferralRewardUpdateManyWithWhereWithoutRefereeInput[];
    deleteMany?: Prisma.ReferralRewardScalarWhereInput | Prisma.ReferralRewardScalarWhereInput[];
};
export type ReferralRewardCreateWithoutReferrerInput = {
    id?: bigint | number;
    publicId?: string;
    kind: string;
    status?: string;
    amountPaise?: number;
    approvedAt?: Date | string | null;
    paidAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    referee: Prisma.AccountCreateNestedOneWithoutReferralRewardsReceivedInput;
};
export type ReferralRewardUncheckedCreateWithoutReferrerInput = {
    id?: bigint | number;
    publicId?: string;
    refereeAccountId: bigint | number;
    kind: string;
    status?: string;
    amountPaise?: number;
    approvedAt?: Date | string | null;
    paidAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type ReferralRewardCreateOrConnectWithoutReferrerInput = {
    where: Prisma.ReferralRewardWhereUniqueInput;
    create: Prisma.XOR<Prisma.ReferralRewardCreateWithoutReferrerInput, Prisma.ReferralRewardUncheckedCreateWithoutReferrerInput>;
};
export type ReferralRewardCreateManyReferrerInputEnvelope = {
    data: Prisma.ReferralRewardCreateManyReferrerInput | Prisma.ReferralRewardCreateManyReferrerInput[];
    skipDuplicates?: boolean;
};
export type ReferralRewardCreateWithoutRefereeInput = {
    id?: bigint | number;
    publicId?: string;
    kind: string;
    status?: string;
    amountPaise?: number;
    approvedAt?: Date | string | null;
    paidAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    referrer: Prisma.AccountCreateNestedOneWithoutReferralRewardsGivenInput;
};
export type ReferralRewardUncheckedCreateWithoutRefereeInput = {
    id?: bigint | number;
    publicId?: string;
    referrerAccountId: bigint | number;
    kind: string;
    status?: string;
    amountPaise?: number;
    approvedAt?: Date | string | null;
    paidAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type ReferralRewardCreateOrConnectWithoutRefereeInput = {
    where: Prisma.ReferralRewardWhereUniqueInput;
    create: Prisma.XOR<Prisma.ReferralRewardCreateWithoutRefereeInput, Prisma.ReferralRewardUncheckedCreateWithoutRefereeInput>;
};
export type ReferralRewardCreateManyRefereeInputEnvelope = {
    data: Prisma.ReferralRewardCreateManyRefereeInput | Prisma.ReferralRewardCreateManyRefereeInput[];
    skipDuplicates?: boolean;
};
export type ReferralRewardUpsertWithWhereUniqueWithoutReferrerInput = {
    where: Prisma.ReferralRewardWhereUniqueInput;
    update: Prisma.XOR<Prisma.ReferralRewardUpdateWithoutReferrerInput, Prisma.ReferralRewardUncheckedUpdateWithoutReferrerInput>;
    create: Prisma.XOR<Prisma.ReferralRewardCreateWithoutReferrerInput, Prisma.ReferralRewardUncheckedCreateWithoutReferrerInput>;
};
export type ReferralRewardUpdateWithWhereUniqueWithoutReferrerInput = {
    where: Prisma.ReferralRewardWhereUniqueInput;
    data: Prisma.XOR<Prisma.ReferralRewardUpdateWithoutReferrerInput, Prisma.ReferralRewardUncheckedUpdateWithoutReferrerInput>;
};
export type ReferralRewardUpdateManyWithWhereWithoutReferrerInput = {
    where: Prisma.ReferralRewardScalarWhereInput;
    data: Prisma.XOR<Prisma.ReferralRewardUpdateManyMutationInput, Prisma.ReferralRewardUncheckedUpdateManyWithoutReferrerInput>;
};
export type ReferralRewardScalarWhereInput = {
    AND?: Prisma.ReferralRewardScalarWhereInput | Prisma.ReferralRewardScalarWhereInput[];
    OR?: Prisma.ReferralRewardScalarWhereInput[];
    NOT?: Prisma.ReferralRewardScalarWhereInput | Prisma.ReferralRewardScalarWhereInput[];
    id?: Prisma.BigIntFilter<"ReferralReward"> | bigint | number;
    publicId?: Prisma.StringFilter<"ReferralReward"> | string;
    referrerAccountId?: Prisma.BigIntFilter<"ReferralReward"> | bigint | number;
    refereeAccountId?: Prisma.BigIntFilter<"ReferralReward"> | bigint | number;
    kind?: Prisma.StringFilter<"ReferralReward"> | string;
    status?: Prisma.StringFilter<"ReferralReward"> | string;
    amountPaise?: Prisma.IntFilter<"ReferralReward"> | number;
    approvedAt?: Prisma.DateTimeNullableFilter<"ReferralReward"> | Date | string | null;
    paidAt?: Prisma.DateTimeNullableFilter<"ReferralReward"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"ReferralReward"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"ReferralReward"> | Date | string;
};
export type ReferralRewardUpsertWithWhereUniqueWithoutRefereeInput = {
    where: Prisma.ReferralRewardWhereUniqueInput;
    update: Prisma.XOR<Prisma.ReferralRewardUpdateWithoutRefereeInput, Prisma.ReferralRewardUncheckedUpdateWithoutRefereeInput>;
    create: Prisma.XOR<Prisma.ReferralRewardCreateWithoutRefereeInput, Prisma.ReferralRewardUncheckedCreateWithoutRefereeInput>;
};
export type ReferralRewardUpdateWithWhereUniqueWithoutRefereeInput = {
    where: Prisma.ReferralRewardWhereUniqueInput;
    data: Prisma.XOR<Prisma.ReferralRewardUpdateWithoutRefereeInput, Prisma.ReferralRewardUncheckedUpdateWithoutRefereeInput>;
};
export type ReferralRewardUpdateManyWithWhereWithoutRefereeInput = {
    where: Prisma.ReferralRewardScalarWhereInput;
    data: Prisma.XOR<Prisma.ReferralRewardUpdateManyMutationInput, Prisma.ReferralRewardUncheckedUpdateManyWithoutRefereeInput>;
};
export type ReferralRewardCreateManyReferrerInput = {
    id?: bigint | number;
    publicId?: string;
    refereeAccountId: bigint | number;
    kind: string;
    status?: string;
    amountPaise?: number;
    approvedAt?: Date | string | null;
    paidAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type ReferralRewardCreateManyRefereeInput = {
    id?: bigint | number;
    publicId?: string;
    referrerAccountId: bigint | number;
    kind: string;
    status?: string;
    amountPaise?: number;
    approvedAt?: Date | string | null;
    paidAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type ReferralRewardUpdateWithoutReferrerInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.IntFieldUpdateOperationsInput | number;
    approvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    paidAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    referee?: Prisma.AccountUpdateOneRequiredWithoutReferralRewardsReceivedNestedInput;
};
export type ReferralRewardUncheckedUpdateWithoutReferrerInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    refereeAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.IntFieldUpdateOperationsInput | number;
    approvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    paidAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type ReferralRewardUncheckedUpdateManyWithoutReferrerInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    refereeAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.IntFieldUpdateOperationsInput | number;
    approvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    paidAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type ReferralRewardUpdateWithoutRefereeInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.IntFieldUpdateOperationsInput | number;
    approvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    paidAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    referrer?: Prisma.AccountUpdateOneRequiredWithoutReferralRewardsGivenNestedInput;
};
export type ReferralRewardUncheckedUpdateWithoutRefereeInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    referrerAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.IntFieldUpdateOperationsInput | number;
    approvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    paidAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type ReferralRewardUncheckedUpdateManyWithoutRefereeInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    referrerAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.IntFieldUpdateOperationsInput | number;
    approvedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    paidAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type ReferralRewardSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    publicId?: boolean;
    referrerAccountId?: boolean;
    refereeAccountId?: boolean;
    kind?: boolean;
    status?: boolean;
    amountPaise?: boolean;
    approvedAt?: boolean;
    paidAt?: boolean;
    createdAt?: boolean;
    updatedAt?: boolean;
    referrer?: boolean | Prisma.AccountDefaultArgs<ExtArgs>;
    referee?: boolean | Prisma.AccountDefaultArgs<ExtArgs>;
}, ExtArgs["result"]["referralReward"]>;
export type ReferralRewardSelectScalar = {
    id?: boolean;
    publicId?: boolean;
    referrerAccountId?: boolean;
    refereeAccountId?: boolean;
    kind?: boolean;
    status?: boolean;
    amountPaise?: boolean;
    approvedAt?: boolean;
    paidAt?: boolean;
    createdAt?: boolean;
    updatedAt?: boolean;
};
export type ReferralRewardOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "publicId" | "referrerAccountId" | "refereeAccountId" | "kind" | "status" | "amountPaise" | "approvedAt" | "paidAt" | "createdAt" | "updatedAt", ExtArgs["result"]["referralReward"]>;
export type ReferralRewardInclude<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    referrer?: boolean | Prisma.AccountDefaultArgs<ExtArgs>;
    referee?: boolean | Prisma.AccountDefaultArgs<ExtArgs>;
};
export type $ReferralRewardPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "ReferralReward";
    objects: {
        referrer: Prisma.$AccountPayload<ExtArgs>;
        referee: Prisma.$AccountPayload<ExtArgs>;
    };
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: bigint;
        publicId: string;
        referrerAccountId: bigint;
        refereeAccountId: bigint;
        kind: string;
        status: string;
        amountPaise: number;
        approvedAt: Date | null;
        paidAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }, ExtArgs["result"]["referralReward"]>;
    composites: {};
};
export type ReferralRewardGetPayload<S extends boolean | null | undefined | ReferralRewardDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$ReferralRewardPayload, S>;
export type ReferralRewardCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<ReferralRewardFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: ReferralRewardCountAggregateInputType | true;
};
export interface ReferralRewardDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['ReferralReward'];
        meta: {
            name: 'ReferralReward';
        };
    };
    findUnique<T extends ReferralRewardFindUniqueArgs>(args: Prisma.SelectSubset<T, ReferralRewardFindUniqueArgs<ExtArgs>>): Prisma.Prisma__ReferralRewardClient<runtime.Types.Result.GetResult<Prisma.$ReferralRewardPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends ReferralRewardFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, ReferralRewardFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__ReferralRewardClient<runtime.Types.Result.GetResult<Prisma.$ReferralRewardPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends ReferralRewardFindFirstArgs>(args?: Prisma.SelectSubset<T, ReferralRewardFindFirstArgs<ExtArgs>>): Prisma.Prisma__ReferralRewardClient<runtime.Types.Result.GetResult<Prisma.$ReferralRewardPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends ReferralRewardFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, ReferralRewardFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__ReferralRewardClient<runtime.Types.Result.GetResult<Prisma.$ReferralRewardPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends ReferralRewardFindManyArgs>(args?: Prisma.SelectSubset<T, ReferralRewardFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$ReferralRewardPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends ReferralRewardCreateArgs>(args: Prisma.SelectSubset<T, ReferralRewardCreateArgs<ExtArgs>>): Prisma.Prisma__ReferralRewardClient<runtime.Types.Result.GetResult<Prisma.$ReferralRewardPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends ReferralRewardCreateManyArgs>(args?: Prisma.SelectSubset<T, ReferralRewardCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    delete<T extends ReferralRewardDeleteArgs>(args: Prisma.SelectSubset<T, ReferralRewardDeleteArgs<ExtArgs>>): Prisma.Prisma__ReferralRewardClient<runtime.Types.Result.GetResult<Prisma.$ReferralRewardPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends ReferralRewardUpdateArgs>(args: Prisma.SelectSubset<T, ReferralRewardUpdateArgs<ExtArgs>>): Prisma.Prisma__ReferralRewardClient<runtime.Types.Result.GetResult<Prisma.$ReferralRewardPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends ReferralRewardDeleteManyArgs>(args?: Prisma.SelectSubset<T, ReferralRewardDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends ReferralRewardUpdateManyArgs>(args: Prisma.SelectSubset<T, ReferralRewardUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    upsert<T extends ReferralRewardUpsertArgs>(args: Prisma.SelectSubset<T, ReferralRewardUpsertArgs<ExtArgs>>): Prisma.Prisma__ReferralRewardClient<runtime.Types.Result.GetResult<Prisma.$ReferralRewardPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends ReferralRewardCountArgs>(args?: Prisma.Subset<T, ReferralRewardCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], ReferralRewardCountAggregateOutputType> : number>;
    aggregate<T extends ReferralRewardAggregateArgs>(args: Prisma.Subset<T, ReferralRewardAggregateArgs>): Prisma.PrismaPromise<GetReferralRewardAggregateType<T>>;
    groupBy<T extends ReferralRewardGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: ReferralRewardGroupByArgs['orderBy'];
    } : {
        orderBy?: ReferralRewardGroupByArgs['orderBy'];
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
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, ReferralRewardGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetReferralRewardGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: ReferralRewardFieldRefs;
}
export interface Prisma__ReferralRewardClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    referrer<T extends Prisma.AccountDefaultArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.AccountDefaultArgs<ExtArgs>>): Prisma.Prisma__AccountClient<runtime.Types.Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>;
    referee<T extends Prisma.AccountDefaultArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.AccountDefaultArgs<ExtArgs>>): Prisma.Prisma__AccountClient<runtime.Types.Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>;
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface ReferralRewardFieldRefs {
    readonly id: Prisma.FieldRef<"ReferralReward", 'BigInt'>;
    readonly publicId: Prisma.FieldRef<"ReferralReward", 'String'>;
    readonly referrerAccountId: Prisma.FieldRef<"ReferralReward", 'BigInt'>;
    readonly refereeAccountId: Prisma.FieldRef<"ReferralReward", 'BigInt'>;
    readonly kind: Prisma.FieldRef<"ReferralReward", 'String'>;
    readonly status: Prisma.FieldRef<"ReferralReward", 'String'>;
    readonly amountPaise: Prisma.FieldRef<"ReferralReward", 'Int'>;
    readonly approvedAt: Prisma.FieldRef<"ReferralReward", 'DateTime'>;
    readonly paidAt: Prisma.FieldRef<"ReferralReward", 'DateTime'>;
    readonly createdAt: Prisma.FieldRef<"ReferralReward", 'DateTime'>;
    readonly updatedAt: Prisma.FieldRef<"ReferralReward", 'DateTime'>;
}
export type ReferralRewardFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.ReferralRewardSelect<ExtArgs> | null;
    omit?: Prisma.ReferralRewardOmit<ExtArgs> | null;
    include?: Prisma.ReferralRewardInclude<ExtArgs> | null;
    where: Prisma.ReferralRewardWhereUniqueInput;
};
export type ReferralRewardFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.ReferralRewardSelect<ExtArgs> | null;
    omit?: Prisma.ReferralRewardOmit<ExtArgs> | null;
    include?: Prisma.ReferralRewardInclude<ExtArgs> | null;
    where: Prisma.ReferralRewardWhereUniqueInput;
};
export type ReferralRewardFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.ReferralRewardSelect<ExtArgs> | null;
    omit?: Prisma.ReferralRewardOmit<ExtArgs> | null;
    include?: Prisma.ReferralRewardInclude<ExtArgs> | null;
    where?: Prisma.ReferralRewardWhereInput;
    orderBy?: Prisma.ReferralRewardOrderByWithRelationInput | Prisma.ReferralRewardOrderByWithRelationInput[];
    cursor?: Prisma.ReferralRewardWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.ReferralRewardScalarFieldEnum | Prisma.ReferralRewardScalarFieldEnum[];
};
export type ReferralRewardFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.ReferralRewardSelect<ExtArgs> | null;
    omit?: Prisma.ReferralRewardOmit<ExtArgs> | null;
    include?: Prisma.ReferralRewardInclude<ExtArgs> | null;
    where?: Prisma.ReferralRewardWhereInput;
    orderBy?: Prisma.ReferralRewardOrderByWithRelationInput | Prisma.ReferralRewardOrderByWithRelationInput[];
    cursor?: Prisma.ReferralRewardWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.ReferralRewardScalarFieldEnum | Prisma.ReferralRewardScalarFieldEnum[];
};
export type ReferralRewardFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.ReferralRewardSelect<ExtArgs> | null;
    omit?: Prisma.ReferralRewardOmit<ExtArgs> | null;
    include?: Prisma.ReferralRewardInclude<ExtArgs> | null;
    where?: Prisma.ReferralRewardWhereInput;
    orderBy?: Prisma.ReferralRewardOrderByWithRelationInput | Prisma.ReferralRewardOrderByWithRelationInput[];
    cursor?: Prisma.ReferralRewardWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.ReferralRewardScalarFieldEnum | Prisma.ReferralRewardScalarFieldEnum[];
};
export type ReferralRewardCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.ReferralRewardSelect<ExtArgs> | null;
    omit?: Prisma.ReferralRewardOmit<ExtArgs> | null;
    include?: Prisma.ReferralRewardInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.ReferralRewardCreateInput, Prisma.ReferralRewardUncheckedCreateInput>;
};
export type ReferralRewardCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.ReferralRewardCreateManyInput | Prisma.ReferralRewardCreateManyInput[];
    skipDuplicates?: boolean;
};
export type ReferralRewardUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.ReferralRewardSelect<ExtArgs> | null;
    omit?: Prisma.ReferralRewardOmit<ExtArgs> | null;
    include?: Prisma.ReferralRewardInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.ReferralRewardUpdateInput, Prisma.ReferralRewardUncheckedUpdateInput>;
    where: Prisma.ReferralRewardWhereUniqueInput;
};
export type ReferralRewardUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.ReferralRewardUpdateManyMutationInput, Prisma.ReferralRewardUncheckedUpdateManyInput>;
    where?: Prisma.ReferralRewardWhereInput;
    limit?: number;
};
export type ReferralRewardUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.ReferralRewardSelect<ExtArgs> | null;
    omit?: Prisma.ReferralRewardOmit<ExtArgs> | null;
    include?: Prisma.ReferralRewardInclude<ExtArgs> | null;
    where: Prisma.ReferralRewardWhereUniqueInput;
    create: Prisma.XOR<Prisma.ReferralRewardCreateInput, Prisma.ReferralRewardUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.ReferralRewardUpdateInput, Prisma.ReferralRewardUncheckedUpdateInput>;
};
export type ReferralRewardDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.ReferralRewardSelect<ExtArgs> | null;
    omit?: Prisma.ReferralRewardOmit<ExtArgs> | null;
    include?: Prisma.ReferralRewardInclude<ExtArgs> | null;
    where: Prisma.ReferralRewardWhereUniqueInput;
};
export type ReferralRewardDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.ReferralRewardWhereInput;
    limit?: number;
};
export type ReferralRewardDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.ReferralRewardSelect<ExtArgs> | null;
    omit?: Prisma.ReferralRewardOmit<ExtArgs> | null;
    include?: Prisma.ReferralRewardInclude<ExtArgs> | null;
};
