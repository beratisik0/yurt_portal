(function () {
  // 1. Socket.io Canlı Online Kullanıcı Sayacı
  if (typeof io === 'function') {
    const socket = io();
    const navCountEl = document.getElementById('navbarOnlineCount');
    const footerCountEl = document.getElementById('footerOnlineCount');

    socket.on('onlineCount', (count) => {
      if (navCountEl) navCountEl.textContent = count;
      if (footerCountEl) footerCountEl.textContent = count;
      document.querySelectorAll('[data-online-count]').forEach((el) => {
        el.textContent = count;
      });
    });
  }

  // 2. Gelişmiş Galeri Lightbox (Slide/Fade Geçiş, Zoom, Thumbnail Şeridi, Klavye & Dokunmatik Kaydırma)
  const lightboxModalEl = document.getElementById('galleryLightboxModal');
  if (lightboxModalEl && typeof bootstrap !== 'undefined') {
    const modal = new bootstrap.Modal(lightboxModalEl);
    const imgEl = document.getElementById('lightboxImage');
    const titleEl = document.getElementById('lightboxTitle');
    const counterEl = document.getElementById('lightboxCounter');
    const prevBtn = document.getElementById('lightboxPrevBtn');
    const nextBtn = document.getElementById('lightboxNextBtn');
    const zoomBtn = document.getElementById('lightboxZoomBtn');
    const stageEl = document.getElementById('lightboxStage');
    const thumbBtns = Array.from(document.querySelectorAll('[data-lb-thumb]'));

    const triggers = Array.from(document.querySelectorAll('[data-lightbox-index]'));
    let currentIndex = 0;
    let isZoomed = false;

    function setZoom(zoomed) {
      isZoomed = zoomed;
      imgEl.classList.toggle('is-zoomed', isZoomed);
      if (zoomBtn) {
        zoomBtn.innerHTML = isZoomed
          ? '<i class="bi bi-zoom-out"></i>'
          : '<i class="bi bi-zoom-in"></i>';
      }
    }

    function showPhotoAt(index, direction = 0) {
      if (triggers.length === 0) return;
      currentIndex = (index + triggers.length) % triggers.length;
      const target = triggers[currentIndex];
      setZoom(false);

      imgEl.classList.remove('slide-from-right', 'slide-from-left', 'fade-in');
      void imgEl.offsetWidth;
      if (direction > 0) imgEl.classList.add('slide-from-right');
      else if (direction < 0) imgEl.classList.add('slide-from-left');
      else imgEl.classList.add('fade-in');

      imgEl.src = target.getAttribute('data-lightbox-src');
      imgEl.alt = target.getAttribute('data-lightbox-title') || '';
      titleEl.textContent = target.getAttribute('data-lightbox-title') || '';
      if (counterEl) {
        counterEl.textContent = `${currentIndex + 1} / ${triggers.length}`;
      }

      thumbBtns.forEach((btn, idx) => {
        const active = idx === currentIndex;
        btn.classList.toggle('active', active);
        if (active) {
          btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      });
    }

    triggers.forEach((el) => {
      const openItem = () => {
        const idx = Number(el.getAttribute('data-lightbox-index')) || 0;
        showPhotoAt(idx, 0);
        modal.show();
      };
      el.addEventListener('click', openItem);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openItem();
        }
      });
    });

    thumbBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-lb-thumb')) || 0;
        showPhotoAt(idx, idx > currentIndex ? 1 : -1);
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', () => showPhotoAt(currentIndex - 1, -1));
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => showPhotoAt(currentIndex + 1, 1));
    }
    if (zoomBtn) {
      zoomBtn.addEventListener('click', () => setZoom(!isZoomed));
    }
    imgEl.addEventListener('click', () => setZoom(!isZoomed));

    // Dokunmatik (Swipe) Desteği
    if (stageEl) {
      let touchStartX = 0;
      stageEl.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].clientX;
      }, { passive: true });
      stageEl.addEventListener('touchend', (e) => {
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 45) {
          showPhotoAt(currentIndex + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
        }
      }, { passive: true });
    }

    document.addEventListener('keydown', (e) => {
      if (!lightboxModalEl.classList.contains('show')) return;
      if (e.key === 'ArrowLeft') showPhotoAt(currentIndex - 1, -1);
      else if (e.key === 'ArrowRight') showPhotoAt(currentIndex + 1, 1);
      else if (e.key === '+' || e.key === '=') setZoom(true);
      else if (e.key === '-') setZoom(false);
    });
  }
})();
