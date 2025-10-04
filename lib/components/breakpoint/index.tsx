import {
    createContext,
    createMemo,
    splitProps,
    useContext,
    type JSX,
    type ValidComponent,
} from "solid-js"
import { useBreakpoint, type BreakpointMap, type UseBreakpointReturn } from "../../hook"
import { Show } from "../show"
import type { DynamicProps } from "solid-js/web"

const BreakpointContext = createContext<UseBreakpointReturn>()

export const useBreakpointContext = (breakpointMap?: BreakpointMap) => {
    if (breakpointMap) return useBreakpoint(breakpointMap)
    const context = useContext(BreakpointContext)
    return context ? context : useBreakpoint()
}

type DefaultBreakpointProps = {
    when: boolean | ((breakpoint: UseBreakpointReturn) => boolean)
    children: JSX.Element
    breakpointMap?: BreakpointMap
}

type BreakpointPropsWithCustomRenderer<T extends ValidComponent = "div"> = {
    as: T
} & Omit<DynamicProps<T>, "component" | "children">

export type BreakpointProps<T extends ValidComponent> =
    | DefaultBreakpointProps
    | BreakpointPropsWithCustomRenderer<T>

export function Breakpoint<T extends ValidComponent>(props: BreakpointProps<T>) {
    const [local, rest] = splitProps(props as BreakpointProps<any>, [
        "when",
        "children",
        "breakpointMap",
    ])

    const breakpoint = useBreakpointContext(local.breakpointMap)
    const when = createMemo(() => {
        breakpoint.width()
        return typeof local.when === "function" ? local.when(breakpoint) : local.when
    })

    return (
        <Show when={when()} {...rest}>
            {local.children}
        </Show>
    )
}

export type BreakpointProviderProps = {
    children?: JSX.Element
    breakpointMap?: BreakpointMap
}

export function BreakpointProvider(props: BreakpointProviderProps) {
    const breakpoint = useBreakpoint(props.breakpointMap)
    return <BreakpointContext.Provider value={breakpoint} children={props.children} />
}

if (import.meta.vitest) {
    const { it, describe, vi, expect, afterEach } = import.meta.vitest
    const { fireEvent, render } = await import("@solidjs/testing-library")
    const { bootstrapBreakpoint, tailwindBreakpoint } = await import("../../hook/use-breakpoint")
    await import("@testing-library/jest-dom/vitest")

    describe.concurrent("Breakpoint component tests", () => {
        const pretendResize = (width: number, withResize = false) => {
            vi.stubGlobal("innerWidth", width)
            withResize && fireEvent.resize(window)
        }

        afterEach(() => vi.unstubAllGlobals())

        it.concurrent('test default "Breakpoint" component', () => {
            pretendResize(578)

            const { queryByText } = render(() => (
                <Breakpoint when={(breakpoint) => breakpoint.greater("xs")}>Content</Breakpoint>
            ))

            expect(queryByText("Content")).not.toBeInTheDocument()
            pretendResize(650, true)
            expect(queryByText("Content")).toBeInTheDocument()
            pretendResize(578, true)
            expect(queryByText("Content")).not.toBeInTheDocument()
        })

        it.concurrent('test default "Breakpoint" component with custom BreakpointMap', () => {
            pretendResize(576)

            const { queryByText } = render(() => (
                <Breakpoint
                    as="p"
                    class="bg-white"
                    // bootstrap breakpointMap
                    breakpointMap={bootstrapBreakpoint}
                    when={(breakpoint) => breakpoint.greater("xs") && breakpoint.smaller("lg")}
                >
                    Content
                </Breakpoint>
            ))

            expect(queryByText("Content")).toBeInTheDocument()
            pretendResize(992, true)
            expect(queryByText("Content")).not.toBeInTheDocument()
            pretendResize(768, true)
            expect(queryByText("Content")).toBeInTheDocument()
            expect(queryByText("Content")).toHaveAttribute("class", "bg-white")
        })

        it.concurrent(
            'test "Breakpoint" component with "BreakpointProvider", with bootstrap breakpointMap',
            () => {
                pretendResize(576)

                const { queryByText } = render(
                    () => (
                        <Breakpoint
                            when={(breakpoint) =>
                                breakpoint.greater("xs") && breakpoint.smaller("lg")
                            }
                        >
                            Content
                        </Breakpoint>
                    ),
                    {
                        wrapper: (props) => (
                            <BreakpointProvider breakpointMap={bootstrapBreakpoint} {...props} />
                        ),
                    }
                )

                expect(queryByText("Content")).toBeInTheDocument()
                pretendResize(992, true)
                expect(queryByText("Content")).not.toBeInTheDocument()
                pretendResize(768, true)
                expect(queryByText("Content")).toBeInTheDocument()
            }
        )

        it.concurrent(
            'test "Breakpoint" component with "BreakpointProvider", with bootstrap breakpointMap, using forced breakpointMap',
            () => {
                pretendResize(578)

                const { queryByText } = render(
                    () => (
                        <Breakpoint
                            as="p"
                            breakpointMap={tailwindBreakpoint}
                            when={(breakpoint) =>
                                breakpoint.greater("xs") && breakpoint.smaller("lg")
                            }
                        >
                            Content
                        </Breakpoint>
                    ),
                    {
                        wrapper: (props) => (
                            <BreakpointProvider breakpointMap={bootstrapBreakpoint} {...props} />
                        ),
                    }
                )

                expect(queryByText("Content")).not.toBeInTheDocument()
                pretendResize(650, true)
                expect(queryByText("Content")).toBeInTheDocument()
                expect(queryByText("Content")?.tagName).toBe("P")
                pretendResize(578, true)
                expect(queryByText("Content")).not.toBeInTheDocument()
                pretendResize(tailwindBreakpoint.lg, true)
                expect(queryByText("Content")).not.toBeInTheDocument()
                pretendResize(tailwindBreakpoint.lg - 1, true)
                expect(queryByText("Content")).toBeInTheDocument()
            }
        )
    })
}
