import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type RoleChangeRequestModel = runtime.Types.Result.DefaultSelection<Prisma.$RoleChangeRequestPayload>;
export type AggregateRoleChangeRequest = {
    _count: RoleChangeRequestCountAggregateOutputType | null;
    _avg: RoleChangeRequestAvgAggregateOutputType | null;
    _sum: RoleChangeRequestSumAggregateOutputType | null;
    _min: RoleChangeRequestMinAggregateOutputType | null;
    _max: RoleChangeRequestMaxAggregateOutputType | null;
};
export type RoleChangeRequestAvgAggregateOutputType = {
    id: number | null;
    accountId: number | null;
    decidedById: number | null;
};
export type RoleChangeRequestSumAggregateOutputType = {
    id: bigint | null;
    accountId: bigint | null;
    decidedById: bigint | null;
};
export type RoleChangeRequestMinAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    accountId: bigint | null;
    fromRole: string | null;
    toRole: string | null;
    reason: string | null;
    workType: string | null;
    status: string | null;
    decisionNote: string | null;
    decidedById: bigint | null;
    decidedAt: Date | null;
    createdAt: Date | null;
    updatedAt: Date | null;
};
export type RoleChangeRequestMaxAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    accountId: bigint | null;
    fromRole: string | null;
    toRole: string | null;
    reason: string | null;
    workType: string | null;
    status: string | null;
    decisionNote: string | null;
    decidedById: bigint | null;
    decidedAt: Date | null;
    createdAt: Date | null;
    updatedAt: Date | null;
};
export type RoleChangeRequestCountAggregateOutputType = {
    id: number;
    publicId: number;
    accountId: number;
    fromRole: number;
    toRole: number;
    reason: number;
    workType: number;
    status: number;
    decisionNote: number;
    decidedById: number;
    decidedAt: number;
    createdAt: number;
    updatedAt: number;
    _all: number;
};
export type RoleChangeRequestAvgAggregateInputType = {
    id?: true;
    accountId?: true;
    decidedById?: true;
};
export type RoleChangeRequestSumAggregateInputType = {
    id?: true;
    accountId?: true;
    decidedById?: true;
};
export type RoleChangeRequestMinAggregateInputType = {
    id?: true;
    publicId?: true;
    accountId?: true;
    fromRole?: true;
    toRole?: true;
    reason?: true;
    workType?: true;
    status?: true;
    decisionNote?: true;
    decidedById?: true;
    decidedAt?: true;
    createdAt?: true;
    updatedAt?: true;
};
export type RoleChangeRequestMaxAggregateInputType = {
    id?: true;
    publicId?: true;
    accountId?: true;
    fromRole?: true;
    toRole?: true;
    reason?: true;
    workType?: true;
    status?: true;
    decisionNote?: true;
    decidedById?: true;
    decidedAt?: true;
    createdAt?: true;
    updatedAt?: true;
};
export type RoleChangeRequestCountAggregateInputType = {
    id?: true;
    publicId?: true;
    accountId?: true;
    fromRole?: true;
    toRole?: true;
    reason?: true;
    workType?: true;
    status?: true;
    decisionNote?: true;
    decidedById?: true;
    decidedAt?: true;
    createdAt?: true;
    updatedAt?: true;
    _all?: true;
};
export type RoleChangeRequestAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.RoleChangeRequestWhereInput;
    orderBy?: Prisma.RoleChangeRequestOrderByWithRelationInput | Prisma.RoleChangeRequestOrderByWithRelationInput[];
    cursor?: Prisma.RoleChangeRequestWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | RoleChangeRequestCountAggregateInputType;
    _avg?: RoleChangeRequestAvgAggregateInputType;
    _sum?: RoleChangeRequestSumAggregateInputType;
    _min?: RoleChangeRequestMinAggregateInputType;
    _max?: RoleChangeRequestMaxAggregateInputType;
};
export type GetRoleChangeRequestAggregateType<T extends RoleChangeRequestAggregateArgs> = {
    [P in keyof T & keyof AggregateRoleChangeRequest]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregateRoleChangeRequest[P]> : Prisma.GetScalarType<T[P], AggregateRoleChangeRequest[P]>;
};
export type RoleChangeRequestGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.RoleChangeRequestWhereInput;
    orderBy?: Prisma.RoleChangeRequestOrderByWithAggregationInput | Prisma.RoleChangeRequestOrderByWithAggregationInput[];
    by: Prisma.RoleChangeRequestScalarFieldEnum[] | Prisma.RoleChangeRequestScalarFieldEnum;
    having?: Prisma.RoleChangeRequestScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: RoleChangeRequestCountAggregateInputType | true;
    _avg?: RoleChangeRequestAvgAggregateInputType;
    _sum?: RoleChangeRequestSumAggregateInputType;
    _min?: RoleChangeRequestMinAggregateInputType;
    _max?: RoleChangeRequestMaxAggregateInputType;
};
export type RoleChangeRequestGroupByOutputType = {
    id: bigint;
    publicId: string;
    accountId: bigint;
    fromRole: string;
    toRole: string;
    reason: string;
    workType: string | null;
    status: string;
    decisionNote: string | null;
    decidedById: bigint | null;
    decidedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    _count: RoleChangeRequestCountAggregateOutputType | null;
    _avg: RoleChangeRequestAvgAggregateOutputType | null;
    _sum: RoleChangeRequestSumAggregateOutputType | null;
    _min: RoleChangeRequestMinAggregateOutputType | null;
    _max: RoleChangeRequestMaxAggregateOutputType | null;
};
export type GetRoleChangeRequestGroupByPayload<T extends RoleChangeRequestGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<RoleChangeRequestGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof RoleChangeRequestGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], RoleChangeRequestGroupByOutputType[P]> : Prisma.GetScalarType<T[P], RoleChangeRequestGroupByOutputType[P]>;
}>>;
export type RoleChangeRequestWhereInput = {
    AND?: Prisma.RoleChangeRequestWhereInput | Prisma.RoleChangeRequestWhereInput[];
    OR?: Prisma.RoleChangeRequestWhereInput[];
    NOT?: Prisma.RoleChangeRequestWhereInput | Prisma.RoleChangeRequestWhereInput[];
    id?: Prisma.BigIntFilter<"RoleChangeRequest"> | bigint | number;
    publicId?: Prisma.StringFilter<"RoleChangeRequest"> | string;
    accountId?: Prisma.BigIntFilter<"RoleChangeRequest"> | bigint | number;
    fromRole?: Prisma.StringFilter<"RoleChangeRequest"> | string;
    toRole?: Prisma.StringFilter<"RoleChangeRequest"> | string;
    reason?: Prisma.StringFilter<"RoleChangeRequest"> | string;
    workType?: Prisma.StringNullableFilter<"RoleChangeRequest"> | string | null;
    status?: Prisma.StringFilter<"RoleChangeRequest"> | string;
    decisionNote?: Prisma.StringNullableFilter<"RoleChangeRequest"> | string | null;
    decidedById?: Prisma.BigIntNullableFilter<"RoleChangeRequest"> | bigint | number | null;
    decidedAt?: Prisma.DateTimeNullableFilter<"RoleChangeRequest"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"RoleChangeRequest"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"RoleChangeRequest"> | Date | string;
    account?: Prisma.XOR<Prisma.AccountScalarRelationFilter, Prisma.AccountWhereInput>;
    decidedBy?: Prisma.XOR<Prisma.AccountNullableScalarRelationFilter, Prisma.AccountWhereInput> | null;
};
export type RoleChangeRequestOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    accountId?: Prisma.SortOrder;
    fromRole?: Prisma.SortOrder;
    toRole?: Prisma.SortOrder;
    reason?: Prisma.SortOrder;
    workType?: Prisma.SortOrderInput | Prisma.SortOrder;
    status?: Prisma.SortOrder;
    decisionNote?: Prisma.SortOrderInput | Prisma.SortOrder;
    decidedById?: Prisma.SortOrderInput | Prisma.SortOrder;
    decidedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
    account?: Prisma.AccountOrderByWithRelationInput;
    decidedBy?: Prisma.AccountOrderByWithRelationInput;
    _relevance?: Prisma.RoleChangeRequestOrderByRelevanceInput;
};
export type RoleChangeRequestWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number;
    publicId?: string;
    AND?: Prisma.RoleChangeRequestWhereInput | Prisma.RoleChangeRequestWhereInput[];
    OR?: Prisma.RoleChangeRequestWhereInput[];
    NOT?: Prisma.RoleChangeRequestWhereInput | Prisma.RoleChangeRequestWhereInput[];
    accountId?: Prisma.BigIntFilter<"RoleChangeRequest"> | bigint | number;
    fromRole?: Prisma.StringFilter<"RoleChangeRequest"> | string;
    toRole?: Prisma.StringFilter<"RoleChangeRequest"> | string;
    reason?: Prisma.StringFilter<"RoleChangeRequest"> | string;
    workType?: Prisma.StringNullableFilter<"RoleChangeRequest"> | string | null;
    status?: Prisma.StringFilter<"RoleChangeRequest"> | string;
    decisionNote?: Prisma.StringNullableFilter<"RoleChangeRequest"> | string | null;
    decidedById?: Prisma.BigIntNullableFilter<"RoleChangeRequest"> | bigint | number | null;
    decidedAt?: Prisma.DateTimeNullableFilter<"RoleChangeRequest"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"RoleChangeRequest"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"RoleChangeRequest"> | Date | string;
    account?: Prisma.XOR<Prisma.AccountScalarRelationFilter, Prisma.AccountWhereInput>;
    decidedBy?: Prisma.XOR<Prisma.AccountNullableScalarRelationFilter, Prisma.AccountWhereInput> | null;
}, "id" | "publicId">;
export type RoleChangeRequestOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    accountId?: Prisma.SortOrder;
    fromRole?: Prisma.SortOrder;
    toRole?: Prisma.SortOrder;
    reason?: Prisma.SortOrder;
    workType?: Prisma.SortOrderInput | Prisma.SortOrder;
    status?: Prisma.SortOrder;
    decisionNote?: Prisma.SortOrderInput | Prisma.SortOrder;
    decidedById?: Prisma.SortOrderInput | Prisma.SortOrder;
    decidedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
    _count?: Prisma.RoleChangeRequestCountOrderByAggregateInput;
    _avg?: Prisma.RoleChangeRequestAvgOrderByAggregateInput;
    _max?: Prisma.RoleChangeRequestMaxOrderByAggregateInput;
    _min?: Prisma.RoleChangeRequestMinOrderByAggregateInput;
    _sum?: Prisma.RoleChangeRequestSumOrderByAggregateInput;
};
export type RoleChangeRequestScalarWhereWithAggregatesInput = {
    AND?: Prisma.RoleChangeRequestScalarWhereWithAggregatesInput | Prisma.RoleChangeRequestScalarWhereWithAggregatesInput[];
    OR?: Prisma.RoleChangeRequestScalarWhereWithAggregatesInput[];
    NOT?: Prisma.RoleChangeRequestScalarWhereWithAggregatesInput | Prisma.RoleChangeRequestScalarWhereWithAggregatesInput[];
    id?: Prisma.BigIntWithAggregatesFilter<"RoleChangeRequest"> | bigint | number;
    publicId?: Prisma.StringWithAggregatesFilter<"RoleChangeRequest"> | string;
    accountId?: Prisma.BigIntWithAggregatesFilter<"RoleChangeRequest"> | bigint | number;
    fromRole?: Prisma.StringWithAggregatesFilter<"RoleChangeRequest"> | string;
    toRole?: Prisma.StringWithAggregatesFilter<"RoleChangeRequest"> | string;
    reason?: Prisma.StringWithAggregatesFilter<"RoleChangeRequest"> | string;
    workType?: Prisma.StringNullableWithAggregatesFilter<"RoleChangeRequest"> | string | null;
    status?: Prisma.StringWithAggregatesFilter<"RoleChangeRequest"> | string;
    decisionNote?: Prisma.StringNullableWithAggregatesFilter<"RoleChangeRequest"> | string | null;
    decidedById?: Prisma.BigIntNullableWithAggregatesFilter<"RoleChangeRequest"> | bigint | number | null;
    decidedAt?: Prisma.DateTimeNullableWithAggregatesFilter<"RoleChangeRequest"> | Date | string | null;
    createdAt?: Prisma.DateTimeWithAggregatesFilter<"RoleChangeRequest"> | Date | string;
    updatedAt?: Prisma.DateTimeWithAggregatesFilter<"RoleChangeRequest"> | Date | string;
};
export type RoleChangeRequestCreateInput = {
    id?: bigint | number;
    publicId?: string;
    fromRole: string;
    toRole: string;
    reason: string;
    workType?: string | null;
    status?: string;
    decisionNote?: string | null;
    decidedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    account: Prisma.AccountCreateNestedOneWithoutRoleChangeRequestsInput;
    decidedBy?: Prisma.AccountCreateNestedOneWithoutRoleChangeDecisionsInput;
};
export type RoleChangeRequestUncheckedCreateInput = {
    id?: bigint | number;
    publicId?: string;
    accountId: bigint | number;
    fromRole: string;
    toRole: string;
    reason: string;
    workType?: string | null;
    status?: string;
    decisionNote?: string | null;
    decidedById?: bigint | number | null;
    decidedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type RoleChangeRequestUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    fromRole?: Prisma.StringFieldUpdateOperationsInput | string;
    toRole?: Prisma.StringFieldUpdateOperationsInput | string;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    workType?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    decisionNote?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    account?: Prisma.AccountUpdateOneRequiredWithoutRoleChangeRequestsNestedInput;
    decidedBy?: Prisma.AccountUpdateOneWithoutRoleChangeDecisionsNestedInput;
};
export type RoleChangeRequestUncheckedUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    accountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    fromRole?: Prisma.StringFieldUpdateOperationsInput | string;
    toRole?: Prisma.StringFieldUpdateOperationsInput | string;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    workType?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    decisionNote?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    decidedById?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type RoleChangeRequestCreateManyInput = {
    id?: bigint | number;
    publicId?: string;
    accountId: bigint | number;
    fromRole: string;
    toRole: string;
    reason: string;
    workType?: string | null;
    status?: string;
    decisionNote?: string | null;
    decidedById?: bigint | number | null;
    decidedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type RoleChangeRequestUpdateManyMutationInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    fromRole?: Prisma.StringFieldUpdateOperationsInput | string;
    toRole?: Prisma.StringFieldUpdateOperationsInput | string;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    workType?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    decisionNote?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type RoleChangeRequestUncheckedUpdateManyInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    accountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    fromRole?: Prisma.StringFieldUpdateOperationsInput | string;
    toRole?: Prisma.StringFieldUpdateOperationsInput | string;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    workType?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    decisionNote?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    decidedById?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type RoleChangeRequestListRelationFilter = {
    every?: Prisma.RoleChangeRequestWhereInput;
    some?: Prisma.RoleChangeRequestWhereInput;
    none?: Prisma.RoleChangeRequestWhereInput;
};
export type RoleChangeRequestOrderByRelationAggregateInput = {
    _count?: Prisma.SortOrder;
};
export type RoleChangeRequestOrderByRelevanceInput = {
    fields: Prisma.RoleChangeRequestOrderByRelevanceFieldEnum | Prisma.RoleChangeRequestOrderByRelevanceFieldEnum[];
    sort: Prisma.SortOrder;
    search: string;
};
export type RoleChangeRequestCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    accountId?: Prisma.SortOrder;
    fromRole?: Prisma.SortOrder;
    toRole?: Prisma.SortOrder;
    reason?: Prisma.SortOrder;
    workType?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    decisionNote?: Prisma.SortOrder;
    decidedById?: Prisma.SortOrder;
    decidedAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type RoleChangeRequestAvgOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    accountId?: Prisma.SortOrder;
    decidedById?: Prisma.SortOrder;
};
export type RoleChangeRequestMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    accountId?: Prisma.SortOrder;
    fromRole?: Prisma.SortOrder;
    toRole?: Prisma.SortOrder;
    reason?: Prisma.SortOrder;
    workType?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    decisionNote?: Prisma.SortOrder;
    decidedById?: Prisma.SortOrder;
    decidedAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type RoleChangeRequestMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    accountId?: Prisma.SortOrder;
    fromRole?: Prisma.SortOrder;
    toRole?: Prisma.SortOrder;
    reason?: Prisma.SortOrder;
    workType?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    decisionNote?: Prisma.SortOrder;
    decidedById?: Prisma.SortOrder;
    decidedAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type RoleChangeRequestSumOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    accountId?: Prisma.SortOrder;
    decidedById?: Prisma.SortOrder;
};
export type RoleChangeRequestCreateNestedManyWithoutAccountInput = {
    create?: Prisma.XOR<Prisma.RoleChangeRequestCreateWithoutAccountInput, Prisma.RoleChangeRequestUncheckedCreateWithoutAccountInput> | Prisma.RoleChangeRequestCreateWithoutAccountInput[] | Prisma.RoleChangeRequestUncheckedCreateWithoutAccountInput[];
    connectOrCreate?: Prisma.RoleChangeRequestCreateOrConnectWithoutAccountInput | Prisma.RoleChangeRequestCreateOrConnectWithoutAccountInput[];
    createMany?: Prisma.RoleChangeRequestCreateManyAccountInputEnvelope;
    connect?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
};
export type RoleChangeRequestCreateNestedManyWithoutDecidedByInput = {
    create?: Prisma.XOR<Prisma.RoleChangeRequestCreateWithoutDecidedByInput, Prisma.RoleChangeRequestUncheckedCreateWithoutDecidedByInput> | Prisma.RoleChangeRequestCreateWithoutDecidedByInput[] | Prisma.RoleChangeRequestUncheckedCreateWithoutDecidedByInput[];
    connectOrCreate?: Prisma.RoleChangeRequestCreateOrConnectWithoutDecidedByInput | Prisma.RoleChangeRequestCreateOrConnectWithoutDecidedByInput[];
    createMany?: Prisma.RoleChangeRequestCreateManyDecidedByInputEnvelope;
    connect?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
};
export type RoleChangeRequestUncheckedCreateNestedManyWithoutAccountInput = {
    create?: Prisma.XOR<Prisma.RoleChangeRequestCreateWithoutAccountInput, Prisma.RoleChangeRequestUncheckedCreateWithoutAccountInput> | Prisma.RoleChangeRequestCreateWithoutAccountInput[] | Prisma.RoleChangeRequestUncheckedCreateWithoutAccountInput[];
    connectOrCreate?: Prisma.RoleChangeRequestCreateOrConnectWithoutAccountInput | Prisma.RoleChangeRequestCreateOrConnectWithoutAccountInput[];
    createMany?: Prisma.RoleChangeRequestCreateManyAccountInputEnvelope;
    connect?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
};
export type RoleChangeRequestUncheckedCreateNestedManyWithoutDecidedByInput = {
    create?: Prisma.XOR<Prisma.RoleChangeRequestCreateWithoutDecidedByInput, Prisma.RoleChangeRequestUncheckedCreateWithoutDecidedByInput> | Prisma.RoleChangeRequestCreateWithoutDecidedByInput[] | Prisma.RoleChangeRequestUncheckedCreateWithoutDecidedByInput[];
    connectOrCreate?: Prisma.RoleChangeRequestCreateOrConnectWithoutDecidedByInput | Prisma.RoleChangeRequestCreateOrConnectWithoutDecidedByInput[];
    createMany?: Prisma.RoleChangeRequestCreateManyDecidedByInputEnvelope;
    connect?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
};
export type RoleChangeRequestUpdateManyWithoutAccountNestedInput = {
    create?: Prisma.XOR<Prisma.RoleChangeRequestCreateWithoutAccountInput, Prisma.RoleChangeRequestUncheckedCreateWithoutAccountInput> | Prisma.RoleChangeRequestCreateWithoutAccountInput[] | Prisma.RoleChangeRequestUncheckedCreateWithoutAccountInput[];
    connectOrCreate?: Prisma.RoleChangeRequestCreateOrConnectWithoutAccountInput | Prisma.RoleChangeRequestCreateOrConnectWithoutAccountInput[];
    upsert?: Prisma.RoleChangeRequestUpsertWithWhereUniqueWithoutAccountInput | Prisma.RoleChangeRequestUpsertWithWhereUniqueWithoutAccountInput[];
    createMany?: Prisma.RoleChangeRequestCreateManyAccountInputEnvelope;
    set?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
    disconnect?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
    delete?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
    connect?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
    update?: Prisma.RoleChangeRequestUpdateWithWhereUniqueWithoutAccountInput | Prisma.RoleChangeRequestUpdateWithWhereUniqueWithoutAccountInput[];
    updateMany?: Prisma.RoleChangeRequestUpdateManyWithWhereWithoutAccountInput | Prisma.RoleChangeRequestUpdateManyWithWhereWithoutAccountInput[];
    deleteMany?: Prisma.RoleChangeRequestScalarWhereInput | Prisma.RoleChangeRequestScalarWhereInput[];
};
export type RoleChangeRequestUpdateManyWithoutDecidedByNestedInput = {
    create?: Prisma.XOR<Prisma.RoleChangeRequestCreateWithoutDecidedByInput, Prisma.RoleChangeRequestUncheckedCreateWithoutDecidedByInput> | Prisma.RoleChangeRequestCreateWithoutDecidedByInput[] | Prisma.RoleChangeRequestUncheckedCreateWithoutDecidedByInput[];
    connectOrCreate?: Prisma.RoleChangeRequestCreateOrConnectWithoutDecidedByInput | Prisma.RoleChangeRequestCreateOrConnectWithoutDecidedByInput[];
    upsert?: Prisma.RoleChangeRequestUpsertWithWhereUniqueWithoutDecidedByInput | Prisma.RoleChangeRequestUpsertWithWhereUniqueWithoutDecidedByInput[];
    createMany?: Prisma.RoleChangeRequestCreateManyDecidedByInputEnvelope;
    set?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
    disconnect?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
    delete?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
    connect?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
    update?: Prisma.RoleChangeRequestUpdateWithWhereUniqueWithoutDecidedByInput | Prisma.RoleChangeRequestUpdateWithWhereUniqueWithoutDecidedByInput[];
    updateMany?: Prisma.RoleChangeRequestUpdateManyWithWhereWithoutDecidedByInput | Prisma.RoleChangeRequestUpdateManyWithWhereWithoutDecidedByInput[];
    deleteMany?: Prisma.RoleChangeRequestScalarWhereInput | Prisma.RoleChangeRequestScalarWhereInput[];
};
export type RoleChangeRequestUncheckedUpdateManyWithoutAccountNestedInput = {
    create?: Prisma.XOR<Prisma.RoleChangeRequestCreateWithoutAccountInput, Prisma.RoleChangeRequestUncheckedCreateWithoutAccountInput> | Prisma.RoleChangeRequestCreateWithoutAccountInput[] | Prisma.RoleChangeRequestUncheckedCreateWithoutAccountInput[];
    connectOrCreate?: Prisma.RoleChangeRequestCreateOrConnectWithoutAccountInput | Prisma.RoleChangeRequestCreateOrConnectWithoutAccountInput[];
    upsert?: Prisma.RoleChangeRequestUpsertWithWhereUniqueWithoutAccountInput | Prisma.RoleChangeRequestUpsertWithWhereUniqueWithoutAccountInput[];
    createMany?: Prisma.RoleChangeRequestCreateManyAccountInputEnvelope;
    set?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
    disconnect?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
    delete?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
    connect?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
    update?: Prisma.RoleChangeRequestUpdateWithWhereUniqueWithoutAccountInput | Prisma.RoleChangeRequestUpdateWithWhereUniqueWithoutAccountInput[];
    updateMany?: Prisma.RoleChangeRequestUpdateManyWithWhereWithoutAccountInput | Prisma.RoleChangeRequestUpdateManyWithWhereWithoutAccountInput[];
    deleteMany?: Prisma.RoleChangeRequestScalarWhereInput | Prisma.RoleChangeRequestScalarWhereInput[];
};
export type RoleChangeRequestUncheckedUpdateManyWithoutDecidedByNestedInput = {
    create?: Prisma.XOR<Prisma.RoleChangeRequestCreateWithoutDecidedByInput, Prisma.RoleChangeRequestUncheckedCreateWithoutDecidedByInput> | Prisma.RoleChangeRequestCreateWithoutDecidedByInput[] | Prisma.RoleChangeRequestUncheckedCreateWithoutDecidedByInput[];
    connectOrCreate?: Prisma.RoleChangeRequestCreateOrConnectWithoutDecidedByInput | Prisma.RoleChangeRequestCreateOrConnectWithoutDecidedByInput[];
    upsert?: Prisma.RoleChangeRequestUpsertWithWhereUniqueWithoutDecidedByInput | Prisma.RoleChangeRequestUpsertWithWhereUniqueWithoutDecidedByInput[];
    createMany?: Prisma.RoleChangeRequestCreateManyDecidedByInputEnvelope;
    set?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
    disconnect?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
    delete?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
    connect?: Prisma.RoleChangeRequestWhereUniqueInput | Prisma.RoleChangeRequestWhereUniqueInput[];
    update?: Prisma.RoleChangeRequestUpdateWithWhereUniqueWithoutDecidedByInput | Prisma.RoleChangeRequestUpdateWithWhereUniqueWithoutDecidedByInput[];
    updateMany?: Prisma.RoleChangeRequestUpdateManyWithWhereWithoutDecidedByInput | Prisma.RoleChangeRequestUpdateManyWithWhereWithoutDecidedByInput[];
    deleteMany?: Prisma.RoleChangeRequestScalarWhereInput | Prisma.RoleChangeRequestScalarWhereInput[];
};
export type RoleChangeRequestCreateWithoutAccountInput = {
    id?: bigint | number;
    publicId?: string;
    fromRole: string;
    toRole: string;
    reason: string;
    workType?: string | null;
    status?: string;
    decisionNote?: string | null;
    decidedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    decidedBy?: Prisma.AccountCreateNestedOneWithoutRoleChangeDecisionsInput;
};
export type RoleChangeRequestUncheckedCreateWithoutAccountInput = {
    id?: bigint | number;
    publicId?: string;
    fromRole: string;
    toRole: string;
    reason: string;
    workType?: string | null;
    status?: string;
    decisionNote?: string | null;
    decidedById?: bigint | number | null;
    decidedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type RoleChangeRequestCreateOrConnectWithoutAccountInput = {
    where: Prisma.RoleChangeRequestWhereUniqueInput;
    create: Prisma.XOR<Prisma.RoleChangeRequestCreateWithoutAccountInput, Prisma.RoleChangeRequestUncheckedCreateWithoutAccountInput>;
};
export type RoleChangeRequestCreateManyAccountInputEnvelope = {
    data: Prisma.RoleChangeRequestCreateManyAccountInput | Prisma.RoleChangeRequestCreateManyAccountInput[];
    skipDuplicates?: boolean;
};
export type RoleChangeRequestCreateWithoutDecidedByInput = {
    id?: bigint | number;
    publicId?: string;
    fromRole: string;
    toRole: string;
    reason: string;
    workType?: string | null;
    status?: string;
    decisionNote?: string | null;
    decidedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    account: Prisma.AccountCreateNestedOneWithoutRoleChangeRequestsInput;
};
export type RoleChangeRequestUncheckedCreateWithoutDecidedByInput = {
    id?: bigint | number;
    publicId?: string;
    accountId: bigint | number;
    fromRole: string;
    toRole: string;
    reason: string;
    workType?: string | null;
    status?: string;
    decisionNote?: string | null;
    decidedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type RoleChangeRequestCreateOrConnectWithoutDecidedByInput = {
    where: Prisma.RoleChangeRequestWhereUniqueInput;
    create: Prisma.XOR<Prisma.RoleChangeRequestCreateWithoutDecidedByInput, Prisma.RoleChangeRequestUncheckedCreateWithoutDecidedByInput>;
};
export type RoleChangeRequestCreateManyDecidedByInputEnvelope = {
    data: Prisma.RoleChangeRequestCreateManyDecidedByInput | Prisma.RoleChangeRequestCreateManyDecidedByInput[];
    skipDuplicates?: boolean;
};
export type RoleChangeRequestUpsertWithWhereUniqueWithoutAccountInput = {
    where: Prisma.RoleChangeRequestWhereUniqueInput;
    update: Prisma.XOR<Prisma.RoleChangeRequestUpdateWithoutAccountInput, Prisma.RoleChangeRequestUncheckedUpdateWithoutAccountInput>;
    create: Prisma.XOR<Prisma.RoleChangeRequestCreateWithoutAccountInput, Prisma.RoleChangeRequestUncheckedCreateWithoutAccountInput>;
};
export type RoleChangeRequestUpdateWithWhereUniqueWithoutAccountInput = {
    where: Prisma.RoleChangeRequestWhereUniqueInput;
    data: Prisma.XOR<Prisma.RoleChangeRequestUpdateWithoutAccountInput, Prisma.RoleChangeRequestUncheckedUpdateWithoutAccountInput>;
};
export type RoleChangeRequestUpdateManyWithWhereWithoutAccountInput = {
    where: Prisma.RoleChangeRequestScalarWhereInput;
    data: Prisma.XOR<Prisma.RoleChangeRequestUpdateManyMutationInput, Prisma.RoleChangeRequestUncheckedUpdateManyWithoutAccountInput>;
};
export type RoleChangeRequestScalarWhereInput = {
    AND?: Prisma.RoleChangeRequestScalarWhereInput | Prisma.RoleChangeRequestScalarWhereInput[];
    OR?: Prisma.RoleChangeRequestScalarWhereInput[];
    NOT?: Prisma.RoleChangeRequestScalarWhereInput | Prisma.RoleChangeRequestScalarWhereInput[];
    id?: Prisma.BigIntFilter<"RoleChangeRequest"> | bigint | number;
    publicId?: Prisma.StringFilter<"RoleChangeRequest"> | string;
    accountId?: Prisma.BigIntFilter<"RoleChangeRequest"> | bigint | number;
    fromRole?: Prisma.StringFilter<"RoleChangeRequest"> | string;
    toRole?: Prisma.StringFilter<"RoleChangeRequest"> | string;
    reason?: Prisma.StringFilter<"RoleChangeRequest"> | string;
    workType?: Prisma.StringNullableFilter<"RoleChangeRequest"> | string | null;
    status?: Prisma.StringFilter<"RoleChangeRequest"> | string;
    decisionNote?: Prisma.StringNullableFilter<"RoleChangeRequest"> | string | null;
    decidedById?: Prisma.BigIntNullableFilter<"RoleChangeRequest"> | bigint | number | null;
    decidedAt?: Prisma.DateTimeNullableFilter<"RoleChangeRequest"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"RoleChangeRequest"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"RoleChangeRequest"> | Date | string;
};
export type RoleChangeRequestUpsertWithWhereUniqueWithoutDecidedByInput = {
    where: Prisma.RoleChangeRequestWhereUniqueInput;
    update: Prisma.XOR<Prisma.RoleChangeRequestUpdateWithoutDecidedByInput, Prisma.RoleChangeRequestUncheckedUpdateWithoutDecidedByInput>;
    create: Prisma.XOR<Prisma.RoleChangeRequestCreateWithoutDecidedByInput, Prisma.RoleChangeRequestUncheckedCreateWithoutDecidedByInput>;
};
export type RoleChangeRequestUpdateWithWhereUniqueWithoutDecidedByInput = {
    where: Prisma.RoleChangeRequestWhereUniqueInput;
    data: Prisma.XOR<Prisma.RoleChangeRequestUpdateWithoutDecidedByInput, Prisma.RoleChangeRequestUncheckedUpdateWithoutDecidedByInput>;
};
export type RoleChangeRequestUpdateManyWithWhereWithoutDecidedByInput = {
    where: Prisma.RoleChangeRequestScalarWhereInput;
    data: Prisma.XOR<Prisma.RoleChangeRequestUpdateManyMutationInput, Prisma.RoleChangeRequestUncheckedUpdateManyWithoutDecidedByInput>;
};
export type RoleChangeRequestCreateManyAccountInput = {
    id?: bigint | number;
    publicId?: string;
    fromRole: string;
    toRole: string;
    reason: string;
    workType?: string | null;
    status?: string;
    decisionNote?: string | null;
    decidedById?: bigint | number | null;
    decidedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type RoleChangeRequestCreateManyDecidedByInput = {
    id?: bigint | number;
    publicId?: string;
    accountId: bigint | number;
    fromRole: string;
    toRole: string;
    reason: string;
    workType?: string | null;
    status?: string;
    decisionNote?: string | null;
    decidedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type RoleChangeRequestUpdateWithoutAccountInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    fromRole?: Prisma.StringFieldUpdateOperationsInput | string;
    toRole?: Prisma.StringFieldUpdateOperationsInput | string;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    workType?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    decisionNote?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    decidedBy?: Prisma.AccountUpdateOneWithoutRoleChangeDecisionsNestedInput;
};
export type RoleChangeRequestUncheckedUpdateWithoutAccountInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    fromRole?: Prisma.StringFieldUpdateOperationsInput | string;
    toRole?: Prisma.StringFieldUpdateOperationsInput | string;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    workType?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    decisionNote?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    decidedById?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type RoleChangeRequestUncheckedUpdateManyWithoutAccountInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    fromRole?: Prisma.StringFieldUpdateOperationsInput | string;
    toRole?: Prisma.StringFieldUpdateOperationsInput | string;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    workType?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    decisionNote?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    decidedById?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type RoleChangeRequestUpdateWithoutDecidedByInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    fromRole?: Prisma.StringFieldUpdateOperationsInput | string;
    toRole?: Prisma.StringFieldUpdateOperationsInput | string;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    workType?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    decisionNote?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    account?: Prisma.AccountUpdateOneRequiredWithoutRoleChangeRequestsNestedInput;
};
export type RoleChangeRequestUncheckedUpdateWithoutDecidedByInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    accountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    fromRole?: Prisma.StringFieldUpdateOperationsInput | string;
    toRole?: Prisma.StringFieldUpdateOperationsInput | string;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    workType?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    decisionNote?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type RoleChangeRequestUncheckedUpdateManyWithoutDecidedByInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    accountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    fromRole?: Prisma.StringFieldUpdateOperationsInput | string;
    toRole?: Prisma.StringFieldUpdateOperationsInput | string;
    reason?: Prisma.StringFieldUpdateOperationsInput | string;
    workType?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    decisionNote?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type RoleChangeRequestSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    publicId?: boolean;
    accountId?: boolean;
    fromRole?: boolean;
    toRole?: boolean;
    reason?: boolean;
    workType?: boolean;
    status?: boolean;
    decisionNote?: boolean;
    decidedById?: boolean;
    decidedAt?: boolean;
    createdAt?: boolean;
    updatedAt?: boolean;
    account?: boolean | Prisma.AccountDefaultArgs<ExtArgs>;
    decidedBy?: boolean | Prisma.RoleChangeRequest$decidedByArgs<ExtArgs>;
}, ExtArgs["result"]["roleChangeRequest"]>;
export type RoleChangeRequestSelectScalar = {
    id?: boolean;
    publicId?: boolean;
    accountId?: boolean;
    fromRole?: boolean;
    toRole?: boolean;
    reason?: boolean;
    workType?: boolean;
    status?: boolean;
    decisionNote?: boolean;
    decidedById?: boolean;
    decidedAt?: boolean;
    createdAt?: boolean;
    updatedAt?: boolean;
};
export type RoleChangeRequestOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "publicId" | "accountId" | "fromRole" | "toRole" | "reason" | "workType" | "status" | "decisionNote" | "decidedById" | "decidedAt" | "createdAt" | "updatedAt", ExtArgs["result"]["roleChangeRequest"]>;
export type RoleChangeRequestInclude<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    account?: boolean | Prisma.AccountDefaultArgs<ExtArgs>;
    decidedBy?: boolean | Prisma.RoleChangeRequest$decidedByArgs<ExtArgs>;
};
export type $RoleChangeRequestPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "RoleChangeRequest";
    objects: {
        account: Prisma.$AccountPayload<ExtArgs>;
        decidedBy: Prisma.$AccountPayload<ExtArgs> | null;
    };
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: bigint;
        publicId: string;
        accountId: bigint;
        fromRole: string;
        toRole: string;
        reason: string;
        workType: string | null;
        status: string;
        decisionNote: string | null;
        decidedById: bigint | null;
        decidedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }, ExtArgs["result"]["roleChangeRequest"]>;
    composites: {};
};
export type RoleChangeRequestGetPayload<S extends boolean | null | undefined | RoleChangeRequestDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$RoleChangeRequestPayload, S>;
export type RoleChangeRequestCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<RoleChangeRequestFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: RoleChangeRequestCountAggregateInputType | true;
};
export interface RoleChangeRequestDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['RoleChangeRequest'];
        meta: {
            name: 'RoleChangeRequest';
        };
    };
    findUnique<T extends RoleChangeRequestFindUniqueArgs>(args: Prisma.SelectSubset<T, RoleChangeRequestFindUniqueArgs<ExtArgs>>): Prisma.Prisma__RoleChangeRequestClient<runtime.Types.Result.GetResult<Prisma.$RoleChangeRequestPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends RoleChangeRequestFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, RoleChangeRequestFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__RoleChangeRequestClient<runtime.Types.Result.GetResult<Prisma.$RoleChangeRequestPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends RoleChangeRequestFindFirstArgs>(args?: Prisma.SelectSubset<T, RoleChangeRequestFindFirstArgs<ExtArgs>>): Prisma.Prisma__RoleChangeRequestClient<runtime.Types.Result.GetResult<Prisma.$RoleChangeRequestPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends RoleChangeRequestFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, RoleChangeRequestFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__RoleChangeRequestClient<runtime.Types.Result.GetResult<Prisma.$RoleChangeRequestPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends RoleChangeRequestFindManyArgs>(args?: Prisma.SelectSubset<T, RoleChangeRequestFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$RoleChangeRequestPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends RoleChangeRequestCreateArgs>(args: Prisma.SelectSubset<T, RoleChangeRequestCreateArgs<ExtArgs>>): Prisma.Prisma__RoleChangeRequestClient<runtime.Types.Result.GetResult<Prisma.$RoleChangeRequestPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends RoleChangeRequestCreateManyArgs>(args?: Prisma.SelectSubset<T, RoleChangeRequestCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    delete<T extends RoleChangeRequestDeleteArgs>(args: Prisma.SelectSubset<T, RoleChangeRequestDeleteArgs<ExtArgs>>): Prisma.Prisma__RoleChangeRequestClient<runtime.Types.Result.GetResult<Prisma.$RoleChangeRequestPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends RoleChangeRequestUpdateArgs>(args: Prisma.SelectSubset<T, RoleChangeRequestUpdateArgs<ExtArgs>>): Prisma.Prisma__RoleChangeRequestClient<runtime.Types.Result.GetResult<Prisma.$RoleChangeRequestPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends RoleChangeRequestDeleteManyArgs>(args?: Prisma.SelectSubset<T, RoleChangeRequestDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends RoleChangeRequestUpdateManyArgs>(args: Prisma.SelectSubset<T, RoleChangeRequestUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    upsert<T extends RoleChangeRequestUpsertArgs>(args: Prisma.SelectSubset<T, RoleChangeRequestUpsertArgs<ExtArgs>>): Prisma.Prisma__RoleChangeRequestClient<runtime.Types.Result.GetResult<Prisma.$RoleChangeRequestPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends RoleChangeRequestCountArgs>(args?: Prisma.Subset<T, RoleChangeRequestCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], RoleChangeRequestCountAggregateOutputType> : number>;
    aggregate<T extends RoleChangeRequestAggregateArgs>(args: Prisma.Subset<T, RoleChangeRequestAggregateArgs>): Prisma.PrismaPromise<GetRoleChangeRequestAggregateType<T>>;
    groupBy<T extends RoleChangeRequestGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: RoleChangeRequestGroupByArgs['orderBy'];
    } : {
        orderBy?: RoleChangeRequestGroupByArgs['orderBy'];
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
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, RoleChangeRequestGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetRoleChangeRequestGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: RoleChangeRequestFieldRefs;
}
export interface Prisma__RoleChangeRequestClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    account<T extends Prisma.AccountDefaultArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.AccountDefaultArgs<ExtArgs>>): Prisma.Prisma__AccountClient<runtime.Types.Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>;
    decidedBy<T extends Prisma.RoleChangeRequest$decidedByArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.RoleChangeRequest$decidedByArgs<ExtArgs>>): Prisma.Prisma__AccountClient<runtime.Types.Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface RoleChangeRequestFieldRefs {
    readonly id: Prisma.FieldRef<"RoleChangeRequest", 'BigInt'>;
    readonly publicId: Prisma.FieldRef<"RoleChangeRequest", 'String'>;
    readonly accountId: Prisma.FieldRef<"RoleChangeRequest", 'BigInt'>;
    readonly fromRole: Prisma.FieldRef<"RoleChangeRequest", 'String'>;
    readonly toRole: Prisma.FieldRef<"RoleChangeRequest", 'String'>;
    readonly reason: Prisma.FieldRef<"RoleChangeRequest", 'String'>;
    readonly workType: Prisma.FieldRef<"RoleChangeRequest", 'String'>;
    readonly status: Prisma.FieldRef<"RoleChangeRequest", 'String'>;
    readonly decisionNote: Prisma.FieldRef<"RoleChangeRequest", 'String'>;
    readonly decidedById: Prisma.FieldRef<"RoleChangeRequest", 'BigInt'>;
    readonly decidedAt: Prisma.FieldRef<"RoleChangeRequest", 'DateTime'>;
    readonly createdAt: Prisma.FieldRef<"RoleChangeRequest", 'DateTime'>;
    readonly updatedAt: Prisma.FieldRef<"RoleChangeRequest", 'DateTime'>;
}
export type RoleChangeRequestFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.RoleChangeRequestSelect<ExtArgs> | null;
    omit?: Prisma.RoleChangeRequestOmit<ExtArgs> | null;
    include?: Prisma.RoleChangeRequestInclude<ExtArgs> | null;
    where: Prisma.RoleChangeRequestWhereUniqueInput;
};
export type RoleChangeRequestFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.RoleChangeRequestSelect<ExtArgs> | null;
    omit?: Prisma.RoleChangeRequestOmit<ExtArgs> | null;
    include?: Prisma.RoleChangeRequestInclude<ExtArgs> | null;
    where: Prisma.RoleChangeRequestWhereUniqueInput;
};
export type RoleChangeRequestFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.RoleChangeRequestSelect<ExtArgs> | null;
    omit?: Prisma.RoleChangeRequestOmit<ExtArgs> | null;
    include?: Prisma.RoleChangeRequestInclude<ExtArgs> | null;
    where?: Prisma.RoleChangeRequestWhereInput;
    orderBy?: Prisma.RoleChangeRequestOrderByWithRelationInput | Prisma.RoleChangeRequestOrderByWithRelationInput[];
    cursor?: Prisma.RoleChangeRequestWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.RoleChangeRequestScalarFieldEnum | Prisma.RoleChangeRequestScalarFieldEnum[];
};
export type RoleChangeRequestFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.RoleChangeRequestSelect<ExtArgs> | null;
    omit?: Prisma.RoleChangeRequestOmit<ExtArgs> | null;
    include?: Prisma.RoleChangeRequestInclude<ExtArgs> | null;
    where?: Prisma.RoleChangeRequestWhereInput;
    orderBy?: Prisma.RoleChangeRequestOrderByWithRelationInput | Prisma.RoleChangeRequestOrderByWithRelationInput[];
    cursor?: Prisma.RoleChangeRequestWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.RoleChangeRequestScalarFieldEnum | Prisma.RoleChangeRequestScalarFieldEnum[];
};
export type RoleChangeRequestFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.RoleChangeRequestSelect<ExtArgs> | null;
    omit?: Prisma.RoleChangeRequestOmit<ExtArgs> | null;
    include?: Prisma.RoleChangeRequestInclude<ExtArgs> | null;
    where?: Prisma.RoleChangeRequestWhereInput;
    orderBy?: Prisma.RoleChangeRequestOrderByWithRelationInput | Prisma.RoleChangeRequestOrderByWithRelationInput[];
    cursor?: Prisma.RoleChangeRequestWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.RoleChangeRequestScalarFieldEnum | Prisma.RoleChangeRequestScalarFieldEnum[];
};
export type RoleChangeRequestCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.RoleChangeRequestSelect<ExtArgs> | null;
    omit?: Prisma.RoleChangeRequestOmit<ExtArgs> | null;
    include?: Prisma.RoleChangeRequestInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.RoleChangeRequestCreateInput, Prisma.RoleChangeRequestUncheckedCreateInput>;
};
export type RoleChangeRequestCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.RoleChangeRequestCreateManyInput | Prisma.RoleChangeRequestCreateManyInput[];
    skipDuplicates?: boolean;
};
export type RoleChangeRequestUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.RoleChangeRequestSelect<ExtArgs> | null;
    omit?: Prisma.RoleChangeRequestOmit<ExtArgs> | null;
    include?: Prisma.RoleChangeRequestInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.RoleChangeRequestUpdateInput, Prisma.RoleChangeRequestUncheckedUpdateInput>;
    where: Prisma.RoleChangeRequestWhereUniqueInput;
};
export type RoleChangeRequestUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.RoleChangeRequestUpdateManyMutationInput, Prisma.RoleChangeRequestUncheckedUpdateManyInput>;
    where?: Prisma.RoleChangeRequestWhereInput;
    limit?: number;
};
export type RoleChangeRequestUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.RoleChangeRequestSelect<ExtArgs> | null;
    omit?: Prisma.RoleChangeRequestOmit<ExtArgs> | null;
    include?: Prisma.RoleChangeRequestInclude<ExtArgs> | null;
    where: Prisma.RoleChangeRequestWhereUniqueInput;
    create: Prisma.XOR<Prisma.RoleChangeRequestCreateInput, Prisma.RoleChangeRequestUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.RoleChangeRequestUpdateInput, Prisma.RoleChangeRequestUncheckedUpdateInput>;
};
export type RoleChangeRequestDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.RoleChangeRequestSelect<ExtArgs> | null;
    omit?: Prisma.RoleChangeRequestOmit<ExtArgs> | null;
    include?: Prisma.RoleChangeRequestInclude<ExtArgs> | null;
    where: Prisma.RoleChangeRequestWhereUniqueInput;
};
export type RoleChangeRequestDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.RoleChangeRequestWhereInput;
    limit?: number;
};
export type RoleChangeRequest$decidedByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.AccountSelect<ExtArgs> | null;
    omit?: Prisma.AccountOmit<ExtArgs> | null;
    include?: Prisma.AccountInclude<ExtArgs> | null;
    where?: Prisma.AccountWhereInput;
};
export type RoleChangeRequestDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.RoleChangeRequestSelect<ExtArgs> | null;
    omit?: Prisma.RoleChangeRequestOmit<ExtArgs> | null;
    include?: Prisma.RoleChangeRequestInclude<ExtArgs> | null;
};
