export type AcceptableValue = string | number | boolean | bigint

export class RenamedValue<T extends AcceptableValue> {
    constructor(public rename: string, public _default: T) {}
}

export class OptionalValue<T extends AcceptableValue> {
    constructor(public castAs: T, public rename?: string) {}
}

export type AcceptableGeneric = Record<string, AcceptableValue>

export type UseStateParamArgument<T extends AcceptableGeneric> = {
    [K in keyof T]: T[K] | RenamedValue<T[K]> | OptionalValue<T[K]>
}

export type FunctionOf<Arg, Return> = (arg: Arg) => Return

export const renamed = <T extends AcceptableValue>(
    rename: string,
    _default: T
): RenamedValue<T> => new RenamedValue(rename, _default)

export const optional = <T extends AcceptableValue>(
    castAs: T,
    rename?: string
): OptionalValue<T> => new OptionalValue(castAs, rename)

export const useStateParamUtils = { renamed, optional }
export type UseStateParamUtils = typeof useStateParamUtils

const caster = <T>(type: string, raw: string, _default: T) => {
    try {
        switch (type) {
            case "number":
                return !isNaN(Number(raw)) ? (Number(raw) as T) : _default
            case "bigint":
                return BigInt(raw) as T
            case "boolean":
                return (raw === "true") as T
            case "string":
                return raw as T
            default:
                return _default
        }
    } catch {
        return _default
    }
}

type Fixer<T extends AcceptableValue> = T extends string
    ? string
    : T extends number
    ? number
    : T extends boolean
    ? boolean
    : T extends bigint
    ? bigint
    : T

type Unwrap<T extends Record<string, any>> = { [K in keyof T]: T[K] } & {}
type KeyFixer<T extends Record<string, any>> = Unwrap<
    {
        [K in keyof T as undefined extends T[K] ? K : never]?: T[K]
    } & {
        [K in keyof T as undefined extends T[K] ? never : K]: T[K]
    }
>

export type ReturnTypeCaster<
    A extends AcceptableGeneric,
    T extends UseStateParamArgument<A> = UseStateParamArgument<A>
> = KeyFixer<{
    [K in keyof T]: T[K] extends OptionalValue<infer P>
        ? Fixer<P> | undefined
        : T[K] extends RenamedValue<infer C>
        ? Fixer<C>
        : T[K] extends AcceptableValue
        ? Fixer<T[K]>
        : T[K]
}>

export type ArgumentTypeCaster<
    A extends AcceptableGeneric,
    T extends UseStateParamArgument<A> = UseStateParamArgument<A>
> = KeyFixer<{
    [K in keyof T]: T[K] extends OptionalValue<infer P>
        ? Fixer<P> | undefined | null
        : T[K] extends RenamedValue<infer C>
        ? Fixer<C> | undefined | null
        : T[K] extends AcceptableValue
        ? Fixer<T[K]> | undefined | null
        : T[K]
}>

type DeserializeResult<T> = T extends UseStateParamArgument<infer C> ? C : never

export const deserializer = <
    T extends AcceptableGeneric,
    P extends UseStateParamArgument<T> = UseStateParamArgument<T>
>(
    param: UseStateParamArgument<T>,
    locationSearch: string
): DeserializeResult<P> => {
    const sp = new URLSearchParams(locationSearch)

    return Object.entries(param).reduce((prev, [key, value]) => {
        const keyToExtract =
            value instanceof RenamedValue
                ? value.rename
                : value instanceof OptionalValue
                ? value.rename || key
                : key

        const _realValue = sp.get(keyToExtract)

        if (value instanceof OptionalValue) {
            if (_realValue === null) return prev

            const castAs = value.castAs
            const _cast = caster(typeof castAs, _realValue, undefined)
            if (_cast !== undefined)
                prev[key as keyof ReturnTypeCaster<T, P>] = _cast

            return prev
        }

        const _default = value instanceof RenamedValue ? value._default : value

        if (_realValue === null) {
            prev[key as keyof ReturnTypeCaster<T, P>] = _default
        } else {
            prev[key as keyof ReturnTypeCaster<T, P>] = caster(
                typeof _default,
                _realValue!,
                _default
            ) as any
        }

        return prev
    }, {} as DeserializeResult<P>)
}

export const serializer = <
    T extends AcceptableGeneric,
    P extends UseStateParamArgument<T> = UseStateParamArgument<T>
>(
    arg: Partial<ReturnTypeCaster<T, P>>,
    origin: P
) => {
    return Object.entries(origin).reduce((prev, [key, current]) => {
        const givenValue = arg[key as keyof typeof arg]

        if (givenValue === undefined || givenValue === null) return prev

        const keyToSet =
            current instanceof RenamedValue
                ? current.rename
                : current instanceof OptionalValue
                ? current.rename || key
                : key

        if (current instanceof RenamedValue) {
            const _default = current._default
            if (_default !== givenValue) {
                prev[keyToSet] = givenValue
            }

            return prev
        }

        if (givenValue !== current) {
            prev[keyToSet] = givenValue
        }

        return prev
    }, {} as Record<string, any>)
}
