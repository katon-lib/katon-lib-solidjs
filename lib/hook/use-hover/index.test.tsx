import { it, describe, expect, vi } from "vitest"
import { useHover } from "./index"
import { fireEvent, render, renderHook } from "@solidjs/testing-library"
import { Dynamic } from "solid-js/web"
import { splitProps } from "solid-js"

const TestComponent = (props: any) => {
    const [local, rest] = splitProps(props, ["as"])
    return <Dynamic component={local.as || "div"} {...rest} />
}

const mockOnMouseEnter = vi.fn((event) => {
    expect(event.target).toBeInstanceOf(HTMLElement)
})
const mockOnMouseLeave = vi.fn((event) => {
    expect(event.target).toBeInstanceOf(HTMLElement)
})

describe.concurrent("useHover tests", () => {
    describe.concurrent("basic testing", () => {
        const hook = renderHook(useHover)
        const component = render(() => (
            <TestComponent as="button" ref={hook.result.setRef}>
                Test Button
            </TestComponent>
        ))

        it.concurrent("test correct ref attached", () => {
            expect(hook.result.state.element).instanceOf(HTMLButtonElement)
            expect(hook.result.state.isHovered).toBe(false)
        })

        it.concurrent("test when MouseOver & MouseLeave fired", () => {
            expect(hook.result.state.isHovered).toBe(false)
            fireEvent.mouseOver(component.getByText("Test Button"))
            expect(hook.result.state.isHovered).toBe(true)
            fireEvent.mouseLeave(component.getByText("Test Button"))
            expect(hook.result.state.isHovered).toBe(false)
        })
    })

    it.concurrent("test options callback called successfully", () => {
        const hook = renderHook(useHover, {
            initialProps: [{ onMouseEnter: mockOnMouseEnter, onMouseLeave: mockOnMouseLeave }],
        })
        const component = render(() => (
            <TestComponent as="button" ref={hook.result.setRef}>
                Test Button
            </TestComponent>
        ))
        fireEvent.mouseOver(component.getByText("Test Button"))
        expect(mockOnMouseEnter).toBeCalledTimes(1)
        fireEvent.mouseLeave(component.getByText("Test Button"))
        expect(mockOnMouseLeave).toBeCalledTimes(1)
        fireEvent.mouseOver(component.getByText("Test Button"))
        expect(mockOnMouseEnter).toBeCalledTimes(2)
    })
})
