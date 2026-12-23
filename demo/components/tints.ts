export type Tint = { name: string; light: string; dark: string }

/** Apple's standard system colours, from its iOS 26 library. */
export const TINTS: readonly Tint[] = [
  { name: 'red', light: '#ff383c', dark: '#ff4245' },
  { name: 'orange', light: '#ff8d28', dark: '#ff9230' },
  { name: 'yellow', light: '#ffcc00', dark: '#ffd600' },
  { name: 'green', light: '#34c759', dark: '#30d158' },
  { name: 'mint', light: '#00c8b3', dark: '#00dac3' },
  { name: 'teal', light: '#00c3d0', dark: '#00d2e0' },
  { name: 'cyan', light: '#00c0e8', dark: '#3cd3fe' },
  { name: 'blue', light: '#0088ff', dark: '#0091ff' },
  { name: 'indigo', light: '#6155f5', dark: '#6d7cff' },
  { name: 'purple', light: '#cb30e0', dark: '#db34f2' },
  { name: 'pink', light: '#ff2d55', dark: '#ff375f' },
  { name: 'brown', light: '#ac7f5e', dark: '#b78a66' },
]

export const DEFAULT_TINT = 'blue'

/** Where the chosen tint is kept on the device. */
export const TINT_KEY = 'ios-ui-tint'

/** The tint block an app would write, once for each tint. Apple puts white on all of them. */
export function tintCss() {
  const rules = (mode: 'light' | 'dark') =>
    TINTS.map((t) =>
      `:root[data-tint=${t.name}]{--tint:${t[mode]};--tint-foreground:#fff}` +
      `input[name=tint][value=${t.name}]{background-color:${t[mode]}}`
    ).join('')
  // Let the registry supply its platform-specific blue when no custom tint is selected.
  return `${rules('light')}@media (prefers-color-scheme:dark){${rules('dark')}}` +
    '@media (hover:hover) and (pointer:fine){:root[data-tint=blue]{--tint:initial}}'
}

/** Runs before first paint, so the saved tint doesn't flash in. Storage can be blocked. */
export const applySavedTint = `try{const t=localStorage.getItem('${TINT_KEY}');if(${JSON.stringify(
  TINTS.map((t) => t.name)
)}.includes(t))document.documentElement.dataset.tint=t}catch{}`
