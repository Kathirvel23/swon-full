import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type LedgerEntryModel = runtime.Types.Result.DefaultSelection<Prisma.$LedgerEntryPayload>;
export type AggregateLedgerEntry = {
    _count: LedgerEntryCountAggregateOutputType | null;
    _avg: LedgerEntryAvgAggregateOutputType | null;
    _sum: LedgerEntrySumAggregateOutputType | null;
    _min: LedgerEntryMinAggregateOutputType | null;
    _max: LedgerEntryMaxAggregateOutputType | null;
};
export type LedgerEntryAvgAggregateOutputType = {
    id: number | null;
    eventId: number | null;
    amountPaise: number | null;
};
export type LedgerEntrySumAggregateOutputType = {
    id: bigint | null;
    eventId: bigint | null;
    amountPaise: bigint | null;
};
export type LedgerEntryMinAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    eventId: bigint | null;
    accountCode: string | null;
    direction: string | null;
    amountPaise: bigint | null;
    currency: string | null;
    createdAt: Date | null;
};
export type LedgerEntryMaxAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    eventId: bigint | null;
    accountCode: string | null;
    direction: string | null;
    amountPaise: bigint | null;
    currency: string | null;
    createdAt: Date | null;
};
export type LedgerEntryCountAggregateOutputType = {
    id: number;
    publicId: number;
    eventId: number;
    accountCode: number;
    direction: number;
    amountPaise: number;
    currency: number;
    createdAt: number;
    _all: number;
};
export type LedgerEntryAvgAggregateInputType = {
    id?: true;
    eventId?: true;
    amountPaise?: true;
};
export type LedgerEntrySumAggregateInputType = {
    id?: true;
    eventId?: true;
    amountPaise?: true;
};
export type LedgerEntryMinAggregateInputType = {
    id?: true;
    publicId?: true;
    eventId?: true;
    accountCode?: true;
    direction?: true;
    amountPaise?: true;
    currency?: true;
    createdAt?: true;
};
export type LedgerEntryMaxAggregateInputType = {
    id?: true;
    publicId?: true;
    eventId?: true;
    accountCode?: true;
    direction?: true;
    amountPaise?: true;
    currency?: true;
    createdAt?: true;
};
export type LedgerEntryCountAggregateInputType = {
    id?: true;
    publicId?: true;
    eventId?: true;
    accountCode?: true;
    direction?: true;
    amountPaise?: true;
    currency?: true;
    createdAt?: true;
    _all?: true;
};
export type LedgerEntryAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.LedgerEntryWhereInput;
    orderBy?: Prisma.LedgerEntryOrderByWithRelationInput | Prisma.LedgerEntryOrderByWithRelationInput[];
    cursor?: Prisma.LedgerEntryWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | LedgerEntryCountAggregateInputType;
    _avg?: LedgerEntryAvgAggregateInputType;
    _sum?: LedgerEntrySumAggregateInputType;
    _min?: LedgerEntryMinAggregateInputType;
    _max?: LedgerEntryMaxAggregateInputType;
};
export type GetLedgerEntryAggregateType<T extends LedgerEntryAggregateArgs> = {
    [P in keyof T & keyof AggregateLedgerEntry]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregateLedgerEntry[P]> : Prisma.GetScalarType<T[P], AggregateLedgerEntry[P]>;
};
export type LedgerEntryGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.LedgerEntryWhereInput;
    orderBy?: Prisma.LedgerEntryOrderByWithAggregationInput | Prisma.LedgerEntryOrderByWithAggregationInput[];
    by: Prisma.LedgerEntryScalarFieldEnum[] | Prisma.LedgerEntryScalarFieldEnum;
    having?: Prisma.LedgerEntryScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: LedgerEntryCountAggregateInputType | true;
    _avg?: LedgerEntryAvgAggregateInputType;
    _sum?: LedgerEntrySumAggregateInputType;
    _min?: LedgerEntryMinAggregateInputType;
    _max?: LedgerEntryMaxAggregateInputType;
};
export type LedgerEntryGroupByOutputType = {
    id: bigint;
    publicId: string;
    eventId: bigint;
    accountCode: string;
    direction: string;
    amountPaise: bigint;
    currency: string;
    createdAt: Date;
    _count: LedgerEntryCountAggregateOutputType | null;
    _avg: LedgerEntryAvgAggregateOutputType | null;
    _sum: LedgerEntrySumAggregateOutputType | null;
    _min: LedgerEntryMinAggregateOutputType | null;
    _max: LedgerEntryMaxAggregateOutputType | null;
};
export type GetLedgerEntryGroupByPayload<T extends LedgerEntryGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<LedgerEntryGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof LedgerEntryGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], LedgerEntryGroupByOutputType[P]> : Prisma.GetScalarType<T[P], LedgerEntryGroupByOutputType[P]>;
}>>;
export type LedgerEntryWhereInput = {
    AND?: Prisma.LedgerEntryWhereInput | Prisma.LedgerEntryWhereInput[];
    OR?: Prisma.LedgerEntryWhereInput[];
    NOT?: Prisma.LedgerEntryWhereInput | Prisma.LedgerEntryWhereInput[];
    id?: Prisma.BigIntFilter<"LedgerEntry"> | bigint | number;
    publicId?: Prisma.StringFilter<"LedgerEntry"> | string;
    eventId?: Prisma.BigIntFilter<"LedgerEntry"> | bigint | number;
    accountCode?: Prisma.StringFilter<"LedgerEntry"> | string;
    direction?: Prisma.StringFilter<"LedgerEntry"> | string;
    amountPaise?: Prisma.BigIntFilter<"LedgerEntry"> | bigint | number;
    currency?: Prisma.StringFilter<"LedgerEntry"> | string;
    createdAt?: Prisma.DateTimeFilter<"LedgerEntry"> | Date | string;
    event?: Prisma.XOR<Prisma.LedgerEventScalarRelationFilter, Prisma.LedgerEventWhereInput>;
};
export type LedgerEntryOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    eventId?: Prisma.SortOrder;
    accountCode?: Prisma.SortOrder;
    direction?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    currency?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    event?: Prisma.LedgerEventOrderByWithRelationInput;
    _relevance?: Prisma.LedgerEntryOrderByRelevanceInput;
};
export type LedgerEntryWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number;
    publicId?: string;
    AND?: Prisma.LedgerEntryWhereInput | Prisma.LedgerEntryWhereInput[];
    OR?: Prisma.LedgerEntryWhereInput[];
    NOT?: Prisma.LedgerEntryWhereInput | Prisma.LedgerEntryWhereInput[];
    eventId?: Prisma.BigIntFilter<"LedgerEntry"> | bigint | number;
    accountCode?: Prisma.StringFilter<"LedgerEntry"> | string;
    direction?: Prisma.StringFilter<"LedgerEntry"> | string;
    amountPaise?: Prisma.BigIntFilter<"LedgerEntry"> | bigint | number;
    currency?: Prisma.StringFilter<"LedgerEntry"> | string;
    createdAt?: Prisma.DateTimeFilter<"LedgerEntry"> | Date | string;
    event?: Prisma.XOR<Prisma.LedgerEventScalarRelationFilter, Prisma.LedgerEventWhereInput>;
}, "id" | "publicId">;
export type LedgerEntryOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    eventId?: Prisma.SortOrder;
    accountCode?: Prisma.SortOrder;
    direction?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    currency?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    _count?: Prisma.LedgerEntryCountOrderByAggregateInput;
    _avg?: Prisma.LedgerEntryAvgOrderByAggregateInput;
    _max?: Prisma.LedgerEntryMaxOrderByAggregateInput;
    _min?: Prisma.LedgerEntryMinOrderByAggregateInput;
    _sum?: Prisma.LedgerEntrySumOrderByAggregateInput;
};
export type LedgerEntryScalarWhereWithAggregatesInput = {
    AND?: Prisma.LedgerEntryScalarWhereWithAggregatesInput | Prisma.LedgerEntryScalarWhereWithAggregatesInput[];
    OR?: Prisma.LedgerEntryScalarWhereWithAggregatesInput[];
    NOT?: Prisma.LedgerEntryScalarWhereWithAggregatesInput | Prisma.LedgerEntryScalarWhereWithAggregatesInput[];
    id?: Prisma.BigIntWithAggregatesFilter<"LedgerEntry"> | bigint | number;
    publicId?: Prisma.StringWithAggregatesFilter<"LedgerEntry"> | string;
    eventId?: Prisma.BigIntWithAggregatesFilter<"LedgerEntry"> | bigint | number;
    accountCode?: Prisma.StringWithAggregatesFilter<"LedgerEntry"> | string;
    direction?: Prisma.StringWithAggregatesFilter<"LedgerEntry"> | string;
    amountPaise?: Prisma.BigIntWithAggregatesFilter<"LedgerEntry"> | bigint | number;
    currency?: Prisma.StringWithAggregatesFilter<"LedgerEntry"> | string;
    createdAt?: Prisma.DateTimeWithAggregatesFilter<"LedgerEntry"> | Date | string;
};
export type LedgerEntryCreateInput = {
    id?: bigint | number;
    publicId?: string;
    accountCode: string;
    direction: string;
    amountPaise: bigint | number;
    currency?: string;
    createdAt?: Date | string;
    event: Prisma.LedgerEventCreateNestedOneWithoutEntriesInput;
};
export type LedgerEntryUncheckedCreateInput = {
    id?: bigint | number;
    publicId?: string;
    eventId: bigint | number;
    accountCode: string;
    direction: string;
    amountPaise: bigint | number;
    currency?: string;
    createdAt?: Date | string;
};
export type LedgerEntryUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    accountCode?: Prisma.StringFieldUpdateOperationsInput | string;
    direction?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    currency?: Prisma.StringFieldUpdateOperationsInput | string;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    event?: Prisma.LedgerEventUpdateOneRequiredWithoutEntriesNestedInput;
};
export type LedgerEntryUncheckedUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    eventId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    accountCode?: Prisma.StringFieldUpdateOperationsInput | string;
    direction?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    currency?: Prisma.StringFieldUpdateOperationsInput | string;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type LedgerEntryCreateManyInput = {
    id?: bigint | number;
    publicId?: string;
    eventId: bigint | number;
    accountCode: string;
    direction: string;
    amountPaise: bigint | number;
    currency?: string;
    createdAt?: Date | string;
};
export type LedgerEntryUpdateManyMutationInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    accountCode?: Prisma.StringFieldUpdateOperationsInput | string;
    direction?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    currency?: Prisma.StringFieldUpdateOperationsInput | string;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type LedgerEntryUncheckedUpdateManyInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    eventId?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    accountCode?: Prisma.StringFieldUpdateOperationsInput | string;
    direction?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    currency?: Prisma.StringFieldUpdateOperationsInput | string;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type LedgerEntryListRelationFilter = {
    every?: Prisma.LedgerEntryWhereInput;
    some?: Prisma.LedgerEntryWhereInput;
    none?: Prisma.LedgerEntryWhereInput;
};
export type LedgerEntryOrderByRelationAggregateInput = {
    _count?: Prisma.SortOrder;
};
export type LedgerEntryOrderByRelevanceInput = {
    fields: Prisma.LedgerEntryOrderByRelevanceFieldEnum | Prisma.LedgerEntryOrderByRelevanceFieldEnum[];
    sort: Prisma.SortOrder;
    search: string;
};
export type LedgerEntryCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    eventId?: Prisma.SortOrder;
    accountCode?: Prisma.SortOrder;
    direction?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    currency?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type LedgerEntryAvgOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    eventId?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
};
export type LedgerEntryMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    eventId?: Prisma.SortOrder;
    accountCode?: Prisma.SortOrder;
    direction?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    currency?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type LedgerEntryMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    eventId?: Prisma.SortOrder;
    accountCode?: Prisma.SortOrder;
    direction?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
    currency?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type LedgerEntrySumOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    eventId?: Prisma.SortOrder;
    amountPaise?: Prisma.SortOrder;
};
export type LedgerEntryCreateNestedManyWithoutEventInput = {
    create?: Prisma.XOR<Prisma.LedgerEntryCreateWithoutEventInput, Prisma.LedgerEntryUncheckedCreateWithoutEventInput> | Prisma.LedgerEntryCreateWithoutEventInput[] | Prisma.LedgerEntryUncheckedCreateWithoutEventInput[];
    connectOrCreate?: Prisma.LedgerEntryCreateOrConnectWithoutEventInput | Prisma.LedgerEntryCreateOrConnectWithoutEventInput[];
    createMany?: Prisma.LedgerEntryCreateManyEventInputEnvelope;
    connect?: Prisma.LedgerEntryWhereUniqueInput | Prisma.LedgerEntryWhereUniqueInput[];
};
export type LedgerEntryUncheckedCreateNestedManyWithoutEventInput = {
    create?: Prisma.XOR<Prisma.LedgerEntryCreateWithoutEventInput, Prisma.LedgerEntryUncheckedCreateWithoutEventInput> | Prisma.LedgerEntryCreateWithoutEventInput[] | Prisma.LedgerEntryUncheckedCreateWithoutEventInput[];
    connectOrCreate?: Prisma.LedgerEntryCreateOrConnectWithoutEventInput | Prisma.LedgerEntryCreateOrConnectWithoutEventInput[];
    createMany?: Prisma.LedgerEntryCreateManyEventInputEnvelope;
    connect?: Prisma.LedgerEntryWhereUniqueInput | Prisma.LedgerEntryWhereUniqueInput[];
};
export type LedgerEntryUpdateManyWithoutEventNestedInput = {
    create?: Prisma.XOR<Prisma.LedgerEntryCreateWithoutEventInput, Prisma.LedgerEntryUncheckedCreateWithoutEventInput> | Prisma.LedgerEntryCreateWithoutEventInput[] | Prisma.LedgerEntryUncheckedCreateWithoutEventInput[];
    connectOrCreate?: Prisma.LedgerEntryCreateOrConnectWithoutEventInput | Prisma.LedgerEntryCreateOrConnectWithoutEventInput[];
    upsert?: Prisma.LedgerEntryUpsertWithWhereUniqueWithoutEventInput | Prisma.LedgerEntryUpsertWithWhereUniqueWithoutEventInput[];
    createMany?: Prisma.LedgerEntryCreateManyEventInputEnvelope;
    set?: Prisma.LedgerEntryWhereUniqueInput | Prisma.LedgerEntryWhereUniqueInput[];
    disconnect?: Prisma.LedgerEntryWhereUniqueInput | Prisma.LedgerEntryWhereUniqueInput[];
    delete?: Prisma.LedgerEntryWhereUniqueInput | Prisma.LedgerEntryWhereUniqueInput[];
    connect?: Prisma.LedgerEntryWhereUniqueInput | Prisma.LedgerEntryWhereUniqueInput[];
    update?: Prisma.LedgerEntryUpdateWithWhereUniqueWithoutEventInput | Prisma.LedgerEntryUpdateWithWhereUniqueWithoutEventInput[];
    updateMany?: Prisma.LedgerEntryUpdateManyWithWhereWithoutEventInput | Prisma.LedgerEntryUpdateManyWithWhereWithoutEventInput[];
    deleteMany?: Prisma.LedgerEntryScalarWhereInput | Prisma.LedgerEntryScalarWhereInput[];
};
export type LedgerEntryUncheckedUpdateManyWithoutEventNestedInput = {
    create?: Prisma.XOR<Prisma.LedgerEntryCreateWithoutEventInput, Prisma.LedgerEntryUncheckedCreateWithoutEventInput> | Prisma.LedgerEntryCreateWithoutEventInput[] | Prisma.LedgerEntryUncheckedCreateWithoutEventInput[];
    connectOrCreate?: Prisma.LedgerEntryCreateOrConnectWithoutEventInput | Prisma.LedgerEntryCreateOrConnectWithoutEventInput[];
    upsert?: Prisma.LedgerEntryUpsertWithWhereUniqueWithoutEventInput | Prisma.LedgerEntryUpsertWithWhereUniqueWithoutEventInput[];
    createMany?: Prisma.LedgerEntryCreateManyEventInputEnvelope;
    set?: Prisma.LedgerEntryWhereUniqueInput | Prisma.LedgerEntryWhereUniqueInput[];
    disconnect?: Prisma.LedgerEntryWhereUniqueInput | Prisma.LedgerEntryWhereUniqueInput[];
    delete?: Prisma.LedgerEntryWhereUniqueInput | Prisma.LedgerEntryWhereUniqueInput[];
    connect?: Prisma.LedgerEntryWhereUniqueInput | Prisma.LedgerEntryWhereUniqueInput[];
    update?: Prisma.LedgerEntryUpdateWithWhereUniqueWithoutEventInput | Prisma.LedgerEntryUpdateWithWhereUniqueWithoutEventInput[];
    updateMany?: Prisma.LedgerEntryUpdateManyWithWhereWithoutEventInput | Prisma.LedgerEntryUpdateManyWithWhereWithoutEventInput[];
    deleteMany?: Prisma.LedgerEntryScalarWhereInput | Prisma.LedgerEntryScalarWhereInput[];
};
export type LedgerEntryCreateWithoutEventInput = {
    id?: bigint | number;
    publicId?: string;
    accountCode: string;
    direction: string;
    amountPaise: bigint | number;
    currency?: string;
    createdAt?: Date | string;
};
export type LedgerEntryUncheckedCreateWithoutEventInput = {
    id?: bigint | number;
    publicId?: string;
    accountCode: string;
    direction: string;
    amountPaise: bigint | number;
    currency?: string;
    createdAt?: Date | string;
};
export type LedgerEntryCreateOrConnectWithoutEventInput = {
    where: Prisma.LedgerEntryWhereUniqueInput;
    create: Prisma.XOR<Prisma.LedgerEntryCreateWithoutEventInput, Prisma.LedgerEntryUncheckedCreateWithoutEventInput>;
};
export type LedgerEntryCreateManyEventInputEnvelope = {
    data: Prisma.LedgerEntryCreateManyEventInput | Prisma.LedgerEntryCreateManyEventInput[];
    skipDuplicates?: boolean;
};
export type LedgerEntryUpsertWithWhereUniqueWithoutEventInput = {
    where: Prisma.LedgerEntryWhereUniqueInput;
    update: Prisma.XOR<Prisma.LedgerEntryUpdateWithoutEventInput, Prisma.LedgerEntryUncheckedUpdateWithoutEventInput>;
    create: Prisma.XOR<Prisma.LedgerEntryCreateWithoutEventInput, Prisma.LedgerEntryUncheckedCreateWithoutEventInput>;
};
export type LedgerEntryUpdateWithWhereUniqueWithoutEventInput = {
    where: Prisma.LedgerEntryWhereUniqueInput;
    data: Prisma.XOR<Prisma.LedgerEntryUpdateWithoutEventInput, Prisma.LedgerEntryUncheckedUpdateWithoutEventInput>;
};
export type LedgerEntryUpdateManyWithWhereWithoutEventInput = {
    where: Prisma.LedgerEntryScalarWhereInput;
    data: Prisma.XOR<Prisma.LedgerEntryUpdateManyMutationInput, Prisma.LedgerEntryUncheckedUpdateManyWithoutEventInput>;
};
export type LedgerEntryScalarWhereInput = {
    AND?: Prisma.LedgerEntryScalarWhereInput | Prisma.LedgerEntryScalarWhereInput[];
    OR?: Prisma.LedgerEntryScalarWhereInput[];
    NOT?: Prisma.LedgerEntryScalarWhereInput | Prisma.LedgerEntryScalarWhereInput[];
    id?: Prisma.BigIntFilter<"LedgerEntry"> | bigint | number;
    publicId?: Prisma.StringFilter<"LedgerEntry"> | string;
    eventId?: Prisma.BigIntFilter<"LedgerEntry"> | bigint | number;
    accountCode?: Prisma.StringFilter<"LedgerEntry"> | string;
    direction?: Prisma.StringFilter<"LedgerEntry"> | string;
    amountPaise?: Prisma.BigIntFilter<"LedgerEntry"> | bigint | number;
    currency?: Prisma.StringFilter<"LedgerEntry"> | string;
    createdAt?: Prisma.DateTimeFilter<"LedgerEntry"> | Date | string;
};
export type LedgerEntryCreateManyEventInput = {
    id?: bigint | number;
    publicId?: string;
    accountCode: string;
    direction: string;
    amountPaise: bigint | number;
    currency?: string;
    createdAt?: Date | string;
};
export type LedgerEntryUpdateWithoutEventInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    accountCode?: Prisma.StringFieldUpdateOperationsInput | string;
    direction?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    currency?: Prisma.StringFieldUpdateOperationsInput | string;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type LedgerEntryUncheckedUpdateWithoutEventInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    accountCode?: Prisma.StringFieldUpdateOperationsInput | string;
    direction?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    currency?: Prisma.StringFieldUpdateOperationsInput | string;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type LedgerEntryUncheckedUpdateManyWithoutEventInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    accountCode?: Prisma.StringFieldUpdateOperationsInput | string;
    direction?: Prisma.StringFieldUpdateOperationsInput | string;
    amountPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    currency?: Prisma.StringFieldUpdateOperationsInput | string;
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type LedgerEntrySelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    publicId?: boolean;
    eventId?: boolean;
    accountCode?: boolean;
    direction?: boolean;
    amountPaise?: boolean;
    currency?: boolean;
    createdAt?: boolean;
    event?: boolean | Prisma.LedgerEventDefaultArgs<ExtArgs>;
}, ExtArgs["result"]["ledgerEntry"]>;
export type LedgerEntrySelectScalar = {
    id?: boolean;
    publicId?: boolean;
    eventId?: boolean;
    accountCode?: boolean;
    direction?: boolean;
    amountPaise?: boolean;
    currency?: boolean;
    createdAt?: boolean;
};
export type LedgerEntryOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "publicId" | "eventId" | "accountCode" | "direction" | "amountPaise" | "currency" | "createdAt", ExtArgs["result"]["ledgerEntry"]>;
export type LedgerEntryInclude<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    event?: boolean | Prisma.LedgerEventDefaultArgs<ExtArgs>;
};
export type $LedgerEntryPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "LedgerEntry";
    objects: {
        event: Prisma.$LedgerEventPayload<ExtArgs>;
    };
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: bigint;
        publicId: string;
        eventId: bigint;
        accountCode: string;
        direction: string;
        amountPaise: bigint;
        currency: string;
        createdAt: Date;
    }, ExtArgs["result"]["ledgerEntry"]>;
    composites: {};
};
export type LedgerEntryGetPayload<S extends boolean | null | undefined | LedgerEntryDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$LedgerEntryPayload, S>;
export type LedgerEntryCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<LedgerEntryFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: LedgerEntryCountAggregateInputType | true;
};
export interface LedgerEntryDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['LedgerEntry'];
        meta: {
            name: 'LedgerEntry';
        };
    };
    findUnique<T extends LedgerEntryFindUniqueArgs>(args: Prisma.SelectSubset<T, LedgerEntryFindUniqueArgs<ExtArgs>>): Prisma.Prisma__LedgerEntryClient<runtime.Types.Result.GetResult<Prisma.$LedgerEntryPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends LedgerEntryFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, LedgerEntryFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__LedgerEntryClient<runtime.Types.Result.GetResult<Prisma.$LedgerEntryPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends LedgerEntryFindFirstArgs>(args?: Prisma.SelectSubset<T, LedgerEntryFindFirstArgs<ExtArgs>>): Prisma.Prisma__LedgerEntryClient<runtime.Types.Result.GetResult<Prisma.$LedgerEntryPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends LedgerEntryFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, LedgerEntryFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__LedgerEntryClient<runtime.Types.Result.GetResult<Prisma.$LedgerEntryPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends LedgerEntryFindManyArgs>(args?: Prisma.SelectSubset<T, LedgerEntryFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$LedgerEntryPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends LedgerEntryCreateArgs>(args: Prisma.SelectSubset<T, LedgerEntryCreateArgs<ExtArgs>>): Prisma.Prisma__LedgerEntryClient<runtime.Types.Result.GetResult<Prisma.$LedgerEntryPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends LedgerEntryCreateManyArgs>(args?: Prisma.SelectSubset<T, LedgerEntryCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    delete<T extends LedgerEntryDeleteArgs>(args: Prisma.SelectSubset<T, LedgerEntryDeleteArgs<ExtArgs>>): Prisma.Prisma__LedgerEntryClient<runtime.Types.Result.GetResult<Prisma.$LedgerEntryPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends LedgerEntryUpdateArgs>(args: Prisma.SelectSubset<T, LedgerEntryUpdateArgs<ExtArgs>>): Prisma.Prisma__LedgerEntryClient<runtime.Types.Result.GetResult<Prisma.$LedgerEntryPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends LedgerEntryDeleteManyArgs>(args?: Prisma.SelectSubset<T, LedgerEntryDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends LedgerEntryUpdateManyArgs>(args: Prisma.SelectSubset<T, LedgerEntryUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    upsert<T extends LedgerEntryUpsertArgs>(args: Prisma.SelectSubset<T, LedgerEntryUpsertArgs<ExtArgs>>): Prisma.Prisma__LedgerEntryClient<runtime.Types.Result.GetResult<Prisma.$LedgerEntryPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends LedgerEntryCountArgs>(args?: Prisma.Subset<T, LedgerEntryCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], LedgerEntryCountAggregateOutputType> : number>;
    aggregate<T extends LedgerEntryAggregateArgs>(args: Prisma.Subset<T, LedgerEntryAggregateArgs>): Prisma.PrismaPromise<GetLedgerEntryAggregateType<T>>;
    groupBy<T extends LedgerEntryGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: LedgerEntryGroupByArgs['orderBy'];
    } : {
        orderBy?: LedgerEntryGroupByArgs['orderBy'];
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
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, LedgerEntryGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetLedgerEntryGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: LedgerEntryFieldRefs;
}
export interface Prisma__LedgerEntryClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    event<T extends Prisma.LedgerEventDefaultArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.LedgerEventDefaultArgs<ExtArgs>>): Prisma.Prisma__LedgerEventClient<runtime.Types.Result.GetResult<Prisma.$LedgerEventPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>;
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface LedgerEntryFieldRefs {
    readonly id: Prisma.FieldRef<"LedgerEntry", 'BigInt'>;
    readonly publicId: Prisma.FieldRef<"LedgerEntry", 'String'>;
    readonly eventId: Prisma.FieldRef<"LedgerEntry", 'BigInt'>;
    readonly accountCode: Prisma.FieldRef<"LedgerEntry", 'String'>;
    readonly direction: Prisma.FieldRef<"LedgerEntry", 'String'>;
    readonly amountPaise: Prisma.FieldRef<"LedgerEntry", 'BigInt'>;
    readonly currency: Prisma.FieldRef<"LedgerEntry", 'String'>;
    readonly createdAt: Prisma.FieldRef<"LedgerEntry", 'DateTime'>;
}
export type LedgerEntryFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEntrySelect<ExtArgs> | null;
    omit?: Prisma.LedgerEntryOmit<ExtArgs> | null;
    include?: Prisma.LedgerEntryInclude<ExtArgs> | null;
    where: Prisma.LedgerEntryWhereUniqueInput;
};
export type LedgerEntryFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEntrySelect<ExtArgs> | null;
    omit?: Prisma.LedgerEntryOmit<ExtArgs> | null;
    include?: Prisma.LedgerEntryInclude<ExtArgs> | null;
    where: Prisma.LedgerEntryWhereUniqueInput;
};
export type LedgerEntryFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEntrySelect<ExtArgs> | null;
    omit?: Prisma.LedgerEntryOmit<ExtArgs> | null;
    include?: Prisma.LedgerEntryInclude<ExtArgs> | null;
    where?: Prisma.LedgerEntryWhereInput;
    orderBy?: Prisma.LedgerEntryOrderByWithRelationInput | Prisma.LedgerEntryOrderByWithRelationInput[];
    cursor?: Prisma.LedgerEntryWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.LedgerEntryScalarFieldEnum | Prisma.LedgerEntryScalarFieldEnum[];
};
export type LedgerEntryFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEntrySelect<ExtArgs> | null;
    omit?: Prisma.LedgerEntryOmit<ExtArgs> | null;
    include?: Prisma.LedgerEntryInclude<ExtArgs> | null;
    where?: Prisma.LedgerEntryWhereInput;
    orderBy?: Prisma.LedgerEntryOrderByWithRelationInput | Prisma.LedgerEntryOrderByWithRelationInput[];
    cursor?: Prisma.LedgerEntryWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.LedgerEntryScalarFieldEnum | Prisma.LedgerEntryScalarFieldEnum[];
};
export type LedgerEntryFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEntrySelect<ExtArgs> | null;
    omit?: Prisma.LedgerEntryOmit<ExtArgs> | null;
    include?: Prisma.LedgerEntryInclude<ExtArgs> | null;
    where?: Prisma.LedgerEntryWhereInput;
    orderBy?: Prisma.LedgerEntryOrderByWithRelationInput | Prisma.LedgerEntryOrderByWithRelationInput[];
    cursor?: Prisma.LedgerEntryWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.LedgerEntryScalarFieldEnum | Prisma.LedgerEntryScalarFieldEnum[];
};
export type LedgerEntryCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEntrySelect<ExtArgs> | null;
    omit?: Prisma.LedgerEntryOmit<ExtArgs> | null;
    include?: Prisma.LedgerEntryInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.LedgerEntryCreateInput, Prisma.LedgerEntryUncheckedCreateInput>;
};
export type LedgerEntryCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.LedgerEntryCreateManyInput | Prisma.LedgerEntryCreateManyInput[];
    skipDuplicates?: boolean;
};
export type LedgerEntryUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEntrySelect<ExtArgs> | null;
    omit?: Prisma.LedgerEntryOmit<ExtArgs> | null;
    include?: Prisma.LedgerEntryInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.LedgerEntryUpdateInput, Prisma.LedgerEntryUncheckedUpdateInput>;
    where: Prisma.LedgerEntryWhereUniqueInput;
};
export type LedgerEntryUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.LedgerEntryUpdateManyMutationInput, Prisma.LedgerEntryUncheckedUpdateManyInput>;
    where?: Prisma.LedgerEntryWhereInput;
    limit?: number;
};
export type LedgerEntryUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEntrySelect<ExtArgs> | null;
    omit?: Prisma.LedgerEntryOmit<ExtArgs> | null;
    include?: Prisma.LedgerEntryInclude<ExtArgs> | null;
    where: Prisma.LedgerEntryWhereUniqueInput;
    create: Prisma.XOR<Prisma.LedgerEntryCreateInput, Prisma.LedgerEntryUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.LedgerEntryUpdateInput, Prisma.LedgerEntryUncheckedUpdateInput>;
};
export type LedgerEntryDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEntrySelect<ExtArgs> | null;
    omit?: Prisma.LedgerEntryOmit<ExtArgs> | null;
    include?: Prisma.LedgerEntryInclude<ExtArgs> | null;
    where: Prisma.LedgerEntryWhereUniqueInput;
};
export type LedgerEntryDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.LedgerEntryWhereInput;
    limit?: number;
};
export type LedgerEntryDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEntrySelect<ExtArgs> | null;
    omit?: Prisma.LedgerEntryOmit<ExtArgs> | null;
    include?: Prisma.LedgerEntryInclude<ExtArgs> | null;
};
