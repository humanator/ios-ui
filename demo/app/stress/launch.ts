// iOS can expose the Home Screen flag independently of the display-mode query.
export function launchContext(navigatorStandalone: boolean | undefined, displayModeStandalone: boolean) {
  return {
    context: navigatorStandalone || displayModeStandalone ? 'standalone' : 'browser',
    navigatorStandalone: navigatorStandalone ?? null,
    displayModeStandalone,
  }
}
