// ============================================================
//  무비아이 (MOVIE i) - 메인 인터랙션 스크립트
// ============================================================

document.addEventListener('DOMContentLoaded', () => {

  /* ── 0. 푸터 연도 자동 업데이트 ── */
  const yearEl = document.getElementById('footerYear');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ── 0-1. 영업사원(agent) URL 파라미터 처리 ── */
  const urlParams  = new URLSearchParams(window.location.search);
  const agentCode  = urlParams.get('agent') || '';
  let   agentNameVal = '';

  async function initAgent() {
    if (!agentCode) return;
    try {
      // agents 테이블에서 코드 일치하는 영업사원 조회
      const res  = await fetch(`tables/agents?limit=200`);
      const json = await res.json();
      const found = (json.data || []).find(
        a => a.code === agentCode && a.active !== false
      );
      if (found) {
        agentNameVal = found.name;
        document.getElementById('agentName').value = found.name;
        document.getElementById('agentCode').value = agentCode;
        // 배지 표시
        const wrap = document.getElementById('agentBadgeWrap');
        const nameEl = document.getElementById('agentBadgeName');
        if (wrap && nameEl) {
          nameEl.textContent = found.name + ' 영업사원';
          wrap.style.display = 'block';
        }
      }
    } catch(e) { console.warn('agent 조회 실패', e); }
  }
  initAgent();

  /* ── 1. 네비게이션 스크롤 효과 ── */
  const header = document.querySelector('.header');
  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 40);
  });

  /* ── 2. 모바일 햄버거 메뉴 ── */
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');

  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    mobileMenu.classList.toggle('open');
  });

  // 모바일 메뉴 링크 클릭 시 닫기
  mobileMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      hamburger.classList.remove('open');
      mobileMenu.classList.remove('open');
    });
  });

  /* ── 3. 부드러운 스크롤 (앵커 링크) ── */
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', e => {
      e.preventDefault();
      const target = document.querySelector(anchor.getAttribute('href'));
      if (!target) return;
      const offset = 75;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  /* ── 4. 스크롤 등장 애니메이션 (Intersection Observer) ── */
  const aosEls = document.querySelectorAll('[data-aos]');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const delay = parseInt(entry.target.dataset.delay || 0);
        setTimeout(() => {
          entry.target.classList.add('visible');
        }, delay);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  aosEls.forEach(el => observer.observe(el));

  /* ── 5. 카드 & 섹션 등장 애니메이션 ── */
  const fadeEls = document.querySelectorAll(
    '.condition-card, .product-card, .scenario-card, .process-step, .pain-item, .moq-box'
  );
  const fadeObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry, idx) => {
      if (entry.isIntersecting) {
        setTimeout(() => {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
        }, 80 * (Array.from(fadeEls).indexOf(entry.target) % 6));
        fadeObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  fadeEls.forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(28px)';
    el.style.transition = 'opacity .55s ease, transform .55s ease';
    fadeObserver.observe(el);
  });

  /* ── 6. 연락처 폼 전화번호 자동 포맷 ── */
  const phoneInput = document.getElementById('phone');
  if (phoneInput) {
    phoneInput.addEventListener('input', e => {
      let v = e.target.value.replace(/\D/g, '');
      if (v.length <= 3) {
        e.target.value = v;
      } else if (v.length <= 7) {
        e.target.value = v.slice(0,3) + '-' + v.slice(3);
      } else if (v.length <= 11) {
        e.target.value = v.slice(0,3) + '-' + v.slice(3,7) + '-' + v.slice(7);
      } else {
        e.target.value = v.slice(0,3) + '-' + v.slice(3,7) + '-' + v.slice(7,11);
      }
    });
  }

  /* ── 7. 문의 폼 제출 ── */
  const contactForm = document.getElementById('contactForm');
  const modalOverlay = document.getElementById('modalOverlay');
  const modalClose = document.getElementById('modalClose');

  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const btn = contactForm.querySelector('.btn-submit');
      const originalText = btn.innerHTML;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 처리 중...';
      btn.disabled = true;

      // 폼 데이터 수집 (영업사원 태깅 포함)
      const formData = {
        storeName:   document.getElementById('storeName').value.trim(),
        ownerName:   document.getElementById('ownerName').value.trim(),
        phone:       document.getElementById('phone').value.trim(),
        quantity:    document.getElementById('quantity').value,
        product:     document.getElementById('product').value,
        message:     document.getElementById('message').value.trim(),
        agentCode:   document.getElementById('agentCode').value || '',
        agentName:   document.getElementById('agentName').value || '',
        submittedAt: new Date().toISOString()
      };

      try {
        // 테이블 API에 저장
        await fetch('tables/inquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
      } catch (err) {
        // 저장 실패해도 사용자에게는 성공으로 보임
        console.warn('데이터 저장 실패:', err);
      }

      // 약간의 딜레이 후 성공 표시
      await sleep(600);

      btn.innerHTML = originalText;
      btn.disabled = false;
      contactForm.reset();

      // 성공 모달 표시
      openModal();
    });
  }

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  function openModal() {
    modalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    modalOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modalOverlay) {
    modalOverlay.addEventListener('click', e => {
      if (e.target === modalOverlay) closeModal();
    });
  }

  /* ── 8. 영화 카드 마우스 패럴랙스 효과 ── */
  const movieCard = document.querySelector('.movie-card');
  if (movieCard) {
    movieCard.addEventListener('mousemove', e => {
      const rect = movieCard.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / (rect.width / 2);
      const dy = (e.clientY - cy) / (rect.height / 2);
      movieCard.style.transform = `rotate(${-dx * 6}deg) rotateX(${dy * 4}deg) scale(1.04)`;
    });
    movieCard.addEventListener('mouseleave', () => {
      movieCard.style.transform = 'rotate(-6deg)';
    });
  }

  /* ── 9. 숫자 카운트업 애니메이션 ── */
  function animateNumber(el, target, suffix = '', duration = 1200) {
    let start = 0;
    const startTime = performance.now();
    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (target - start) * eased);
      el.textContent = current.toLocaleString('ko-KR') + suffix;
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // 핵심 수치 요소에 카운트업 적용
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.dataset.count);
        const suffix = el.dataset.suffix || '';
        animateNumber(el, target, suffix);
        counterObserver.unobserve(el);
      }
    });
  }, { threshold: 0.5 });

  document.querySelectorAll('[data-count]').forEach(el => counterObserver.observe(el));

  /* ── 10. 네비게이션 활성 링크 하이라이트 ── */
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');

  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(link => {
          link.classList.remove('active-nav');
          if (link.getAttribute('href') === '#' + entry.target.id) {
            link.classList.add('active-nav');
          }
        });
      }
    });
  }, { threshold: 0.4 });

  sections.forEach(sec => navObserver.observe(sec));

  // 활성 네비 스타일 추가
  const style = document.createElement('style');
  style.textContent = `
    .nav-links a.active-nav {
      color: #f0c040 !important;
      background: rgba(240,192,64,.15) !important;
    }
  `;
  document.head.appendChild(style);

  /* ── 11. 상단으로 스크롤 버튼 ── */
  const scrollTopBtn = document.createElement('button');
  scrollTopBtn.innerHTML = '<i class="fas fa-chevron-up"></i>';
  scrollTopBtn.id = 'scrollTopBtn';
  scrollTopBtn.setAttribute('aria-label', '상단으로');
  scrollTopBtn.style.cssText = `
    position: fixed;
    bottom: 30px; right: 30px;
    width: 48px; height: 48px;
    border-radius: 50%;
    background: linear-gradient(135deg, #1a8c3c, #2db558);
    color: #fff;
    border: none;
    font-size: 1.1rem;
    cursor: pointer;
    box-shadow: 0 4px 16px rgba(26,140,60,.4);
    z-index: 999;
    opacity: 0;
    transform: translateY(10px);
    transition: opacity .3s, transform .3s;
    display: flex; align-items: center; justify-content: center;
  `;
  document.body.appendChild(scrollTopBtn);

  scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  window.addEventListener('scroll', () => {
    const show = window.scrollY > 400;
    scrollTopBtn.style.opacity = show ? '1' : '0';
    scrollTopBtn.style.transform = show ? 'translateY(0)' : 'translateY(10px)';
    scrollTopBtn.style.pointerEvents = show ? 'all' : 'none';
  });

});
