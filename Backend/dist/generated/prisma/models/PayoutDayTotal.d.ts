import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type PayoutDayTotalModel = runtime.Types.Result.DefaultSelection<Prisma.$PayoutDayTotalPayload>;
export type AggregatePayoutDayTotal = {
    _count: PayoutDayTotalCountAggregateOutputType | null;
    _avg: PayoutDayTotalAvgAggregateOutputType | null;
    _sum: PayoutDayTotalSumAggregateOutputType | null;
    _min: PayoutDayTotalMinAggregateOutputType | null;
    _max: PayoutDayTotalMaxAggregateOutputType | null;
};
export type PayoutDayTotalAvgAggregateOutputType = {
    totalPaise: number | null;
};
export type PayoutDayTotalSumAggregateOutputType = {
    totalPaise: bigint | null;
};
export type PayoutDayTotalMinAggregateOutputType = {
    day: string | null;
    totalPaise: bigint | null;
    updatedAt: Date | null;
};
export type PayoutDayTotalMaxAggregateOutputType = {
    day: string | null;
    totalPaise: bigint | null;
    updatedAt: Date | null;
};
export type PayoutDayTotalCountAggregateOutputType = {
    day: number;
    totalPaise: number;
    updatedAt: number;
    _all: number;
};
export type PayoutDayTotalAvgAggregateInputType = {
    totalPaise?: true;
};
export type PayoutDayTotalSumAggregateInputType = {
    totalPaise?: true;
};
export type PayoutDayTotalMinAggregateInputType = {
    day?: true;
    totalPaise?: true;
    updatedAt?: true;
};
export type PayoutDayTotalMaxAggregateInputType = {
    day?: true;
    totalPaise?: true;
    updatedAt?: true;
};
export type PayoutDayTotalCountAggregateInputType = {
    day?: true;
    totalPaise?: true;
    updatedAt?: true;
    _all?: true;
};
export type PayoutDayTotalAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.PayoutDayTotalWhereInput;
    orderBy?: Prisma.PayoutDayTotalOrderByWithRelationInput | Prisma.PayoutDayTotalOrderByWithRelationInput[];
    cursor?: Prisma.PayoutDayTotalWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | PayoutDayTotalCountAggregateInputType;
    _avg?: PayoutDayTotalAvgAggregateInputType;
    _sum?: PayoutDayTotalSumAggregateInputType;
    _min?: PayoutDayTotalMinAggregateInputType;
    _max?: PayoutDayTotalMaxAggregateInputType;
};
export type GetPayoutDayTotalAggregateType<T extends PayoutDayTotalAggregateArgs> = {
    [P in keyof T & keyof AggregatePayoutDayTotal]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregatePayoutDayTotal[P]> : Prisma.GetScalarType<T[P], AggregatePayoutDayTotal[P]>;
};
export type PayoutDayTotalGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.PayoutDayTotalWhereInput;
    orderBy?: Prisma.PayoutDayTotalOrderByWithAggregationInput | Prisma.PayoutDayTotalOrderByWithAggregationInput[];
    by: Prisma.PayoutDayTotalScalarFieldEnum[] | Prisma.PayoutDayTotalScalarFieldEnum;
    having?: Prisma.PayoutDayTotalScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: PayoutDayTotalCountAggregateInputType | true;
    _avg?: PayoutDayTotalAvgAggregateInputType;
    _sum?: PayoutDayTotalSumAggregateInputType;
    _min?: PayoutDayTotalMinAggregateInputType;
    _max?: PayoutDayTotalMaxAggregateInputType;
};
export type PayoutDayTotalGroupByOutputType = {
    day: string;
    totalPaise: bigint;
    updatedAt: Date;
    _count: PayoutDayTotalCountAggregateOutputType | null;
    _avg: PayoutDayTotalAvgAggregateOutputType | null;
    _sum: PayoutDayTotalSumAggregateOutputType | null;
    _min: PayoutDayTotalMinAggregateOutputType | null;
    _max: PayoutDayTotalMaxAggregateOutputType | null;
};
export type GetPayoutDayTotalGroupByPayload<T extends PayoutDayTotalGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<PayoutDayTotalGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof PayoutDayTotalGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], PayoutDayTotalGroupByOutputType[P]> : Prisma.GetScalarType<T[P], PayoutDayTotalGroupByOutputType[P]>;
}>>;
export type PayoutDayTotalWhereInput = {
    AND?: Prisma.PayoutDayTotalWhereInput | Prisma.PayoutDayTotalWhereInput[];
    OR?: Prisma.PayoutDayTotalWhereInput[];
    NOT?: Prisma.PayoutDayTotalWhereInput | Prisma.PayoutDayTotalWhereInput[];
    day?: Prisma.StringFilter<"PayoutDayTotal"> | string;
    totalPaise?: Prisma.BigIntFilter<"PayoutDayTotal"> | bigint | number;
    updatedAt?: Prisma.DateTimeFilter<"PayoutDayTotal"> | Date | string;
};
export type PayoutDayTotalOrderByWithRelationInput = {
    day?: Prisma.SortOrder;
    totalPaise?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
    _relevance?: Prisma.PayoutDayTotalOrderByRelevanceInput;
};
export type PayoutDayTotalWhereUniqueInput = Prisma.AtLeast<{
    day?: string;
    AND?: Prisma.PayoutDayTotalWhereInput | Prisma.PayoutDayTotalWhereInput[];
    OR?: Prisma.PayoutDayTotalWhereInput[];
    NOT?: Prisma.PayoutDayTotalWhereInput | Prisma.PayoutDayTotalWhereInput[];
    totalPaise?: Prisma.BigIntFilter<"PayoutDayTotal"> | bigint | number;
    updatedAt?: Prisma.DateTimeFilter<"PayoutDayTotal"> | Date | string;
}, "day">;
export type PayoutDayTotalOrderByWithAggregationInput = {
    day?: Prisma.SortOrder;
    totalPaise?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
    _count?: Prisma.PayoutDayTotalCountOrderByAggregateInput;
    _avg?: Prisma.PayoutDayTotalAvgOrderByAggregateInput;
    _max?: Prisma.PayoutDayTotalMaxOrderByAggregateInput;
    _min?: Prisma.PayoutDayTotalMinOrderByAggregateInput;
    _sum?: Prisma.PayoutDayTotalSumOrderByAggregateInput;
};
export type PayoutDayTotalScalarWhereWithAggregatesInput = {
    AND?: Prisma.PayoutDayTotalScalarWhereWithAggregatesInput | Prisma.PayoutDayTotalScalarWhereWithAggregatesInput[];
    OR?: Prisma.PayoutDayTotalScalarWhereWithAggregatesInput[];
    NOT?: Prisma.PayoutDayTotalScalarWhereWithAggregatesInput | Prisma.PayoutDayTotalScalarWhereWithAggregatesInput[];
    day?: Prisma.StringWithAggregatesFilter<"PayoutDayTotal"> | string;
    totalPaise?: Prisma.BigIntWithAggregatesFilter<"PayoutDayTotal"> | bigint | number;
    updatedAt?: Prisma.DateTimeWithAggregatesFilter<"PayoutDayTotal"> | Date | string;
};
export type PayoutDayTotalCreateInput = {
    day: string;
    totalPaise?: bigint | number;
    updatedAt?: Date | string;
};
export type PayoutDayTotalUncheckedCreateInput = {
    day: string;
    totalPaise?: bigint | number;
    updatedAt?: Date | string;
};
export type PayoutDayTotalUpdateInput = {
    day?: Prisma.StringFieldUpdateOperationsInput | string;
    totalPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PayoutDayTotalUncheckedUpdateInput = {
    day?: Prisma.StringFieldUpdateOperationsInput | string;
    totalPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PayoutDayTotalCreateManyInput = {
    day: string;
    totalPaise?: bigint | number;
    updatedAt?: Date | string;
};
export type PayoutDayTotalUpdateManyMutationInput = {
    day?: Prisma.StringFieldUpdateOperationsInput | string;
    totalPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PayoutDayTotalUncheckedUpdateManyInput = {
    day?: Prisma.StringFieldUpdateOperationsInput | string;
    totalPaise?: Prisma.BigIntFieldUpdateOperationsInput | bigint | number;
    updatedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type PayoutDayTotalOrderByRelevanceInput = {
    fields: Prisma.PayoutDayTotalOrderByRelevanceFieldEnum | Prisma.PayoutDayTotalOrderByRelevanceFieldEnum[];
    sort: Prisma.SortOrder;
    search: string;
};
export type PayoutDayTotalCountOrderByAggregateInput = {
    day?: Prisma.SortOrder;
    totalPaise?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type PayoutDayTotalAvgOrderByAggregateInput = {
    totalPaise?: Prisma.SortOrder;
};
export type PayoutDayTotalMaxOrderByAggregateInput = {
    day?: Prisma.SortOrder;
    totalPaise?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type PayoutDayTotalMinOrderByAggregateInput = {
    day?: Prisma.SortOrder;
    totalPaise?: Prisma.SortOrder;
    updatedAt?: Prisma.SortOrder;
};
export type PayoutDayTotalSumOrderByAggregateInput = {
    totalPaise?: Prisma.SortOrder;
};
export type PayoutDayTotalSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    day?: boolean;
    totalPaise?: boolean;
    updatedAt?: boolean;
}, ExtArgs["result"]["payoutDayTotal"]>;
export type PayoutDayTotalSelectScalar = {
    day?: boolean;
    totalPaise?: boolean;
    updatedAt?: boolean;
};
export type PayoutDayTotalOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"day" | "totalPaise" | "updatedAt", ExtArgs["result"]["payoutDayTotal"]>;
export type $PayoutDayTotalPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "PayoutDayTotal";
    objects: {};
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        day: string;
        totalPaise: bigint;
        updatedAt: Date;
    }, ExtArgs["result"]["payoutDayTotal"]>;
    composites: {};
};
export type PayoutDayTotalGetPayload<S extends boolean | null | undefined | PayoutDayTotalDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$PayoutDayTotalPayload, S>;
export type PayoutDayTotalCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<PayoutDayTotalFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: PayoutDayTotalCountAggregateInputType | true;
};
export interface PayoutDayTotalDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['PayoutDayTotal'];
        meta: {
            name: 'PayoutDayTotal';
        };
    };
    findUnique<T extends PayoutDayTotalFindUniqueArgs>(args: Prisma.SelectSubset<T, PayoutDayTotalFindUniqueArgs<ExtArgs>>): Prisma.Prisma__PayoutDayTotalClient<runtime.Types.Result.GetResult<Prisma.$PayoutDayTotalPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends PayoutDayTotalFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, PayoutDayTotalFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__PayoutDayTotalClient<runtime.Types.Result.GetResult<Prisma.$PayoutDayTotalPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends PayoutDayTotalFindFirstArgs>(args?: Prisma.SelectSubset<T, PayoutDayTotalFindFirstArgs<ExtArgs>>): Prisma.Prisma__PayoutDayTotalClient<runtime.Types.Result.GetResult<Prisma.$PayoutDayTotalPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends PayoutDayTotalFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, PayoutDayTotalFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__PayoutDayTotalClient<runtime.Types.Result.GetResult<Prisma.$PayoutDayTotalPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends PayoutDayTotalFindManyArgs>(args?: Prisma.SelectSubset<T, PayoutDayTotalFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$PayoutDayTotalPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends PayoutDayTotalCreateArgs>(args: Prisma.SelectSubset<T, PayoutDayTotalCreateArgs<ExtArgs>>): Prisma.Prisma__PayoutDayTotalClient<runtime.Types.Result.GetResult<Prisma.$PayoutDayTotalPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends PayoutDayTotalCreateManyArgs>(args?: Prisma.SelectSubset<T, PayoutDayTotalCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    delete<T extends PayoutDayTotalDeleteArgs>(args: Prisma.SelectSubset<T, PayoutDayTotalDeleteArgs<ExtArgs>>): Prisma.Prisma__PayoutDayTotalClient<runtime.Types.Result.GetResult<Prisma.$PayoutDayTotalPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends PayoutDayTotalUpdateArgs>(args: Prisma.SelectSubset<T, PayoutDayTotalUpdateArgs<ExtArgs>>): Prisma.Prisma__PayoutDayTotalClient<runtime.Types.Result.GetResult<Prisma.$PayoutDayTotalPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends PayoutDayTotalDeleteManyArgs>(args?: Prisma.SelectSubset<T, PayoutDayTotalDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends PayoutDayTotalUpdateManyArgs>(args: Prisma.SelectSubset<T, PayoutDayTotalUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    upsert<T extends PayoutDayTotalUpsertArgs>(args: Prisma.SelectSubset<T, PayoutDayTotalUpsertArgs<ExtArgs>>): Prisma.Prisma__PayoutDayTotalClient<runtime.Types.Result.GetResult<Prisma.$PayoutDayTotalPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends PayoutDayTotalCountArgs>(args?: Prisma.Subset<T, PayoutDayTotalCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], PayoutDayTotalCountAggregateOutputType> : number>;
    aggregate<T extends PayoutDayTotalAggregateArgs>(args: Prisma.Subset<T, PayoutDayTotalAggregateArgs>): Prisma.PrismaPromise<GetPayoutDayTotalAggregateType<T>>;
    groupBy<T extends PayoutDayTotalGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: PayoutDayTotalGroupByArgs['orderBy'];
    } : {
        orderBy?: PayoutDayTotalGroupByArgs['orderBy'];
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
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, PayoutDayTotalGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPayoutDayTotalGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: PayoutDayTotalFieldRefs;
}
export interface Prisma__PayoutDayTotalClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface PayoutDayTotalFieldRefs {
    readonly day: Prisma.FieldRef<"PayoutDayTotal", 'String'>;
    readonly totalPaise: Prisma.FieldRef<"PayoutDayTotal", 'BigInt'>;
    readonly updatedAt: Prisma.FieldRef<"PayoutDayTotal", 'DateTime'>;
}
export type PayoutDayTotalFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutDayTotalSelect<ExtArgs> | null;
    omit?: Prisma.PayoutDayTotalOmit<ExtArgs> | null;
    where: Prisma.PayoutDayTotalWhereUniqueInput;
};
export type PayoutDayTotalFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutDayTotalSelect<ExtArgs> | null;
    omit?: Prisma.PayoutDayTotalOmit<ExtArgs> | null;
    where: Prisma.PayoutDayTotalWhereUniqueInput;
};
export type PayoutDayTotalFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutDayTotalSelect<ExtArgs> | null;
    omit?: Prisma.PayoutDayTotalOmit<ExtArgs> | null;
    where?: Prisma.PayoutDayTotalWhereInput;
    orderBy?: Prisma.PayoutDayTotalOrderByWithRelationInput | Prisma.PayoutDayTotalOrderByWithRelationInput[];
    cursor?: Prisma.PayoutDayTotalWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.PayoutDayTotalScalarFieldEnum | Prisma.PayoutDayTotalScalarFieldEnum[];
};
export type PayoutDayTotalFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutDayTotalSelect<ExtArgs> | null;
    omit?: Prisma.PayoutDayTotalOmit<ExtArgs> | null;
    where?: Prisma.PayoutDayTotalWhereInput;
    orderBy?: Prisma.PayoutDayTotalOrderByWithRelationInput | Prisma.PayoutDayTotalOrderByWithRelationInput[];
    cursor?: Prisma.PayoutDayTotalWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.PayoutDayTotalScalarFieldEnum | Prisma.PayoutDayTotalScalarFieldEnum[];
};
export type PayoutDayTotalFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutDayTotalSelect<ExtArgs> | null;
    omit?: Prisma.PayoutDayTotalOmit<ExtArgs> | null;
    where?: Prisma.PayoutDayTotalWhereInput;
    orderBy?: Prisma.PayoutDayTotalOrderByWithRelationInput | Prisma.PayoutDayTotalOrderByWithRelationInput[];
    cursor?: Prisma.PayoutDayTotalWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.PayoutDayTotalScalarFieldEnum | Prisma.PayoutDayTotalScalarFieldEnum[];
};
export type PayoutDayTotalCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutDayTotalSelect<ExtArgs> | null;
    omit?: Prisma.PayoutDayTotalOmit<ExtArgs> | null;
    data: Prisma.XOR<Prisma.PayoutDayTotalCreateInput, Prisma.PayoutDayTotalUncheckedCreateInput>;
};
export type PayoutDayTotalCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.PayoutDayTotalCreateManyInput | Prisma.PayoutDayTotalCreateManyInput[];
    skipDuplicates?: boolean;
};
export type PayoutDayTotalUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutDayTotalSelect<ExtArgs> | null;
    omit?: Prisma.PayoutDayTotalOmit<ExtArgs> | null;
    data: Prisma.XOR<Prisma.PayoutDayTotalUpdateInput, Prisma.PayoutDayTotalUncheckedUpdateInput>;
    where: Prisma.PayoutDayTotalWhereUniqueInput;
};
export type PayoutDayTotalUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.PayoutDayTotalUpdateManyMutationInput, Prisma.PayoutDayTotalUncheckedUpdateManyInput>;
    where?: Prisma.PayoutDayTotalWhereInput;
    limit?: number;
};
export type PayoutDayTotalUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutDayTotalSelect<ExtArgs> | null;
    omit?: Prisma.PayoutDayTotalOmit<ExtArgs> | null;
    where: Prisma.PayoutDayTotalWhereUniqueInput;
    create: Prisma.XOR<Prisma.PayoutDayTotalCreateInput, Prisma.PayoutDayTotalUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.PayoutDayTotalUpdateInput, Prisma.PayoutDayTotalUncheckedUpdateInput>;
};
export type PayoutDayTotalDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutDayTotalSelect<ExtArgs> | null;
    omit?: Prisma.PayoutDayTotalOmit<ExtArgs> | null;
    where: Prisma.PayoutDayTotalWhereUniqueInput;
};
export type PayoutDayTotalDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.PayoutDayTotalWhereInput;
    limit?: number;
};
export type PayoutDayTotalDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.PayoutDayTotalSelect<ExtArgs> | null;
    omit?: Prisma.PayoutDayTotalOmit<ExtArgs> | null;
};
