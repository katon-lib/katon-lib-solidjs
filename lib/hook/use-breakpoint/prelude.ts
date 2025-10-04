export type Breakpoint = "xs" | "sm" | "md" | "lg" | "xl" | ("2xl" & {})
export type BreakpointMap = Record<Breakpoint, number>

export const tailwindBreakpoint: BreakpointMap = {
    xs: 0,
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
    "2xl": 1536,
}

export const bootstrapBreakpoint: BreakpointMap = {
    xs: 0,
    sm: 576,
    md: 768,
    lg: 992,
    xl: 1200,
    "2xl": 1400,
}

export const bulmaBreakpoint: BreakpointMap = {
    xs: 0,
    sm: 769,
    md: 1024,
    lg: 1216,
    xl: 1408,
    "2xl": 1536,
}
