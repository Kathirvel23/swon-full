import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type EmployerVerificationModel = runtime.Types.Result.DefaultSelection<Prisma.$EmployerVerificationPayload>;
export type AggregateEmployerVerification = {
    _count: EmployerVerificationCountAggregateOutputType | null;
    _avg: EmployerVerificationAvgAggregateOutputType | null;
    _sum: EmployerVerificationSumAggregateOutputType | null;
    _min: EmployerVerificationMinAggregateOutputType | null;
    _max: EmployerVerificationMaxAggregateOutputType | null;
};
export type EmployerVerificationAvgAggregateOutputType = {
    id: number | null;
    employerProfileId: number | null;
    decidedByAccountId: number | null;
};
export type EmployerVerificationSumAggregateOutputType = {
    id: bigint | null;
    employerProfileId: bigint | null;
    decidedByAccountId: bigint | null;
};
export type EmployerVerificationMinAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    employerProfileId: bigint | null;
    kind: string | null;
    status: string | null;
    udyamNumber: string | null;
    rejectionReason: string | null;
    submittedAt: Date | null;
    decidedAt: Date | null;
    decidedByAccountId: bigint | null;
    createdAt: Date | null;
    updatedAt: Date | null;
};
export type EmployerVerificationMaxAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    employerProfileId: bigint | null;
    kind: string | null;
    status: string | null;
    udyamNumber: string | null;
    rejectionReason: string | null;
    submittedAt: Date | null;
    decidedAt: Date | null;
    decidedByAccountId: bigint | null;
    createdAt: Date | null;
    updatedAt: Date | null;
};
export type EmployerVerificationCountAggregateOutputType = {
    id: number;
    publicId: number;
    employerProfileId: number;
    kind: number;
    status: number;
    udyamNumber: number;
    rejectionReason: number;
    submittedAt: number;
    decidedAt: number;
    decidedByAccountId: number;
    createdAt: number;
    updatedAt: number;
    _all: number;
};
export type EmployerVerificationAvgAggregateInputType = {
    id?: true;
    employerProfileId?: true;
    decidedByAccountId?: true;
};
export type EmployerVerificationSumAggregateInputType = {
    id?: true;
    employerProfileId?: true;
    decidedByAccountId?: true;
};
export type EmployerVerificationMinAggregateInputType = {
    id?: true;
    publicId?: true;
    employerProfileId?: true;
    kind?: true;
    status?: true;
    udyamNumber?: true;
    rejectionReason?: true;
    submittedAt?: true;
    decidedAt?: true;
    decidedByAccountId?: true;
    createdAt?: true;
    updatedAt?: true;
};
export type EmployerVerificationMaxAggregateInputType = {
    id?: true;
    publicId?: true;
    employerProfileId?: true;
    kind?: true;
    status?: true;
    udyamNumber?: true;
    rejectionReason?: true;
    submittedAt?: true;
    decidedAt?: true;
    decidedByAccountId?: true;
    createdAt?: true;
    updatedAt?: true;
};
export type EmployerVerificationCountAggregateInputType = {
    id?: true;
    publicId?: true;
    employerProfileId?: true;
    kind?: true;
    status?: true;
    udyamNumber?: true;
    rejectionReason?: true;
    submittedAt?: true;
    decidedAt?: true;
    decidedByAccountId?: true;
    createdAt?: true;
    updatedAt?: true;
    _all?: true;
};
export type EmployerVerificationAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.EmployerVerificationWhereInput;
    orderBy?: Prisma.EmployerVerificationOrderByWithRelationInput | Prisma.EmployerVerificationOrderByWithRelationInput[];
    cursor?: Prisma.EmployerVerificationWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | EmployerVerificationCountAggregateInputType;
    _avg?: EmployerVerificationAvgAggregateInputType;
    _sum?: EmployerVerificationSumAggregateInputType;
    _min?: EmployerVerificationMinAggregateInputType;
    _max?: EmployerVerificationMaxAggregateInputType;
};
export type GetEmployerVerificationAggregateType<T extends EmployerVerificationAggregateArgs> = {
    [P in keyof T & keyof AggregateEmployerVerification]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregateEmployerVerification[P]> : Prisma.GetScalarType<T[P], AggregateEmployerVerification[P]>;
};
export type EmployerVerificationGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.EmployerVerificationWhereInput;
    orderBy?: Prisma.EmployerVerificationOrderByWithAggregationInput | Prisma.EmployerVerificationOrderByWithAggregationInput[];
    by: Prisma.EmployerVerificationScalarFieldEnum[] | Prisma.EmployerVerificationScalarFieldEnum;
    having?: Prisma.EmployerVerificationScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: EmployerVerificationCountAggregateInputType | true;
    _avg?: EmployerVerificationAvgAggregateInputType;
    _sum?: EmployerVerificationSumAggregateInputType;
    _min?: EmployerVerificationMinAggregateInputType;
    _max?: EmployerVerificationMaxAggregateInputType;
};
export type EmployerVerificationGroupByOutputType = {
    id: bigint;
    publicId: string;
    employerProfileId: bigint;
    kind: string;
    status: string;
    udyamNumber: string | null;
    rejectionReason: string | null;
    submittedAt: Date | null;
    decidedAt: Date | null;
    decidedByAccountId: bigint | null;
    createdAt: Date;
    updatedAt: Date;
    _count: EmployerVerificationCountAggregateOutputType | null;
    _avg: EmployerVerificationAvgAggregateOutputType | null;
    _sum: EmployerVerificationSumAggregateOutputType | null;
    _min: EmployerVerificationMinAggregateOutputType | null;
    _max: EmployerVerificationMaxAggregateOutputType | null;
};
export type GetEmployerVerificationGroupByPayload<T extends EmployerVerificationGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<EmployerVerificationGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof EmployerVerificationGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], EmployerVerificationGroupByOutputType[P]> : Prisma.GetScalarType<T[P], EmployerVerificationGroupByOutputType[P]>;
}>>;
export type EmployerVerificationWhereInput = {
    AND?: Prisma.EmployerVerificationWhereInput | Prisma.EmployerVerificationWhereInput[];
    OR?: Prisma.EmployerVerificationWhereInput[];
    NOT?: Prisma.EmployerVerificationWhereInput | Prisma.EmployerVerificationWhereInput[];
    id?: Prisma.BigIntFilter<"EmployerVerification"> | bigint | number;
    publicId?: Prisma.StringFilter<"EmployerVerification"> | string;
    employerProfileId?: Prisma.BigIntFilter<"EmployerVerification"> | bigint | number;
    kind?: Prisma.StringFilter<"EmployerVerification"> | string;
    status?: Prisma.StringFilter<"EmployerVerification"> | string;
    udyamNumber?: Prisma.StringNullableFilter<"EmployerVerification"> | string | null;
    rejectionReason?: Prisma.StringNullableFilter<"EmployerVerification"> | string | null;
    submittedAt?: Prisma.DateTimeNullableFilter<"EmployerVerification"> | Date | string | null;
    decidedAt?: Prisma.DateTimeNullableFilter<"EmployerVerification"> | Date | string | null;
    decidedByAccountId?: Prisma.BigIntNullableFilter<"EmployerVerification"> | bigint | number | null;
    createdAt?: Prisma.DateTimeFilter<"EmployerVerification"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"EmployerVerification"> | Date | string;
    employerProfile?: Prisma.XOR<Prisma.EmployerProfileScalarRelationFilter, Prisma.EmployerProfileWhereInput>;
    decidedBy?: Prisma.XOR<Prisma.AccountNullableScalarRelationFilter, Prisma.AccountWhereInput> | null;
};
export type EmployerVerificationOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    employerProfileId?: Prisma.SortOrder;
    kind?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    udyamNumber?: Prisma.SortOrderInput | Prisma.SortOrder;
    rejectionReason?: Prisma.SortOrderInput | Prisma.SortOrder;
    submittedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    decidedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    decidedByAccountId?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
    employerProfile?: Prisma.EmployerProfileOrderByWithRelationInput;
    decidedBy?: Prisma.AccountOrderByWithRelationInput;
    _relevance?: Prisma.EmployerVerificationOrderByRelevanceInput;
};
export type EmployerVerificationWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number;
    publicId?: string;
    employerProfileId_kind?: Prisma.EmployerVerificationEmployerProfileIdKindCompoundUniqueInput;
    AND?: Prisma.EmployerVerificationWhereInput | Prisma.EmployerVerificationWhereInput[];
    OR?: Prisma.EmployerVerificationWhereInput[];
    NOT?: Prisma.EmployerVerificationWhereInput | Prisma.EmployerVerificationWhereInput[];
    employerProfileId?: Prisma.BigIntFilter<"EmployerVerification"> | bigint | number;
    kind?: Prisma.StringFilter<"EmployerVerification"> | string;
    status?: Prisma.StringFilter<"EmployerVerification"> | string;
    udyamNumber?: Prisma.StringNullableFilter<"EmployerVerification"> | string | null;
    rejectionReason?: Prisma.StringNullableFilter<"EmployerVerification"> | string | null;
    submittedAt?: Prisma.DateTimeNullableFilter<"EmployerVerification"> | Date | string | null;
    decidedAt?: Prisma.DateTimeNullableFilter<"EmployerVerification"> | Date | string | null;
    decidedByAccountId?: Prisma.BigIntNullableFilter<"EmployerVerification"> | bigint | number | null;
    createdAt?: Prisma.DateTimeFilter<"EmployerVerification"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"EmployerVerification"> | Date | string;
    employerProfile?: Prisma.XOR<Prisma.EmployerProfileScalarRelationFilter, Prisma.EmployerProfileWhereInput>;
    decidedBy?: Prisma.XOR<Prisma.AccountNullableScalarRelationFilter, Prisma.AccountWhereInput> | null;
}, "id" | "publicId" | "employerProfileId_kind">;
export type EmployerVerificationOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    employerProfileId?: Prisma.SortOrder;
    kind?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    udyamNumber?: Prisma.SortOrderInput | Prisma.SortOrder;
    rejectionReason?: Prisma.SortOrderInput | Prisma.SortOrder;
    submittedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    decidedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    decidedByAccountId?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
    _count?: Prisma.EmployerVerificationCountOrderByAggregateInput;
    _avg?: Prisma.EmployerVerificationAvgOrderByAggregateInput;
    _max?: Prisma.EmployerVerificationMaxOrderByAggregateInput;
    _min?: Prisma.EmployerVerificationMinOrderByAggregateInput;
    _sum?: Prisma.EmployerVerificationSumOrderByAggregateInput;
};
export type EmployerVerificationScalarWhereWithAggregatesInput = {
    AND?: Prisma.EmployerVerificationScalarWhereWithAggregatesInput | Prisma.EmployerVerificationScalarWhereWithAggregatesInput[];
    OR?: Prisma.EmployerVerificationScalarWhereWithAggregatesInput[];
    NOT?: Prisma.EmployerVerificationScalarWhereWithAggregatesInput | Prisma.EmployerVerificationScalarWhereWithAggregatesInput[];
    id?: Prisma.BigIntWithAggregatesFilter<"EmployerVerification"> | bigint | number;
    publicId?: Prisma.StringWithAggregatesFilter<"EmployerVerification"> | string;
    employerProfileId?: Prisma.BigIntWithAggregatesFilter<"EmployerVerification"> | bigint | number;
    kind?: Prisma.StringWithAggregatesFilter<"EmployerVerification"> | string;
    status?: Prisma.StringWithAggregatesFilter<"EmployerVerification"> | string;
    udyamNumber?: Prisma.StringNullableWithAggregatesFilter<"EmployerVerification"> | string | null;
    rejectionReason?: Prisma.StringNullableWithAggregatesFilter<"EmployerVerification"> | string | null;
    submittedAt?: Prisma.DateTimeNullableWithAggregatesFilter<"EmployerVerification"> | Date | string | null;
    decidedAt?: Prisma.DateTimeNullableWithAggregatesFilter<"EmployerVerification"> | Date | string | null;
    decidedByAccountId?: Prisma.BigIntNullableWithAggregatesFilter<"EmployerVerification"> | bigint | number | null;
    createdAt?: Prisma.DateTimeWithAggregatesFilter<"EmployerVerification"> | Date | string;
    updatedAt?: Prisma.DateTimeWithAggregatesFilter<"EmployerVerification"> | Date | string;
};
export type EmployerVerificationCreateInput = {
    id?: bigint | number;
    publicId?: string;
    kind?: string;
    status?: string;
    udyamNumber?: string | null;
    rejectionReason?: string | null;
    submittedAt?: Date | string | null;
    decidedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    employerProfile: Prisma.EmployerProfileCreateNestedOneWithoutVerificationsInput;
    decidedBy?: Prisma.AccountCreateNestedOneWithoutEmployerVerificationDecisionsInput;
};
export type EmployerVerificationUncheckedCreateInput = {
    id?: bigint | number;
    publicId?: string;
    employerProfileId: bigint | number;
    kind?: string;
    status?: string;
    udyamNumber?: string | null;
    rejectionReason?: string | null;
    submittedAt?: Date | string | null;
    decidedAt?: Date | string | null;
    decidedByAccountId?: bigint | number | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type EmployerVerificationUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    udyamNumber?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    rejectionReason?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    submittedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    employerProfile?: Prisma.EmployerProfileUpdateOneRequiredWithoutVerificationsNestedInput;
    decidedBy?: Prisma.AccountUpdateOneWithoutEmployerVerificationDecisionsNestedInput;
};
export type EmployerVerificationUncheckedUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    employerProfileId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    udyamNumber?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    rejectionReason?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    submittedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    decidedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type EmployerVerificationCreateManyInput = {
    id?: bigint | number;
    publicId?: string;
    employerProfileId: bigint | number;
    kind?: string;
    status?: string;
    udyamNumber?: string | null;
    rejectionReason?: string | null;
    submittedAt?: Date | string | null;
    decidedAt?: Date | string | null;
    decidedByAccountId?: bigint | number | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type EmployerVerificationUpdateManyMutationInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    udyamNumber?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    rejectionReason?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    submittedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type EmployerVerificationUncheckedUpdateManyInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    employerProfileId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    udyamNumber?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    rejectionReason?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    submittedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    decidedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type EmployerVerificationListRelationFilter = {
    every?: Prisma.EmployerVerificationWhereInput;
    some?: Prisma.EmployerVerificationWhereInput;
    none?: Prisma.EmployerVerificationWhereInput;
};
export type EmployerVerificationOrderByRelationAggregateInput = {
    _count?: Prisma.SortOrder;
};
export type EmployerVerificationOrderByRelevanceInput = {
    fields: Prisma.EmployerVerificationOrderByRelevanceFieldEnum | Prisma.EmployerVerificationOrderByRelevanceFieldEnum[];
    sort: Prisma.SortOrder;
    search: string;
};
export type EmployerVerificationEmployerProfileIdKindCompoundUniqueInput = {
    employerProfileId: bigint | number;
    kind: string;
};
export type EmployerVerificationCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    employerProfileId?: Prisma.SortOrder;
    kind?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    udyamNumber?: Prisma.SortOrder;
    rejectionReason?: Prisma.SortOrder;
    submittedAt?: Prisma.SortOrder;
    decidedAt?: Prisma.SortOrder;
    decidedByAccountId?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type EmployerVerificationAvgOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    employerProfileId?: Prisma.SortOrder;
    decidedByAccountId?: Prisma.SortOrder;
};
export type EmployerVerificationMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    employerProfileId?: Prisma.SortOrder;
    kind?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    udyamNumber?: Prisma.SortOrder;
    rejectionReason?: Prisma.SortOrder;
    submittedAt?: Prisma.SortOrder;
    decidedAt?: Prisma.SortOrder;
    decidedByAccountId?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type EmployerVerificationMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    employerProfileId?: Prisma.SortOrder;
    kind?: Prisma.SortOrder;
    status?: Prisma.SortOrder;
    udyamNumber?: Prisma.SortOrder;
    rejectionReason?: Prisma.SortOrder;
    submittedAt?: Prisma.SortOrder;
    decidedAt?: Prisma.SortOrder;
    decidedByAccountId?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type EmployerVerificationSumOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    employerProfileId?: Prisma.SortOrder;
    decidedByAccountId?: Prisma.SortOrder;
};
export type EmployerVerificationCreateNestedManyWithoutDecidedByInput = {
    create?: Prisma.XOR<Prisma.EmployerVerificationCreateWithoutDecidedByInput, Prisma.EmployerVerificationUncheckedCreateWithoutDecidedByInput> | Prisma.EmployerVerificationCreateWithoutDecidedByInput[] | Prisma.EmployerVerificationUncheckedCreateWithoutDecidedByInput[];
    connectOrCreate?: Prisma.EmployerVerificationCreateOrConnectWithoutDecidedByInput | Prisma.EmployerVerificationCreateOrConnectWithoutDecidedByInput[];
    createMany?: Prisma.EmployerVerificationCreateManyDecidedByInputEnvelope;
    connect?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
};
export type EmployerVerificationUncheckedCreateNestedManyWithoutDecidedByInput = {
    create?: Prisma.XOR<Prisma.EmployerVerificationCreateWithoutDecidedByInput, Prisma.EmployerVerificationUncheckedCreateWithoutDecidedByInput> | Prisma.EmployerVerificationCreateWithoutDecidedByInput[] | Prisma.EmployerVerificationUncheckedCreateWithoutDecidedByInput[];
    connectOrCreate?: Prisma.EmployerVerificationCreateOrConnectWithoutDecidedByInput | Prisma.EmployerVerificationCreateOrConnectWithoutDecidedByInput[];
    createMany?: Prisma.EmployerVerificationCreateManyDecidedByInputEnvelope;
    connect?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
};
export type EmployerVerificationUpdateManyWithoutDecidedByNestedInput = {
    create?: Prisma.XOR<Prisma.EmployerVerificationCreateWithoutDecidedByInput, Prisma.EmployerVerificationUncheckedCreateWithoutDecidedByInput> | Prisma.EmployerVerificationCreateWithoutDecidedByInput[] | Prisma.EmployerVerificationUncheckedCreateWithoutDecidedByInput[];
    connectOrCreate?: Prisma.EmployerVerificationCreateOrConnectWithoutDecidedByInput | Prisma.EmployerVerificationCreateOrConnectWithoutDecidedByInput[];
    upsert?: Prisma.EmployerVerificationUpsertWithWhereUniqueWithoutDecidedByInput | Prisma.EmployerVerificationUpsertWithWhereUniqueWithoutDecidedByInput[];
    createMany?: Prisma.EmployerVerificationCreateManyDecidedByInputEnvelope;
    set?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
    disconnect?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
    delete?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
    connect?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
    update?: Prisma.EmployerVerificationUpdateWithWhereUniqueWithoutDecidedByInput | Prisma.EmployerVerificationUpdateWithWhereUniqueWithoutDecidedByInput[];
    updateMany?: Prisma.EmployerVerificationUpdateManyWithWhereWithoutDecidedByInput | Prisma.EmployerVerificationUpdateManyWithWhereWithoutDecidedByInput[];
    deleteMany?: Prisma.EmployerVerificationScalarWhereInput | Prisma.EmployerVerificationScalarWhereInput[];
};
export type EmployerVerificationUncheckedUpdateManyWithoutDecidedByNestedInput = {
    create?: Prisma.XOR<Prisma.EmployerVerificationCreateWithoutDecidedByInput, Prisma.EmployerVerificationUncheckedCreateWithoutDecidedByInput> | Prisma.EmployerVerificationCreateWithoutDecidedByInput[] | Prisma.EmployerVerificationUncheckedCreateWithoutDecidedByInput[];
    connectOrCreate?: Prisma.EmployerVerificationCreateOrConnectWithoutDecidedByInput | Prisma.EmployerVerificationCreateOrConnectWithoutDecidedByInput[];
    upsert?: Prisma.EmployerVerificationUpsertWithWhereUniqueWithoutDecidedByInput | Prisma.EmployerVerificationUpsertWithWhereUniqueWithoutDecidedByInput[];
    createMany?: Prisma.EmployerVerificationCreateManyDecidedByInputEnvelope;
    set?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
    disconnect?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
    delete?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
    connect?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
    update?: Prisma.EmployerVerificationUpdateWithWhereUniqueWithoutDecidedByInput | Prisma.EmployerVerificationUpdateWithWhereUniqueWithoutDecidedByInput[];
    updateMany?: Prisma.EmployerVerificationUpdateManyWithWhereWithoutDecidedByInput | Prisma.EmployerVerificationUpdateManyWithWhereWithoutDecidedByInput[];
    deleteMany?: Prisma.EmployerVerificationScalarWhereInput | Prisma.EmployerVerificationScalarWhereInput[];
};
export type EmployerVerificationCreateNestedManyWithoutEmployerProfileInput = {
    create?: Prisma.XOR<Prisma.EmployerVerificationCreateWithoutEmployerProfileInput, Prisma.EmployerVerificationUncheckedCreateWithoutEmployerProfileInput> | Prisma.EmployerVerificationCreateWithoutEmployerProfileInput[] | Prisma.EmployerVerificationUncheckedCreateWithoutEmployerProfileInput[];
    connectOrCreate?: Prisma.EmployerVerificationCreateOrConnectWithoutEmployerProfileInput | Prisma.EmployerVerificationCreateOrConnectWithoutEmployerProfileInput[];
    createMany?: Prisma.EmployerVerificationCreateManyEmployerProfileInputEnvelope;
    connect?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
};
export type EmployerVerificationUncheckedCreateNestedManyWithoutEmployerProfileInput = {
    create?: Prisma.XOR<Prisma.EmployerVerificationCreateWithoutEmployerProfileInput, Prisma.EmployerVerificationUncheckedCreateWithoutEmployerProfileInput> | Prisma.EmployerVerificationCreateWithoutEmployerProfileInput[] | Prisma.EmployerVerificationUncheckedCreateWithoutEmployerProfileInput[];
    connectOrCreate?: Prisma.EmployerVerificationCreateOrConnectWithoutEmployerProfileInput | Prisma.EmployerVerificationCreateOrConnectWithoutEmployerProfileInput[];
    createMany?: Prisma.EmployerVerificationCreateManyEmployerProfileInputEnvelope;
    connect?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
};
export type EmployerVerificationUpdateManyWithoutEmployerProfileNestedInput = {
    create?: Prisma.XOR<Prisma.EmployerVerificationCreateWithoutEmployerProfileInput, Prisma.EmployerVerificationUncheckedCreateWithoutEmployerProfileInput> | Prisma.EmployerVerificationCreateWithoutEmployerProfileInput[] | Prisma.EmployerVerificationUncheckedCreateWithoutEmployerProfileInput[];
    connectOrCreate?: Prisma.EmployerVerificationCreateOrConnectWithoutEmployerProfileInput | Prisma.EmployerVerificationCreateOrConnectWithoutEmployerProfileInput[];
    upsert?: Prisma.EmployerVerificationUpsertWithWhereUniqueWithoutEmployerProfileInput | Prisma.EmployerVerificationUpsertWithWhereUniqueWithoutEmployerProfileInput[];
    createMany?: Prisma.EmployerVerificationCreateManyEmployerProfileInputEnvelope;
    set?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
    disconnect?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
    delete?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
    connect?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
    update?: Prisma.EmployerVerificationUpdateWithWhereUniqueWithoutEmployerProfileInput | Prisma.EmployerVerificationUpdateWithWhereUniqueWithoutEmployerProfileInput[];
    updateMany?: Prisma.EmployerVerificationUpdateManyWithWhereWithoutEmployerProfileInput | Prisma.EmployerVerificationUpdateManyWithWhereWithoutEmployerProfileInput[];
    deleteMany?: Prisma.EmployerVerificationScalarWhereInput | Prisma.EmployerVerificationScalarWhereInput[];
};
export type EmployerVerificationUncheckedUpdateManyWithoutEmployerProfileNestedInput = {
    create?: Prisma.XOR<Prisma.EmployerVerificationCreateWithoutEmployerProfileInput, Prisma.EmployerVerificationUncheckedCreateWithoutEmployerProfileInput> | Prisma.EmployerVerificationCreateWithoutEmployerProfileInput[] | Prisma.EmployerVerificationUncheckedCreateWithoutEmployerProfileInput[];
    connectOrCreate?: Prisma.EmployerVerificationCreateOrConnectWithoutEmployerProfileInput | Prisma.EmployerVerificationCreateOrConnectWithoutEmployerProfileInput[];
    upsert?: Prisma.EmployerVerificationUpsertWithWhereUniqueWithoutEmployerProfileInput | Prisma.EmployerVerificationUpsertWithWhereUniqueWithoutEmployerProfileInput[];
    createMany?: Prisma.EmployerVerificationCreateManyEmployerProfileInputEnvelope;
    set?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
    disconnect?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
    delete?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
    connect?: Prisma.EmployerVerificationWhereUniqueInput | Prisma.EmployerVerificationWhereUniqueInput[];
    update?: Prisma.EmployerVerificationUpdateWithWhereUniqueWithoutEmployerProfileInput | Prisma.EmployerVerificationUpdateWithWhereUniqueWithoutEmployerProfileInput[];
    updateMany?: Prisma.EmployerVerificationUpdateManyWithWhereWithoutEmployerProfileInput | Prisma.EmployerVerificationUpdateManyWithWhereWithoutEmployerProfileInput[];
    deleteMany?: Prisma.EmployerVerificationScalarWhereInput | Prisma.EmployerVerificationScalarWhereInput[];
};
export type EmployerVerificationCreateWithoutDecidedByInput = {
    id?: bigint | number;
    publicId?: string;
    kind?: string;
    status?: string;
    udyamNumber?: string | null;
    rejectionReason?: string | null;
    submittedAt?: Date | string | null;
    decidedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    employerProfile: Prisma.EmployerProfileCreateNestedOneWithoutVerificationsInput;
};
export type EmployerVerificationUncheckedCreateWithoutDecidedByInput = {
    id?: bigint | number;
    publicId?: string;
    employerProfileId: bigint | number;
    kind?: string;
    status?: string;
    udyamNumber?: string | null;
    rejectionReason?: string | null;
    submittedAt?: Date | string | null;
    decidedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type EmployerVerificationCreateOrConnectWithoutDecidedByInput = {
    where: Prisma.EmployerVerificationWhereUniqueInput;
    create: Prisma.XOR<Prisma.EmployerVerificationCreateWithoutDecidedByInput, Prisma.EmployerVerificationUncheckedCreateWithoutDecidedByInput>;
};
export type EmployerVerificationCreateManyDecidedByInputEnvelope = {
    data: Prisma.EmployerVerificationCreateManyDecidedByInput | Prisma.EmployerVerificationCreateManyDecidedByInput[];
    skipDuplicates?: boolean;
};
export type EmployerVerificationUpsertWithWhereUniqueWithoutDecidedByInput = {
    where: Prisma.EmployerVerificationWhereUniqueInput;
    update: Prisma.XOR<Prisma.EmployerVerificationUpdateWithoutDecidedByInput, Prisma.EmployerVerificationUncheckedUpdateWithoutDecidedByInput>;
    create: Prisma.XOR<Prisma.EmployerVerificationCreateWithoutDecidedByInput, Prisma.EmployerVerificationUncheckedCreateWithoutDecidedByInput>;
};
export type EmployerVerificationUpdateWithWhereUniqueWithoutDecidedByInput = {
    where: Prisma.EmployerVerificationWhereUniqueInput;
    data: Prisma.XOR<Prisma.EmployerVerificationUpdateWithoutDecidedByInput, Prisma.EmployerVerificationUncheckedUpdateWithoutDecidedByInput>;
};
export type EmployerVerificationUpdateManyWithWhereWithoutDecidedByInput = {
    where: Prisma.EmployerVerificationScalarWhereInput;
    data: Prisma.XOR<Prisma.EmployerVerificationUpdateManyMutationInput, Prisma.EmployerVerificationUncheckedUpdateManyWithoutDecidedByInput>;
};
export type EmployerVerificationScalarWhereInput = {
    AND?: Prisma.EmployerVerificationScalarWhereInput | Prisma.EmployerVerificationScalarWhereInput[];
    OR?: Prisma.EmployerVerificationScalarWhereInput[];
    NOT?: Prisma.EmployerVerificationScalarWhereInput | Prisma.EmployerVerificationScalarWhereInput[];
    id?: Prisma.BigIntFilter<"EmployerVerification"> | bigint | number;
    publicId?: Prisma.StringFilter<"EmployerVerification"> | string;
    employerProfileId?: Prisma.BigIntFilter<"EmployerVerification"> | bigint | number;
    kind?: Prisma.StringFilter<"EmployerVerification"> | string;
    status?: Prisma.StringFilter<"EmployerVerification"> | string;
    udyamNumber?: Prisma.StringNullableFilter<"EmployerVerification"> | string | null;
    rejectionReason?: Prisma.StringNullableFilter<"EmployerVerification"> | string | null;
    submittedAt?: Prisma.DateTimeNullableFilter<"EmployerVerification"> | Date | string | null;
    decidedAt?: Prisma.DateTimeNullableFilter<"EmployerVerification"> | Date | string | null;
    decidedByAccountId?: Prisma.BigIntNullableFilter<"EmployerVerification"> | bigint | number | null;
    createdAt?: Prisma.DateTimeFilter<"EmployerVerification"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"EmployerVerification"> | Date | string;
};
export type EmployerVerificationCreateWithoutEmployerProfileInput = {
    id?: bigint | number;
    publicId?: string;
    kind?: string;
    status?: string;
    udyamNumber?: string | null;
    rejectionReason?: string | null;
    submittedAt?: Date | string | null;
    decidedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    decidedBy?: Prisma.AccountCreateNestedOneWithoutEmployerVerificationDecisionsInput;
};
export type EmployerVerificationUncheckedCreateWithoutEmployerProfileInput = {
    id?: bigint | number;
    publicId?: string;
    kind?: string;
    status?: string;
    udyamNumber?: string | null;
    rejectionReason?: string | null;
    submittedAt?: Date | string | null;
    decidedAt?: Date | string | null;
    decidedByAccountId?: bigint | number | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type EmployerVerificationCreateOrConnectWithoutEmployerProfileInput = {
    where: Prisma.EmployerVerificationWhereUniqueInput;
    create: Prisma.XOR<Prisma.EmployerVerificationCreateWithoutEmployerProfileInput, Prisma.EmployerVerificationUncheckedCreateWithoutEmployerProfileInput>;
};
export type EmployerVerificationCreateManyEmployerProfileInputEnvelope = {
    data: Prisma.EmployerVerificationCreateManyEmployerProfileInput | Prisma.EmployerVerificationCreateManyEmployerProfileInput[];
    skipDuplicates?: boolean;
};
export type EmployerVerificationUpsertWithWhereUniqueWithoutEmployerProfileInput = {
    where: Prisma.EmployerVerificationWhereUniqueInput;
    update: Prisma.XOR<Prisma.EmployerVerificationUpdateWithoutEmployerProfileInput, Prisma.EmployerVerificationUncheckedUpdateWithoutEmployerProfileInput>;
    create: Prisma.XOR<Prisma.EmployerVerificationCreateWithoutEmployerProfileInput, Prisma.EmployerVerificationUncheckedCreateWithoutEmployerProfileInput>;
};
export type EmployerVerificationUpdateWithWhereUniqueWithoutEmployerProfileInput = {
    where: Prisma.EmployerVerificationWhereUniqueInput;
    data: Prisma.XOR<Prisma.EmployerVerificationUpdateWithoutEmployerProfileInput, Prisma.EmployerVerificationUncheckedUpdateWithoutEmployerProfileInput>;
};
export type EmployerVerificationUpdateManyWithWhereWithoutEmployerProfileInput = {
    where: Prisma.EmployerVerificationScalarWhereInput;
    data: Prisma.XOR<Prisma.EmployerVerificationUpdateManyMutationInput, Prisma.EmployerVerificationUncheckedUpdateManyWithoutEmployerProfileInput>;
};
export type EmployerVerificationCreateManyDecidedByInput = {
    id?: bigint | number;
    publicId?: string;
    employerProfileId: bigint | number;
    kind?: string;
    status?: string;
    udyamNumber?: string | null;
    rejectionReason?: string | null;
    submittedAt?: Date | string | null;
    decidedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type EmployerVerificationUpdateWithoutDecidedByInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    udyamNumber?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    rejectionReason?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    submittedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    employerProfile?: Prisma.EmployerProfileUpdateOneRequiredWithoutVerificationsNestedInput;
};
export type EmployerVerificationUncheckedUpdateWithoutDecidedByInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    employerProfileId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    udyamNumber?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    rejectionReason?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    submittedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type EmployerVerificationUncheckedUpdateManyWithoutDecidedByInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    employerProfileId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    udyamNumber?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    rejectionReason?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    submittedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type EmployerVerificationCreateManyEmployerProfileInput = {
    id?: bigint | number;
    publicId?: string;
    kind?: string;
    status?: string;
    udyamNumber?: string | null;
    rejectionReason?: string | null;
    submittedAt?: Date | string | null;
    decidedAt?: Date | string | null;
    decidedByAccountId?: bigint | number | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type EmployerVerificationUpdateWithoutEmployerProfileInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    udyamNumber?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    rejectionReason?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    submittedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    decidedBy?: Prisma.AccountUpdateOneWithoutEmployerVerificationDecisionsNestedInput;
};
export type EmployerVerificationUncheckedUpdateWithoutEmployerProfileInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    udyamNumber?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    rejectionReason?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    submittedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    decidedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type EmployerVerificationUncheckedUpdateManyWithoutEmployerProfileInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    kind?: Prisma.StringFieldUpdateOperationsInput | string;
    status?: Prisma.StringFieldUpdateOperationsInput | string;
    udyamNumber?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    rejectionReason?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    submittedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    decidedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    decidedByAccountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type EmployerVerificationSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    publicId?: boolean;
    employerProfileId?: boolean;
    kind?: boolean;
    status?: boolean;
    udyamNumber?: boolean;
    rejectionReason?: boolean;
    submittedAt?: boolean;
    decidedAt?: boolean;
    decidedByAccountId?: boolean;
    createdAt?: boolean;
    updatedAt?: boolean;
    employerProfile?: boolean | Prisma.EmployerProfileDefaultArgs<ExtArgs>;
    decidedBy?: boolean | Prisma.EmployerVerification$decidedByArgs<ExtArgs>;
}, ExtArgs["result"]["employerVerification"]>;
export type EmployerVerificationSelectScalar = {
    id?: boolean;
    publicId?: boolean;
    employerProfileId?: boolean;
    kind?: boolean;
    status?: boolean;
    udyamNumber?: boolean;
    rejectionReason?: boolean;
    submittedAt?: boolean;
    decidedAt?: boolean;
    decidedByAccountId?: boolean;
    createdAt?: boolean;
    updatedAt?: boolean;
};
export type EmployerVerificationOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "publicId" | "employerProfileId" | "kind" | "status" | "udyamNumber" | "rejectionReason" | "submittedAt" | "decidedAt" | "decidedByAccountId" | "createdAt" | "updatedAt", ExtArgs["result"]["employerVerification"]>;
export type EmployerVerificationInclude<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    employerProfile?: boolean | Prisma.EmployerProfileDefaultArgs<ExtArgs>;
    decidedBy?: boolean | Prisma.EmployerVerification$decidedByArgs<ExtArgs>;
};
export type $EmployerVerificationPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "EmployerVerification";
    objects: {
        employerProfile: Prisma.$EmployerProfilePayload<ExtArgs>;
        decidedBy: Prisma.$AccountPayload<ExtArgs> | null;
    };
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: bigint;
        publicId: string;
        employerProfileId: bigint;
        kind: string;
        status: string;
        udyamNumber: string | null;
        rejectionReason: string | null;
        submittedAt: Date | null;
        decidedAt: Date | null;
        decidedByAccountId: bigint | null;
        createdAt: Date;
        updatedAt: Date;
    }, ExtArgs["result"]["employerVerification"]>;
    composites: {};
};
export type EmployerVerificationGetPayload<S extends boolean | null | undefined | EmployerVerificationDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$EmployerVerificationPayload, S>;
export type EmployerVerificationCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<EmployerVerificationFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: EmployerVerificationCountAggregateInputType | true;
};
export interface EmployerVerificationDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['EmployerVerification'];
        meta: {
            name: 'EmployerVerification';
        };
    };
    findUnique<T extends EmployerVerificationFindUniqueArgs>(args: Prisma.SelectSubset<T, EmployerVerificationFindUniqueArgs<ExtArgs>>): Prisma.Prisma__EmployerVerificationClient<runtime.Types.Result.GetResult<Prisma.$EmployerVerificationPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends EmployerVerificationFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, EmployerVerificationFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__EmployerVerificationClient<runtime.Types.Result.GetResult<Prisma.$EmployerVerificationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends EmployerVerificationFindFirstArgs>(args?: Prisma.SelectSubset<T, EmployerVerificationFindFirstArgs<ExtArgs>>): Prisma.Prisma__EmployerVerificationClient<runtime.Types.Result.GetResult<Prisma.$EmployerVerificationPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends EmployerVerificationFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, EmployerVerificationFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__EmployerVerificationClient<runtime.Types.Result.GetResult<Prisma.$EmployerVerificationPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends EmployerVerificationFindManyArgs>(args?: Prisma.SelectSubset<T, EmployerVerificationFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$EmployerVerificationPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends EmployerVerificationCreateArgs>(args: Prisma.SelectSubset<T, EmployerVerificationCreateArgs<ExtArgs>>): Prisma.Prisma__EmployerVerificationClient<runtime.Types.Result.GetResult<Prisma.$EmployerVerificationPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends EmployerVerificationCreateManyArgs>(args?: Prisma.SelectSubset<T, EmployerVerificationCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    delete<T extends EmployerVerificationDeleteArgs>(args: Prisma.SelectSubset<T, EmployerVerificationDeleteArgs<ExtArgs>>): Prisma.Prisma__EmployerVerificationClient<runtime.Types.Result.GetResult<Prisma.$EmployerVerificationPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends EmployerVerificationUpdateArgs>(args: Prisma.SelectSubset<T, EmployerVerificationUpdateArgs<ExtArgs>>): Prisma.Prisma__EmployerVerificationClient<runtime.Types.Result.GetResult<Prisma.$EmployerVerificationPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends EmployerVerificationDeleteManyArgs>(args?: Prisma.SelectSubset<T, EmployerVerificationDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends EmployerVerificationUpdateManyArgs>(args: Prisma.SelectSubset<T, EmployerVerificationUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    upsert<T extends EmployerVerificationUpsertArgs>(args: Prisma.SelectSubset<T, EmployerVerificationUpsertArgs<ExtArgs>>): Prisma.Prisma__EmployerVerificationClient<runtime.Types.Result.GetResult<Prisma.$EmployerVerificationPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends EmployerVerificationCountArgs>(args?: Prisma.Subset<T, EmployerVerificationCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], EmployerVerificationCountAggregateOutputType> : number>;
    aggregate<T extends EmployerVerificationAggregateArgs>(args: Prisma.Subset<T, EmployerVerificationAggregateArgs>): Prisma.PrismaPromise<GetEmployerVerificationAggregateType<T>>;
    groupBy<T extends EmployerVerificationGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: EmployerVerificationGroupByArgs['orderBy'];
    } : {
        orderBy?: EmployerVerificationGroupByArgs['orderBy'];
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
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, EmployerVerificationGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetEmployerVerificationGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: EmployerVerificationFieldRefs;
}
export interface Prisma__EmployerVerificationClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    employerProfile<T extends Prisma.EmployerProfileDefaultArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.EmployerProfileDefaultArgs<ExtArgs>>): Prisma.Prisma__EmployerProfileClient<runtime.Types.Result.GetResult<Prisma.$EmployerProfilePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>;
    decidedBy<T extends Prisma.EmployerVerification$decidedByArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.EmployerVerification$decidedByArgs<ExtArgs>>): Prisma.Prisma__AccountClient<runtime.Types.Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface EmployerVerificationFieldRefs {
    readonly id: Prisma.FieldRef<"EmployerVerification", 'BigInt'>;
    readonly publicId: Prisma.FieldRef<"EmployerVerification", 'String'>;
    readonly employerProfileId: Prisma.FieldRef<"EmployerVerification", 'BigInt'>;
    readonly kind: Prisma.FieldRef<"EmployerVerification", 'String'>;
    readonly status: Prisma.FieldRef<"EmployerVerification", 'String'>;
    readonly udyamNumber: Prisma.FieldRef<"EmployerVerification", 'String'>;
    readonly rejectionReason: Prisma.FieldRef<"EmployerVerification", 'String'>;
    readonly submittedAt: Prisma.FieldRef<"EmployerVerification", 'DateTime'>;
    readonly decidedAt: Prisma.FieldRef<"EmployerVerification", 'DateTime'>;
    readonly decidedByAccountId: Prisma.FieldRef<"EmployerVerification", 'BigInt'>;
    readonly createdAt: Prisma.FieldRef<"EmployerVerification", 'DateTime'>;
    readonly updatedAt: Prisma.FieldRef<"EmployerVerification", 'DateTime'>;
}
export type EmployerVerificationFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.EmployerVerificationSelect<ExtArgs> | null;
    omit?: Prisma.EmployerVerificationOmit<ExtArgs> | null;
    include?: Prisma.EmployerVerificationInclude<ExtArgs> | null;
    where: Prisma.EmployerVerificationWhereUniqueInput;
};
export type EmployerVerificationFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.EmployerVerificationSelect<ExtArgs> | null;
    omit?: Prisma.EmployerVerificationOmit<ExtArgs> | null;
    include?: Prisma.EmployerVerificationInclude<ExtArgs> | null;
    where: Prisma.EmployerVerificationWhereUniqueInput;
};
export type EmployerVerificationFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.EmployerVerificationSelect<ExtArgs> | null;
    omit?: Prisma.EmployerVerificationOmit<ExtArgs> | null;
    include?: Prisma.EmployerVerificationInclude<ExtArgs> | null;
    where?: Prisma.EmployerVerificationWhereInput;
    orderBy?: Prisma.EmployerVerificationOrderByWithRelationInput | Prisma.EmployerVerificationOrderByWithRelationInput[];
    cursor?: Prisma.EmployerVerificationWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.EmployerVerificationScalarFieldEnum | Prisma.EmployerVerificationScalarFieldEnum[];
};
export type EmployerVerificationFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.EmployerVerificationSelect<ExtArgs> | null;
    omit?: Prisma.EmployerVerificationOmit<ExtArgs> | null;
    include?: Prisma.EmployerVerificationInclude<ExtArgs> | null;
    where?: Prisma.EmployerVerificationWhereInput;
    orderBy?: Prisma.EmployerVerificationOrderByWithRelationInput | Prisma.EmployerVerificationOrderByWithRelationInput[];
    cursor?: Prisma.EmployerVerificationWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.EmployerVerificationScalarFieldEnum | Prisma.EmployerVerificationScalarFieldEnum[];
};
export type EmployerVerificationFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.EmployerVerificationSelect<ExtArgs> | null;
    omit?: Prisma.EmployerVerificationOmit<ExtArgs> | null;
    include?: Prisma.EmployerVerificationInclude<ExtArgs> | null;
    where?: Prisma.EmployerVerificationWhereInput;
    orderBy?: Prisma.EmployerVerificationOrderByWithRelationInput | Prisma.EmployerVerificationOrderByWithRelationInput[];
    cursor?: Prisma.EmployerVerificationWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.EmployerVerificationScalarFieldEnum | Prisma.EmployerVerificationScalarFieldEnum[];
};
export type EmployerVerificationCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.EmployerVerificationSelect<ExtArgs> | null;
    omit?: Prisma.EmployerVerificationOmit<ExtArgs> | null;
    include?: Prisma.EmployerVerificationInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.EmployerVerificationCreateInput, Prisma.EmployerVerificationUncheckedCreateInput>;
};
export type EmployerVerificationCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.EmployerVerificationCreateManyInput | Prisma.EmployerVerificationCreateManyInput[];
    skipDuplicates?: boolean;
};
export type EmployerVerificationUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.EmployerVerificationSelect<ExtArgs> | null;
    omit?: Prisma.EmployerVerificationOmit<ExtArgs> | null;
    include?: Prisma.EmployerVerificationInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.EmployerVerificationUpdateInput, Prisma.EmployerVerificationUncheckedUpdateInput>;
    where: Prisma.EmployerVerificationWhereUniqueInput;
};
export type EmployerVerificationUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.EmployerVerificationUpdateManyMutationInput, Prisma.EmployerVerificationUncheckedUpdateManyInput>;
    where?: Prisma.EmployerVerificationWhereInput;
    limit?: number;
};
export type EmployerVerificationUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.EmployerVerificationSelect<ExtArgs> | null;
    omit?: Prisma.EmployerVerificationOmit<ExtArgs> | null;
    include?: Prisma.EmployerVerificationInclude<ExtArgs> | null;
    where: Prisma.EmployerVerificationWhereUniqueInput;
    create: Prisma.XOR<Prisma.EmployerVerificationCreateInput, Prisma.EmployerVerificationUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.EmployerVerificationUpdateInput, Prisma.EmployerVerificationUncheckedUpdateInput>;
};
export type EmployerVerificationDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.EmployerVerificationSelect<ExtArgs> | null;
    omit?: Prisma.EmployerVerificationOmit<ExtArgs> | null;
    include?: Prisma.EmployerVerificationInclude<ExtArgs> | null;
    where: Prisma.EmployerVerificationWhereUniqueInput;
};
export type EmployerVerificationDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.EmployerVerificationWhereInput;
    limit?: number;
};
export type EmployerVerification$decidedByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.AccountSelect<ExtArgs> | null;
    omit?: Prisma.AccountOmit<ExtArgs> | null;
    include?: Prisma.AccountInclude<ExtArgs> | null;
    where?: Prisma.AccountWhereInput;
};
export type EmployerVerificationDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.EmployerVerificationSelect<ExtArgs> | null;
    omit?: Prisma.EmployerVerificationOmit<ExtArgs> | null;
    include?: Prisma.EmployerVerificationInclude<ExtArgs> | null;
};
