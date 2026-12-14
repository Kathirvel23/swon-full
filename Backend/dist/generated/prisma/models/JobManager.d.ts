import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type JobManagerModel = runtime.Types.Result.DefaultSelection<Prisma.$JobManagerPayload>;
export type AggregateJobManager = {
    _count: JobManagerCountAggregateOutputType | null;
    _avg: JobManagerAvgAggregateOutputType | null;
    _sum: JobManagerSumAggregateOutputType | null;
    _min: JobManagerMinAggregateOutputType | null;
    _max: JobManagerMaxAggregateOutputType | null;
};
export type JobManagerAvgAggregateOutputType = {
    id: number | null;
    jobId: number | null;
    accountId: number | null;
    invitedByAccountId: number | null;
};
export type JobManagerSumAggregateOutputType = {
    id: bigint | null;
    jobId: bigint | null;
    accountId: bigint | null;
    invitedByAccountId: bigint | null;
};
export type JobManagerMinAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    jobId: bigint | null;
    accountId: bigint | null;
    phone: string | null;
    name: string | null;
    invitedByAccountId: bigint | null;
    revokedAt: Date | null;
    createdAt: Date | null;
    updatedAt: Date | null;
};
export type JobManagerMaxAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    jobId: bigint | null;
    accountId: bigint | null;
    phone: string | null;
    name: string | null;
    invitedByAccountId: bigint | null;
    revokedAt: Date | null;
    createdAt: Date | null;
    updatedAt: Date | null;
};
export type JobManagerCountAggregateOutputType = {
    id: number;
    publicId: number;
    jobId: number;
    accountId: number;
    phone: number;
    name: number;
    invitedByAccountId: number;
    revokedAt: number;
    createdAt: number;
    updatedAt: number;
    _all: number;
};
export type JobManagerAvgAggregateInputType = {
    id?: true;
    jobId?: true;
    accountId?: true;
    invitedByAccountId?: true;
};
export type JobManagerSumAggregateInputType = {
    id?: true;
    jobId?: true;
    accountId?: true;
    invitedByAccountId?: true;
};
export type JobManagerMinAggregateInputType = {
    id?: true;
    publicId?: true;
    jobId?: true;
    accountId?: true;
    phone?: true;
    name?: true;
    invitedByAccountId?: true;
    revokedAt?: true;
    createdAt?: true;
    updatedAt?: true;
};
export type JobManagerMaxAggregateInputType = {
    id?: true;
    publicId?: true;
    jobId?: true;
    accountId?: true;
    phone?: true;
    name?: true;
    invitedByAccountId?: true;
    revokedAt?: true;
    createdAt?: true;
    updatedAt?: true;
};
export type JobManagerCountAggregateInputType = {
    id?: true;
    publicId?: true;
    jobId?: true;
    accountId?: true;
    phone?: true;
    name?: true;
    invitedByAccountId?: true;
    revokedAt?: true;
    createdAt?: true;
    updatedAt?: true;
    _all?: true;
};
export type JobManagerAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.JobManagerWhereInput;
    orderBy?: Prisma.JobManagerOrderByWithRelationInput | Prisma.JobManagerOrderByWithRelationInput[];
    cursor?: Prisma.JobManagerWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | JobManagerCountAggregateInputType;
    _avg?: JobManagerAvgAggregateInputType;
    _sum?: JobManagerSumAggregateInputType;
    _min?: JobManagerMinAggregateInputType;
    _max?: JobManagerMaxAggregateInputType;
};
export type GetJobManagerAggregateType<T extends JobManagerAggregateArgs> = {
    [P in keyof T & keyof AggregateJobManager]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregateJobManager[P]> : Prisma.GetScalarType<T[P], AggregateJobManager[P]>;
};
export type JobManagerGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.JobManagerWhereInput;
    orderBy?: Prisma.JobManagerOrderByWithAggregationInput | Prisma.JobManagerOrderByWithAggregationInput[];
    by: Prisma.JobManagerScalarFieldEnum[] | Prisma.JobManagerScalarFieldEnum;
    having?: Prisma.JobManagerScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: JobManagerCountAggregateInputType | true;
    _avg?: JobManagerAvgAggregateInputType;
    _sum?: JobManagerSumAggregateInputType;
    _min?: JobManagerMinAggregateInputType;
    _max?: JobManagerMaxAggregateInputType;
};
export type JobManagerGroupByOutputType = {
    id: bigint;
    publicId: string;
    jobId: bigint;
    accountId: bigint | null;
    phone: string;
    name: string;
    invitedByAccountId: bigint;
    revokedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    _count: JobManagerCountAggregateOutputType | null;
    _avg: JobManagerAvgAggregateOutputType | null;
    _sum: JobManagerSumAggregateOutputType | null;
    _min: JobManagerMinAggregateOutputType | null;
    _max: JobManagerMaxAggregateOutputType | null;
};
export type GetJobManagerGroupByPayload<T extends JobManagerGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<JobManagerGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof JobManagerGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], JobManagerGroupByOutputType[P]> : Prisma.GetScalarType<T[P], JobManagerGroupByOutputType[P]>;
}>>;
export type JobManagerWhereInput = {
    AND?: Prisma.JobManagerWhereInput | Prisma.JobManagerWhereInput[];
    OR?: Prisma.JobManagerWhereInput[];
    NOT?: Prisma.JobManagerWhereInput | Prisma.JobManagerWhereInput[];
    id?: Prisma.BigIntFilter<"JobManager"> | bigint | number;
    publicId?: Prisma.StringFilter<"JobManager"> | string;
    jobId?: Prisma.BigIntFilter<"JobManager"> | bigint | number;
    accountId?: Prisma.BigIntNullableFilter<"JobManager"> | bigint | number | null;
    phone?: Prisma.StringFilter<"JobManager"> | string;
    name?: Prisma.StringFilter<"JobManager"> | string;
    invitedByAccountId?: Prisma.BigIntFilter<"JobManager"> | bigint | number;
    revokedAt?: Prisma.DateTimeNullableFilter<"JobManager"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"JobManager"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"JobManager"> | Date | string;
    job?: Prisma.XOR<Prisma.JobScalarRelationFilter, Prisma.JobWhereInput>;
    account?: Prisma.XOR<Prisma.AccountNullableScalarRelationFilter, Prisma.AccountWhereInput> | null;
};
export type JobManagerOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    jobId?: Prisma.SortOrder;
    accountId?: Prisma.SortOrderInput | Prisma.SortOrder;
    phone?: Prisma.SortOrder;
    name?: Prisma.SortOrder;
    invitedByAccountId?: Prisma.SortOrder;
    revokedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
    job?: Prisma.JobOrderByWithRelationInput;
    account?: Prisma.AccountOrderByWithRelationInput;
    _relevance?: Prisma.JobManagerOrderByRelevanceInput;
};
export type JobManagerWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number;
    publicId?: string;
    jobId_phone?: Prisma.JobManagerJobIdPhoneCompoundUniqueInput;
    AND?: Prisma.JobManagerWhereInput | Prisma.JobManagerWhereInput[];
    OR?: Prisma.JobManagerWhereInput[];
    NOT?: Prisma.JobManagerWhereInput | Prisma.JobManagerWhereInput[];
    jobId?: Prisma.BigIntFilter<"JobManager"> | bigint | number;
    accountId?: Prisma.BigIntNullableFilter<"JobManager"> | bigint | number | null;
    phone?: Prisma.StringFilter<"JobManager"> | string;
    name?: Prisma.StringFilter<"JobManager"> | string;
    invitedByAccountId?: Prisma.BigIntFilter<"JobManager"> | bigint | number;
    revokedAt?: Prisma.DateTimeNullableFilter<"JobManager"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"JobManager"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"JobManager"> | Date | string;
    job?: Prisma.XOR<Prisma.JobScalarRelationFilter, Prisma.JobWhereInput>;
    account?: Prisma.XOR<Prisma.AccountNullableScalarRelationFilter, Prisma.AccountWhereInput> | null;
}, "id" | "publicId" | "jobId_phone">;
export type JobManagerOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    jobId?: Prisma.SortOrder;
    accountId?: Prisma.SortOrderInput | Prisma.SortOrder;
    phone?: Prisma.SortOrder;
    name?: Prisma.SortOrder;
    invitedByAccountId?: Prisma.SortOrder;
    revokedAt?: Prisma.SortOrderInput | Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
    _count?: Prisma.JobManagerCountOrderByAggregateInput;
    _avg?: Prisma.JobManagerAvgOrderByAggregateInput;
    _max?: Prisma.JobManagerMaxOrderByAggregateInput;
    _min?: Prisma.JobManagerMinOrderByAggregateInput;
    _sum?: Prisma.JobManagerSumOrderByAggregateInput;
};
export type JobManagerScalarWhereWithAggregatesInput = {
    AND?: Prisma.JobManagerScalarWhereWithAggregatesInput | Prisma.JobManagerScalarWhereWithAggregatesInput[];
    OR?: Prisma.JobManagerScalarWhereWithAggregatesInput[];
    NOT?: Prisma.JobManagerScalarWhereWithAggregatesInput | Prisma.JobManagerScalarWhereWithAggregatesInput[];
    id?: Prisma.BigIntWithAggregatesFilter<"JobManager"> | bigint | number;
    publicId?: Prisma.StringWithAggregatesFilter<"JobManager"> | string;
    jobId?: Prisma.BigIntWithAggregatesFilter<"JobManager"> | bigint | number;
    accountId?: Prisma.BigIntNullableWithAggregatesFilter<"JobManager"> | bigint | number | null;
    phone?: Prisma.StringWithAggregatesFilter<"JobManager"> | string;
    name?: Prisma.StringWithAggregatesFilter<"JobManager"> | string;
    invitedByAccountId?: Prisma.BigIntWithAggregatesFilter<"JobManager"> | bigint | number;
    revokedAt?: Prisma.DateTimeNullableWithAggregatesFilter<"JobManager"> | Date | string | null;
    createdAt?: Prisma.DateTimeWithAggregatesFilter<"JobManager"> | Date | string;
    updatedAt?: Prisma.DateTimeWithAggregatesFilter<"JobManager"> | Date | string;
};
export type JobManagerCreateInput = {
    id?: bigint | number;
    publicId?: string;
    phone: string;
    name: string;
    invitedByAccountId: bigint | number;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    job: Prisma.JobCreateNestedOneWithoutManagersInput;
    account?: Prisma.AccountCreateNestedOneWithoutManagedJobsInput;
};
export type JobManagerUncheckedCreateInput = {
    id?: bigint | number;
    publicId?: string;
    jobId: bigint | number;
    accountId?: bigint | number | null;
    phone: string;
    name: string;
    invitedByAccountId: bigint | number;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type JobManagerUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    phone?: Prisma.StringFieldUpdateOperationsInput | string;
    name?: Prisma.StringFieldUpdateOperationsInput | string;
    invitedByAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    job?: Prisma.JobUpdateOneRequiredWithoutManagersNestedInput;
    account?: Prisma.AccountUpdateOneWithoutManagedJobsNestedInput;
};
export type JobManagerUncheckedUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    jobId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    accountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    phone?: Prisma.StringFieldUpdateOperationsInput | string;
    name?: Prisma.StringFieldUpdateOperationsInput | string;
    invitedByAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type JobManagerCreateManyInput = {
    id?: bigint | number;
    publicId?: string;
    jobId: bigint | number;
    accountId?: bigint | number | null;
    phone: string;
    name: string;
    invitedByAccountId: bigint | number;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type JobManagerUpdateManyMutationInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    phone?: Prisma.StringFieldUpdateOperationsInput | string;
    name?: Prisma.StringFieldUpdateOperationsInput | string;
    invitedByAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type JobManagerUncheckedUpdateManyInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    jobId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    accountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    phone?: Prisma.StringFieldUpdateOperationsInput | string;
    name?: Prisma.StringFieldUpdateOperationsInput | string;
    invitedByAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type JobManagerListRelationFilter = {
    every?: Prisma.JobManagerWhereInput;
    some?: Prisma.JobManagerWhereInput;
    none?: Prisma.JobManagerWhereInput;
};
export type JobManagerOrderByRelationAggregateInput = {
    _count?: Prisma.SortOrder;
};
export type JobManagerOrderByRelevanceInput = {
    fields: Prisma.JobManagerOrderByRelevanceFieldEnum | Prisma.JobManagerOrderByRelevanceFieldEnum[];
    sort: Prisma.SortOrder;
    search: string;
};
export type JobManagerJobIdPhoneCompoundUniqueInput = {
    jobId: bigint | number;
    phone: string;
};
export type JobManagerCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    jobId?: Prisma.SortOrder;
    accountId?: Prisma.SortOrder;
    phone?: Prisma.SortOrder;
    name?: Prisma.SortOrder;
    invitedByAccountId?: Prisma.SortOrder;
    revokedAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type JobManagerAvgOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    jobId?: Prisma.SortOrder;
    accountId?: Prisma.SortOrder;
    invitedByAccountId?: Prisma.SortOrder;
};
export type JobManagerMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    jobId?: Prisma.SortOrder;
    accountId?: Prisma.SortOrder;
    phone?: Prisma.SortOrder;
    name?: Prisma.SortOrder;
    invitedByAccountId?: Prisma.SortOrder;
    revokedAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type JobManagerMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    jobId?: Prisma.SortOrder;
    accountId?: Prisma.SortOrder;
    phone?: Prisma.SortOrder;
    name?: Prisma.SortOrder;
    invitedByAccountId?: Prisma.SortOrder;
    revokedAt?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type JobManagerSumOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    jobId?: Prisma.SortOrder;
    accountId?: Prisma.SortOrder;
    invitedByAccountId?: Prisma.SortOrder;
};
export type JobManagerCreateNestedManyWithoutAccountInput = {
    create?: Prisma.XOR<Prisma.JobManagerCreateWithoutAccountInput, Prisma.JobManagerUncheckedCreateWithoutAccountInput> | Prisma.JobManagerCreateWithoutAccountInput[] | Prisma.JobManagerUncheckedCreateWithoutAccountInput[];
    connectOrCreate?: Prisma.JobManagerCreateOrConnectWithoutAccountInput | Prisma.JobManagerCreateOrConnectWithoutAccountInput[];
    createMany?: Prisma.JobManagerCreateManyAccountInputEnvelope;
    connect?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
};
export type JobManagerUncheckedCreateNestedManyWithoutAccountInput = {
    create?: Prisma.XOR<Prisma.JobManagerCreateWithoutAccountInput, Prisma.JobManagerUncheckedCreateWithoutAccountInput> | Prisma.JobManagerCreateWithoutAccountInput[] | Prisma.JobManagerUncheckedCreateWithoutAccountInput[];
    connectOrCreate?: Prisma.JobManagerCreateOrConnectWithoutAccountInput | Prisma.JobManagerCreateOrConnectWithoutAccountInput[];
    createMany?: Prisma.JobManagerCreateManyAccountInputEnvelope;
    connect?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
};
export type JobManagerUpdateManyWithoutAccountNestedInput = {
    create?: Prisma.XOR<Prisma.JobManagerCreateWithoutAccountInput, Prisma.JobManagerUncheckedCreateWithoutAccountInput> | Prisma.JobManagerCreateWithoutAccountInput[] | Prisma.JobManagerUncheckedCreateWithoutAccountInput[];
    connectOrCreate?: Prisma.JobManagerCreateOrConnectWithoutAccountInput | Prisma.JobManagerCreateOrConnectWithoutAccountInput[];
    upsert?: Prisma.JobManagerUpsertWithWhereUniqueWithoutAccountInput | Prisma.JobManagerUpsertWithWhereUniqueWithoutAccountInput[];
    createMany?: Prisma.JobManagerCreateManyAccountInputEnvelope;
    set?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
    disconnect?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
    delete?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
    connect?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
    update?: Prisma.JobManagerUpdateWithWhereUniqueWithoutAccountInput | Prisma.JobManagerUpdateWithWhereUniqueWithoutAccountInput[];
    updateMany?: Prisma.JobManagerUpdateManyWithWhereWithoutAccountInput | Prisma.JobManagerUpdateManyWithWhereWithoutAccountInput[];
    deleteMany?: Prisma.JobManagerScalarWhereInput | Prisma.JobManagerScalarWhereInput[];
};
export type JobManagerUncheckedUpdateManyWithoutAccountNestedInput = {
    create?: Prisma.XOR<Prisma.JobManagerCreateWithoutAccountInput, Prisma.JobManagerUncheckedCreateWithoutAccountInput> | Prisma.JobManagerCreateWithoutAccountInput[] | Prisma.JobManagerUncheckedCreateWithoutAccountInput[];
    connectOrCreate?: Prisma.JobManagerCreateOrConnectWithoutAccountInput | Prisma.JobManagerCreateOrConnectWithoutAccountInput[];
    upsert?: Prisma.JobManagerUpsertWithWhereUniqueWithoutAccountInput | Prisma.JobManagerUpsertWithWhereUniqueWithoutAccountInput[];
    createMany?: Prisma.JobManagerCreateManyAccountInputEnvelope;
    set?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
    disconnect?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
    delete?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
    connect?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
    update?: Prisma.JobManagerUpdateWithWhereUniqueWithoutAccountInput | Prisma.JobManagerUpdateWithWhereUniqueWithoutAccountInput[];
    updateMany?: Prisma.JobManagerUpdateManyWithWhereWithoutAccountInput | Prisma.JobManagerUpdateManyWithWhereWithoutAccountInput[];
    deleteMany?: Prisma.JobManagerScalarWhereInput | Prisma.JobManagerScalarWhereInput[];
};
export type JobManagerCreateNestedManyWithoutJobInput = {
    create?: Prisma.XOR<Prisma.JobManagerCreateWithoutJobInput, Prisma.JobManagerUncheckedCreateWithoutJobInput> | Prisma.JobManagerCreateWithoutJobInput[] | Prisma.JobManagerUncheckedCreateWithoutJobInput[];
    connectOrCreate?: Prisma.JobManagerCreateOrConnectWithoutJobInput | Prisma.JobManagerCreateOrConnectWithoutJobInput[];
    createMany?: Prisma.JobManagerCreateManyJobInputEnvelope;
    connect?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
};
export type JobManagerUncheckedCreateNestedManyWithoutJobInput = {
    create?: Prisma.XOR<Prisma.JobManagerCreateWithoutJobInput, Prisma.JobManagerUncheckedCreateWithoutJobInput> | Prisma.JobManagerCreateWithoutJobInput[] | Prisma.JobManagerUncheckedCreateWithoutJobInput[];
    connectOrCreate?: Prisma.JobManagerCreateOrConnectWithoutJobInput | Prisma.JobManagerCreateOrConnectWithoutJobInput[];
    createMany?: Prisma.JobManagerCreateManyJobInputEnvelope;
    connect?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
};
export type JobManagerUpdateManyWithoutJobNestedInput = {
    create?: Prisma.XOR<Prisma.JobManagerCreateWithoutJobInput, Prisma.JobManagerUncheckedCreateWithoutJobInput> | Prisma.JobManagerCreateWithoutJobInput[] | Prisma.JobManagerUncheckedCreateWithoutJobInput[];
    connectOrCreate?: Prisma.JobManagerCreateOrConnectWithoutJobInput | Prisma.JobManagerCreateOrConnectWithoutJobInput[];
    upsert?: Prisma.JobManagerUpsertWithWhereUniqueWithoutJobInput | Prisma.JobManagerUpsertWithWhereUniqueWithoutJobInput[];
    createMany?: Prisma.JobManagerCreateManyJobInputEnvelope;
    set?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
    disconnect?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
    delete?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
    connect?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
    update?: Prisma.JobManagerUpdateWithWhereUniqueWithoutJobInput | Prisma.JobManagerUpdateWithWhereUniqueWithoutJobInput[];
    updateMany?: Prisma.JobManagerUpdateManyWithWhereWithoutJobInput | Prisma.JobManagerUpdateManyWithWhereWithoutJobInput[];
    deleteMany?: Prisma.JobManagerScalarWhereInput | Prisma.JobManagerScalarWhereInput[];
};
export type JobManagerUncheckedUpdateManyWithoutJobNestedInput = {
    create?: Prisma.XOR<Prisma.JobManagerCreateWithoutJobInput, Prisma.JobManagerUncheckedCreateWithoutJobInput> | Prisma.JobManagerCreateWithoutJobInput[] | Prisma.JobManagerUncheckedCreateWithoutJobInput[];
    connectOrCreate?: Prisma.JobManagerCreateOrConnectWithoutJobInput | Prisma.JobManagerCreateOrConnectWithoutJobInput[];
    upsert?: Prisma.JobManagerUpsertWithWhereUniqueWithoutJobInput | Prisma.JobManagerUpsertWithWhereUniqueWithoutJobInput[];
    createMany?: Prisma.JobManagerCreateManyJobInputEnvelope;
    set?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
    disconnect?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
    delete?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
    connect?: Prisma.JobManagerWhereUniqueInput | Prisma.JobManagerWhereUniqueInput[];
    update?: Prisma.JobManagerUpdateWithWhereUniqueWithoutJobInput | Prisma.JobManagerUpdateWithWhereUniqueWithoutJobInput[];
    updateMany?: Prisma.JobManagerUpdateManyWithWhereWithoutJobInput | Prisma.JobManagerUpdateManyWithWhereWithoutJobInput[];
    deleteMany?: Prisma.JobManagerScalarWhereInput | Prisma.JobManagerScalarWhereInput[];
};
export type JobManagerCreateWithoutAccountInput = {
    id?: bigint | number;
    publicId?: string;
    phone: string;
    name: string;
    invitedByAccountId: bigint | number;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    job: Prisma.JobCreateNestedOneWithoutManagersInput;
};
export type JobManagerUncheckedCreateWithoutAccountInput = {
    id?: bigint | number;
    publicId?: string;
    jobId: bigint | number;
    phone: string;
    name: string;
    invitedByAccountId: bigint | number;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type JobManagerCreateOrConnectWithoutAccountInput = {
    where: Prisma.JobManagerWhereUniqueInput;
    create: Prisma.XOR<Prisma.JobManagerCreateWithoutAccountInput, Prisma.JobManagerUncheckedCreateWithoutAccountInput>;
};
export type JobManagerCreateManyAccountInputEnvelope = {
    data: Prisma.JobManagerCreateManyAccountInput | Prisma.JobManagerCreateManyAccountInput[];
    skipDuplicates?: boolean;
};
export type JobManagerUpsertWithWhereUniqueWithoutAccountInput = {
    where: Prisma.JobManagerWhereUniqueInput;
    update: Prisma.XOR<Prisma.JobManagerUpdateWithoutAccountInput, Prisma.JobManagerUncheckedUpdateWithoutAccountInput>;
    create: Prisma.XOR<Prisma.JobManagerCreateWithoutAccountInput, Prisma.JobManagerUncheckedCreateWithoutAccountInput>;
};
export type JobManagerUpdateWithWhereUniqueWithoutAccountInput = {
    where: Prisma.JobManagerWhereUniqueInput;
    data: Prisma.XOR<Prisma.JobManagerUpdateWithoutAccountInput, Prisma.JobManagerUncheckedUpdateWithoutAccountInput>;
};
export type JobManagerUpdateManyWithWhereWithoutAccountInput = {
    where: Prisma.JobManagerScalarWhereInput;
    data: Prisma.XOR<Prisma.JobManagerUpdateManyMutationInput, Prisma.JobManagerUncheckedUpdateManyWithoutAccountInput>;
};
export type JobManagerScalarWhereInput = {
    AND?: Prisma.JobManagerScalarWhereInput | Prisma.JobManagerScalarWhereInput[];
    OR?: Prisma.JobManagerScalarWhereInput[];
    NOT?: Prisma.JobManagerScalarWhereInput | Prisma.JobManagerScalarWhereInput[];
    id?: Prisma.BigIntFilter<"JobManager"> | bigint | number;
    publicId?: Prisma.StringFilter<"JobManager"> | string;
    jobId?: Prisma.BigIntFilter<"JobManager"> | bigint | number;
    accountId?: Prisma.BigIntNullableFilter<"JobManager"> | bigint | number | null;
    phone?: Prisma.StringFilter<"JobManager"> | string;
    name?: Prisma.StringFilter<"JobManager"> | string;
    invitedByAccountId?: Prisma.BigIntFilter<"JobManager"> | bigint | number;
    revokedAt?: Prisma.DateTimeNullableFilter<"JobManager"> | Date | string | null;
    createdAt?: Prisma.DateTimeFilter<"JobManager"> | Date | string;
    updatedAt?: Prisma.DateTimeFilter<"JobManager"> | Date | string;
};
export type JobManagerCreateWithoutJobInput = {
    id?: bigint | number;
    publicId?: string;
    phone: string;
    name: string;
    invitedByAccountId: bigint | number;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
    account?: Prisma.AccountCreateNestedOneWithoutManagedJobsInput;
};
export type JobManagerUncheckedCreateWithoutJobInput = {
    id?: bigint | number;
    publicId?: string;
    accountId?: bigint | number | null;
    phone: string;
    name: string;
    invitedByAccountId: bigint | number;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type JobManagerCreateOrConnectWithoutJobInput = {
    where: Prisma.JobManagerWhereUniqueInput;
    create: Prisma.XOR<Prisma.JobManagerCreateWithoutJobInput, Prisma.JobManagerUncheckedCreateWithoutJobInput>;
};
export type JobManagerCreateManyJobInputEnvelope = {
    data: Prisma.JobManagerCreateManyJobInput | Prisma.JobManagerCreateManyJobInput[];
    skipDuplicates?: boolean;
};
export type JobManagerUpsertWithWhereUniqueWithoutJobInput = {
    where: Prisma.JobManagerWhereUniqueInput;
    update: Prisma.XOR<Prisma.JobManagerUpdateWithoutJobInput, Prisma.JobManagerUncheckedUpdateWithoutJobInput>;
    create: Prisma.XOR<Prisma.JobManagerCreateWithoutJobInput, Prisma.JobManagerUncheckedCreateWithoutJobInput>;
};
export type JobManagerUpdateWithWhereUniqueWithoutJobInput = {
    where: Prisma.JobManagerWhereUniqueInput;
    data: Prisma.XOR<Prisma.JobManagerUpdateWithoutJobInput, Prisma.JobManagerUncheckedUpdateWithoutJobInput>;
};
export type JobManagerUpdateManyWithWhereWithoutJobInput = {
    where: Prisma.JobManagerScalarWhereInput;
    data: Prisma.XOR<Prisma.JobManagerUpdateManyMutationInput, Prisma.JobManagerUncheckedUpdateManyWithoutJobInput>;
};
export type JobManagerCreateManyAccountInput = {
    id?: bigint | number;
    publicId?: string;
    jobId: bigint | number;
    phone: string;
    name: string;
    invitedByAccountId: bigint | number;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type JobManagerUpdateWithoutAccountInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    phone?: Prisma.StringFieldUpdateOperationsInput | string;
    name?: Prisma.StringFieldUpdateOperationsInput | string;
    invitedByAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    job?: Prisma.JobUpdateOneRequiredWithoutManagersNestedInput;
};
export type JobManagerUncheckedUpdateWithoutAccountInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    jobId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    phone?: Prisma.StringFieldUpdateOperationsInput | string;
    name?: Prisma.StringFieldUpdateOperationsInput | string;
    invitedByAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type JobManagerUncheckedUpdateManyWithoutAccountInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    jobId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    phone?: Prisma.StringFieldUpdateOperationsInput | string;
    name?: Prisma.StringFieldUpdateOperationsInput | string;
    invitedByAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type JobManagerCreateManyJobInput = {
    id?: bigint | number;
    publicId?: string;
    accountId?: bigint | number | null;
    phone: string;
    name: string;
    invitedByAccountId: bigint | number;
    revokedAt?: Date | string | null;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};
export type JobManagerUpdateWithoutJobInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    phone?: Prisma.StringFieldUpdateOperationsInput | string;
    name?: Prisma.StringFieldUpdateOperationsInput | string;
    invitedByAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    account?: Prisma.AccountUpdateOneWithoutManagedJobsNestedInput;
};
export type JobManagerUncheckedUpdateWithoutJobInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    accountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    phone?: Prisma.StringFieldUpdateOperationsInput | string;
    name?: Prisma.StringFieldUpdateOperationsInput | string;
    invitedByAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type JobManagerUncheckedUpdateManyWithoutJobInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    accountId?: Prisma.NullableBigIntFieldUpdateOperationsInput | bigint | number | null;
    phone?: Prisma.StringFieldUpdateOperationsInput | string;
    name?: Prisma.StringFieldUpdateOperationsInput | string;
    invitedByAccountId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    revokedAt?: Prisma.NullableDateTimeFieldUpdateOperationsInput | Date | string | null;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type JobManagerSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    publicId?: boolean;
    jobId?: boolean;
    accountId?: boolean;
    phone?: boolean;
    name?: boolean;
    invitedByAccountId?: boolean;
    revokedAt?: boolean;
    createdAt?: boolean;
    updatedAt?: boolean;
    job?: boolean | Prisma.JobDefaultArgs<ExtArgs>;
    account?: boolean | Prisma.JobManager$accountArgs<ExtArgs>;
}, ExtArgs["result"]["jobManager"]>;
export type JobManagerSelectScalar = {
    id?: boolean;
    publicId?: boolean;
    jobId?: boolean;
    accountId?: boolean;
    phone?: boolean;
    name?: boolean;
    invitedByAccountId?: boolean;
    revokedAt?: boolean;
    createdAt?: boolean;
    updatedAt?: boolean;
};
export type JobManagerOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "publicId" | "jobId" | "accountId" | "phone" | "name" | "invitedByAccountId" | "revokedAt" | "createdAt" | "updatedAt", ExtArgs["result"]["jobManager"]>;
export type JobManagerInclude<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    job?: boolean | Prisma.JobDefaultArgs<ExtArgs>;
    account?: boolean | Prisma.JobManager$accountArgs<ExtArgs>;
};
export type $JobManagerPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "JobManager";
    objects: {
        job: Prisma.$JobPayload<ExtArgs>;
        account: Prisma.$AccountPayload<ExtArgs> | null;
    };
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: bigint;
        publicId: string;
        jobId: bigint;
        accountId: bigint | null;
        phone: string;
        name: string;
        invitedByAccountId: bigint;
        revokedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }, ExtArgs["result"]["jobManager"]>;
    composites: {};
};
export type JobManagerGetPayload<S extends boolean | null | undefined | JobManagerDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$JobManagerPayload, S>;
export type JobManagerCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<JobManagerFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: JobManagerCountAggregateInputType | true;
};
export interface JobManagerDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['JobManager'];
        meta: {
            name: 'JobManager';
        };
    };
    findUnique<T extends JobManagerFindUniqueArgs>(args: Prisma.SelectSubset<T, JobManagerFindUniqueArgs<ExtArgs>>): Prisma.Prisma__JobManagerClient<runtime.Types.Result.GetResult<Prisma.$JobManagerPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends JobManagerFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, JobManagerFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__JobManagerClient<runtime.Types.Result.GetResult<Prisma.$JobManagerPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends JobManagerFindFirstArgs>(args?: Prisma.SelectSubset<T, JobManagerFindFirstArgs<ExtArgs>>): Prisma.Prisma__JobManagerClient<runtime.Types.Result.GetResult<Prisma.$JobManagerPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends JobManagerFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, JobManagerFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__JobManagerClient<runtime.Types.Result.GetResult<Prisma.$JobManagerPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends JobManagerFindManyArgs>(args?: Prisma.SelectSubset<T, JobManagerFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$JobManagerPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends JobManagerCreateArgs>(args: Prisma.SelectSubset<T, JobManagerCreateArgs<ExtArgs>>): Prisma.Prisma__JobManagerClient<runtime.Types.Result.GetResult<Prisma.$JobManagerPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends JobManagerCreateManyArgs>(args?: Prisma.SelectSubset<T, JobManagerCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    delete<T extends JobManagerDeleteArgs>(args: Prisma.SelectSubset<T, JobManagerDeleteArgs<ExtArgs>>): Prisma.Prisma__JobManagerClient<runtime.Types.Result.GetResult<Prisma.$JobManagerPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends JobManagerUpdateArgs>(args: Prisma.SelectSubset<T, JobManagerUpdateArgs<ExtArgs>>): Prisma.Prisma__JobManagerClient<runtime.Types.Result.GetResult<Prisma.$JobManagerPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends JobManagerDeleteManyArgs>(args?: Prisma.SelectSubset<T, JobManagerDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends JobManagerUpdateManyArgs>(args: Prisma.SelectSubset<T, JobManagerUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    upsert<T extends JobManagerUpsertArgs>(args: Prisma.SelectSubset<T, JobManagerUpsertArgs<ExtArgs>>): Prisma.Prisma__JobManagerClient<runtime.Types.Result.GetResult<Prisma.$JobManagerPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends JobManagerCountArgs>(args?: Prisma.Subset<T, JobManagerCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], JobManagerCountAggregateOutputType> : number>;
    aggregate<T extends JobManagerAggregateArgs>(args: Prisma.Subset<T, JobManagerAggregateArgs>): Prisma.PrismaPromise<GetJobManagerAggregateType<T>>;
    groupBy<T extends JobManagerGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: JobManagerGroupByArgs['orderBy'];
    } : {
        orderBy?: JobManagerGroupByArgs['orderBy'];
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
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, JobManagerGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetJobManagerGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: JobManagerFieldRefs;
}
export interface Prisma__JobManagerClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    job<T extends Prisma.JobDefaultArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.JobDefaultArgs<ExtArgs>>): Prisma.Prisma__JobClient<runtime.Types.Result.GetResult<Prisma.$JobPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>;
    account<T extends Prisma.JobManager$accountArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.JobManager$accountArgs<ExtArgs>>): Prisma.Prisma__AccountClient<runtime.Types.Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface JobManagerFieldRefs {
    readonly id: Prisma.FieldRef<"JobManager", 'BigInt'>;
    readonly publicId: Prisma.FieldRef<"JobManager", 'String'>;
    readonly jobId: Prisma.FieldRef<"JobManager", 'BigInt'>;
    readonly accountId: Prisma.FieldRef<"JobManager", 'BigInt'>;
    readonly phone: Prisma.FieldRef<"JobManager", 'String'>;
    readonly name: Prisma.FieldRef<"JobManager", 'String'>;
    readonly invitedByAccountId: Prisma.FieldRef<"JobManager", 'BigInt'>;
    readonly revokedAt: Prisma.FieldRef<"JobManager", 'DateTime'>;
    readonly createdAt: Prisma.FieldRef<"JobManager", 'DateTime'>;
    readonly updatedAt: Prisma.FieldRef<"JobManager", 'DateTime'>;
}
export type JobManagerFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.JobManagerSelect<ExtArgs> | null;
    omit?: Prisma.JobManagerOmit<ExtArgs> | null;
    include?: Prisma.JobManagerInclude<ExtArgs> | null;
    where: Prisma.JobManagerWhereUniqueInput;
};
export type JobManagerFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.JobManagerSelect<ExtArgs> | null;
    omit?: Prisma.JobManagerOmit<ExtArgs> | null;
    include?: Prisma.JobManagerInclude<ExtArgs> | null;
    where: Prisma.JobManagerWhereUniqueInput;
};
export type JobManagerFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.JobManagerSelect<ExtArgs> | null;
    omit?: Prisma.JobManagerOmit<ExtArgs> | null;
    include?: Prisma.JobManagerInclude<ExtArgs> | null;
    where?: Prisma.JobManagerWhereInput;
    orderBy?: Prisma.JobManagerOrderByWithRelationInput | Prisma.JobManagerOrderByWithRelationInput[];
    cursor?: Prisma.JobManagerWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.JobManagerScalarFieldEnum | Prisma.JobManagerScalarFieldEnum[];
};
export type JobManagerFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.JobManagerSelect<ExtArgs> | null;
    omit?: Prisma.JobManagerOmit<ExtArgs> | null;
    include?: Prisma.JobManagerInclude<ExtArgs> | null;
    where?: Prisma.JobManagerWhereInput;
    orderBy?: Prisma.JobManagerOrderByWithRelationInput | Prisma.JobManagerOrderByWithRelationInput[];
    cursor?: Prisma.JobManagerWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.JobManagerScalarFieldEnum | Prisma.JobManagerScalarFieldEnum[];
};
export type JobManagerFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.JobManagerSelect<ExtArgs> | null;
    omit?: Prisma.JobManagerOmit<ExtArgs> | null;
    include?: Prisma.JobManagerInclude<ExtArgs> | null;
    where?: Prisma.JobManagerWhereInput;
    orderBy?: Prisma.JobManagerOrderByWithRelationInput | Prisma.JobManagerOrderByWithRelationInput[];
    cursor?: Prisma.JobManagerWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.JobManagerScalarFieldEnum | Prisma.JobManagerScalarFieldEnum[];
};
export type JobManagerCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.JobManagerSelect<ExtArgs> | null;
    omit?: Prisma.JobManagerOmit<ExtArgs> | null;
    include?: Prisma.JobManagerInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.JobManagerCreateInput, Prisma.JobManagerUncheckedCreateInput>;
};
export type JobManagerCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.JobManagerCreateManyInput | Prisma.JobManagerCreateManyInput[];
    skipDuplicates?: boolean;
};
export type JobManagerUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.JobManagerSelect<ExtArgs> | null;
    omit?: Prisma.JobManagerOmit<ExtArgs> | null;
    include?: Prisma.JobManagerInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.JobManagerUpdateInput, Prisma.JobManagerUncheckedUpdateInput>;
    where: Prisma.JobManagerWhereUniqueInput;
};
export type JobManagerUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.JobManagerUpdateManyMutationInput, Prisma.JobManagerUncheckedUpdateManyInput>;
    where?: Prisma.JobManagerWhereInput;
    limit?: number;
};
export type JobManagerUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.JobManagerSelect<ExtArgs> | null;
    omit?: Prisma.JobManagerOmit<ExtArgs> | null;
    include?: Prisma.JobManagerInclude<ExtArgs> | null;
    where: Prisma.JobManagerWhereUniqueInput;
    create: Prisma.XOR<Prisma.JobManagerCreateInput, Prisma.JobManagerUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.JobManagerUpdateInput, Prisma.JobManagerUncheckedUpdateInput>;
};
export type JobManagerDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.JobManagerSelect<ExtArgs> | null;
    omit?: Prisma.JobManagerOmit<ExtArgs> | null;
    include?: Prisma.JobManagerInclude<ExtArgs> | null;
    where: Prisma.JobManagerWhereUniqueInput;
};
export type JobManagerDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.JobManagerWhereInput;
    limit?: number;
};
export type JobManager$accountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.AccountSelect<ExtArgs> | null;
    omit?: Prisma.AccountOmit<ExtArgs> | null;
    include?: Prisma.AccountInclude<ExtArgs> | null;
    where?: Prisma.AccountWhereInput;
};
export type JobManagerDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.JobManagerSelect<ExtArgs> | null;
    omit?: Prisma.JobManagerOmit<ExtArgs> | null;
    include?: Prisma.JobManagerInclude<ExtArgs> | null;
};
