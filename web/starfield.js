// 全站星空层：固定 canvas，微光星点 + 闪烁 + 鼠标视差。
// 只在可见时渲染；系统减动效时只画一帧静态星空。
(function () {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  if (typeof document === 'undefined' || !document.body) return

  const canvas = document.createElement('canvas')
  canvas.className = 'sky-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.prepend(canvas)

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  let width = 0
  let height = 0
  let dpr = 1
  let raf = 0
  let running = false
  const start = performance.now()

  let pos = new Float32Array(0)
  let phase = new Float32Array(0)
  let speed = new Float32Array(0)
  let faintCount = 0
  let midCount = 0
  let brightCount = 0

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = window.innerWidth
    height = window.innerHeight
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    canvas.style.width = width + 'px'
    canvas.style.height = height + 'px'
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const total = width < 640 ? 700 : 1600
    faintCount = Math.round(total * 0.55)
    midCount = Math.round(total * 0.25)
    brightCount = total - faintCount - midCount

    pos = new Float32Array(total * 2)
    phase = new Float32Array(total)
    speed = new Float32Array(total)
    for (let i = 0; i < total; i++) {
      pos[i * 2] = Math.random() * width
      pos[i * 2 + 1] = Math.random() * height
      phase[i] = Math.random() * Math.PI * 2
      speed[i] = 0.4 + Math.random() * 1.1
    }
    if (reducedMotion.matches) paint(0)
  }

  function paint(t) {
    ctx.clearRect(0, 0, width, height)

    ctx.fillStyle = 'rgba(176, 198, 236, 0.34)'
    for (let i = 0; i < faintCount; i++) {
      ctx.fillRect(pos[i * 2], pos[i * 2 + 1], 1, 1)
    }

    ctx.fillStyle = 'rgba(202, 219, 250, 0.62)'
    for (let i = faintCount; i < faintCount + midCount; i++) {
      ctx.fillRect(pos[i * 2], pos[i * 2 + 1], 1, 1)
    }

    ctx.fillStyle = 'rgba(226, 236, 255, 0.92)'
    const brightEnd = faintCount + midCount + brightCount
    for (let i = faintCount + midCount; i < brightEnd; i++) {
      const tw = 0.55 + 0.45 * Math.sin(t * speed[i] + phase[i])
      ctx.globalAlpha = tw
      ctx.fillRect(pos[i * 2], pos[i * 2 + 1], 1, 1)
    }
    ctx.globalAlpha = 1
  }

  function frame(now) {
    if (!running) return
    paint((now - start) / 1000)
    raf = requestAnimationFrame(frame)
  }

  function play() {
    if (reducedMotion.matches || running || document.hidden) return
    running = true
    raf = requestAnimationFrame(frame)
  }

  function pause() {
    running = false
    cancelAnimationFrame(raf)
  }

  let pointerX = 0
  let pointerY = 0
  function onPointerMove(event) {
    if (reducedMotion.matches) return
    pointerX = (event.clientX / width) * 2 - 1
    pointerY = (event.clientY / height) * 2 - 1
    canvas.style.transform =
      'translate3d(' + (pointerX * -7).toFixed(2) + 'px, ' + (pointerY * -4).toFixed(2) + 'px, 0)'
  }

  function onVisibility() {
    if (document.hidden) pause()
    else play()
  }

  resize()
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  play()
})()
