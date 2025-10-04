import { createStore, reconcile } from "solid-js/store"
import { createEffect } from "solid-js"
import { useLocation, useNavigate, type NavigateOptions } from "@solidjs/router"
import {
    useStateParamUtils,
    deserializer,
    type AcceptableGeneric,
    type UseStateParamArgument,
    type UseStateParamUtils,
    type ReturnTypeCaster,
    serializer,
    type ArgumentTypeCaster,
} from "./prelude"

export function useStateParam<
    const T extends AcceptableGeneric,
    P extends UseStateParamArgument<T> = UseStateParamArgument<T>
>(arg: (utils: UseStateParamUtils) => P) {
    const _default = arg(useStateParamUtils)
    const location = useLocation()
    const navigate = useNavigate()

    const initial = deserializer<T, P>(_default, location.search)
    const [state, setState] = createStore(initial)
    const [params, setParams] = createStore(initial)

    const dynamicSetter = () => {
        const deserialized = deserializer<T, P>(_default, location.search)
        setState(reconcile(deserialized))
        setParams(reconcile(deserialized))
    }

    createEffect(dynamicSetter)

    const go = (
        arg?: Partial<ArgumentTypeCaster<T, P>>,
        options?: Partial<NavigateOptions<unknown>>
    ) => {
        const serialized = serializer(
            {
                // relative to params
                ...params,
                ...arg,
            },
            _default
        )
        const param = new URLSearchParams(serialized)
        param.sort()
        const stringParam = !param.toString() ? "" : `?${param}`
        const newURI = `${location.pathname}${stringParam}`
        navigate(newURI, options)
    }

    const update = (_updateWidth: Partial<ReturnTypeCaster<T, P>>) => {
        return {
            go: () => void 0,
        }
    }

    const reset = (_keys: (keyof T)[]) => void 0

    const pick = () => void 0

    const omit = () => void 0

    return { state, params, go, pick, omit, update, reset }
}
