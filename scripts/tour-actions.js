// The older viewers have different closing panels and ways to explore.
// Match the actions in heritage/tour/view.html in all four of them.
export function tourActions({explore, replay, exploreLabel = 'Free flight', home}) {
  const style = document.createElement('style')
  style.textContent = `
    #tour-actions {
      display:flex; flex-wrap:wrap; align-items:center; justify-content:space-evenly;
      gap:6px 14px; margin-top:18px; border-top:1px solid #ffffff38; padding-top:14px;
    }
    #tour-actions a, #tour-actions button {
      display:inline-flex; align-items:center; justify-content:center; gap:9px;
      border:0; border-radius:28px; margin:0; padding:0 4px; min-height:44px;
      background:transparent; color:#f6d398; font:600 14px/1.3 "Segoe UI",system-ui,sans-serif;
      text-decoration:none; text-align:center; text-shadow:none;
    }
    #tour-actions a {
      background:#f7dcad; color:#14221f; min-height:48px; padding:0 18px;
      margin-right:auto; font-size:15px;
    }
    #tour-actions button:hover { background:#ffffff21 }
    #tour-actions a:hover { background:#ffeac7 }
    @media(max-width:610px) { #tour-actions a { width:100% } }
  `
  document.head.append(style)
  const row = document.createElement('div')
  row.id = 'tour-actions'
  row.innerHTML = `
    <a class="primary" autofocus><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 12H4M11 5l-7 7 7 7"/></svg>Back to homepage</a>
    <button type="button" id="finishExplore"></button>
    <button type="button" id="finishReplay">Take the tour again</button>`
  const [link, visit, again] = row.children
  // Detached offline copies have no local catalogue. Hosted previews should
  // stay on their own origin, including when mounted under a subdirectory.
  link.href = home || (location.protocol === 'file:' ? 'https://beyond-the-ruins.pages.dev/#explore' : '../../../index.html#explore')
  visit.textContent = exploreLabel
  function leave(action) {
    row.closest('dialog').close()
    action()
  }
  visit.onclick = () => leave(explore)
  again.onclick = () => leave(replay)
  return row
}
