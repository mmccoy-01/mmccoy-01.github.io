export function sortTables() {
  const order = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

  for (const table of document.querySelectorAll('details .table-scroll table')) {
    const headers = Array.from(table.tHead.rows[0].cells)
    const body = table.tBodies[0]
    for (const header of headers) {
      if (header.textContent.trim() === 'Cover') continue
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = header.textContent.trim()
      button.setAttribute('aria-label', 'Sort by ' + button.textContent)
      header.replaceChildren(button)
      button.addEventListener('click', () => {
        const descending = header.getAttribute('aria-sort') === 'ascending'
        for (const cell of headers) cell.removeAttribute('aria-sort')
        header.setAttribute('aria-sort', descending ? 'descending' : 'ascending')
        const value = (row) => row.cells[header.cellIndex].textContent.trim()
        const rows = Array.from(body.rows)
        rows.sort((a, b) => {
          const left = value(a)
          const right = value(b)
          if (left === right) return 0
          if (left === '—') return 1
          if (right === '—') return -1
          return descending ? order.compare(right, left) : order.compare(left, right)
        })
        body.append(...rows)
      })
    }
  }
}
