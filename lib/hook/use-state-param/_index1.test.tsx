import { Router, Route } from "@solidjs/router"
import { renderHook } from "@solidjs/testing-library"
import { describe, expect, it } from "vitest"
import { useStateParam } from "."
import type { UseStateParamArgument } from "./prelude"

const sleep = (timeout = 0) =>
    new Promise((resolve) => setTimeout(resolve, timeout))

const createWrapper = () => {
    return (props: any) => (
        <Router>
            <Route path="*" component={() => <>{props.children}</>} />
        </Router>
    )
}

describe("useStateParam method tests", () => {
    const ex = async (actual: () => unknown) => {
        await sleep(0)
        return expect(actual())
    }

    it("navigation function", () => {
        const { result } = renderHook(() => useStateParam(() => ({})), {
            wrapper: createWrapper(),
        })

        expect(result.go).toBeInstanceOf(Function)

        expect(result.update).toBeInstanceOf(Function)
        expect(result.update({}).go).toBeInstanceOf(Function)

        expect(result.reset).toBeInstanceOf(Function)
        expect(result.pick).toBeInstanceOf(Function)
        expect(result.omit).toBeInstanceOf(Function)
    })

    it("go function", async () => {
        const { result } = renderHook(
            () =>
                useStateParam(({ optional, renamed }) => ({
                    mode: "dark",
                    count: optional(10),
                    region: optional("", "r"),
                    gender: renamed("g", "male"),
                })),
            { wrapper: createWrapper() }
        )

        expect(result.state).toStrictEqual({ mode: "dark", gender: "male" })
        expect(result.go).toBeInstanceOf(Function)

        result.go({ gender: "male", mode: "dark" }, { scroll: false })
        ;(await ex(() => location.search)).toBe("")

        result.go({ count: 30 }, { scroll: false })
        ;(await ex(() => location.search)).toBe("?count=30")

        result.go(
            { gender: "female", mode: "light", region: "de" },
            { scroll: false }
        )
        ;(await ex(() => location.search)).toBe(
            "?count=30&g=female&mode=light&r=de"
        )

        result.go(
            { gender: "female", mode: "light", region: "de" },
            { scroll: false }
        )
        ;(await ex(() => location.search)).toBe(
            "?count=30&g=female&mode=light&r=de"
        )

        result.go(
            { gender: "male", mode: "light", region: "de" },
            { scroll: false }
        )
        ;(await ex(() => location.search)).toBe("?count=30&mode=light&r=de")
        expect(result.state).toStrictEqual({
            region: "de",
            mode: "light",
            gender: "male",
            count: 30,
        })
        expect(result.params).toStrictEqual({
            count: 30,
            region: "de",
            mode: "light",
            gender: "male",
        })

        result.go(
            { gender: "male", mode: "dark", region: "de" },
            { scroll: false }
        )
        ;(await ex(() => location.search)).toBe("?count=30&r=de")
        expect(result.state).toStrictEqual({
            region: "de",
            count: 30,
            mode: "dark",
            gender: "male",
        })
        expect(result.params).toStrictEqual({
            count: 30,
            region: "de",
            mode: "dark",
            gender: "male",
        })

        result.go(
            {
                gender: "male",
                mode: "dark",
                region: null,
                count: null,
            },
            { scroll: false }
        )
        ;(await ex(() => location.search)).toBe("")
        expect(result.state).toStrictEqual({
            mode: "dark",
            gender: "male",
        })
        expect(result.params).toStrictEqual({
            mode: "dark",
            gender: "male",
        })
        result.go(
            {
                gender: null,
                mode: null,
                region: null,
                count: null,
            },
            { scroll: false }
        )
        ;(await ex(() => location.search)).toBe("")
        expect(result.state).toStrictEqual({
            mode: "dark",
            gender: "male",
        })
        expect(result.params).toStrictEqual({
            mode: "dark",
            gender: "male",
        })
    })

    it("update function", async () => {
        enum Mode {
            Dark,
            Light,
        }

        type Query = {
            mode: Mode
            page: number
        }

        const { result: r } = renderHook(
            () =>
                useStateParam(() => ({
                    mode: Mode.Dark,
                    page: 1,
                })),
            {
                wrapper: createWrapper(),
            }
        )

        r.state
        r.go({ mode: Mode.Dark })
    })
})
