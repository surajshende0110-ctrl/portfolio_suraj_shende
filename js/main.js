/* ============================================================
   PORTFOLIO — UPGRADED VANILLA JAVASCRIPT
   Features:
   - Progressive reveal observer (safe if JS fails)
   - Scroll progress line + Scroll-spy with aria-current
   - Animated inline SVG zig-zag Education roadmap (stroke-dashoffset)
   - Frosted glass popover cards (hover, tap, keyboard focus)
   - Scroll-controlled Home portrait frame <canvas> (ready for frames)
   - Skill certificate frosted glass modal
   - Dynamic project filter with proper tab ARIA
   - Copy-to-clipboard with accessible toast
   ============================================================ */

document.documentElement.classList.add('js-enabled');

// Apply saved theme immediately to avoid flash on load
(function () {
  try {
    const saved = localStorage.getItem('portfolio-theme');
    if (saved === 'dark' || saved === 'light') {
      document.documentElement.setAttribute('data-theme', saved);
    }
  } catch { }
})();

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 0. Dark / Light Theme Toggle
  const themeButtons = document.querySelectorAll('[data-theme-toggle]');
  const updateToggleAria = (theme) => {
    themeButtons.forEach((btn) => {
      const isDark = theme === 'dark';
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
      btn.title = isDark ? 'Light mode' : 'Dark mode';
    });
  };
  updateToggleAria(document.documentElement.getAttribute('data-theme') || 'light');

  themeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('portfolio-theme', next); } catch { }
      updateToggleAria(next);
    });
  });

  // 1. Dynamic Year
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  // 2. Scroll Progress Line & Frosted Navbar State
  const header = document.querySelector('.site-header');
  const progressBar = document.querySelector('.scroll-progress');

  const updateGlobalScroll = () => {
    const scrollY = window.scrollY || document.documentElement.scrollTop;
    if (header) header.classList.toggle('scrolled', scrollY > 20);
    if (progressBar) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, (scrollY / docHeight) * 100) : 0;
      progressBar.style.width = `${pct}%`;
    }
  };
  window.addEventListener('scroll', updateGlobalScroll, { passive: true });
  updateGlobalScroll();

  // 3. Scroll-Spy for Single-Page Navigation (with aria-current)
  const sections = document.querySelectorAll('section[id]');
  const sectionNavLinks = document.querySelectorAll('[data-section]');

  if (sections.length && sectionNavLinks.length) {
    const setActiveSection = (id) => {
      sectionNavLinks.forEach((el) => {
        const isActive = el.getAttribute('data-section') === id;
        el.classList.toggle('active', isActive);
        if (el.classList.contains('nav-link')) {
          if (isActive) el.setAttribute('aria-current', 'true');
          else el.removeAttribute('aria-current');
        }
      });
    };

    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: '-32% 0px -48% 0px', threshold: 0 }
    );
    sections.forEach((sec) => spyObserver.observe(sec));

    // Ensure bottom section activates when scrolled to the very bottom
    window.addEventListener('scroll', () => {
      const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
      if (nearBottom) {
        const last = sections[sections.length - 1];
        if (last) setActiveSection(last.id);
      }
    }, { passive: true });
  }

  // 4. Staggered Scroll Reveal
  const revealItems = document.querySelectorAll('[data-reveal]');
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('revealed'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            const delay = parseInt(el.getAttribute('data-delay') || '0', 10);
            setTimeout(() => el.classList.add('revealed'), delay);
            obs.unobserve(el);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );
    revealItems.forEach((el) => revealObserver.observe(el));
  }

  // 5. HOME: Interactive magnifying-lens spotlight on the Broken Grid (zero rAF loop)
  const homeSection = document.getElementById('home');
  if (homeSection && !prefersReducedMotion && window.matchMedia('(hover: hover)').matches) {
    homeSection.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const rect = homeSection.getBoundingClientRect();
      homeSection.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
      homeSection.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
      homeSection.classList.add('grid-hover');
    }, { passive: true });

    homeSection.addEventListener('pointerleave', () => {
      homeSection.classList.remove('grid-hover');
    });
  }

  // 6. HOME: Scroll-Controlled Portrait Frame Canvas (Ready for Stage 2 Frames)
  // To activate: add frame URLs into window.PORTFOLIO_HERO_FRAMES or HERO_FRAME_URLS below
  const HERO_FRAME_URLS = Array.isArray(window.PORTFOLIO_HERO_FRAMES) ? window.PORTFOLIO_HERO_FRAMES : [];
  const portraitFrame = document.querySelector('.portrait-frame');
  const portraitCanvas = document.querySelector('.portrait-canvas');

  if (portraitFrame && portraitCanvas && HERO_FRAME_URLS.length > 0 && !prefersReducedMotion) {
    const ctx = portraitCanvas.getContext('2d');
    const images = [];
    let loadedCount = 0;

    HERO_FRAME_URLS.forEach((url, idx) => {
      const img = new Image();
      img.onload = () => {
        loadedCount += 1;
        if (idx === 0) {
          portraitCanvas.width = img.naturalWidth;
          portraitCanvas.height = img.naturalHeight;
          ctx.drawImage(img, 0, 0);
          portraitFrame.classList.add('has-frames');
        }
      };
      img.src = url;
      images.push(img);
    });

    const renderFrame = () => {
      if (!loadedCount) return;
      const heroSection = document.getElementById('home') || document.body;
      const rect = heroSection.getBoundingClientRect();
      const maxScroll = Math.max(1, rect.height);
      const progress = Math.min(1, Math.max(0, -rect.top / maxScroll));
      const frameIndex = Math.min(images.length - 1, Math.floor(progress * images.length));
      const frame = images[frameIndex];
      if (frame && frame.complete && frame.naturalWidth) {
        ctx.clearRect(0, 0, portraitCanvas.width, portraitCanvas.height);
        ctx.drawImage(frame, 0, 0, portraitCanvas.width, portraitCanvas.height);
      }
    };

    window.addEventListener('scroll', () => requestAnimationFrame(renderFrame), { passive: true });
  }

  // 7. EDUCATION: Animated Inline SVG Zig-Zag Roadmap
  const roadmapPath = document.getElementById('roadmap-solid-path');
  const leaderDot = document.getElementById('roadmap-leader-dot');
  const leaderGlow = document.getElementById('roadmap-leader-glow');
  const roadmapWrap = document.querySelector('.roadmap-desktop-wrap');
  const roadmapNodes = document.querySelectorAll('.rm-node');

  if (roadmapPath && roadmapWrap) {
    const totalLength = roadmapPath.getTotalLength();

    const activateNodeAtProgress = (progress) => {
      roadmapNodes.forEach((node) => {
        const threshold = parseFloat(node.getAttribute('data-threshold') || '0');
        node.classList.toggle('node-active', progress >= threshold);
      });
    };

    if (prefersReducedMotion) {
      roadmapPath.style.strokeDasharray = 'none';
      roadmapPath.style.strokeDashoffset = '0';
      activateNodeAtProgress(1);
    } else {
      roadmapPath.style.strokeDasharray = `${totalLength}`;
      roadmapPath.style.strokeDashoffset = `${totalLength}`;

      const updateRoadmap = () => {
        const rect = roadmapWrap.getBoundingClientRect();
        const vh = window.innerHeight;
        // Draw smoothly as the roadmap enters the viewport through passing center
        const start = vh * 0.88;
        const end = vh * 0.18;
        const raw = (start - rect.top) / (start - end + rect.height * 0.45);
        const progress = Math.min(1, Math.max(0, raw));

        const drawLen = totalLength * progress;
        roadmapPath.style.strokeDashoffset = `${totalLength - drawLen}`;

        if (leaderDot && leaderGlow) {
          const pt = roadmapPath.getPointAtLength(drawLen);
          leaderDot.setAttribute('cx', pt.x);
          leaderDot.setAttribute('cy', pt.y);
          leaderGlow.setAttribute('cx', pt.x);
          leaderGlow.setAttribute('cy', pt.y);
        }

        activateNodeAtProgress(progress);
      };

      window.addEventListener('scroll', () => requestAnimationFrame(updateRoadmap), { passive: true });
      window.addEventListener('resize', () => requestAnimationFrame(updateRoadmap));
      updateRoadmap();
    }
  }

  // 8. EDUCATION: Frosted Glass Popover Card (Hover, Tap, Keyboard Focus)
  const popover = document.getElementById('roadmap-popover');
  const popImg = document.getElementById('rm-pop-img');
  const popStatus = document.getElementById('rm-pop-status');
  const popTitle = document.getElementById('rm-pop-title');
  const popSchool = document.getElementById('rm-pop-school');
  const popYears = document.getElementById('rm-pop-years');
  const popScore = document.getElementById('rm-pop-score');
  const popDesc = document.getElementById('rm-pop-desc');
  const popClose = document.getElementById('rm-pop-close');

  const EDU_DATA = {
    ssc: {
      status: 'Completed',
      title: 'SSC (10th Board)',
      school: 'ZP School, Wadki',
      years: '2022',
      score: 'Score: 86.80%',
      desc: 'Scored 86.80% in the 10th SSC Board Examination.',
      photos: [
        'assets/ssc-score.svg'
      ]
    },
    hsc: {
      status: 'Completed',
      title: 'HSC (12th Board)',
      school: 'Shivshakti Junior College, Kalamb',
      years: '2024',
      score: 'Score: 80.33%',
      desc: 'Recognised for academic excellence in the HSC Board Examination, securing First Rank in my college and Second Rank in Kalamb Taluka with 80.33%. I was also honoured by my college for this achievement.',
      photos: [
        'assets/Achivements/HSC_1.jpg',
        'assets/Achivements/HSC_2.webp',
        'assets/Achivements/HSC_3.webp'
      ],
      achievements: [
        'First Rank in college — HSC Board Examination (80.33%)',
        'Second Rank in Kalamb Taluka',
        'Honoured by college for academic excellence'
      ]
    },
    graduation: {
      status: 'Overview',
      title: 'Graduation — B.Tech (Mechanical)',
      school: 'Tulsiramji Gaikwad Patil College of Engineering and Technology, Nagpur',
      years: '2024 – 2028',
      desc: 'Pursuing B.Tech in Mechanical Engineering (2024–2028) while building strong skills in Data Analytics, Data Science, and Artificial Intelligence.',
      photos: [
        'assets/Achivements/GRAD_1.webp',
        'assets/Achivements/GRAD_2.webp'
      ]
    },
    year1: {
      status: 'Completed',
      title: '1st Year — B.Tech (Mechanical)',
      school: 'Tulsiramji Gaikwad Patil College of Engineering and Technology, Nagpur',
      years: '2024 – 2025',
      score: 'Sem 1: 9.71 • Sem 2: 9.86',
      desc: 'Completed 1st Year of B.Tech in Mechanical Engineering as 1st Topper in both semesters.',
      photos: [
        'assets/Achivements/1STH SEM.webp',
        'assets/Achivements/2ND SEM.jpg'
      ],
      achievements: [
        '1st Semester — SGPA: 9.71 (1st Topper)',
        '2nd Semester — SGPA: 9.86 (1st Topper)'
      ]
    },
    year2: {
      status: 'Completed',
      title: '2nd Year — B.Tech (Mechanical)',
      school: 'Tulsiramji Gaikwad Patil College of Engineering and Technology, Nagpur',
      years: '2025 – 2026',
      score: 'Sem 3: 9.33 • Sem 4: 9.71',
      desc: 'Completed 2nd Year of B.Tech in Mechanical Engineering as 1st Topper in both semesters.',
      photos: [
        'assets/Achivements/3RD SEM.jpg',
        'assets/Achivements/4TH SEM.jpg'
      ],
      achievements: [
        '3rd Semester — SGPA: 9.33 (1st Topper)',
        '4th Semester — SGPA: 9.71 (1st Topper)'
      ]
    },
    year3: {
      status: 'Pursuing',
      title: '3rd Year — B.Tech (Mechanical)',
      school: 'Tulsiramji Gaikwad Patil College of Engineering and Technology, Nagpur',
      years: '2026 – 2027 (Present)',
      score: 'Sem 5: 9.71 • Pursuing',
      desc: 'Completed 5th Semester as 1st Topper with 9.71 SGPA. Currently pursuing 3rd Year.',
      photos: [
        'assets/sem5-score.svg'
      ],
      achievements: [
        '5th Semester — SGPA: 9.71 (1st Topper)',
        '6th Semester — Pursuing'
      ]
    },
    year4: {
      status: 'Upcoming',
      title: 'Final Year — B.Tech (Mechanical)',
      school: 'Tulsiramji Gaikwad Patil College of Engineering and Technology, Nagpur',
      years: '2027 – 2028',
      score: 'Upcoming',
      desc: '',
      photos: [],
      achievements: []
    }
  };

  let activeTrigger = null;
  let currentPhotos = [];
  let currentPhotoIndex = 0;
  let closeDelayTimer = null;

  const scheduleClose = () => {
    clearTimeout(closeDelayTimer);
    closeDelayTimer = setTimeout(() => {
      if (popover && !popover.matches(':hover')) {
        closePopover();
      }
    }, 180);
  };

  const cancelClose = () => clearTimeout(closeDelayTimer);

  const renderGallery = () => {
    if (!popImg || !currentPhotos.length) return;
    popImg.src = currentPhotos[currentPhotoIndex];
    const dotsWrap = popover.querySelector('.rm-gallery-dots');
    const prevBtn = popover.querySelector('.rm-gallery-prev');
    const nextBtn = popover.querySelector('.rm-gallery-next');
    const multi = currentPhotos.length > 1;
    if (prevBtn) prevBtn.style.visibility = multi ? 'visible' : 'hidden';
    if (nextBtn) nextBtn.style.visibility = multi ? 'visible' : 'hidden';
    if (dotsWrap) {
      dotsWrap.innerHTML = '';
      if (multi) {
        currentPhotos.forEach((_, idx) => {
          const d = document.createElement('button');
          d.type = 'button';
          d.className = `rm-gallery-dot${idx === currentPhotoIndex ? ' active' : ''}`;
          d.setAttribute('aria-label', `Photo ${idx + 1}`);
          d.addEventListener('click', (e) => {
            e.stopPropagation();
            currentPhotoIndex = idx;
            renderGallery();
          });
          dotsWrap.appendChild(d);
        });
      }
    }
  };

  const positionPopover = (trigger) => {
    if (!popover || !trigger || popover.classList.contains('expanded')) return;
    const rect = trigger.getBoundingClientRect();
    const popW = Math.min(244, window.innerWidth - 32);
    const popH = popover.offsetHeight || 190;

    let left = rect.left + rect.width / 2 - popW / 2;
    left = Math.max(16, Math.min(left, window.innerWidth - popW - 16));

    let top = rect.bottom + 12;
    if (top + popH > window.innerHeight - 16) {
      top = Math.max(16, rect.top - popH - 12);
    }

    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
  };

  const openPopover = (trigger, expanded = false) => {
    if (!popover) return;
    cancelClose();
    const key = trigger.getAttribute('data-edu-key');
    const data = EDU_DATA[key];
    if (!data) return;

    if (activeTrigger && activeTrigger !== trigger) {
      activeTrigger.setAttribute('aria-expanded', 'false');
    }
    activeTrigger = trigger;
    trigger.setAttribute('aria-expanded', 'true');

    popStatus.textContent = data.status;
    popTitle.textContent = data.title;
    popSchool.textContent = data.school;
    popYears.textContent = data.years;
    popScore.textContent = data.score;
    popDesc.textContent = data.desc || '';
    popDesc.style.display = data.desc ? '' : 'none';

    const mediaWrap = popover.querySelector('.rm-pop-media');
    currentPhotos = Array.isArray(data.photos) ? data.photos : [];
    currentPhotoIndex = 0;
    if (mediaWrap) {
      mediaWrap.style.display = currentPhotos.length ? '' : 'none';
    }
    if (currentPhotos.length) {
      renderGallery();
      popImg.alt = `${data.title} photo`;
    } else {
      popImg.removeAttribute('src');
      popImg.alt = '';
    }

    const achWrap = popover.querySelector('.rm-pop-achievements-wrap');
    const achList = popover.querySelector('.rm-pop-ach-list');
    const hasAch = Array.isArray(data.achievements) && data.achievements.length > 0;
    if (achWrap) {
      achWrap.style.display = hasAch ? '' : 'none';
    }
    if (achList) {
      achList.innerHTML = '';
      (data.achievements || []).forEach((item) => {
        const li = document.createElement('li');
        li.textContent = item;
        achList.appendChild(li);
      });
    }

    popover.classList.toggle('expanded', expanded);
    popover.classList.add('open');
    popover.setAttribute('aria-hidden', 'false');
    if (!expanded) requestAnimationFrame(() => positionPopover(trigger));
  };

  const closePopover = () => {
    if (!popover) return;
    cancelClose();
    popover.classList.remove('open', 'expanded');
    popover.setAttribute('aria-hidden', 'true');
    if (activeTrigger) {
      activeTrigger.setAttribute('aria-expanded', 'false');
      activeTrigger = null;
    }
  };

  if (popover) {
    const mediaWrap = popover.querySelector('.rm-pop-media');
    if (mediaWrap && !mediaWrap.querySelector('.rm-gallery-prev')) {
      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'rm-gallery-nav rm-gallery-prev';
      prevBtn.setAttribute('aria-label', 'Previous photo');
      prevBtn.textContent = '‹';
      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (currentPhotos.length < 2) return;
        currentPhotoIndex = (currentPhotoIndex - 1 + currentPhotos.length) % currentPhotos.length;
        renderGallery();
      });

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'rm-gallery-nav rm-gallery-next';
      nextBtn.setAttribute('aria-label', 'Next photo');
      nextBtn.textContent = '›';
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (currentPhotos.length < 2) return;
        currentPhotoIndex = (currentPhotoIndex + 1) % currentPhotos.length;
        renderGallery();
      });

      const dotsWrap = document.createElement('div');
      dotsWrap.className = 'rm-gallery-dots';
      mediaWrap.append(prevBtn, nextBtn, dotsWrap);
    }

    const body = popover.querySelector('.rm-pop-body');
    if (body && !body.querySelector('.rm-pop-achievements-wrap')) {
      const achWrap = document.createElement('div');
      achWrap.className = 'rm-pop-achievements-wrap';
      achWrap.innerHTML = '<div class="rm-pop-ach-title">Achievements &amp; Highlights</div><ul class="rm-pop-ach-list"></ul>';
      body.appendChild(achWrap);
    }

    if (body && !body.querySelector('.rm-pop-expand-hint')) {
      const hint = document.createElement('span');
      hint.className = 'rm-pop-expand-hint';
      hint.textContent = 'Click to expand ⤢';
      body.appendChild(hint);
    }

    // Keep open while pointer is inside card; close cleanly when pointer leaves
    popover.addEventListener('mouseenter', cancelClose);
    popover.addEventListener('mouseleave', scheduleClose);

    popover.addEventListener('click', (e) => {
      if (e.target.closest('#rm-pop-close') || e.target.closest('.rm-gallery-nav') || e.target.closest('.rm-gallery-dot')) return;
      if (!popover.classList.contains('expanded')) {
        popover.classList.add('expanded');
      }
    });

    document.querySelectorAll('[data-edu-key]').forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        if (activeTrigger === trigger && popover.classList.contains('expanded')) {
          closePopover();
        } else {
          openPopover(trigger, true);
        }
      });

      trigger.addEventListener('mouseenter', () => {
        if (window.matchMedia('(hover: hover)').matches && window.innerWidth >= 768 && !popover.classList.contains('expanded')) {
          openPopover(trigger, false);
        }
      });

      trigger.addEventListener('mouseleave', () => {
        if (window.matchMedia('(hover: hover)').matches && window.innerWidth >= 768) {
          scheduleClose();
        }
      });

      trigger.addEventListener('focus', () => openPopover(trigger, false));

      trigger.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openPopover(trigger, true);
        }
      });
    });

    if (popClose) popClose.addEventListener('click', (e) => {
      e.stopPropagation();
      closePopover();
    });

    document.addEventListener('click', (e) => {
      if (popover.classList.contains('open') && !popover.contains(e.target) && !e.target.closest('[data-edu-key]')) {
        closePopover();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closePopover();
    });

    window.addEventListener('scroll', () => {
      if (popover.classList.contains('open') && !popover.classList.contains('expanded') && activeTrigger) {
        positionPopover(activeTrigger);
      }
    }, { passive: true });
  }

  // 9. SKILLS: Scroll-Animated Vertical Timeline + Certificate Modal
  const skillsTimeline = document.querySelector('.skills-timeline');
  const skillsLineFill = document.querySelector('.skills-line-fill');
  const skillsArrow = document.querySelector('.skills-line-arrow');
  const skillStripRows = document.querySelectorAll('.skill-strip-row');

  if (skillsTimeline && skillStripRows.length) {
    if (prefersReducedMotion) {
      skillStripRows.forEach((row) => row.classList.add('is-active'));
      if (skillsLineFill) skillsLineFill.style.height = 'calc(100% - 94px)';
      if (skillsArrow) skillsArrow.classList.add('reached');
    } else {
      const updateSkillsTimeline = () => {
        const rect = skillsTimeline.getBoundingClientRect();
        const vh = window.innerHeight;
        // Progress line follows viewport reading band smoothly downward
        const triggerY = vh * 0.72;
        const maxTrack = Math.max(1, rect.height - 94);
        const filled = Math.min(maxTrack, Math.max(0, triggerY - rect.top - 28));

        if (skillsLineFill) skillsLineFill.style.height = `${filled}px`;
        if (skillsArrow) skillsArrow.classList.toggle('reached', filled >= maxTrack - 6);

        skillStripRows.forEach((row) => {
          const rowRect = row.getBoundingClientRect();
          const rowCenter = rowRect.top + rowRect.height * 0.5;
          if (rowCenter <= triggerY + 24) {
            row.classList.add('is-active');
          }
        });
      };

      window.addEventListener('scroll', () => requestAnimationFrame(updateSkillsTimeline), { passive: true });
      window.addEventListener('resize', () => requestAnimationFrame(updateSkillsTimeline));
      updateSkillsTimeline();
    }
  }

  const certModal = document.getElementById('cert-modal');
  const certTitle = document.getElementById('cert-modal-title');
  const certSub = document.getElementById('cert-modal-sub');
  const certImg = document.getElementById('cert-modal-img');
  const certClose = document.getElementById('cert-modal-close');

  const closeCertModal = () => {
    if (!certModal) return;
    certModal.classList.remove('open');
    certModal.setAttribute('aria-hidden', 'true');
  };

  if (certModal) {
    document.querySelectorAll('.skill-cert-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        certTitle.textContent = btn.getAttribute('data-cert-title') || '[CERTIFICATE_TITLE]';
        certSub.textContent = btn.getAttribute('data-cert-issuer') || '[ISSUER • YEAR]';
        certImg.src = btn.getAttribute('data-cert-src') || 'assets/certificate-placeholder.svg';
        certImg.alt = `${certTitle.textContent} preview`;
        certModal.classList.add('open');
        certModal.setAttribute('aria-hidden', 'false');
        certClose.focus();
      });
    });

    if (certClose) certClose.addEventListener('click', closeCertModal);
    certModal.addEventListener('click', (e) => {
      if (e.target === certModal) closeCertModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && certModal.classList.contains('open')) closeCertModal();
    });
  }

  // 10. PROJECTS: Category Filter with Proper Tab ARIA & Dynamic Count
  const filterButtons = document.querySelectorAll('.filter-btn');
  const projectCards = document.querySelectorAll('.project-card');

  if (filterButtons.length && projectCards.length) {
    const allBtn = document.querySelector('.filter-btn[data-filter="all"]');
    if (allBtn) {
      allBtn.textContent = `All (${String(projectCards.length).padStart(2, '0')})`;
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterButtons.forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');

        const filter = btn.getAttribute('data-filter');
        projectCards.forEach((card) => {
          const matches = filter === 'all' || card.getAttribute('data-category') === filter;
          card.classList.toggle('is-hidden', !matches);
          if (matches) card.classList.add('revealed');
        });
      });
    });
  }

  // 11. CONTACT: Frosted-Glass Gmail-Only Email Menu + Copy Toast
  const PORTFOLIO_EMAIL = 'tripadward@gmail.com';
  const emailMenu = document.getElementById('email-menu');
  const emailBackdrop = document.getElementById('email-menu-backdrop');
  const emailMenuClose = document.getElementById('email-menu-close');
  const emailCopyBtn = document.getElementById('email-copy-btn');
  const emailGmailLink = document.getElementById('email-gmail-link');
  const emailFallback = document.getElementById('email-copy-fallback');
  const emailTriggers = document.querySelectorAll('[data-email-trigger]');
  let lastEmailTrigger = null;
  let copyResetTimer = null;

  // Build Google AccountChooser -> Gmail Compose link
  if (emailGmailLink) {
    const compose =
      'https://mail.google.com/mail/?view=cm&fs=1' +
      '&to=' + encodeURIComponent(PORTFOLIO_EMAIL) +
      '&su=' + encodeURIComponent('Hello from your portfolio');
    const url =
      'https://accounts.google.com/AccountChooser?continue=' +
      encodeURIComponent(compose);
    emailGmailLink.href = url;
  }

  const openEmailMenu = (trigger) => {
    if (!emailMenu) return;
    lastEmailTrigger = trigger;
    if (emailFallback) emailFallback.hidden = true;
    if (emailCopyBtn) emailCopyBtn.textContent = 'Copy email';
    emailMenu.classList.add('open');
    emailMenu.setAttribute('aria-hidden', 'false');
    if (emailBackdrop) {
      emailBackdrop.classList.add('open');
      emailBackdrop.setAttribute('aria-hidden', 'false');
    }
    emailTriggers.forEach((t) => t.setAttribute('aria-expanded', 'true'));
    if (emailCopyBtn) emailCopyBtn.focus();
  };

  const closeEmailMenu = () => {
    if (!emailMenu || !emailMenu.classList.contains('open')) return;
    clearTimeout(copyResetTimer);
    emailMenu.classList.remove('open');
    emailMenu.setAttribute('aria-hidden', 'true');
    if (emailBackdrop) {
      emailBackdrop.classList.remove('open');
      emailBackdrop.setAttribute('aria-hidden', 'true');
    }
    emailTriggers.forEach((t) => t.setAttribute('aria-expanded', 'false'));
    if (lastEmailTrigger) lastEmailTrigger.focus();
  };

  if (emailMenu) {
    emailTriggers.forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        if (emailMenu.classList.contains('open')) closeEmailMenu();
        else openEmailMenu(trigger);
      });
    });

    if (emailMenuClose) emailMenuClose.addEventListener('click', closeEmailMenu);
    if (emailBackdrop) emailBackdrop.addEventListener('click', closeEmailMenu);

    if (emailCopyBtn) {
      emailCopyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(PORTFOLIO_EMAIL);
          emailCopyBtn.textContent = 'Copied ✓';
          clearTimeout(copyResetTimer);
          copyResetTimer = setTimeout(() => {
            closeEmailMenu();
            emailCopyBtn.textContent = 'Copy email';
          }, 900);
        } catch {
          if (emailFallback) {
            emailFallback.hidden = false;
            const input = emailFallback.querySelector('input');
            if (input) {
              input.focus();
              input.select();
            }
          }
        }
      });
    }

    document.addEventListener('click', (e) => {
      if (emailMenu.classList.contains('open') && !emailMenu.contains(e.target) && !e.target.closest('[data-email-trigger]')) {
        closeEmailMenu();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && emailMenu.classList.contains('open')) closeEmailMenu();
    });
  }

  const toast = document.querySelector('.toast');
  let toastTimer = null;

  const showToast = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  };

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.getAttribute('data-copy');
      try {
        await navigator.clipboard.writeText(value);
        showToast(`Copied: ${value}`);
      } catch {
        showToast(`Copy manually: ${value}`);
      }
    });
  });

  // 12. Basic DevTools shortcut & context-menu deterrent
  // Note: Client-side JS cannot truly block browser DevTools.
  document.addEventListener('contextmenu', (e) => {
    if (e.target.closest('input, textarea')) return;
    e.preventDefault();
  });

  document.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    const blocked =
      e.key === 'F12' ||
      ((e.ctrlKey || e.metaKey) && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) ||
      ((e.ctrlKey || e.metaKey) && e.altKey && (key === 'i' || key === 'j' || key === 'c')) ||
      ((e.ctrlKey || e.metaKey) && key === 'u');
    if (blocked) {
      e.preventDefault();
    }
  });
});
