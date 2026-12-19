// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { Home01Icon, Settings01Icon, Calendar01Icon, Search01Icon } from '@hugeicons/core-free-icons'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PageShell } from './page-shell'
import { TabBar, tabBarWidth, type Tab } from './tab-bar'

vi.mock('next/link', () => ({
  default: ({ href, children, onNavigate: _onNavigate, ...rest }: { href: string; children: ReactNode; onNavigate?: () => void }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

afterEach(cleanup)

const all: Tab[] = [
  { href: '/', label: 'Today', icon: Home01Icon },
  { href: '/plan', label: 'Plan', icon: Calendar01Icon },
  { href: '/find', label: 'Find', icon: Search01Icon },
  { href: '/settings', label: 'Settings', icon: Settings01Icon },
]

describe('tabBarWidth', () => {
  it('is 106px tabs overlapping by 12px, plus 8px of padding', () => {
    expect(tabBarWidth(2)).toBe(208)
    expect(tabBarWidth(3)).toBe(302)
    expect(tabBarWidth(4)).toBe(396)
  })
})

describe('TabBar', () => {
  it.each([2, 3, 4])('sizes the bar for %i tabs', (n) => {
    render(<TabBar tabs={all.slice(0, n)} current="/" />)
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav.style.width).toBe(`${tabBarWidth(n)}px`)
    expect(within(nav).getAllByRole('link')).toHaveLength(n)
  })

  it('keeps the width at max-content on desktop', () => {
    render(<TabBar tabs={all.slice(0, 3)} current="/" />)
    expect(screen.getByRole('navigation', { name: 'Main' }).className).toContain('desktop:!w-max')
  })

  it('marks only the current tab', () => {
    render(<TabBar tabs={all.slice(0, 3)} current="/plan" />)
    const links = screen.getAllByRole('link')
    expect(links.map((l) => l.getAttribute('aria-current'))).toEqual([null, 'page', null])
    expect(links.map((l) => l.textContent)).toEqual(['Today', 'Plan', 'Find'])
  })
})

describe('PageShell', () => {
  it('renders no nav and plain padding without tabs', () => {
    render(<PageShell>hello</PageShell>)
    expect(screen.queryByRole('navigation')).toBeNull()
    const main = screen.getByRole('main')
    expect(main.className).not.toContain('pb-28')
    expect(main.className).not.toContain('desktop:pt-20')
    expect(main.className).toContain('pb-8')
    expect(main.className).toContain('desktop:pt-8')
  })

  it('renders the nav and reserves room for it with tabs', () => {
    render(
      <PageShell tabs={all.slice(0, 3)} current="/">
        hello
      </PageShell>
    )
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeTruthy()
    const main = screen.getByRole('main')
    expect(main.className).toContain('pb-28')
    expect(main.className).toContain('desktop:pt-20')
  })
})
