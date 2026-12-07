import type { EngineInterface, Register } from 'claude-code'

// Starts the dashboard server (bundled in server/) detached, so it outlives this session.
// A server already running answers the same port: the new one opens the page (with `open`) and exits,
// or replaces it when the running one is older code (see server.js).
async function startServer($: EngineInterface, open: boolean) {
  const server = `${$.plugin.root}/server/server.js`.split(String.fromCharCode(92)).join('/')
  const windows = (await $.env.get('OS')) === 'Windows_NT'
  // The page opens on every session; this session's id lets its "This session" switch narrow to it.
  const session = open ? (await $.session.id()).replace(/[^\w-]/g, '') : ''
  const args = open ? ['--open', ...(session ? ['--session', session] : [])] : []
  const argv = windows
    ? ['powershell', '-NoProfile', '-Command', `Start-Process -WindowStyle Hidden -FilePath node -ArgumentList ${[`'"${server}"'`, ...args.map(a => `'${a}'`)].join(',')}`]
    : ['sh', '-c', `nohup node '${server}' ${args.map(a => `'${a}'`).join(' ')} >/dev/null 2>&1 &`]
  const { exitCode, stderr } = await $.process.run(argv)
  if (exitCode !== 0 && open) $.ui.toast(`Could not open HRless: ${stderr.trim().slice(0, 200) || 'node not found'}`)
}

export const register: Register = on => {
  // The server runs from the first session on, so the page at http://127.0.0.1:4777 is always there
  // without pressing the button. It only reads files: it never calls a model.
  on('session.start', async ($, e, next) => {
    const r = await next(e)
    if (e.isInteractive) startServer($, false).catch(() => {})
    return r
  })

  // Claude's 5-hour and weekly windows, as Claude Code reads them, for the dashboard's limits card.
  on('session.measure', async ($, e, next) => {
    const windows = e.rateLimits.filter(r => r.kind === 'five_hour' || r.kind === 'seven_day')
      .map(r => ({ kind: r.kind === 'five_hour' ? '5h' : 'week', pct: r.percentUsed, resets: r.resetsAt ? Date.parse(r.resetsAt) : null }))
    if (windows.length && e.changed.includes('rateLimits')) {
      const home = (await $.env.get('USERPROFILE')) || (await $.env.get('HOME'))
      if (home) await $.fs.write(`${home}/.hrless/limits.json`, JSON.stringify({ claude: { at: Date.now(), windows } })).catch(() => {})
    }
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    // Other mods share this slot: keep theirs under ours.
    const below = await next(e).catch(() => undefined)
    const { Box, Button } = $.ui.resolve(e)
    const mine = (
      <Box>
        <Button key="hrless" label="HRless" onPress={() => startServer($, true).catch(() => $.ui.toast('Could not open HRless'))} />
      </Box>
    )
    return below ? <Box flexDirection="column">{mine}{below}</Box> : mine
  })
}
