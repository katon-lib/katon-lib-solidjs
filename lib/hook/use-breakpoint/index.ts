import { tailwindBreakpoint, bootstrapBreakpoint, bulmaBreakpoint } from "./prelude"
import { type Breakpoint, type BreakpointMap } from "./prelude"
import { createEffect, createMemo, createSignal, on, onCleanup } from "solid-js"

export { tailwindBreakpoint, bootstrapBreakpoint, bulmaBreakpoint }
export type { Breakpoint, BreakpointMap }

function getActiveBreakpoint(windowInnerWidth: number, breakpointOrders: BreakpointMap) {
    for (const key in breakpointOrders) {
        const value = breakpointOrders[key as Breakpoint]
        if (windowInnerWidth >= value) return key as Breakpoint
    }
    return "xs"
}

function getNextBreakpointValue(current: Breakpoint, breakpointOrders: BreakpointMap) {
    const entries = Object.entries(breakpointOrders).reverse() as [Breakpoint, number][]
    const index = entries.findIndex(([key]) => key === current)
    if (index === -1 || index === entries.length - 1) return
    return entries[index + 1][1]
}

export type UseBreakpointReturn = ReturnType<typeof useBreakpoint>

export function useBreakpoint(breakpointMap = tailwindBreakpoint) {
    const [width, setWidth] = createSignal(window.innerWidth)

    const breakpointOrders = createMemo(
        () =>
            Object.fromEntries(
                Object.entries(breakpointMap).sort(([, a], [, b]) => b - a)
            ) as BreakpointMap
    )

    const [active, setActive] = createSignal<Breakpoint>(
        getActiveBreakpoint(window.innerWidth, breakpointOrders())
    )

    const runCalculation = () => {
        setWidth(window.innerWidth)
        setActive(getActiveBreakpoint(window.innerWidth, breakpointOrders()))
    }

    createEffect(
        on(
            () => breakpointOrders(),
            () => {
                runCalculation()
                window.addEventListener("resize", runCalculation)
                onCleanup(() => window.removeEventListener("resize", runCalculation))
            }
        )
    )

    const smaller = (target: Breakpoint) => window.innerWidth < breakpointOrders()[target]

    const smallerOrEqual = (target: Breakpoint) => {
        const nextBreakpointValue = getNextBreakpointValue(target, breakpointOrders())
        if (!nextBreakpointValue) return false
        return window.innerWidth <= nextBreakpointValue
    }

    const greater = (target: Breakpoint) => {
        const nextBreakpointValue = getNextBreakpointValue(target, breakpointOrders())
        if (!nextBreakpointValue) return false
        return window.innerWidth >= nextBreakpointValue
    }

    const greaterOrEqual = (target: Breakpoint) => window.innerWidth >= breakpointOrders()[target]

    return { width, active, smaller, smallerOrEqual, greater, greaterOrEqual }
}

// Tests region
if (import.meta.vitest) {
    const { renderHook, fireEvent } = await import("@solidjs/testing-library")
    const { test, expect, describe, vi, afterEach } = import.meta.vitest

    const mockInnerWidth = (innerWidth: number) => vi.stubGlobal("innerWidth", innerWidth)

    const mockResizeEvent = (innerWidth: number) => {
        mockInnerWidth(innerWidth)
        return fireEvent.resize(window)
    }

    describe.concurrent("useBreakpoint tests", () => {
        afterEach(() => vi.unstubAllGlobals())

        test.concurrent("checking display width, reactive when resize fired", () => {
            mockInnerWidth(512)
            const { result } = renderHook(useBreakpoint)
            expect(result.width()).toBe(512)

            mockResizeEvent(500)
            expect(result.width()).toBe(500)
        })

        test.concurrent("checking active breakpoint, reactive when resize fired", () => {
            mockResizeEvent(768)
            const { result } = renderHook(useBreakpoint)
            expect(result.active()).toBe("md")

            mockResizeEvent(320)
            expect(result.active()).toBe("xs")

            mockResizeEvent(1025)
            expect(result.active()).toBe("lg")

            mockResizeEvent(1900)
            expect(result.active()).toBe("2xl")
        })

        test.concurrent('test "smaller" util and its reactivity', () => {
            mockResizeEvent(639)
            const { result } = renderHook(useBreakpoint)
            expect(result.smaller("sm")).toBe(true)

            mockResizeEvent(640)
            expect(result.smaller("sm")).toBe(false)

            mockResizeEvent(767)
            expect(result.smaller("md")).toBe(true)
        })

        test.concurrent('test "smallerOrEqual" util and its reactivity', () => {
            mockResizeEvent(767.999)
            const { result } = renderHook(useBreakpoint)
            expect(result.smallerOrEqual("sm")).toBe(true)

            mockResizeEvent(240)
            expect(result.smallerOrEqual("sm")).toBe(true)
        })

        test.concurrent('test "greater" util and its reactivity', () => {
            mockResizeEvent(640)
            const { result } = renderHook(useBreakpoint)
            expect(result.greater("xs")).toBe(true)

            mockResizeEvent(768)
            expect(result.greater("sm")).toBe(true)

            mockResizeEvent(767)
            expect(result.greater("sm")).toBe(false)
        })

        test.concurrent('test "greaterOrEqual" util and its reactivity', () => {
            mockResizeEvent(768)
            const { result } = renderHook(useBreakpoint)
            expect(result.greaterOrEqual("md")).toBe(true)

            mockResizeEvent(575)
            expect(result.greaterOrEqual("sm")).toBe(false)
        })
    })
}
