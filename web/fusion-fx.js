// 融合版交互：滚动揭示、导航微倾斜。
// 尊重 prefers-reduced-motion。
(function () {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

  /* ---------------- 滚动揭示 ---------------- */
  const revealTargets = document.querySelectorAll(
    '.chapter-head, .service-list article, .work-platforms li, .work-architecture, .partner-row, .delivery li, .contact-copy, .contact-form'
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

  /* ---------------- 章节节点高亮 ---------------- */
  const chapters = Array.from(document.querySelectorAll('.chapter'))
  if (chapters.length && typeof IntersectionObserver === 'function') {
    const chapterObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.target.classList.toggle('is-current', entry.isIntersecting))
    }, { rootMargin: '-32% 0px -42% 0px' })
    chapters.forEach((chapter) => chapterObserver.observe(chapter))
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
