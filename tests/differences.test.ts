import { expect, it } from 'vitest'
import { CHECKS, differencesMarkdown } from './apple'

it('docs/apple-differences.md lists every known difference', async () => {
  await expect(differencesMarkdown(CHECKS)).toMatchFileSnapshot('../docs/apple-differences.md')
})
