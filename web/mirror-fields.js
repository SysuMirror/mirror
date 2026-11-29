// 各区块背景里的漂浮碎镜 Mirror：碎片拼字、缓慢漂移、鼠标拨开再回弹。
// 取自旧版 landing-fx 的小 Mirror 场，去掉逐区块星点（全站已有星空层）。
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const cap = 1.5
  const hosts = ['#hm-services', '#hm-eco', '#hm-partners', '#hm-about']
    .map((sel) => document.querySelector(sel))
    .filter(Boolean)

  const mouse = { x: -9999, y: -9999, vx: 0, vy: 0, inside: false, host: null }

  window.addEventListener('pointermove', (event) => {
    const x = event.clientX
    const y = event.clientY
    if (mouse.inside) {
      mouse.vx = mouse.vx * 0.7 + (x - mouse.x) * 0.3
      mouse.vy = mouse.vy * 0.7 + (y - mouse.y) * 0.3
    }
    mouse.x = x
    mouse.y = y
    mouse.inside = true
  }, { passive: true })
  document.addEventListener('mouseleave', () => { mouse.inside = false })

  function clamp(value, min, max) { return value < min ? min : value > max ? max : value }
  function rnd(a, b) { return a + Math.random() * (b - a) }

  function buildTemplate() {
    const fontSize = 60
    const step = 7
    const canvas = document.createElement('canvas')
    const g = canvas.getContext('2d')
    if (!g) return null
    const font = '600 ' + fontSize + 'px "Segoe UI", "Helvetica Neue", Arial, sans-serif'
    g.font = font
    const text = 'Mirror'
    const w = Math.ceil(g.measureText(text).width) + fontSize * 0.3
    const h = Math.ceil(fontSize * 1.5)
    canvas.width = w
    canvas.height = h
    g.font = font
    g.textBaseline = 'middle'
    g.fillStyle = '#fff'
    g.fillText(text, fontSize * 0.15, h / 2)
    let data
    try { data = g.getImageData(0, 0, w, h).data } catch (e) { return null }
    let shards = []
    for (let yy = 0; yy < h; yy += step) {
      for (let xx = 0; xx < w; xx += step) {
        if (data[(yy * w + xx) * 4 + 3] > 120) {
          shards.push({
            hx: xx - w / 2,
            hy: yy - h / 2,
            s: step * rnd(0.62, 1),
            ang: rnd(0, Math.PI),
            spin: rnd(-0.4, 0.4),
            tone: rnd(0.55, 1),
          })
        }
      }
    }
    if (shards.length > 150) {
      const stride = Math.ceil(shards.length / 150)
      shards = shards.filter((_, index) => index % stride === 0)
    }
    return { shards, w, h }
  }

  const template = buildTemplate()
  if (!template) return

  function makeGroup(width, height, sideX, cyFactor) {
    const scale = rnd(0.62, 0.9)
    const half = template.w * scale / 2
    return {
      cx: clamp(width * sideX, half + 16, width - half - 16),
      cy: clamp(height * (cyFactor || 0.5) + rnd(-24, 24), 80, height - 80),
      scale,
      vx: rnd(-0.12, 0.12),
      vy: rnd(-0.08, 0.08),
      rot: rnd(-0.05, 0.05),
      vrot: rnd(-0.0006, 0.0006),
      shards: template.shards.map((shard) => ({
        ...shard,
        ox: rnd(-160, 160),
        oy: rnd(-120, 120),
        vx: 0,
        vy: 0,
      })),
    }
  }

  hosts.forEach((host, index) => {
    host.classList.add('mirror-host')
    const canvas = document.createElement('canvas')
    canvas.className = 'mirror-field'
    canvas.setAttribute('aria-hidden', 'true')
    host.insertBefore(canvas, host.firstChild)
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = 0
    let height = 0
    let dpr = 1
    let groups = []
    let raf = 0
    let inView = false

    function resize() {
      const rect = host.getBoundingClientRect()
      width = Math.max(1, Math.round(rect.width))
      height = Math.max(1, Math.round(rect.height))
      dpr = Math.min(window.devicePixelRatio || 1, cap)
      if (width * height * dpr * dpr > 2600000) dpr = Math.sqrt(2600000 / (width * height))
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = width + 'px'
      canvas.style.height = height + 'px'
      const count = width < 760 ? (index % 2 === 0 ? 1 : 0) : 1
      const sides = [0.82, 0.13, 0.85, 0.18]
      const bands = [0.55, 0.32, 0.2, 0.7]
      groups = []
      for (let i = 0; i < count; i++) {
        groups.push(makeGroup(width, height, sides[index % sides.length], bands[index % bands.length]))
      }
      draw(performance.now())
    }

    function localMouse() {
      if (!mouse.inside) return null
      const rect = host.getBoundingClientRect()
      const x = mouse.x - rect.left
      const y = mouse.y - rect.top
      if (x < -100 || y < -100 || x > rect.width + 100 || y > rect.height + 100) return null
      return { x, y }
    }

    function draw(now) {
      const m = localMouse()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)

      for (const group of groups) {
        group.cx += group.vx
        group.cy += group.vy
        group.rot += group.vrot
        const pad = 70
        if (group.cx < pad || group.cx > width - pad) group.vx *= -1
        if (group.cy < pad || group.cy > height - pad) group.vy *= -1
        group.cx = clamp(group.cx, pad, width - pad)
        group.cy = clamp(group.cy, pad, height - pad)

        const cos = Math.cos(group.rot)
        const sin = Math.sin(group.rot)
        for (const shard of group.shards) {
          shard.vx += -shard.ox * 0.018
          shard.vy += -shard.oy * 0.018
          shard.vx *= 0.9
          shard.vy *= 0.9

          const wx = group.cx + (shard.hx * cos - shard.hy * sin) * group.scale + shard.ox
          const wy = group.cy + (shard.hx * sin + shard.hy * cos) * group.scale + shard.oy
          if (m) {
            const dx = wx - m.x
            const dy = wy - m.y
            const dist = Math.hypot(dx, dy) || 1
            if (dist < 120) {
              const force = 1 - dist / 120
              shard.vx += (dx / dist) * force * force * 2.8
              shard.vy += (dy / dist) * force * force * 2.8
            }
          }
          shard.ox += shard.vx
          shard.oy += shard.vy
          shard.ang += shard.spin * 0.02

          const px = group.cx + (shard.hx * cos - shard.hy * sin) * group.scale + shard.ox
          const py = group.cy + (shard.hx * sin + shard.hy * cos) * group.scale + shard.oy
          const size = shard.s * group.scale
          let alpha = 0.92 * shard.tone
          let glow = 0
          if (m) {
            const dist = Math.hypot(px - m.x, py - m.y)
            if (dist < 160) {
              glow = 1 - dist / 160
              alpha += glow * 0.5
            }
          }
          ctx.save()
          ctx.translate(px, py)
          ctx.rotate(shard.ang + group.rot)
          ctx.fillStyle = 'rgba(' + (glow > 0.3 ? '247,251,255' : '176,196,222') + ',' + clamp(alpha, 0, 0.95).toFixed(3) + ')'
          ctx.beginPath()
          ctx.moveTo(0, -size * 0.6)
          ctx.lineTo(size * 0.5, -size * 0.1)
          ctx.lineTo(size * 0.32, size * 0.55)
          ctx.lineTo(-size * 0.42, size * 0.4)
          ctx.lineTo(-size * 0.5, -size * 0.2)
          ctx.closePath()
          ctx.fill()
          if (glow > 0.25) {
            ctx.strokeStyle = 'rgba(214,232,255,' + (glow * 0.7).toFixed(3) + ')'
            ctx.lineWidth = 0.6
            ctx.stroke()
          }
          ctx.restore()
        }
      }
    }

    function loop(now) {
      raf = 0
      if (!inView || document.hidden) return
      draw(now)
      raf = requestAnimationFrame(loop)
    }
    function kick() {
      if (!raf && inView && !document.hidden) raf = requestAnimationFrame(loop)
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        const entry = entries[0]
        const was = inView
        inView = entry.isIntersecting
        if (inView && !was) {
          groups.forEach((group) => {
            group.shards.forEach((shard) => {
              shard.ox = rnd(-180, 180)
              shard.oy = rnd(-140, 140)
              shard.vx = 0
              shard.vy = 0
            })
          })
          kick()
        }
        if (!inView && raf) {
          cancelAnimationFrame(raf)
          raf = 0
        }
      }, { threshold: 0.04 }).observe(host)
    } else {
      inView = true
    }

    window.addEventListener('resize', () => setTimeout(resize, 140))
    document.addEventListener('visibilitychange', () => { if (!document.hidden) kick() })
    resize()
    kick()
  })
})()
