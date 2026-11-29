(function () {
  function initBugaSite() {
    const htmlElement = document.documentElement;
    const themeCheckbox = document.getElementById('modo-escuro');

    // Aplicar tema guardado ao carregar
    const savedTheme = localStorage.getItem('theme') || 'light';
    const isDark = savedTheme === 'dark';

    htmlElement.setAttribute('data-bs-theme', isDark ? 'dark' : 'light');
    if (themeCheckbox) {
      themeCheckbox.checked = isDark;

      themeCheckbox.addEventListener('change', () => {
        const darkActive = themeCheckbox.checked;
        htmlElement.setAttribute('data-bs-theme', darkActive ? 'dark' : 'light');
        localStorage.setItem('theme', darkActive ? 'dark' : 'light');
      });
    }


    // Sobreposição na 1.ª visualização: ponto amarelo (buga2) para o ponto vermelho (doca2)
    const track = document.getElementById('buga-dock-track');
    const dock = document.getElementById('dock-center');
    const buga = document.getElementById('buga-slide-left');

    if (!track || !dock || !buga) return;

    const dockImg = dock.querySelector('img') || dock;
    const bugaImg = buga.querySelector('img') || buga;

    // Frações (0 a 1) da largura e altura de cada imagem isolada:
    // RED_ANCHOR: posição do ponto vermelho dentro de doca2.png
    // YELLOW_ANCHOR: posição do ponto amarelo dentro de buga2.png
    const RED_ANCHOR = { x: 0.41, y: 0.29 };
    const YELLOW_ANCHOR = { x: 0.64, y: 0.19 };

    const reducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let hasAnimated = false;

    function getOverlapOffset() {
      const prevTransition = buga.style.transition;
      const prevTransform = buga.style.transform;

      // sobreposição dos pontos (buga2 com o doca2)
      buga.style.transition = 'none';
      buga.style.transform = 'translate3d(0px, -50%, 0px)';
      void buga.offsetWidth;

      const bRect = bugaImg.getBoundingClientRect();
      const dRect = dockImg.getBoundingClientRect();

      const yellowX = bRect.left + bRect.width * YELLOW_ANCHOR.x;
      const yellowY = bRect.top + bRect.height * YELLOW_ANCHOR.y;

      const redX = dRect.left + dRect.width * RED_ANCHOR.x;
      const redY = dRect.top + dRect.height * RED_ANCHOR.y;

      const dx = redX - yellowX;
      const dy = redY - yellowY;

      buga.style.transform = prevTransform;
      buga.style.transition = prevTransition;

      return { dx, dy };
    }

    function applyOverlap(instant) {
      const { dx, dy } = getOverlapOffset();

      if (instant) {
        buga.style.transition = 'none';
      }

      buga.style.transform = `translate3d(${dx.toFixed(1)}px, calc(-50% + ${dy.toFixed(1)}px), 0)`;

      if (instant) {
        void buga.offsetWidth;
        requestAnimationFrame(() => {
          buga.style.transition = '';
        });
      }
    }

    function runFirstViewAnimation() {
      if (hasAnimated) return;
      hasAnimated = true;

      if (reducedMotion) {
        buga.style.transform = 'translate3d(0, -50%, 0)';
        return;
      }

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          applyOverlap(false);
        });
      });
    }

    window.addEventListener('resize', () => {
      if (!hasAnimated || reducedMotion) return;
      applyOverlap(true);
    });

    [dockImg, bugaImg].forEach((img) => {
      if (img.tagName === 'IMG' && !img.complete) {
        img.addEventListener(
          'load',
          () => {
            if (hasAnimated && !reducedMotion) {
              applyOverlap(true);
            }
          },
          { once: true }
        );
      }
    });

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              runFirstViewAnimation();
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.25 }
      );

      observer.observe(track);
    } else {
      runFirstViewAnimation();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBugaSite);
  } else {
    initBugaSite();
  }
})();