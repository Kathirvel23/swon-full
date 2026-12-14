import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type LedgerEventModel = runtime.Types.Result.DefaultSelection<Prisma.$LedgerEventPayload>;
export type AggregateLedgerEvent = {
    _count: LedgerEventCountAggregateOutputType | null;
    _avg: LedgerEventAvgAggregateOutputType | null;
    _sum: LedgerEventSumAggregateOutputType | null;
    _min: LedgerEventMinAggregateOutputType | null;
    _max: LedgerEventMaxAggregateOutputType | null;
};
export type LedgerEventAvgAggregateOutputType = {
    id: number | null;
    debitPaise: number | null;
    creditPaise: number | null;
    entryCount: number | null;
};
export type LedgerEventSumAggregateOutputType = {
    id: bigint | null;
    debitPaise: bigint | null;
    creditPaise: bigint | null;
    entryCount: number | null;
};
export type LedgerEventMinAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    eventKey: string | null;
    eventType: string | null;
    referenceType: string | null;
    referencePublicId: string | null;
    currency: string | null;
    debitPaise: bigint | null;
    creditPaise: bigint | null;
    entryCount: number | null;
    source: string | null;
    occurredAt: Date | null;
    postedAt: Date | null;
};
export type LedgerEventMaxAggregateOutputType = {
    id: bigint | null;
    publicId: string | null;
    eventKey: string | null;
    eventType: string | null;
    referenceType: string | null;
    referencePublicId: string | null;
    currency: string | null;
    debitPaise: bigint | null;
    creditPaise: bigint | null;
    entryCount: number | null;
    source: string | null;
    occurredAt: Date | null;
    postedAt: Date | null;
};
export type LedgerEventCountAggregateOutputType = {
    id: number;
    publicId: number;
    eventKey: number;
    eventType: number;
    referenceType: number;
    referencePublicId: number;
    currency: number;
    debitPaise: number;
    creditPaise: number;
    entryCount: number;
    source: number;
    occurredAt: number;
    postedAt: number;
    metadata: number;
    _all: number;
};
export type LedgerEventAvgAggregateInputType = {
    id?: true;
    debitPaise?: true;
    creditPaise?: true;
    entryCount?: true;
};
export type LedgerEventSumAggregateInputType = {
    id?: true;
    debitPaise?: true;
    creditPaise?: true;
    entryCount?: true;
};
export type LedgerEventMinAggregateInputType = {
    id?: true;
    publicId?: true;
    eventKey?: true;
    eventType?: true;
    referenceType?: true;
    referencePublicId?: true;
    currency?: true;
    debitPaise?: true;
    creditPaise?: true;
    entryCount?: true;
    source?: true;
    occurredAt?: true;
    postedAt?: true;
};
export type LedgerEventMaxAggregateInputType = {
    id?: true;
    publicId?: true;
    eventKey?: true;
    eventType?: true;
    referenceType?: true;
    referencePublicId?: true;
    currency?: true;
    debitPaise?: true;
    creditPaise?: true;
    entryCount?: true;
    source?: true;
    occurredAt?: true;
    postedAt?: true;
};
export type LedgerEventCountAggregateInputType = {
    id?: true;
    publicId?: true;
    eventKey?: true;
    eventType?: true;
    referenceType?: true;
    referencePublicId?: true;
    currency?: true;
    debitPaise?: true;
    creditPaise?: true;
    entryCount?: true;
    source?: true;
    occurredAt?: true;
    postedAt?: true;
    metadata?: true;
    _all?: true;
};
export type LedgerEventAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.LedgerEventWhereInput;
    orderBy?: Prisma.LedgerEventOrderByWithRelationInput | Prisma.LedgerEventOrderByWithRelationInput[];
    cursor?: Prisma.LedgerEventWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | LedgerEventCountAggregateInputType;
    _avg?: LedgerEventAvgAggregateInputType;
    _sum?: LedgerEventSumAggregateInputType;
    _min?: LedgerEventMinAggregateInputType;
    _max?: LedgerEventMaxAggregateInputType;
};
export type GetLedgerEventAggregateType<T extends LedgerEventAggregateArgs> = {
    [P in keyof T & keyof AggregateLedgerEvent]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregateLedgerEvent[P]> : Prisma.GetScalarType<T[P], AggregateLedgerEvent[P]>;
};
export type LedgerEventGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.LedgerEventWhereInput;
    orderBy?: Prisma.LedgerEventOrderByWithAggregationInput | Prisma.LedgerEventOrderByWithAggregationInput[];
    by: Prisma.LedgerEventScalarFieldEnum[] | Prisma.LedgerEventScalarFieldEnum;
    having?: Prisma.LedgerEventScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: LedgerEventCountAggregateInputType | true;
    _avg?: LedgerEventAvgAggregateInputType;
    _sum?: LedgerEventSumAggregateInputType;
    _min?: LedgerEventMinAggregateInputType;
    _max?: LedgerEventMaxAggregateInputType;
};
export type LedgerEventGroupByOutputType = {
    id: bigint;
    publicId: string;
    eventKey: string;
    eventType: string;
    referenceType: string;
    referencePublicId: string;
    currency: string;
    debitPaise: bigint;
    creditPaise: bigint;
    entryCount: number;
    source: string;
    occurredAt: Date;
    postedAt: Date;
    metadata: runtime.JsonValue | null;
    _count: LedgerEventCountAggregateOutputType | null;
    _avg: LedgerEventAvgAggregateOutputType | null;
    _sum: LedgerEventSumAggregateOutputType | null;
    _min: LedgerEventMinAggregateOutputType | null;
    _max: LedgerEventMaxAggregateOutputType | null;
};
export type GetLedgerEventGroupByPayload<T extends LedgerEventGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<LedgerEventGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof LedgerEventGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], LedgerEventGroupByOutputType[P]> : Prisma.GetScalarType<T[P], LedgerEventGroupByOutputType[P]>;
}>>;
export type LedgerEventWhereInput = {
    AND?: Prisma.LedgerEventWhereInput | Prisma.LedgerEventWhereInput[];
    OR?: Prisma.LedgerEventWhereInput[];
    NOT?: Prisma.LedgerEventWhereInput | Prisma.LedgerEventWhereInput[];
    id?: Prisma.BigIntFilter<"LedgerEvent"> | bigint | number;
    publicId?: Prisma.StringFilter<"LedgerEvent"> | string;
    eventKey?: Prisma.StringFilter<"LedgerEvent"> | string;
    eventType?: Prisma.StringFilter<"LedgerEvent"> | string;
    referenceType?: Prisma.StringFilter<"LedgerEvent"> | string;
    referencePublicId?: Prisma.StringFilter<"LedgerEvent"> | string;
    currency?: Prisma.StringFilter<"LedgerEvent"> | string;
    debitPaise?: Prisma.BigIntFilter<"LedgerEvent"> | bigint | number;
    creditPaise?: Prisma.BigIntFilter<"LedgerEvent"> | bigint | number;
    entryCount?: Prisma.IntFilter<"LedgerEvent"> | number;
    source?: Prisma.StringFilter<"LedgerEvent"> | string;
    occurredAt?: Prisma.DateTimeFilter<"LedgerEvent"> | Date | string;
    postedAt?: Prisma.DateTimeFilter<"LedgerEvent"> | Date | string;
    metadata?: Prisma.JsonNullableFilter<"LedgerEvent">;
    entries?: Prisma.LedgerEntryListRelationFilter;
};
export type LedgerEventOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    eventKey?: Prisma.SortOrder;
    eventType?: Prisma.SortOrder;
    referenceType?: Prisma.SortOrder;
    referencePublicId?: Prisma.SortOrder;
    currency?: Prisma.SortOrder;
    debitPaise?: Prisma.SortOrder;
    creditPaise?: Prisma.SortOrder;
    entryCount?: Prisma.SortOrder;
    source?: Prisma.SortOrder;
    occurredAt?: Prisma.SortOrder;
    postedAt?: Prisma.SortOrder;
    metadata?: Prisma.SortOrderInput | Prisma.SortOrder;
    entries?: Prisma.LedgerEntryOrderByRelationAggregateInput;
    _relevance?: Prisma.LedgerEventOrderByRelevanceInput;
};
export type LedgerEventWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number;
    publicId?: string;
    eventKey?: string;
    AND?: Prisma.LedgerEventWhereInput | Prisma.LedgerEventWhereInput[];
    OR?: Prisma.LedgerEventWhereInput[];
    NOT?: Prisma.LedgerEventWhereInput | Prisma.LedgerEventWhereInput[];
    eventType?: Prisma.StringFilter<"LedgerEvent"> | string;
    referenceType?: Prisma.StringFilter<"LedgerEvent"> | string;
    referencePublicId?: Prisma.StringFilter<"LedgerEvent"> | string;
    currency?: Prisma.StringFilter<"LedgerEvent"> | string;
    debitPaise?: Prisma.BigIntFilter<"LedgerEvent"> | bigint | number;
    creditPaise?: Prisma.BigIntFilter<"LedgerEvent"> | bigint | number;
    entryCount?: Prisma.IntFilter<"LedgerEvent"> | number;
    source?: Prisma.StringFilter<"LedgerEvent"> | string;
    occurredAt?: Prisma.DateTimeFilter<"LedgerEvent"> | Date | string;
    postedAt?: Prisma.DateTimeFilter<"LedgerEvent"> | Date | string;
    metadata?: Prisma.JsonNullableFilter<"LedgerEvent">;
    entries?: Prisma.LedgerEntryListRelationFilter;
}, "id" | "publicId" | "eventKey">;
export type LedgerEventOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    eventKey?: Prisma.SortOrder;
    eventType?: Prisma.SortOrder;
    referenceType?: Prisma.SortOrder;
    referencePublicId?: Prisma.SortOrder;
    currency?: Prisma.SortOrder;
    debitPaise?: Prisma.SortOrder;
    creditPaise?: Prisma.SortOrder;
    entryCount?: Prisma.SortOrder;
    source?: Prisma.SortOrder;
    occurredAt?: Prisma.SortOrder;
    postedAt?: Prisma.SortOrder;
    metadata?: Prisma.SortOrderInput | Prisma.SortOrder;
    _count?: Prisma.LedgerEventCountOrderByAggregateInput;
    _avg?: Prisma.LedgerEventAvgOrderByAggregateInput;
    _max?: Prisma.LedgerEventMaxOrderByAggregateInput;
    _min?: Prisma.LedgerEventMinOrderByAggregateInput;
    _sum?: Prisma.LedgerEventSumOrderByAggregateInput;
};
export type LedgerEventScalarWhereWithAggregatesInput = {
    AND?: Prisma.LedgerEventScalarWhereWithAggregatesInput | Prisma.LedgerEventScalarWhereWithAggregatesInput[];
    OR?: Prisma.LedgerEventScalarWhereWithAggregatesInput[];
    NOT?: Prisma.LedgerEventScalarWhereWithAggregatesInput | Prisma.LedgerEventScalarWhereWithAggregatesInput[];
    id?: Prisma.BigIntWithAggregatesFilter<"LedgerEvent"> | bigint | number;
    publicId?: Prisma.StringWithAggregatesFilter<"LedgerEvent"> | string;
    eventKey?: Prisma.StringWithAggregatesFilter<"LedgerEvent"> | string;
    eventType?: Prisma.StringWithAggregatesFilter<"LedgerEvent"> | string;
    referenceType?: Prisma.StringWithAggregatesFilter<"LedgerEvent"> | string;
    referencePublicId?: Prisma.StringWithAggregatesFilter<"LedgerEvent"> | string;
    currency?: Prisma.StringWithAggregatesFilter<"LedgerEvent"> | string;
    debitPaise?: Prisma.BigIntWithAggregatesFilter<"LedgerEvent"> | bigint | number;
    creditPaise?: Prisma.BigIntWithAggregatesFilter<"LedgerEvent"> | bigint | number;
    entryCount?: Prisma.IntWithAggregatesFilter<"LedgerEvent"> | number;
    source?: Prisma.StringWithAggregatesFilter<"LedgerEvent"> | string;
    occurredAt?: Prisma.DateTimeWithAggregatesFilter<"LedgerEvent"> | Date | string;
    postedAt?: Prisma.DateTimeWithAggregatesFilter<"LedgerEvent"> | Date | string;
    metadata?: Prisma.JsonNullableWithAggregatesFilter<"LedgerEvent">;
};
export type LedgerEventCreateInput = {
    id?: bigint | number;
    publicId?: string;
    eventKey: string;
    eventType: string;
    referenceType: string;
    referencePublicId: string;
    currency?: string;
    debitPaise: bigint | number;
    creditPaise: bigint | number;
    entryCount: number;
    source?: string;
    occurredAt: Date | string;
    postedAt?: Date | string;
    metadata?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    entries?: Prisma.LedgerEntryCreateNestedManyWithoutEventInput;
};
export type LedgerEventUncheckedCreateInput = {
    id?: bigint | number;
    publicId?: string;
    eventKey: string;
    eventType: string;
    referenceType: string;
    referencePublicId: string;
    currency?: string;
    debitPaise: bigint | number;
    creditPaise: bigint | number;
    entryCount: number;
    source?: string;
    occurredAt: Date | string;
    postedAt?: Date | string;
    metadata?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    entries?: Prisma.LedgerEntryUncheckedCreateNestedManyWithoutEventInput;
};
export type LedgerEventUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    eventKey?: Prisma.StringFieldUpdateOperationsInput | string;
    eventType?: Prisma.StringFieldUpdateOperationsInput | string;
    referenceType?: Prisma.StringFieldUpdateOperationsInput | string;
    referencePublicId?: Prisma.StringFieldUpdateOperationsInput | string;
    currency?: Prisma.StringFieldUpdateOperationsInput | string;
    debitPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    creditPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    entryCount?: Prisma.IntFieldUpdateOperationsInput | number;
    source?: Prisma.StringFieldUpdateOperationsInput | string;
    occurredAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    postedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    metadata?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    entries?: Prisma.LedgerEntryUpdateManyWithoutEventNestedInput;
};
export type LedgerEventUncheckedUpdateInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    eventKey?: Prisma.StringFieldUpdateOperationsInput | string;
    eventType?: Prisma.StringFieldUpdateOperationsInput | string;
    referenceType?: Prisma.StringFieldUpdateOperationsInput | string;
    referencePublicId?: Prisma.StringFieldUpdateOperationsInput | string;
    currency?: Prisma.StringFieldUpdateOperationsInput | string;
    debitPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    creditPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    entryCount?: Prisma.IntFieldUpdateOperationsInput | number;
    source?: Prisma.StringFieldUpdateOperationsInput | string;
    occurredAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    postedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    metadata?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
    entries?: Prisma.LedgerEntryUncheckedUpdateManyWithoutEventNestedInput;
};
export type LedgerEventCreateManyInput = {
    id?: bigint | number;
    publicId?: string;
    eventKey: string;
    eventType: string;
    referenceType: string;
    referencePublicId: string;
    currency?: string;
    debitPaise: bigint | number;
    creditPaise: bigint | number;
    entryCount: number;
    source?: string;
    occurredAt: Date | string;
    postedAt?: Date | string;
    metadata?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
};
export type LedgerEventUpdateManyMutationInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    eventKey?: Prisma.StringFieldUpdateOperationsInput | string;
    eventType?: Prisma.StringFieldUpdateOperationsInput | string;
    referenceType?: Prisma.StringFieldUpdateOperationsInput | string;
    referencePublicId?: Prisma.StringFieldUpdateOperationsInput | string;
    currency?: Prisma.StringFieldUpdateOperationsInput | string;
    debitPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    creditPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    entryCount?: Prisma.IntFieldUpdateOperationsInput | number;
    source?: Prisma.StringFieldUpdateOperationsInput | string;
    occurredAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    postedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    metadata?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
};
export type LedgerEventUncheckedUpdateManyInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    eventKey?: Prisma.StringFieldUpdateOperationsInput | string;
    eventType?: Prisma.StringFieldUpdateOperationsInput | string;
    referenceType?: Prisma.StringFieldUpdateOperationsInput | string;
    referencePublicId?: Prisma.StringFieldUpdateOperationsInput | string;
    currency?: Prisma.StringFieldUpdateOperationsInput | string;
    debitPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    creditPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    entryCount?: Prisma.IntFieldUpdateOperationsInput | number;
    source?: Prisma.StringFieldUpdateOperationsInput | string;
    occurredAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    postedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    metadata?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
};
export type LedgerEventOrderByRelevanceInput = {
    fields: Prisma.LedgerEventOrderByRelevanceFieldEnum | Prisma.LedgerEventOrderByRelevanceFieldEnum[];
    sort: Prisma.SortOrder;
    search: string;
};
export type LedgerEventCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    eventKey?: Prisma.SortOrder;
    eventType?: Prisma.SortOrder;
    referenceType?: Prisma.SortOrder;
    referencePublicId?: Prisma.SortOrder;
    currency?: Prisma.SortOrder;
    debitPaise?: Prisma.SortOrder;
    creditPaise?: Prisma.SortOrder;
    entryCount?: Prisma.SortOrder;
    source?: Prisma.SortOrder;
    occurredAt?: Prisma.SortOrder;
    postedAt?: Prisma.SortOrder;
    metadata?: Prisma.SortOrder;
};
export type LedgerEventAvgOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    debitPaise?: Prisma.SortOrder;
    creditPaise?: Prisma.SortOrder;
    entryCount?: Prisma.SortOrder;
};
export type LedgerEventMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    eventKey?: Prisma.SortOrder;
    eventType?: Prisma.SortOrder;
    referenceType?: Prisma.SortOrder;
    referencePublicId?: Prisma.SortOrder;
    currency?: Prisma.SortOrder;
    debitPaise?: Prisma.SortOrder;
    creditPaise?: Prisma.SortOrder;
    entryCount?: Prisma.SortOrder;
    source?: Prisma.SortOrder;
    occurredAt?: Prisma.SortOrder;
    postedAt?: Prisma.SortOrder;
};
export type LedgerEventMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    publicId?: Prisma.SortOrder;
    eventKey?: Prisma.SortOrder;
    eventType?: Prisma.SortOrder;
    referenceType?: Prisma.SortOrder;
    referencePublicId?: Prisma.SortOrder;
    currency?: Prisma.SortOrder;
    debitPaise?: Prisma.SortOrder;
    creditPaise?: Prisma.SortOrder;
    entryCount?: Prisma.SortOrder;
    source?: Prisma.SortOrder;
    occurredAt?: Prisma.SortOrder;
    postedAt?: Prisma.SortOrder;
};
export type LedgerEventSumOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    debitPaise?: Prisma.SortOrder;
    creditPaise?: Prisma.SortOrder;
    entryCount?: Prisma.SortOrder;
};
export type LedgerEventScalarRelationFilter = {
    is?: Prisma.LedgerEventWhereInput;
    isNot?: Prisma.LedgerEventWhereInput;
};
export type LedgerEventCreateNestedOneWithoutEntriesInput = {
    create?: Prisma.XOR<Prisma.LedgerEventCreateWithoutEntriesInput, Prisma.LedgerEventUncheckedCreateWithoutEntriesInput>;
    connectOrCreate?: Prisma.LedgerEventCreateOrConnectWithoutEntriesInput;
    connect?: Prisma.LedgerEventWhereUniqueInput;
};
export type LedgerEventUpdateOneRequiredWithoutEntriesNestedInput = {
    create?: Prisma.XOR<Prisma.LedgerEventCreateWithoutEntriesInput, Prisma.LedgerEventUncheckedCreateWithoutEntriesInput>;
    connectOrCreate?: Prisma.LedgerEventCreateOrConnectWithoutEntriesInput;
    upsert?: Prisma.LedgerEventUpsertWithoutEntriesInput;
    connect?: Prisma.LedgerEventWhereUniqueInput;
    update?: Prisma.XOR<Prisma.XOR<Prisma.LedgerEventUpdateToOneWithWhereWithoutEntriesInput, Prisma.LedgerEventUpdateWithoutEntriesInput>, Prisma.LedgerEventUncheckedUpdateWithoutEntriesInput>;
};
export type LedgerEventCreateWithoutEntriesInput = {
    id?: bigint | number;
    publicId?: string;
    eventKey: string;
    eventType: string;
    referenceType: string;
    referencePublicId: string;
    currency?: string;
    debitPaise: bigint | number;
    creditPaise: bigint | number;
    entryCount: number;
    source?: string;
    occurredAt: Date | string;
    postedAt?: Date | string;
    metadata?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
};
export type LedgerEventUncheckedCreateWithoutEntriesInput = {
    id?: bigint | number;
    publicId?: string;
    eventKey: string;
    eventType: string;
    referenceType: string;
    referencePublicId: string;
    currency?: string;
    debitPaise: bigint | number;
    creditPaise: bigint | number;
    entryCount: number;
    source?: string;
    occurredAt: Date | string;
    postedAt?: Date | string;
    metadata?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
};
export type LedgerEventCreateOrConnectWithoutEntriesInput = {
    where: Prisma.LedgerEventWhereUniqueInput;
    create: Prisma.XOR<Prisma.LedgerEventCreateWithoutEntriesInput, Prisma.LedgerEventUncheckedCreateWithoutEntriesInput>;
};
export type LedgerEventUpsertWithoutEntriesInput = {
    update: Prisma.XOR<Prisma.LedgerEventUpdateWithoutEntriesInput, Prisma.LedgerEventUncheckedUpdateWithoutEntriesInput>;
    create: Prisma.XOR<Prisma.LedgerEventCreateWithoutEntriesInput, Prisma.LedgerEventUncheckedCreateWithoutEntriesInput>;
    where?: Prisma.LedgerEventWhereInput;
};
export type LedgerEventUpdateToOneWithWhereWithoutEntriesInput = {
    where?: Prisma.LedgerEventWhereInput;
    data: Prisma.XOR<Prisma.LedgerEventUpdateWithoutEntriesInput, Prisma.LedgerEventUncheckedUpdateWithoutEntriesInput>;
};
export type LedgerEventUpdateWithoutEntriesInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    eventKey?: Prisma.StringFieldUpdateOperationsInput | string;
    eventType?: Prisma.StringFieldUpdateOperationsInput | string;
    referenceType?: Prisma.StringFieldUpdateOperationsInput | string;
    referencePublicId?: Prisma.StringFieldUpdateOperationsInput | string;
    currency?: Prisma.StringFieldUpdateOperationsInput | string;
    debitPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    creditPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    entryCount?: Prisma.IntFieldUpdateOperationsInput | number;
    source?: Prisma.StringFieldUpdateOperationsInput | string;
    occurredAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    postedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    metadata?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
};
export type LedgerEventUncheckedUpdateWithoutEntriesInput = {
    id?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    publicId?: Prisma.StringFieldUpdateOperationsInput | string;
    eventKey?: Prisma.StringFieldUpdateOperationsInput | string;
    eventType?: Prisma.StringFieldUpdateOperationsInput | string;
    referenceType?: Prisma.StringFieldUpdateOperationsInput | string;
    referencePublicId?: Prisma.StringFieldUpdateOperationsInput | string;
    currency?: Prisma.StringFieldUpdateOperationsInput | string;
    debitPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    creditPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    entryCount?: Prisma.IntFieldUpdateOperationsInput | number;
    source?: Prisma.StringFieldUpdateOperationsInput | string;
    occurredAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    postedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    metadata?: Prisma.NullableJsonNullValueInput | runtime.InputJsonValue;
};
export type LedgerEventCountOutputType = {
    entries: number;
};
export type LedgerEventCountOutputTypeSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    entries?: boolean | LedgerEventCountOutputTypeCountEntriesArgs;
};
export type LedgerEventCountOutputTypeDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEventCountOutputTypeSelect<ExtArgs> | null;
};
export type LedgerEventCountOutputTypeCountEntriesArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.LedgerEntryWhereInput;
};
export type LedgerEventSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    publicId?: boolean;
    eventKey?: boolean;
    eventType?: boolean;
    referenceType?: boolean;
    referencePublicId?: boolean;
    currency?: boolean;
    debitPaise?: boolean;
    creditPaise?: boolean;
    entryCount?: boolean;
    source?: boolean;
    occurredAt?: boolean;
    postedAt?: boolean;
    metadata?: boolean;
    entries?: boolean | Prisma.LedgerEvent$entriesArgs<ExtArgs>;
    _count?: boolean | Prisma.LedgerEventCountOutputTypeDefaultArgs<ExtArgs>;
}, ExtArgs["result"]["ledgerEvent"]>;
export type LedgerEventSelectScalar = {
    id?: boolean;
    publicId?: boolean;
    eventKey?: boolean;
    eventType?: boolean;
    referenceType?: boolean;
    referencePublicId?: boolean;
    currency?: boolean;
    debitPaise?: boolean;
    creditPaise?: boolean;
    entryCount?: boolean;
    source?: boolean;
    occurredAt?: boolean;
    postedAt?: boolean;
    metadata?: boolean;
};
export type LedgerEventOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "publicId" | "eventKey" | "eventType" | "referenceType" | "referencePublicId" | "currency" | "debitPaise" | "creditPaise" | "entryCount" | "source" | "occurredAt" | "postedAt" | "metadata", ExtArgs["result"]["ledgerEvent"]>;
export type LedgerEventInclude<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    entries?: boolean | Prisma.LedgerEvent$entriesArgs<ExtArgs>;
    _count?: boolean | Prisma.LedgerEventCountOutputTypeDefaultArgs<ExtArgs>;
};
export type $LedgerEventPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "LedgerEvent";
    objects: {
        entries: Prisma.$LedgerEntryPayload<ExtArgs>[];
    };
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: bigint;
        publicId: string;
        eventKey: string;
        eventType: string;
        referenceType: string;
        referencePublicId: string;
        currency: string;
        debitPaise: bigint;
        creditPaise: bigint;
        entryCount: number;
        source: string;
        occurredAt: Date;
        postedAt: Date;
        metadata: runtime.JsonValue | null;
    }, ExtArgs["result"]["ledgerEvent"]>;
    composites: {};
};
export type LedgerEventGetPayload<S extends boolean | null | undefined | LedgerEventDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$LedgerEventPayload, S>;
export type LedgerEventCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<LedgerEventFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: LedgerEventCountAggregateInputType | true;
};
export interface LedgerEventDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['LedgerEvent'];
        meta: {
            name: 'LedgerEvent';
        };
    };
    findUnique<T extends LedgerEventFindUniqueArgs>(args: Prisma.SelectSubset<T, LedgerEventFindUniqueArgs<ExtArgs>>): Prisma.Prisma__LedgerEventClient<runtime.Types.Result.GetResult<Prisma.$LedgerEventPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends LedgerEventFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, LedgerEventFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__LedgerEventClient<runtime.Types.Result.GetResult<Prisma.$LedgerEventPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends LedgerEventFindFirstArgs>(args?: Prisma.SelectSubset<T, LedgerEventFindFirstArgs<ExtArgs>>): Prisma.Prisma__LedgerEventClient<runtime.Types.Result.GetResult<Prisma.$LedgerEventPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends LedgerEventFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, LedgerEventFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__LedgerEventClient<runtime.Types.Result.GetResult<Prisma.$LedgerEventPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends LedgerEventFindManyArgs>(args?: Prisma.SelectSubset<T, LedgerEventFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$LedgerEventPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends LedgerEventCreateArgs>(args: Prisma.SelectSubset<T, LedgerEventCreateArgs<ExtArgs>>): Prisma.Prisma__LedgerEventClient<runtime.Types.Result.GetResult<Prisma.$LedgerEventPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends LedgerEventCreateManyArgs>(args?: Prisma.SelectSubset<T, LedgerEventCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    delete<T extends LedgerEventDeleteArgs>(args: Prisma.SelectSubset<T, LedgerEventDeleteArgs<ExtArgs>>): Prisma.Prisma__LedgerEventClient<runtime.Types.Result.GetResult<Prisma.$LedgerEventPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends LedgerEventUpdateArgs>(args: Prisma.SelectSubset<T, LedgerEventUpdateArgs<ExtArgs>>): Prisma.Prisma__LedgerEventClient<runtime.Types.Result.GetResult<Prisma.$LedgerEventPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends LedgerEventDeleteManyArgs>(args?: Prisma.SelectSubset<T, LedgerEventDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends LedgerEventUpdateManyArgs>(args: Prisma.SelectSubset<T, LedgerEventUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    upsert<T extends LedgerEventUpsertArgs>(args: Prisma.SelectSubset<T, LedgerEventUpsertArgs<ExtArgs>>): Prisma.Prisma__LedgerEventClient<runtime.Types.Result.GetResult<Prisma.$LedgerEventPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends LedgerEventCountArgs>(args?: Prisma.Subset<T, LedgerEventCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], LedgerEventCountAggregateOutputType> : number>;
    aggregate<T extends LedgerEventAggregateArgs>(args: Prisma.Subset<T, LedgerEventAggregateArgs>): Prisma.PrismaPromise<GetLedgerEventAggregateType<T>>;
    groupBy<T extends LedgerEventGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: LedgerEventGroupByArgs['orderBy'];
    } : {
        orderBy?: LedgerEventGroupByArgs['orderBy'];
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
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, LedgerEventGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetLedgerEventGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: LedgerEventFieldRefs;
}
export interface Prisma__LedgerEventClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    entries<T extends Prisma.LedgerEvent$entriesArgs<ExtArgs> = {}>(args?: Prisma.Subset<T, Prisma.LedgerEvent$entriesArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$LedgerEntryPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>;
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface LedgerEventFieldRefs {
    readonly id: Prisma.FieldRef<"LedgerEvent", 'BigInt'>;
    readonly publicId: Prisma.FieldRef<"LedgerEvent", 'String'>;
    readonly eventKey: Prisma.FieldRef<"LedgerEvent", 'String'>;
    readonly eventType: Prisma.FieldRef<"LedgerEvent", 'String'>;
    readonly referenceType: Prisma.FieldRef<"LedgerEvent", 'String'>;
    readonly referencePublicId: Prisma.FieldRef<"LedgerEvent", 'String'>;
    readonly currency: Prisma.FieldRef<"LedgerEvent", 'String'>;
    readonly debitPaise: Prisma.FieldRef<"LedgerEvent", 'BigInt'>;
    readonly creditPaise: Prisma.FieldRef<"LedgerEvent", 'BigInt'>;
    readonly entryCount: Prisma.FieldRef<"LedgerEvent", 'Int'>;
    readonly source: Prisma.FieldRef<"LedgerEvent", 'String'>;
    readonly occurredAt: Prisma.FieldRef<"LedgerEvent", 'DateTime'>;
    readonly postedAt: Prisma.FieldRef<"LedgerEvent", 'DateTime'>;
    readonly metadata: Prisma.FieldRef<"LedgerEvent", 'Json'>;
}
export type LedgerEventFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEventSelect<ExtArgs> | null;
    omit?: Prisma.LedgerEventOmit<ExtArgs> | null;
    include?: Prisma.LedgerEventInclude<ExtArgs> | null;
    where: Prisma.LedgerEventWhereUniqueInput;
};
export type LedgerEventFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEventSelect<ExtArgs> | null;
    omit?: Prisma.LedgerEventOmit<ExtArgs> | null;
    include?: Prisma.LedgerEventInclude<ExtArgs> | null;
    where: Prisma.LedgerEventWhereUniqueInput;
};
export type LedgerEventFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEventSelect<ExtArgs> | null;
    omit?: Prisma.LedgerEventOmit<ExtArgs> | null;
    include?: Prisma.LedgerEventInclude<ExtArgs> | null;
    where?: Prisma.LedgerEventWhereInput;
    orderBy?: Prisma.LedgerEventOrderByWithRelationInput | Prisma.LedgerEventOrderByWithRelationInput[];
    cursor?: Prisma.LedgerEventWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.LedgerEventScalarFieldEnum | Prisma.LedgerEventScalarFieldEnum[];
};
export type LedgerEventFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEventSelect<ExtArgs> | null;
    omit?: Prisma.LedgerEventOmit<ExtArgs> | null;
    include?: Prisma.LedgerEventInclude<ExtArgs> | null;
    where?: Prisma.LedgerEventWhereInput;
    orderBy?: Prisma.LedgerEventOrderByWithRelationInput | Prisma.LedgerEventOrderByWithRelationInput[];
    cursor?: Prisma.LedgerEventWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.LedgerEventScalarFieldEnum | Prisma.LedgerEventScalarFieldEnum[];
};
export type LedgerEventFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEventSelect<ExtArgs> | null;
    omit?: Prisma.LedgerEventOmit<ExtArgs> | null;
    include?: Prisma.LedgerEventInclude<ExtArgs> | null;
    where?: Prisma.LedgerEventWhereInput;
    orderBy?: Prisma.LedgerEventOrderByWithRelationInput | Prisma.LedgerEventOrderByWithRelationInput[];
    cursor?: Prisma.LedgerEventWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.LedgerEventScalarFieldEnum | Prisma.LedgerEventScalarFieldEnum[];
};
export type LedgerEventCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEventSelect<ExtArgs> | null;
    omit?: Prisma.LedgerEventOmit<ExtArgs> | null;
    include?: Prisma.LedgerEventInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.LedgerEventCreateInput, Prisma.LedgerEventUncheckedCreateInput>;
};
export type LedgerEventCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.LedgerEventCreateManyInput | Prisma.LedgerEventCreateManyInput[];
    skipDuplicates?: boolean;
};
export type LedgerEventUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEventSelect<ExtArgs> | null;
    omit?: Prisma.LedgerEventOmit<ExtArgs> | null;
    include?: Prisma.LedgerEventInclude<ExtArgs> | null;
    data: Prisma.XOR<Prisma.LedgerEventUpdateInput, Prisma.LedgerEventUncheckedUpdateInput>;
    where: Prisma.LedgerEventWhereUniqueInput;
};
export type LedgerEventUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.LedgerEventUpdateManyMutationInput, Prisma.LedgerEventUncheckedUpdateManyInput>;
    where?: Prisma.LedgerEventWhereInput;
    limit?: number;
};
export type LedgerEventUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEventSelect<ExtArgs> | null;
    omit?: Prisma.LedgerEventOmit<ExtArgs> | null;
    include?: Prisma.LedgerEventInclude<ExtArgs> | null;
    where: Prisma.LedgerEventWhereUniqueInput;
    create: Prisma.XOR<Prisma.LedgerEventCreateInput, Prisma.LedgerEventUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.LedgerEventUpdateInput, Prisma.LedgerEventUncheckedUpdateInput>;
};
export type LedgerEventDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEventSelect<ExtArgs> | null;
    omit?: Prisma.LedgerEventOmit<ExtArgs> | null;
    include?: Prisma.LedgerEventInclude<ExtArgs> | null;
    where: Prisma.LedgerEventWhereUniqueInput;
};
export type LedgerEventDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.LedgerEventWhereInput;
    limit?: number;
};
export type LedgerEvent$entriesArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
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
export type LedgerEventDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.LedgerEventSelect<ExtArgs> | null;
    omit?: Prisma.LedgerEventOmit<ExtArgs> | null;
    include?: Prisma.LedgerEventInclude<ExtArgs> | null;
};
