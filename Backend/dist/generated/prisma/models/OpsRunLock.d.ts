import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace.js";
export type OpsRunLockModel = runtime.Types.Result.DefaultSelection<Prisma.$OpsRunLockPayload>;
export type AggregateOpsRunLock = {
    _count: OpsRunLockCountAggregateOutputType | null;
    _min: OpsRunLockMinAggregateOutputType | null;
    _max: OpsRunLockMaxAggregateOutputType | null;
};
export type OpsRunLockMinAggregateOutputType = {
    name: string | null;
    lockedAt: Date | null;
    holder: string | null;
};
export type OpsRunLockMaxAggregateOutputType = {
    name: string | null;
    lockedAt: Date | null;
    holder: string | null;
};
export type OpsRunLockCountAggregateOutputType = {
    name: number;
    lockedAt: number;
    holder: number;
    _all: number;
};
export type OpsRunLockMinAggregateInputType = {
    name?: true;
    lockedAt?: true;
    holder?: true;
};
export type OpsRunLockMaxAggregateInputType = {
    name?: true;
    lockedAt?: true;
    holder?: true;
};
export type OpsRunLockCountAggregateInputType = {
    name?: true;
    lockedAt?: true;
    holder?: true;
    _all?: true;
};
export type OpsRunLockAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.OpsRunLockWhereInput;
    orderBy?: Prisma.OpsRunLockOrderByWithRelationInput | Prisma.OpsRunLockOrderByWithRelationInput[];
    cursor?: Prisma.OpsRunLockWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | OpsRunLockCountAggregateInputType;
    _min?: OpsRunLockMinAggregateInputType;
    _max?: OpsRunLockMaxAggregateInputType;
};
export type GetOpsRunLockAggregateType<T extends OpsRunLockAggregateArgs> = {
    [P in keyof T & keyof AggregateOpsRunLock]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregateOpsRunLock[P]> : Prisma.GetScalarType<T[P], AggregateOpsRunLock[P]>;
};
export type OpsRunLockGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.OpsRunLockWhereInput;
    orderBy?: Prisma.OpsRunLockOrderByWithAggregationInput | Prisma.OpsRunLockOrderByWithAggregationInput[];
    by: Prisma.OpsRunLockScalarFieldEnum[] | Prisma.OpsRunLockScalarFieldEnum;
    having?: Prisma.OpsRunLockScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: OpsRunLockCountAggregateInputType | true;
    _min?: OpsRunLockMinAggregateInputType;
    _max?: OpsRunLockMaxAggregateInputType;
};
export type OpsRunLockGroupByOutputType = {
    name: string;
    lockedAt: Date;
    holder: string | null;
    _count: OpsRunLockCountAggregateOutputType | null;
    _min: OpsRunLockMinAggregateOutputType | null;
    _max: OpsRunLockMaxAggregateOutputType | null;
};
export type GetOpsRunLockGroupByPayload<T extends OpsRunLockGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<OpsRunLockGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof OpsRunLockGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], OpsRunLockGroupByOutputType[P]> : Prisma.GetScalarType<T[P], OpsRunLockGroupByOutputType[P]>;
}>>;
export type OpsRunLockWhereInput = {
    AND?: Prisma.OpsRunLockWhereInput | Prisma.OpsRunLockWhereInput[];
    OR?: Prisma.OpsRunLockWhereInput[];
    NOT?: Prisma.OpsRunLockWhereInput | Prisma.OpsRunLockWhereInput[];
    name?: Prisma.StringFilter<"OpsRunLock"> | string;
    lockedAt?: Prisma.DateTimeFilter<"OpsRunLock"> | Date | string;
    holder?: Prisma.StringNullableFilter<"OpsRunLock"> | string | null;
};
export type OpsRunLockOrderByWithRelationInput = {
    name?: Prisma.SortOrder;
    lockedAt?: Prisma.SortOrder;
    holder?: Prisma.SortOrderInput | Prisma.SortOrder;
    _relevance?: Prisma.OpsRunLockOrderByRelevanceInput;
};
export type OpsRunLockWhereUniqueInput = Prisma.AtLeast<{
    name?: string;
    AND?: Prisma.OpsRunLockWhereInput | Prisma.OpsRunLockWhereInput[];
    OR?: Prisma.OpsRunLockWhereInput[];
    NOT?: Prisma.OpsRunLockWhereInput | Prisma.OpsRunLockWhereInput[];
    lockedAt?: Prisma.DateTimeFilter<"OpsRunLock"> | Date | string;
    holder?: Prisma.StringNullableFilter<"OpsRunLock"> | string | null;
}, "name">;
export type OpsRunLockOrderByWithAggregationInput = {
    name?: Prisma.SortOrder;
    lockedAt?: Prisma.SortOrder;
    holder?: Prisma.SortOrderInput | Prisma.SortOrder;
    _count?: Prisma.OpsRunLockCountOrderByAggregateInput;
    _max?: Prisma.OpsRunLockMaxOrderByAggregateInput;
    _min?: Prisma.OpsRunLockMinOrderByAggregateInput;
};
export type OpsRunLockScalarWhereWithAggregatesInput = {
    AND?: Prisma.OpsRunLockScalarWhereWithAggregatesInput | Prisma.OpsRunLockScalarWhereWithAggregatesInput[];
    OR?: Prisma.OpsRunLockScalarWhereWithAggregatesInput[];
    NOT?: Prisma.OpsRunLockScalarWhereWithAggregatesInput | Prisma.OpsRunLockScalarWhereWithAggregatesInput[];
    name?: Prisma.StringWithAggregatesFilter<"OpsRunLock"> | string;
    lockedAt?: Prisma.DateTimeWithAggregatesFilter<"OpsRunLock"> | Date | string;
    holder?: Prisma.StringNullableWithAggregatesFilter<"OpsRunLock"> | string | null;
};
export type OpsRunLockCreateInput = {
    name: string;
    lockedAt: Date | string;
    holder?: string | null;
};
export type OpsRunLockUncheckedCreateInput = {
    name: string;
    lockedAt: Date | string;
    holder?: string | null;
};
export type OpsRunLockUpdateInput = {
    name?: Prisma.StringFieldUpdateOperationsInput | string;
    lockedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    holder?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
};
export type OpsRunLockUncheckedUpdateInput = {
    name?: Prisma.StringFieldUpdateOperationsInput | string;
    lockedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    holder?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
};
export type OpsRunLockCreateManyInput = {
    name: string;
    lockedAt: Date | string;
    holder?: string | null;
};
export type OpsRunLockUpdateManyMutationInput = {
    name?: Prisma.StringFieldUpdateOperationsInput | string;
    lockedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    holder?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
};
export type OpsRunLockUncheckedUpdateManyInput = {
    name?: Prisma.StringFieldUpdateOperationsInput | string;
    lockedAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
    holder?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
};
export type OpsRunLockOrderByRelevanceInput = {
    fields: Prisma.OpsRunLockOrderByRelevanceFieldEnum | Prisma.OpsRunLockOrderByRelevanceFieldEnum[];
    sort: Prisma.SortOrder;
    search: string;
};
export type OpsRunLockCountOrderByAggregateInput = {
    name?: Prisma.SortOrder;
    lockedAt?: Prisma.SortOrder;
    holder?: Prisma.SortOrder;
};
export type OpsRunLockMaxOrderByAggregateInput = {
    name?: Prisma.SortOrder;
    lockedAt?: Prisma.SortOrder;
    holder?: Prisma.SortOrder;
};
export type OpsRunLockMinOrderByAggregateInput = {
    name?: Prisma.SortOrder;
    lockedAt?: Prisma.SortOrder;
    holder?: Prisma.SortOrder;
};
export type OpsRunLockSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    name?: boolean;
    lockedAt?: boolean;
    holder?: boolean;
}, ExtArgs["result"]["opsRunLock"]>;
export type OpsRunLockSelectScalar = {
    name?: boolean;
    lockedAt?: boolean;
    holder?: boolean;
};
export type OpsRunLockOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"name" | "lockedAt" | "holder", ExtArgs["result"]["opsRunLock"]>;
export type $OpsRunLockPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "OpsRunLock";
    objects: {};
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        name: string;
        lockedAt: Date;
        holder: string | null;
    }, ExtArgs["result"]["opsRunLock"]>;
    composites: {};
};
export type OpsRunLockGetPayload<S extends boolean | null | undefined | OpsRunLockDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$OpsRunLockPayload, S>;
export type OpsRunLockCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<OpsRunLockFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: OpsRunLockCountAggregateInputType | true;
};
export interface OpsRunLockDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['OpsRunLock'];
        meta: {
            name: 'OpsRunLock';
        };
    };
    findUnique<T extends OpsRunLockFindUniqueArgs>(args: Prisma.SelectSubset<T, OpsRunLockFindUniqueArgs<ExtArgs>>): Prisma.Prisma__OpsRunLockClient<runtime.Types.Result.GetResult<Prisma.$OpsRunLockPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends OpsRunLockFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, OpsRunLockFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__OpsRunLockClient<runtime.Types.Result.GetResult<Prisma.$OpsRunLockPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends OpsRunLockFindFirstArgs>(args?: Prisma.SelectSubset<T, OpsRunLockFindFirstArgs<ExtArgs>>): Prisma.Prisma__OpsRunLockClient<runtime.Types.Result.GetResult<Prisma.$OpsRunLockPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends OpsRunLockFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, OpsRunLockFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__OpsRunLockClient<runtime.Types.Result.GetResult<Prisma.$OpsRunLockPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends OpsRunLockFindManyArgs>(args?: Prisma.SelectSubset<T, OpsRunLockFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$OpsRunLockPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends OpsRunLockCreateArgs>(args: Prisma.SelectSubset<T, OpsRunLockCreateArgs<ExtArgs>>): Prisma.Prisma__OpsRunLockClient<runtime.Types.Result.GetResult<Prisma.$OpsRunLockPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends OpsRunLockCreateManyArgs>(args?: Prisma.SelectSubset<T, OpsRunLockCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    delete<T extends OpsRunLockDeleteArgs>(args: Prisma.SelectSubset<T, OpsRunLockDeleteArgs<ExtArgs>>): Prisma.Prisma__OpsRunLockClient<runtime.Types.Result.GetResult<Prisma.$OpsRunLockPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends OpsRunLockUpdateArgs>(args: Prisma.SelectSubset<T, OpsRunLockUpdateArgs<ExtArgs>>): Prisma.Prisma__OpsRunLockClient<runtime.Types.Result.GetResult<Prisma.$OpsRunLockPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends OpsRunLockDeleteManyArgs>(args?: Prisma.SelectSubset<T, OpsRunLockDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends OpsRunLockUpdateManyArgs>(args: Prisma.SelectSubset<T, OpsRunLockUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    upsert<T extends OpsRunLockUpsertArgs>(args: Prisma.SelectSubset<T, OpsRunLockUpsertArgs<ExtArgs>>): Prisma.Prisma__OpsRunLockClient<runtime.Types.Result.GetResult<Prisma.$OpsRunLockPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends OpsRunLockCountArgs>(args?: Prisma.Subset<T, OpsRunLockCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], OpsRunLockCountAggregateOutputType> : number>;
    aggregate<T extends OpsRunLockAggregateArgs>(args: Prisma.Subset<T, OpsRunLockAggregateArgs>): Prisma.PrismaPromise<GetOpsRunLockAggregateType<T>>;
    groupBy<T extends OpsRunLockGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: OpsRunLockGroupByArgs['orderBy'];
    } : {
        orderBy?: OpsRunLockGroupByArgs['orderBy'];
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
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, OpsRunLockGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetOpsRunLockGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: OpsRunLockFieldRefs;
}
export interface Prisma__OpsRunLockClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface OpsRunLockFieldRefs {
    readonly name: Prisma.FieldRef<"OpsRunLock", 'String'>;
    readonly lockedAt: Prisma.FieldRef<"OpsRunLock", 'DateTime'>;
    readonly holder: Prisma.FieldRef<"OpsRunLock", 'String'>;
}
export type OpsRunLockFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsRunLockSelect<ExtArgs> | null;
    omit?: Prisma.OpsRunLockOmit<ExtArgs> | null;
    where: Prisma.OpsRunLockWhereUniqueInput;
};
export type OpsRunLockFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsRunLockSelect<ExtArgs> | null;
    omit?: Prisma.OpsRunLockOmit<ExtArgs> | null;
    where: Prisma.OpsRunLockWhereUniqueInput;
};
export type OpsRunLockFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsRunLockSelect<ExtArgs> | null;
    omit?: Prisma.OpsRunLockOmit<ExtArgs> | null;
    where?: Prisma.OpsRunLockWhereInput;
    orderBy?: Prisma.OpsRunLockOrderByWithRelationInput | Prisma.OpsRunLockOrderByWithRelationInput[];
    cursor?: Prisma.OpsRunLockWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.OpsRunLockScalarFieldEnum | Prisma.OpsRunLockScalarFieldEnum[];
};
export type OpsRunLockFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsRunLockSelect<ExtArgs> | null;
    omit?: Prisma.OpsRunLockOmit<ExtArgs> | null;
    where?: Prisma.OpsRunLockWhereInput;
    orderBy?: Prisma.OpsRunLockOrderByWithRelationInput | Prisma.OpsRunLockOrderByWithRelationInput[];
    cursor?: Prisma.OpsRunLockWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.OpsRunLockScalarFieldEnum | Prisma.OpsRunLockScalarFieldEnum[];
};
export type OpsRunLockFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsRunLockSelect<ExtArgs> | null;
    omit?: Prisma.OpsRunLockOmit<ExtArgs> | null;
    where?: Prisma.OpsRunLockWhereInput;
    orderBy?: Prisma.OpsRunLockOrderByWithRelationInput | Prisma.OpsRunLockOrderByWithRelationInput[];
    cursor?: Prisma.OpsRunLockWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.OpsRunLockScalarFieldEnum | Prisma.OpsRunLockScalarFieldEnum[];
};
export type OpsRunLockCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsRunLockSelect<ExtArgs> | null;
    omit?: Prisma.OpsRunLockOmit<ExtArgs> | null;
    data: Prisma.XOR<Prisma.OpsRunLockCreateInput, Prisma.OpsRunLockUncheckedCreateInput>;
};
export type OpsRunLockCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.OpsRunLockCreateManyInput | Prisma.OpsRunLockCreateManyInput[];
    skipDuplicates?: boolean;
};
export type OpsRunLockUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsRunLockSelect<ExtArgs> | null;
    omit?: Prisma.OpsRunLockOmit<ExtArgs> | null;
    data: Prisma.XOR<Prisma.OpsRunLockUpdateInput, Prisma.OpsRunLockUncheckedUpdateInput>;
    where: Prisma.OpsRunLockWhereUniqueInput;
};
export type OpsRunLockUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.OpsRunLockUpdateManyMutationInput, Prisma.OpsRunLockUncheckedUpdateManyInput>;
    where?: Prisma.OpsRunLockWhereInput;
    limit?: number;
};
export type OpsRunLockUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsRunLockSelect<ExtArgs> | null;
    omit?: Prisma.OpsRunLockOmit<ExtArgs> | null;
    where: Prisma.OpsRunLockWhereUniqueInput;
    create: Prisma.XOR<Prisma.OpsRunLockCreateInput, Prisma.OpsRunLockUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.OpsRunLockUpdateInput, Prisma.OpsRunLockUncheckedUpdateInput>;
};
export type OpsRunLockDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsRunLockSelect<ExtArgs> | null;
    omit?: Prisma.OpsRunLockOmit<ExtArgs> | null;
    where: Prisma.OpsRunLockWhereUniqueInput;
};
export type OpsRunLockDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.OpsRunLockWhereInput;
    limit?: number;
};
export type OpsRunLockDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.OpsRunLockSelect<ExtArgs> | null;
    omit?: Prisma.OpsRunLockOmit<ExtArgs> | null;
};
