import { createEffect, on, onCleanup } from "solid-js"
import { createStore } from "solid-js/store"

export type UseHoverState<T extends HTMLElement> = {
    element: T | null
    isHovered: boolean
}

export type UseHoverOptions<T extends HTMLElement> = {
    onMouseEnter?: (event: MouseEvent & { target: T | null; currentTarget: T | null }) => void
    onMouseLeave?: (event: MouseEvent & { target: T | null; currentTarget: T | null }) => void
}

export function useHover<T extends HTMLElement>(options?: UseHoverOptions<T>) {
    const [state, setState] = createStore<UseHoverState<T>>({
        element: null,
        isHovered: false,
    })

    const setRef = (ref: T | null) => setState("element", ref)

    const onMouseOver = (event: MouseEvent) =>
        void (setState("isHovered", true), options?.onMouseEnter?.(event as any))

    const onMouseLeave = (event: MouseEvent) =>
        void (setState("isHovered", false), options?.onMouseLeave?.(event as any))

    createEffect(
        on(
            () => state.element,
            (element) => {
                element?.addEventListener("mouseover", onMouseOver)
                element?.addEventListener("mouseleave", onMouseLeave)
                onCleanup(() => {
                    element?.removeEventListener("mouseover", onMouseOver)
                    element?.removeEventListener("mouseleave", onMouseLeave)
                })
            }
        )
    )

    return { state, setRef }
}
