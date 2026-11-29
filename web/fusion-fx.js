// 融合版交互：滚动揭示、导航微倾斜。
// 尊重 prefers-reduced-motion。
(function () {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

  /* ---------------- 滚动揭示 ---------------- */
  const revealTargets = document.querySelectorAll(
    '.chapter-head, .service-list article, .work-platforms li, .work-architecture, .partner-card, .delivery li, .contact-copy, .contact-form'
  )
  if (revealTargets.length && typeof IntersectionObserver === 'function' && !reducedMotion.matches) {
    revealTargets.forEach((el, index) => {
      el.classList.add('reveal')
      el.style.setProperty('--reveal-delay', (index % 4) * 70 + 'ms')
    })
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-in')
        io.unobserve(entry.target)
      })
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 })
    revealTargets.forEach((el) => io.observe(el))
  }

  /* ---------------- 沉浸段视差 ---------------- */
  const showcase = document.querySelector('.showcase')
  if (showcase && window.matchMedia('(min-width: 901px)').matches && !reducedMotion.matches) {
    const media = showcase.querySelector('.showcase__media')
    const copy = showcase.querySelector('.showcase__copy')
    let ticking = false
    function updateShowcase() {
      ticking = false
      const rect = showcase.getBoundingClientRect()
      const total = Math.max(1, rect.height - window.innerHeight)
      const progress = Math.min(1, Math.max(0, -rect.top / total))
      media.style.transform =
        'translateY(calc(-50% + ' + (progress * 120).toFixed(1) + 'px)) scale(' + (1 + progress * 0.14).toFixed(3) + ') rotate(' + (progress * 4).toFixed(2) + 'deg)'
      media.style.opacity = (0.36 + progress * 0.28).toFixed(2)
      copy.style.transform = 'translateY(' + ((0.5 - progress) * 48).toFixed(1) + 'px)'
    }
    window.addEventListener('scroll', () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(updateShowcase)
    }, { passive: true })
    window.addEventListener('resize', updateShowcase)
    updateShowcase()
  }

  /* ---------------- 导航微倾斜 ---------------- */
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)')
  const navLinks = Array.from(document.querySelectorAll('.site-nav > a:not(.button)'))
  if (navLinks.length && canHover.matches && !reducedMotion.matches) {
    navLinks.forEach((link) => {
      link.addEventListener('pointermove', (event) => {
        const rect = link.getBoundingClientRect()
        const dx = (event.clientX - rect.left - rect.width / 2) / rect.width
        const dy = (event.clientY - rect.top - rect.height / 2) / rect.height
        link.style.transform =
          'perspective(520px) rotateX(' + (-dy * 5).toFixed(2) + 'deg) rotateY(' + (dx * 7).toFixed(2) + 'deg)'
      })
      link.addEventListener('pointerleave', () => {
        link.style.transform = ''
      })
    })
  }
})()
