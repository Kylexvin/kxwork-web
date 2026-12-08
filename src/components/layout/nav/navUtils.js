// src/components/layout/nav/navUtils.js

// Resolves `{view}`, drops items the user can't see, and drops empty sections.
export function filterSections(sections, { hasPermission, hasAnyOf }, view = '') {
  const allowed = (req) => {
    if (!req) return true
    return Array.isArray(req) ? hasAnyOf(req) : hasPermission(req)
  }

  return sections
    .map((section) => ({
      ...section,
      items: (section.items || [])
        .filter((item) => allowed(item.requires))
        .map((item) => ({ ...item, to: item.to.replace('{view}', view) })),
    }))
    .filter((section) => section.items.length > 0)
}