import { Dynamic, type DynamicProps } from "solid-js/web"
import {
    Show as ShowPrimitive,
    splitProps,
    type Accessor,
    type JSX,
    type ValidComponent,
} from "solid-js"

export type ShowProps<T, C extends ValidComponent> = {
    when: T | undefined | null | false
    fallback?: JSX.Element
    as?: C
    children: JSX.Element | ((item: Accessor<NonNullable<T>>) => JSX.Element)
} & Omit<DynamicProps<C>, "children" | "component">

export function Show<T, VComponent extends ValidComponent>(props: ShowProps<T, VComponent>) {
    const [local, rest] = splitProps(props, ["when", "fallback", "as", "children"])

    return (
        <ShowPrimitive when={local.when} fallback={local.fallback}>
            {(value) => (
                <ShowPrimitive
                    when={local.as}
                    fallback={
                        typeof local.children === "function"
                            ? local.children(value)
                            : local.children
                    }
                >
                    {(as) => (
                        <Dynamic<"div"> component={as()} {...rest}>
                            {typeof local.children === "function"
                                ? local.children(value)
                                : local.children}
                        </Dynamic>
                    )}
                </ShowPrimitive>
            )}
        </ShowPrimitive>
    )
}

if (import.meta.vitest) {
    const { render } = await import("@solidjs/testing-library")
    const { createSignal } = await import("solid-js")
    const { it, expect } = import.meta.vitest

    await import("@testing-library/jest-dom/vitest")

    it.concurrent("test proper render", () => {
        const [show, setShow] = createSignal(false)

        const { queryByText } = render(() => <Show when={show()}>Hello World</Show>)
        expect(queryByText("Hello World")).not.toBeInTheDocument()

        setShow(true)
        expect(queryByText("Hello World")).toBeInTheDocument()
    })

    it.concurrent('test proper render, render "when" value properly', () => {
        const { queryByText } = render(() => <Show when="Hello Rock">{(text) => text()}</Show>)
        expect(queryByText("Hello Rock")).toBeInTheDocument()
    })

    it.concurrent("test proper render fallback", () => {
        const { queryByText } = render(() => (
            <Show when="" fallback={<span>This is fallback</span>}>
                {(text) => text()}
            </Show>
        ))
        expect(queryByText("This is fallback")).toBeInTheDocument()
        expect(queryByText("This is fallback")?.tagName).toBe("SPAN")
    })

    it.concurrent('test proper render "as" something', () => {
        const [show, setShow] = createSignal(false)
        const [ref, setRef] = createSignal<HTMLElement>()

        const { queryByText } = render(() => (
            <Show when={show()} as="button" class="oke" id="button" ref={setRef}>
                Hello World
            </Show>
        ))
        expect(queryByText("Hello World")).not.toBeInTheDocument()

        setShow(true)
        expect(queryByText("Hello World")).toBeInTheDocument()
        expect(queryByText("Hello World")).toHaveAttribute("class", "oke")
        expect(queryByText("Hello World")).toHaveAttribute("id", "button")
        expect(queryByText("Hello World")?.tagName).toBe("BUTTON")

        expect(ref()).instanceOf(HTMLButtonElement)
    })

    it.concurrent('test proper render "as" something, render "when" value properly', () => {
        const [content, setContent] = createSignal<string>()
        const [ref, setRef] = createSignal<HTMLElement>()

        const { queryByText } = render(() => (
            <Show when={content()} as="button" class="oke" id="button" ref={setRef}>
                {(value) => `Hello World ${value()}`}
            </Show>
        ))
        expect(queryByText("Hello World")).not.toBeInTheDocument()

        setContent("Zahrul")

        expect(queryByText("Hello World Zahrul")).toBeInTheDocument()
        expect(ref()).instanceOf(HTMLButtonElement)
    })

    it.concurrent('test proper render "as" something, render fallback', () => {
        const { queryByText } = render(() => (
            <Show
                when={""}
                as="button"
                class="oke"
                id="button"
                fallback={<span>Ini fallback</span>}
            >
                {(value) => `Hello World ${value()}`}
            </Show>
        ))
        expect(queryByText("Ini fallback")).toBeInTheDocument()
        expect(queryByText("Ini fallback")?.tagName).toBe("SPAN")
    })

    it.concurrent("test props reactivity", () => {
        const [count, setCount] = createSignal<number>()
        const [renderAs, setRenderAs] = createSignal<string>()

        const container = document.body.appendChild(document.createElement("main"))

        const { queryByText } = render(
            () => (
                <Show
                    when={count()}
                    as={renderAs() as "div"}
                    class="bg-white"
                    fallback={<span>Number is not set yet</span>}
                >
                    {(value) => <>Number Value {value()}</>}
                </Show>
            ),
            { container }
        )

        expect(queryByText("Number is not set yet")).toBeInTheDocument()
        expect(queryByText("Number is not set yet")?.tagName).toBe("SPAN")

        setCount(1)

        expect(queryByText("Number is not set yet")).not.toBeInTheDocument()
        expect(queryByText("Number Value 1")?.tagName).toBe("MAIN")
        expect(queryByText("Number Value 1")).not.toHaveAttribute("class")

        setRenderAs("span")
        expect(queryByText("Number Value 1")?.tagName).toBe("SPAN")
        expect(queryByText("Number Value 1")).toHaveAttribute("class", "bg-white")
    })
}
