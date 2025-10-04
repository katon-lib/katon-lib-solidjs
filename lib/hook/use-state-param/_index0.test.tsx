import { Router, Route } from "@solidjs/router"
import { fireEvent, renderHook } from "@solidjs/testing-library"
import { describe, expect, it } from "vitest"
import { useStateParam } from "."

const sleep = (timeout = 0) =>
    new Promise((resolve) => setTimeout(resolve, timeout))

const createWrapper = () => {
    return (props: any) => (
        <Router>
            <Route path="*" component={() => <>{props.children}</>} />
        </Router>
    )
}

const navigate = async (to: string) => {
    window.history.pushState({}, "", to)
    fireEvent.popState(window)
    await sleep(1)
}

describe("useStateParam tests", () => {
    it("simple mode", async () => {
        await navigate("/?mode=dark&count=0&toggle=false")

        const arg = { mode: "dark", count: 0, toggle: false }
        const { result } = renderHook(useStateParam, {
            wrapper: createWrapper(),
            initialProps: [() => arg],
        })

        expect(result.state).toStrictEqual(arg)
        expect(result.params).toStrictEqual(arg)

        await navigate("/")
        expect(result.state).toStrictEqual(arg)
        expect(result.params).toStrictEqual(arg)

        await navigate("/?mode=light")
        expect(result.state).toStrictEqual({ ...arg, mode: "light" })
        expect(result.params).toStrictEqual({ ...arg, mode: "light" })

        await navigate("/?mode=light&count=1&toggle=true")
        expect(result.state).toStrictEqual({
            ...arg,
            mode: "light",
            count: 1,
            toggle: true,
        })
        expect(result.params).toStrictEqual({
            ...arg,
            mode: "light",
            count: 1,
            toggle: true,
        })

        await navigate("/?count=wow&toggle=random&mode=dark")
        expect(result.state).toStrictEqual(arg)
        expect(result.params).toStrictEqual(arg)
    })

    it("renamed key", async () => {
        await navigate("/")

        const { result } = renderHook(
            () =>
                useStateParam(({ renamed }) => ({
                    og: "owner",
                    mode: renamed("m", "dark"),
                    count: renamed("c", 0),
                    toggle: renamed("t", true),
                })),
            {
                wrapper: createWrapper(),
            }
        )

        expect(result.state).toStrictEqual({
            og: "owner",
            mode: "dark",
            count: 0,
            toggle: true,
        })
        expect(result.params).toStrictEqual({
            og: "owner",
            mode: "dark",
            count: 0,
            toggle: true,
        })

        await navigate("/?m=light")
        expect(result.state).toStrictEqual({
            og: "owner",
            mode: "light",
            count: 0,
            toggle: true,
        })
        expect(result.params).toStrictEqual({
            og: "owner",
            mode: "light",
            count: 0,
            toggle: true,
        })

        await navigate("/?m=light&c=2&og=cs&t=false")
        expect(result.state).toStrictEqual({
            og: "cs",
            mode: "light",
            count: 2,
            toggle: false,
        })
        expect(result.params).toStrictEqual({
            og: "cs",
            mode: "light",
            count: 2,
            toggle: false,
        })
    })

    it("optional key", async () => {
        await navigate("/")

        const { result } = renderHook(
            () =>
                useStateParam(({ optional }) => ({
                    mode: optional(""),
                    count: optional(0, "c"),
                })),
            {
                wrapper: createWrapper(),
            }
        )

        expect(result.state).toStrictEqual({})
        expect(result.params).toStrictEqual({})

        await navigate("/?mode=dark")
        expect(result.state).toStrictEqual({ mode: "dark" })
        expect(result.params).toStrictEqual({ mode: "dark" })

        await navigate("/?mode=dark&c=9")
        expect(result.state).toStrictEqual({ mode: "dark", count: 9 })
        expect(result.params).toStrictEqual({ mode: "dark", count: 9 })

        await navigate("/")
        expect(result.state).toStrictEqual({})
        expect(result.params).toStrictEqual({})
    })

    it("bigint and enum", async () => {
        await navigate("/")

        enum Mode {
            Light,
            Dark,
        }

        const { result } = renderHook(useStateParam, {
            wrapper: createWrapper(),
            initialProps: [
                () => ({
                    mode: Mode.Dark,
                    count: BigInt(1000),
                }),
            ],
        })

        expect(result.state).toStrictEqual({
            mode: Mode.Dark,
            count: BigInt(1000),
        })

        await navigate("/?mode=0&count=2000")

        expect(result.state).toStrictEqual({
            mode: Mode.Light,
            count: BigInt(2000),
        })
    })

    it("all in key", async () => {
        const { result: r } = renderHook(
            () =>
                useStateParam(({ optional, renamed }) => ({
                    page: 1,
                    limit: renamed("l", 10),
                    asc: optional(true),
                    join: optional(false, "j"),
                    concurrency: optional(1, "j"),
                })),
            {
                wrapper: createWrapper(),
            }
        )

        expect(r.params).toStrictEqual({ page: 1, limit: 10 })

        await navigate("/?page=2&l=90&asc=false")
        expect(r.params).toStrictEqual({ page: 2, limit: 90, asc: false })

        await navigate("/?page=2&l=90&asc=true")
        expect(r.params).toStrictEqual({ page: 2, limit: 90, asc: true })

        await navigate("/?page=2&l=90&asc=true&j=true")
        expect(r.params).toStrictEqual({
            page: 2,
            limit: 90,
            asc: true,
            join: true,
        })
        await navigate("/")
        expect(r.state).toStrictEqual({ page: 1, limit: 10 })
    })
})
