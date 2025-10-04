import {
    createEffect,
    createMemo,
    createSignal,
    onCleanup,
    Show,
    splitProps,
    type JSX,
    type ValidComponent,
} from "solid-js"
import { Dynamic, type DynamicProps } from "solid-js/web"
import { mergeRefs } from "../../utils/merge-refs"

type PresenceClassMap = {
    _default?: string
    _open?: string
    _closed?: string
}

export type PresenceProps<TData, TComponent extends ValidComponent = "div"> = {
    children?: JSX.Element
    when?: TData | false | null | undefined
    as?: TComponent
    class?: PresenceClassMap | string
} & Omit<DynamicProps<TComponent>, "children" | "component" | "class">

export function Presence<TData, TComponent extends ValidComponent = "div">(
    props: PresenceProps<TData, TComponent>
): JSX.Element {
    const [local, rest] = splitProps(props as PresenceProps<any, "div">, [
        "children",
        "when",
        "as",
        "class",
        "ref",
    ])
    const [when, setWhen] = createSignal(local.when)
    const [localRef, setLocalRef] = createSignal<HTMLElement>()
    const refs = mergeRefs(setLocalRef, local.ref)

    const hideController = () => when() && setWhen(false)

    const listenerRemover = () => {
        localRef()?.removeEventListener("animationend", hideController)
        localRef()?.removeEventListener("transitionend", hideController)
    }

    const attributeModifier = (set: string, remove: string) => {
        localRef()?.removeAttribute(remove)
        localRef()?.setAttribute(set, "")
    }

    createEffect(() => {
        const when = local.when
        const ref = localRef()

        if (when) {
            setWhen(true)
            listenerRemover()
            return attributeModifier("data-open", "data-closed")
        }

        if (!ref) return setWhen(false)

        attributeModifier("data-closed", "data-open")

        const computedStyle = getComputedStyle(ref)
        const animationDuration = computedStyle.animationDuration || "0s"
        const transitionDuration = computedStyle.transitionDuration || "0s"

        if (animationDuration === "0s" && transitionDuration === "0s") return setWhen(false)

        ref.addEventListener("animationend", hideController)
        ref.addEventListener("transitionend", hideController)

        onCleanup(listenerRemover)
    })

    onCleanup(listenerRemover)

    const classMemo = createMemo(() => {
        const clazz = local.class

        if (typeof clazz === "object") {
            return [clazz._default, local.when ? clazz._open : clazz._closed]
                .filter((x) => Boolean(x?.trim()))
                .join(" ")
        }

        return clazz
    })

    return (
        <Show when={when()}>
            <Dynamic component={local.as || "div"} class={classMemo()} ref={refs} {...rest}>
                {local.children}
            </Dynamic>
        </Show>
    )
}

if (import.meta.vitest) {
    const { describe, it, expect } = import.meta.vitest
    const { createSignal } = await import("solid-js")
    const { render } = await import("@solidjs/testing-library")

    await import("@testing-library/jest-dom/vitest")

    describe.concurrent('"Presence" component tests', () => {
        it.concurrent('component must be response to props change "when"', () => {
            const [show, setShow] = createSignal(false)

            const { queryByTestId } = render(() => (
                <Presence data-testid="santana0" when={show()}>
                    Santana
                </Presence>
            ))

            expect(queryByTestId("santana0")).not.toBeInTheDocument()
            setShow(true)
            expect(queryByTestId("santana0")).toBeInTheDocument()
            expect(queryByTestId("santana0")?.tagName).toBe("DIV")
            setShow(false)
            expect(queryByTestId("santana0")).not.toBeInTheDocument()
        })

        it.concurrent('component can cast "as" another else, should forward props', () => {
            const { queryByTestId } = render(() => (
                <Presence data-testid="santana" as="p" id="oke" when={true}>
                    Santana
                </Presence>
            ))

            expect(queryByTestId("santana")).toBeInTheDocument()
            expect(queryByTestId("santana")?.tagName).toBe("P")
            expect(queryByTestId("santana")).toHaveAttribute("id", "oke")
        })

        it.concurrent('test data attribute when props "when" changed', () => {
            const [show, setShow] = createSignal(false)

            const { queryByTestId } = render(() => (
                <Presence
                    data-testid="santana"
                    class={{
                        _open: "presence-open",
                        _closed: "presence-closed",
                        _default: "presence",
                    }}
                    when={show()}
                >
                    Santana
                </Presence>
            ))

            expect(queryByTestId("santana")).not.toBeInTheDocument()
            setShow(true)
            expect(queryByTestId("santana")).toBeInTheDocument()
            expect(queryByTestId("santana")).toHaveAttribute("data-open")
            expect(queryByTestId("santana")).toHaveClass("presence-open", "presence")
            expect(queryByTestId("santana")).not.toHaveAttribute("data-closed")
            expect(queryByTestId("santana")).not.toHaveClass("presence-closed")
            setShow(!true)
            expect(queryByTestId("santana")).toHaveAttribute("data-closed")
            expect(queryByTestId("santana")).toHaveClass("presence-closed", "presence")
            expect(queryByTestId("santana")).not.toHaveAttribute("data-open")
            expect(queryByTestId("santana")).not.toHaveClass("presence-open")
            setShow(true)
            expect(queryByTestId("santana")).toBeInTheDocument()
            expect(queryByTestId("santana")).toHaveAttribute("data-open")
            expect(queryByTestId("santana")).toHaveClass("presence-open", "presence")
            expect(queryByTestId("santana")).not.toHaveAttribute("data-closed")
            expect(queryByTestId("santana")).not.toHaveClass("presence-closed")
        })
    })
}
