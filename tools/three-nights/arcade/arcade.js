(() => {
  'use strict'
  const root = document.documentElement
  const $ = id => document.getElementById(id)
  const menu = $('arcade'), player = $('player'), screen = $('screen')
  const prompt = $('exit'), stay = $('stay'), leave = $('leave')
  const posters = [...document.querySelectorAll('.poster')]
  const lastPick = 'three-nights.last-played'
  const coarse = matchMedia('(pointer: coarse)')
  let current = 0
  let frame = null
  let confirming = false
  const describe = [
    {
      keys: [['Space', 'Ring'], ['S', 'Sweep'], ['P', 'Peal']],
      touch: 'Hold the bell · Sweep the gold',
      warning: 'Your foundry saves in this browser when local storage is available.',
    },
    {
      keys: [['WASD', 'Move'], ['Space', 'Pounce'], ['M', 'Map']],
      touch: 'Drag to move · Tap Pounce',
      warning: 'Leaving ends this run. The field book keeps your discoveries in this browser.',
    },
    {
      keys: [['WASD', 'Drive'], ['Shift', 'Boost'], ['C', 'View']],
      pad: [['RT', 'Gas'], ['Stick', 'Steer'], ['A', 'Boost']],
      touch: 'Hold Gas · Tap left or right',
      warning: 'Leaving ends the drive. Unbanked earnings and any stake are lost.',
    },
  ]

  function choose(index, focus = false) {
    current = (index + posters.length) % posters.length
    if (browsing && browsing !== posters[current]) stopPreview()
    posters.forEach((item, i) => item.toggleAttribute('data-current', i === current))
    if (focus) {
      posters[current].focus({ preventScroll: true })
      posters[current].scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }

  // Keep the poster visible until a frame is ready. Remember a completed
  // preview until the player actually moves on, even if the mouse wiggles.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const film = document.createElement('video')
  film.className = 'scene preview'
  film.playsInline = true
  film.muted = film.defaultMuted = true
  film.disablePictureInPicture = film.disableRemotePlayback = true
  film.setAttribute('aria-hidden', 'true')
  let browsing = null, dwell = 0, fading = 0

  function unload() {
    clearTimeout(fading)
    fading = 0
    if (!film.isConnected) return
    film.classList.remove('playing')
    film.pause()
    film.removeAttribute('src')
    film.load()
    film.remove()
  }

  function fade() {
    if (!film.isConnected || fading) return
    film.pause()
    if (!film.classList.contains('playing')) return unload()
    film.classList.remove('playing')
    fading = setTimeout(unload, 200)
  }

  function stopPreview(immediate = false) {
    if (!immediate && !browsing) return
    browsing = null
    clearTimeout(dwell)
    if (immediate) unload()
    else fade()
  }

  const canPreview = () => !frame && !reduced.matches && !document.hidden && document.hasFocus()
  function preview(item) {
    if (browsing === item || !canPreview()) return
    stopPreview()
    browsing = item
    dwell = setTimeout(() => {
      if (!canPreview() || item !== posters[current]) return
      unload()
      item.append(film)
      film.src = item.dataset.preview
      film.play().catch(() => {
        if (film.parentElement === item) unload()
      })
    }, 320)
  }
  film.addEventListener('playing', () => {
    if (film.parentElement === browsing && !film.paused) film.classList.add('playing')
  })
  film.addEventListener('ended', fade)
  film.addEventListener('error', unload)
  const stopNow = () => stopPreview(true)
  window.addEventListener('blur', stopNow)
  window.addEventListener('pagehide', stopNow)
  reduced.addEventListener('change', stopNow)

  function showControls() {
    const item = describe[current]
    const controls = $('controls')
    controls.replaceChildren()
    if (root.dataset.input === 'touch') { controls.textContent = item.touch; return }
    const pad = root.dataset.input === 'pad'
    if (pad) {
      const hint = document.createElement('span')
      hint.textContent = 'Hold View to leave'
      controls.append(hint)
    }
    for (const [key, text] of (pad && item.pad) || item.keys) {
      const action = document.createElement('span')
      const keycap = document.createElement('kbd')
      keycap.textContent = key
      action.append(keycap, text)
      controls.append(action)
    }
  }

  function input(method) {
    if (root.dataset.input === method) return
    root.dataset.input = method
    if (frame) showControls()
  }

  function warnOnClose(event) {
    event.preventDefault()
    event.returnValue = true
  }

  // A real file: child keeps each game's own URL and storage. Do not attempt
  // same-origin DOM access, which is intentionally denied by many browsers.
  function launch(index, record = true) {
    if (frame) return
    stopNow()
    choose(index)
    const selected = posters[current]
    const name = selected.dataset.title
    let warning = describe[current].warning
    try { localStorage.setItem(lastPick, String(current)) }
    catch { warning = 'This browser could not save locally. You may lose progress if you leave.' }
    if (record) {
      history.replaceState({ choice: current }, '')
      history.pushState({ playing: current }, '')
    }
    document.title = name + ' · Three Nights'
    $('question').textContent = 'Leave ' + name + '?'
    $('warning').textContent = warning
    $('loading').textContent = 'Opening ' + name + '…'
    showControls()
    menu.hidden = true
    player.hidden = false
    const game = frame = document.createElement('iframe')
    game.title = name
    // Each file: document has an opaque origin. A bare "gamepad" resolves to
    // 'src', which Chromium does not match for local files. Only these three
    // fixed, packaged documents are ever put into this frame.
    game.allow = 'gamepad *'
    game.src = selected.href
    game.addEventListener('load', () => {
      if (game !== frame) return
      $('loading').textContent = ''
      game.classList.add('ready')
      if (!prompt.open) game.contentWindow.focus()
    }, { once: true })
    screen.append(game)
    window.addEventListener('beforeunload', warnOnClose)
  }

  function ask() {
    if (frame && !prompt.open) {
      prompt.showModal()
      stay.focus({ preventScroll: true })
    }
  }

  function keepPlaying() {
    if (!frame || confirming) return
    if (history.state?.playing !== current)
      history.pushState({ playing: current }, '')
    if (prompt.open) prompt.close()
    frame.contentWindow.focus()
  }

  function finish() {
    window.removeEventListener('beforeunload', warnOnClose)
    stopHolding()
    if (prompt.open) prompt.close()
    frame.remove()
    frame = null
    confirming = false
    player.hidden = true
    menu.hidden = false
    document.title = 'Three Nights'
    choose(current, true)
  }

  function goBack() {
    if (!frame || confirming) return
    if (history.state?.playing === current) {
      confirming = true
      history.back()
    } else finish()
  }

  // Browser Back opens the same checkpoint as the visible return control.
  // Keep the live frame until a deliberate exit, even for an edge swipe.
  window.addEventListener('popstate', event => {
    const playing = event.state?.playing
    if (!frame) {
      if (posters[playing]) launch(playing, false)
    } else if (confirming) finish()
    else if (playing === current) keepPlaying()
    else ask()
  })
  $('back').addEventListener('click', ask)
  stay.addEventListener('click', keepPlaying)
  leave.addEventListener('click', goBack)
  prompt.addEventListener('cancel', event => { event.preventDefault(); keepPlaying() })

  input(coarse.matches ? 'touch' : 'keyboard')
  try {
    const remembered = Number(localStorage.getItem(lastPick))
    if (posters[remembered]) choose(remembered)
  } catch {}
  choose(current)
  history.replaceState({ choice: current }, '')

  posters.forEach((item, index) => {
    item.addEventListener('pointermove', event => {
      // A first move into the window can report zero deltas. A stationary
      // cursor only gets pointerenter when the menu appears beneath it.
      if (event.pointerType !== 'mouse' || event.buttons) return
      input('mouse')
      if (index !== current) choose(index, posters.includes(document.activeElement))
      preview(item)
    })
    item.addEventListener('pointerleave', () => { if (browsing === item) stopPreview() })
    item.addEventListener('pointerdown', event => {
      stopNow()
      input(event.pointerType === 'mouse' ? 'mouse' : 'touch')
      choose(index)
    })
    item.addEventListener('focus', () => choose(index))
    item.addEventListener('blur', () => { if (browsing === item) stopPreview() })
    item.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      launch(index)
    })
  })

  function step(direction) {
    if (prompt.open) {
      const next = document.activeElement === stay ? leave : stay
      next.focus()
    } else if (!frame) {
      choose(current + direction, true)
      preview(posters[current])
    }
  }
  document.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return
    input('keyboard')
    const key = event.key.toLowerCase()
    if (!frame || prompt.open) {
      const dir = ['arrowleft','arrowup','a','w'].includes(key) ? -1 :
        ['arrowright','arrowdown','d','s'].includes(key) ? 1 : 0
      if (dir) {
        event.preventDefault()
        if (!prompt.open || !event.repeat) step(dir)
        return
      }
    }
    if (frame) return
    if (key === 'tab') {
      // Observe the browser's native Tab destination. Focus restored after
      // a game, reload or window switch must never start a preview.
      const from = document.activeElement
      setTimeout(() => {
        const to = document.activeElement
        if (to !== from && posters.includes(to)) preview(to)
      }, 0)
    } else if (key === 'home' || key === 'end') {
      event.preventDefault()
      choose(key === 'home' ? 0 : posters.length - 1, true)
      preview(posters[current])
    } else if (key === 'enter' || key === ' ' || /^[123]$/.test(key)) {
      event.preventDefault()
      if (!event.repeat) launch(Number(key) ? Number(key) - 1 : current)
    }
  })

  // Poll only with a connected controller and a visible page. Wait for A to
  // be released so the same press can't also start a race in the new frame.
  let raf = 0, held = 0, nextStep = 0, armed = false, viewAt = 0
  function stopHolding() {
    viewAt = 0
    $('hold').hidden = true
  }
  function poll(now) {
    raf = 0
    let pad
    try { pad = Array.from(navigator.getGamepads?.() || []).find(g => g?.connected) }
    catch { /* Keyboard and touch remain usable if the browser blocks gamepads. */ }
    if (document.hidden || !pad) {
      stopHolding()
      armed = false
      held = 0
      if (!pad && root.dataset.input === 'pad') input(coarse.matches ? 'touch' : 'keyboard')
      return
    }
    raf = requestAnimationFrame(poll)
    if (!document.hasFocus()) {
      armed = false
      stopHolding()
      return
    }
    const down = i => pad.buttons[i]?.pressed
    if (frame) {
      armed = false
      if (!down(8)) { if (viewAt) stopHolding(); return }
      // View/Select is independent of Lowbeam's A/B/Start and D-pad bindings.
      if (!viewAt) {
        viewAt = now
        input('pad')
        $('hold').hidden = false
      }
      if (now - viewAt >= 1350) {
        stopHolding()
        goBack()
      }
      return
    }
    const [x, y] = pad.axes
    const direction = down(14) || down(12) || x < -.58 || y < -.58 ? -1 :
      down(15) || down(13) || x > .58 || y > .58 ? 1 : 0
    if (direction && (direction !== held || now >= nextStep)) {
      input('pad')
      step(direction)
      nextStep = now + (direction === held ? 185 : 425)
    }
    held = direction
    if (down(0) || down(9)) {
      input('pad')
      posters[current].focus({ preventScroll: true })
      armed = true
    } else if (armed) {
      armed = false
      launch(current)
    }
  }
  function connect() {
    if (!raf && !document.hidden && navigator.getGamepads) raf = requestAnimationFrame(poll)
  }
  window.addEventListener('gamepadconnected', connect)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) connect()
    else {
      stopNow()
      cancelAnimationFrame(raf)
      raf = 0
      armed = false
      stopHolding()
    }
  })
  connect()
})()
