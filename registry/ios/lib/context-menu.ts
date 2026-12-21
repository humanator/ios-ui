export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** Space the preview and menu keep from the screen's edges, and from each other. */
const MARGIN = 16
/** A lifted control settles this much larger. A full-width row has no room to grow. */
const LIFT = 1.15

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high))

/**
 * Where iOS 27.3 puts a lifted preview and its menu (see reference/README.md). `view` is the safe area.
 * The menu goes below a preview in the upper half of the screen and above one in the lower half.
 */
export function placeContextMenu(source: Box, menu: { width: number; height: number }, view: Box) {
  const left = view.x + MARGIN
  const top = view.y + MARGIN
  const right = view.x + view.width - MARGIN
  const bottom = view.y + view.height - MARGIN
  const below = source.y + source.height / 2 < view.y + view.height / 2

  // A preview too tall to share the screen shrinks, down to a third of it. Then the menu scrolls.
  const room = Math.max(bottom - top - MARGIN - menu.height, (bottom - top) / 3)
  const scale = Math.min(LIFT, (right - left) / source.width, room / source.height)
  const width = source.width * scale
  const height = source.height * scale
  const menuHeight = Math.min(menu.height, bottom - top - MARGIN - height)

  const x = clamp(source.x + (source.width - width) / 2, left, right - width)
  // The preview stays over its source unless the menu or the screen's edge needs the space.
  const y = clamp(
    source.y + (source.height - height) / 2,
    below ? top : top + menuHeight + MARGIN,
    bottom - height - (below ? menuHeight + MARGIN : 0)
  )
  return {
    below,
    scale,
    preview: { x, y, width, height },
    menu: {
      x: clamp(x + (width - menu.width) / 2, left, right - menu.width),
      y: below ? y + height + MARGIN : y - MARGIN - menuHeight,
      width: menu.width,
      height: menuHeight,
    },
  }
}
