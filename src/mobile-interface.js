// The APK and the touch layout in a mobile browser use the same rendering policy.
export function androidInterface(){
  return globalThis.document?.documentElement?.dataset?.android==='true' ||
    (globalThis.navigator?.maxTouchPoints>0 && globalThis.matchMedia?.('(pointer:coarse)').matches===true);
}
