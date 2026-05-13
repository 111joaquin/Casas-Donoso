

// ===== NAVBAR SCROLL =====
const navbar = document.querySelector('.navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 50);
});

// ===== HAMBURGER MENU =====
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('navLinks');
hamburger.addEventListener('click', () => {
  navLinks.classList.toggle('open');
  hamburger.classList.toggle('active');
});
document.querySelectorAll('.nav-links a').forEach(link => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    hamburger.classList.remove('active');
  });
});

// ===== SCROLL REVEAL =====
const reveals = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    }
  });
}, { threshold: 0.15 });
reveals.forEach(el => revealObserver.observe(el));

// ===== COUNTER ANIMATION =====
function animateCounter(el) {
  const target = parseInt(el.dataset.target);
  const suffix = el.dataset.suffix || '';
  const duration = 2000;
  const start = performance.now();
  function update(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.floor(eased * target) + suffix;
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}
const counters = document.querySelectorAll('[data-target]');
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      animateCounter(entry.target);
      counterObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });
counters.forEach(el => counterObserver.observe(el));

// ===== LIGHTBOX =====
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const galleryItems = document.querySelectorAll('.gallery-item');
let currentImg = 0;
const imgSrcs = Array.from(galleryItems).map(item => item.querySelector('img').src);

galleryItems.forEach((item, i) => {
  item.addEventListener('click', () => {
    currentImg = i;
    lightboxImg.src = imgSrcs[i];
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
  });
});

document.getElementById('lightboxClose').addEventListener('click', closeLightbox);
lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });

