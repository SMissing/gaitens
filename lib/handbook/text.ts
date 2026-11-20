import { isValidElement, type ReactNode } from 'react'

/** Plain text of a JSX tree (handbook chapters), for search and snippets. */
export function nodeText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(nodeText).join(' ')
  if (isValidElement(node)) {
    const props = node.props as { children?: ReactNode }
    return nodeText(props.children)
  }
  return ''
}

const STOP = new Set(['the', 'and', 'for', 'with', 'your', 'from', 'this', 'that', 'bit'])

/** Words that identify a chapter, for matching it to a training unit. */
export function keyWords(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 3 && !STOP.has(w))
}
