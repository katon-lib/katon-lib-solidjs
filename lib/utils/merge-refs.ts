export type Ref<T> = T | ((el: T) => void) | undefined

export function mergeRefs<T>(...refs: Ref<T>[]) {
    return (ref: T) => {
        for (const refSetter of refs) {
            // @ts-ignore
            refSetter && refSetter(ref)
        }
    }
}