function closeLightbox() {
  lightbox.classList.remove('active');
  document.body.style.overflow = '';
}
document.getElementById('lightboxPrev').addEventListener('click', (e) => {
  e.stopPropagation();
  currentImg = (currentImg - 1 + imgSrcs.length) % imgSrcs.length;
  lightboxImg.src = imgSrcs[currentImg];
});
document.getElementById('lightboxNext').addEventListener('click', (e) => {
  e.stopPropagation();
  currentImg = (currentImg + 1) % imgSrcs.length;
  lightboxImg.src = imgSrcs[currentImg];
});
document.addEventListener('keydown', (e) => {
  if (!lightbox.classList.contains('active')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') document.getElementById('lightboxPrev').click();
  if (e.key === 'ArrowRight') document.getElementById('lightboxNext').click();
});

// ===== COTIZADOR =====
let currentStep = 1;
const totalSteps = 3;

// Price configuration (CLP)
const PRICES = {
  base: {
    'casa-completa': 14,        // UF/m2 approx
    'ampliacion': 12,
    'remodelacion': 8,
    'demolicion': 3,
    'obra-gruesa': 10,
    'terminaciones': 6
  },
  regionMultiplier: {
    'metropolitana': 1.0,
    'valparaiso': 1.05,
    'biobio': 0.95,
    'araucania': 0.92,
    'los-rios': 0.93,
    'los-lagos': 0.94,
    'maule': 0.93,
    'ohiggins': 0.95,
    'otra': 1.0
  },
  materialMultiplier: {
    'madera': 0.85,
    'albanileria': 1.0,
    'metalcon': 0.90,
    'mixto': 0.95
  }
};

const UF_VALUE = 38500; // Approximate CLP value of UF

function nextStep() {
  if (currentStep >= totalSteps) return;
  if (!validateStep(currentStep)) return;
  currentStep++;
  if (currentStep === totalSteps) calculateQuote();
  updateSteps();
}

function prevStep() {
  if (currentStep <= 1) return;
  currentStep--;
  updateSteps();
}

function validateStep(step) {
  if (step === 1) {
    const tipo = document.getElementById('tipoProyecto').value;
    const material = document.getElementById('materialPrincipal').value;
    if (!tipo || !material) {
      showValidation('Por favor selecciona el tipo de proyecto y material.');
      return false;
    }
  }
  if (step === 2) {
    const superficie = parseFloat(document.getElementById('superficie').value);
    const region = document.getElementById('region').value;
    if (!superficie || superficie <= 0 || !region) {
      showValidation('Por favor ingresa la superficie y selecciona la región.');
      return false;
    }
    if (superficie > 1000) {
      showValidation('Para proyectos mayores a 1000 m², contáctanos directamente.');
      return false;
    }
  }
  return true;
}

function showValidation(msg) {
  // Remove existing
  const existing = document.querySelector('.validation-msg');
  if (existing) existing.remove();
  const div = document.createElement('div');
  div.className = 'validation-msg';
  div.style.cssText = 'background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.3);color:#fca5a5;padding:0.75rem 1rem;border-radius:12px;margin-bottom:1rem;font-size:0.9rem;animation:fadeInUp 0.3s ease';
  div.textContent = msg;
  const activeStep = document.querySelector('.cotizador-step.active');
  activeStep.insertBefore(div, activeStep.firstChild);
  setTimeout(() => div.remove(), 4000);
}

function updateSteps() {
  // Update step indicators
  document.querySelectorAll('.step-indicator').forEach((ind, i) => {
    ind.classList.toggle('active', i < currentStep);
  });
  document.querySelectorAll('.step-line').forEach((line, i) => {
    line.classList.toggle('active', i < currentStep - 1);
  });
  // Show current step
  document.querySelectorAll('.cotizador-step').forEach((step, i) => {
    step.classList.toggle('active', i === currentStep - 1);
  });
}

function calculateQuote() {
  const tipo = document.getElementById('tipoProyecto').value;
  const material = document.getElementById('materialPrincipal').value;
  const superficie = parseFloat(document.getElementById('superficie').value);
  const pisos = parseInt(document.getElementById('pisos').value) || 1;
  const region = document.getElementById('region').value;
  const comuna = document.getElementById('comuna').value || 'No especificada';

  const baseUF = PRICES.base[tipo] || 12;
  const regionMult = PRICES.regionMultiplier[region] || 1.0;
  const materialMult = PRICES.materialMultiplier[material] || 1.0;
  const pisoMult = pisos > 1 ? 1 + (pisos - 1) * 0.15 : 1.0;

  const totalUF = baseUF * superficie * regionMult * materialMult * pisoMult;
  const totalCLP = totalUF * UF_VALUE;

  const tipoLabels = {
    'casa-completa': 'Casa Completa',
    'ampliacion': 'Ampliación',
    'remodelacion': 'Remodelación',
    'demolicion': 'Demolición',
    'obra-gruesa': 'Obra Gruesa',
    'terminaciones': 'Terminaciones'
  };
  const materialLabels = {
    'madera': 'Madera',
    'albanileria': 'Albañilería',
    'metalcon': 'Metalcón / Estructura Metálica',
    'mixto': 'Mixto'
  };
  const regionLabels = {
    'metropolitana': 'Metropolitana',
    'valparaiso': 'Valparaíso',
    'biobio': 'Biobío',
    'araucania': 'La Araucanía',
    'los-rios': 'Los Ríos',
    'los-lagos': 'Los Lagos',
    'maule': 'Maule',
    'ohiggins': "O'Higgins",
    'otra': 'Otra Región'
  };

  // Format price
  const formatCLP = (n) => '$' + Math.round(n).toLocaleString('es-CL');
  const minCLP = totalCLP * 0.85;
  const maxCLP = totalCLP * 1.15;

  document.getElementById('resultTipo').textContent = tipoLabels[tipo] || tipo;
  document.getElementById('resultMaterial').textContent = materialLabels[material] || material;
  document.getElementById('resultSuperficie').textContent = superficie + ' m²';
  document.getElementById('resultPisos').textContent = pisos + (pisos > 1 ? ' pisos' : ' piso');
  document.getElementById('resultRegion').textContent = (regionLabels[region] || region) + (comuna ? ' - ' + comuna : '');
  document.getElementById('resultPrecioUF').textContent = Math.round(totalUF).toLocaleString('es-CL') + ' UF';
  document.getElementById('resultPrice').textContent = formatCLP(totalCLP);
  document.getElementById('resultRango').textContent = formatCLP(minCLP) + ' - ' + formatCLP(maxCLP);
}

function resetCotizador() {
  currentStep = 1;
  updateSteps();
  document.getElementById('tipoProyecto').value = '';
  document.getElementById('materialPrincipal').value = '';
  document.getElementById('superficie').value = '';
  document.getElementById('pisos').value = '1';
  document.getElementById('region').value = '';
  document.getElementById('comuna').value = '';
}

// ===== SMOOTH SCROLL FOR NAV =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});
