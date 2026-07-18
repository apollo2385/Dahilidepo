'use strict';

/* ==========================================================================
   Utilities
   ========================================================================== */

const Utils = {
  toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast ${type === 'error' ? 'error' : ''}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  },

  copyText(text) {
    if (!text) {
      Utils.toast('Nothing to copy yet', 'error');
      return;
    }
    navigator.clipboard.writeText(text)
      .then(() => Utils.toast('Copied to clipboard'))
      .catch(() => Utils.toast('Could not copy', 'error'));
  },

  formatNumber(n, decimals = 2) {
    if (!isFinite(n)) return '—';
    return n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: decimals });
  },

  isValidNumber(v) {
    return v !== '' && v !== null && !isNaN(parseFloat(v)) && isFinite(v);
  },

  debounce(fn, delay = 150) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), delay);
    };
  }
};

/* ==========================================================================
   Theme handling
   ========================================================================== */

const ThemeManager = {
  key: 'toolkit-theme',

  init() {
    const saved = localStorage.getItem(this.key);
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (systemDark ? 'dark' : 'light');
    this.apply(theme);

    document.getElementById('theme-toggle').addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      this.apply(current === 'dark' ? 'light' : 'dark');
    });
  },

  apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(this.key, theme);
    const label = document.getElementById('theme-label');
    if (label) label.textContent = theme === 'dark' ? 'Dark' : 'Light';
  }
};

/* ==========================================================================
   Sidebar / navigation / search
   ========================================================================== */

const NavManager = {
  init() {
    const toggle = document.getElementById('sidebar-toggle');
    const sidebar = document.getElementById('sidebar');
    const pill = document.getElementById('nav-pill');

    const movePillTo = (item) => {
      if (!item || !pill) return;
      pill.style.transform = `translateY(${item.offsetTop}px)`;
      pill.style.height = `${item.offsetHeight}px`;
    };

    const setActive = (id) => {
      document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.tool === id);
      });
      const activeItem = document.querySelector(`.nav-item[data-tool="${id}"]`);
      movePillTo(activeItem);
    };

    toggle.addEventListener('click', () => {
      const isOpen = sidebar.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });

    document.querySelectorAll('.nav-item, .hero-chip').forEach(link => {
      link.addEventListener('click', () => {
        sidebar.classList.remove('open');
        setActive(link.dataset.tool);
      });
    });

    const sections = document.querySelectorAll('.tool-section');
    const spyObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: '-40% 0px -50% 0px' });
    sections.forEach(s => spyObserver.observe(s));

    const search = document.getElementById('global-search');
    search.addEventListener('input', Utils.debounce(() => {
      const q = search.value.trim().toLowerCase();
      document.querySelectorAll('.nav-item').forEach(item => {
        const matches = item.textContent.toLowerCase().includes(q);
        item.classList.toggle('hidden-by-search', q.length > 0 && !matches);
      });
    }, 120));

    window.addEventListener('resize', Utils.debounce(() => {
      movePillTo(document.querySelector('.nav-item.active'));
    }, 100));

    requestAnimationFrame(() => movePillTo(document.querySelector('.nav-item.active')));

    // Scroll-reveal for cards
    document.querySelectorAll('.card').forEach(card => card.classList.add('reveal'));
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    document.querySelectorAll('.card.reveal').forEach(card => revealObserver.observe(card));
  }
};

/* ==========================================================================
   BMI Calculator
   ========================================================================== */

const BMICalculator = {
  init() {
    this.unit = 'metric';
    const segBtns = document.querySelectorAll('#bmi [data-unit]');
    segBtns.forEach(btn => btn.addEventListener('click', () => {
      segBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      this.unit = btn.dataset.unit;
      document.getElementById('bmi-metric-fields').classList.toggle('hidden', this.unit !== 'metric');
      document.getElementById('bmi-imperial-fields').classList.toggle('hidden', this.unit !== 'imperial');
      this.calculate();
    }));

    ['bmi-height-cm', 'bmi-weight-kg', 'bmi-height-ft', 'bmi-height-in', 'bmi-weight-lb'].forEach(id => {
      document.getElementById(id).addEventListener('input', () => this.calculate());
    });

    document.querySelector('[data-reset="bmi"]').addEventListener('click', () => this.reset());
    document.querySelector('[data-copy="bmi"]').addEventListener('click', () => this.copy());

    this.lastResult = null;
  },

  reset() {
    ['bmi-height-cm', 'bmi-weight-kg', 'bmi-height-ft', 'bmi-height-in', 'bmi-weight-lb'].forEach(id => {
      document.getElementById(id).value = '';
    });
    document.getElementById('bmi-error').textContent = '';
    document.getElementById('bmi-value').textContent = '—';
    document.getElementById('bmi-category').textContent = 'Enter your details';
    document.getElementById('bmi-range').textContent = 'Healthy weight range will appear here.';
    document.getElementById('bmi-marker').style.left = '0%';
    this.lastResult = null;
  },

  category(bmi) {
    if (bmi < 16) return { label: 'Severe Thinness', color: '#5B8DEF' };
    if (bmi < 18.5) return { label: 'Underweight', color: '#5B8DEF' };
    if (bmi < 25) return { label: 'Normal Weight', color: '#2DD4BF' };
    if (bmi < 30) return { label: 'Overweight', color: '#F5A524' };
    if (bmi < 35) return { label: 'Obesity Class I', color: '#F5766B' };
    if (bmi < 40) return { label: 'Obesity Class II', color: '#F5766B' };
    return { label: 'Obesity Class III', color: '#C4453B' };
  },

  calculate() {
    const errorEl = document.getElementById('bmi-error');
    errorEl.textContent = '';
    let heightM, weightKg;

    try {
      if (this.unit === 'metric') {
        const cm = document.getElementById('bmi-height-cm').value;
        const kg = document.getElementById('bmi-weight-kg').value;
        if (!Utils.isValidNumber(cm) || !Utils.isValidNumber(kg)) { this.clearResult(); return; }
        heightM = parseFloat(cm) / 100;
        weightKg = parseFloat(kg);
      } else {
        const ft = document.getElementById('bmi-height-ft').value || 0;
        const inch = document.getElementById('bmi-height-in').value || 0;
        const lb = document.getElementById('bmi-weight-lb').value;
        if ((!Utils.isValidNumber(ft) && !Utils.isValidNumber(inch)) || !Utils.isValidNumber(lb)) { this.clearResult(); return; }
        const totalInches = (parseFloat(ft) || 0) * 12 + (parseFloat(inch) || 0);
        heightM = totalInches * 0.0254;
        weightKg = parseFloat(lb) * 0.453592;
      }

      if (heightM <= 0 || weightKg <= 0) {
        errorEl.textContent = 'Height and weight must be greater than zero.';
        this.clearResult();
        return;
      }

      const bmi = weightKg / (heightM * heightM);
      const cat = this.category(bmi);

      document.getElementById('bmi-value').textContent = bmi.toFixed(1);
      document.getElementById('bmi-category').textContent = cat.label;
      document.getElementById('bmi-category').style.color = cat.color;

      const minWeight = 18.5 * heightM * heightM;
      const maxWeight = 25 * heightM * heightM;
      if (this.unit === 'metric') {
        document.getElementById('bmi-range').textContent =
          `Healthy weight range: ${minWeight.toFixed(1)}–${maxWeight.toFixed(1)} kg`;
      } else {
        document.getElementById('bmi-range').textContent =
          `Healthy weight range: ${(minWeight / 0.453592).toFixed(1)}–${(maxWeight / 0.453592).toFixed(1)} lb`;
      }

      const clamped = Math.max(14, Math.min(42, bmi));
      const pct = ((clamped - 14) / (42 - 14)) * 100;
      document.getElementById('bmi-marker').style.left = `${pct}%`;

      this.lastResult = `BMI: ${bmi.toFixed(1)} (${cat.label})`;
    } catch (e) {
      errorEl.textContent = 'Something went wrong. Please check your inputs.';
      this.clearResult();
    }
  },

  clearResult() {
    document.getElementById('bmi-value').textContent = '—';
    document.getElementById('bmi-category').textContent = 'Enter your details';
    document.getElementById('bmi-range').textContent = 'Healthy weight range will appear here.';
    document.getElementById('bmi-marker').style.left = '0%';
    this.lastResult = null;
  },

  copy() { Utils.copyText(this.lastResult); }
};

/* ==========================================================================
   Salary Raise Calculator
   ========================================================================== */

const SalaryCalculator = {
  init() {
    this.raiseType = 'percent';

    document.getElementById('salary-currency').addEventListener('change', (e) => {
      document.getElementById('salary-custom-currency-field').classList.toggle('hidden', e.target.value !== 'custom');
      this.calculate();
    });

    const raiseBtns = document.querySelectorAll('#salary [data-raise-type]');
    raiseBtns.forEach(btn => btn.addEventListener('click', () => {
      raiseBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      this.raiseType = btn.dataset.raiseType;
      document.getElementById('salary-raise-percent-field').classList.toggle('hidden', this.raiseType !== 'percent');
      document.getElementById('salary-raise-amount-field').classList.toggle('hidden', this.raiseType !== 'amount');
      this.calculate();
    }));

    ['salary-current', 'salary-raise-percent', 'salary-raise-amount', 'salary-custom-symbol', 'salary-period'].forEach(id => {
      document.getElementById(id).addEventListener('input', () => this.calculate());
    });
    document.getElementById('salary-period').addEventListener('change', () => this.calculate());

    document.querySelector('[data-reset="salary"]').addEventListener('click', () => this.reset());
    document.querySelector('[data-copy="salary"]').addEventListener('click', () => this.copy());

    this.lastResult = null;
  },

  reset() {
    ['salary-current', 'salary-raise-percent', 'salary-raise-amount', 'salary-custom-symbol'].forEach(id => {
      document.getElementById(id).value = '';
    });
    document.getElementById('salary-error').textContent = '';
    this.clearResult();
  },

  clearResult() {
    ['salary-before', 'salary-after'].forEach(id => document.getElementById(id).textContent = '—');
    ['salary-increase-amount', 'salary-increase-percent', 'salary-monthly-diff', 'salary-annual-diff'].forEach(id => {
      document.getElementById(id).textContent = '—';
    });
    this.lastResult = null;
  },

  currencySymbol() {
    const sel = document.getElementById('salary-currency').value;
    if (sel === 'custom') {
      return document.getElementById('salary-custom-symbol').value || '';
    }
    return sel;
  },

  calculate() {
    const errorEl = document.getElementById('salary-error');
    errorEl.textContent = '';

    const currentVal = document.getElementById('salary-current').value;
    if (!Utils.isValidNumber(currentVal) || parseFloat(currentVal) <= 0) {
      this.clearResult();
      return;
    }
    const current = parseFloat(currentVal);
    const period = document.getElementById('salary-period').value;
    const symbol = this.currencySymbol();

    let newSalary, increaseAmount;
    if (this.raiseType === 'percent') {
      const pct = document.getElementById('salary-raise-percent').value;
      if (!Utils.isValidNumber(pct)) { return; }
      increaseAmount = current * (parseFloat(pct) / 100);
      newSalary = current + increaseAmount;
    } else {
      const amt = document.getElementById('salary-raise-amount').value;
      if (!Utils.isValidNumber(amt)) { return; }
      increaseAmount = parseFloat(amt);
      newSalary = current + increaseAmount;
    }

    if (newSalary < 0) {
      errorEl.textContent = 'Resulting salary cannot be negative.';
      return;
    }

    const increasePercent = (increaseAmount / current) * 100;
    const monthlyBefore = period === 'yearly' ? current / 12 : current;
    const monthlyAfter = period === 'yearly' ? newSalary / 12 : newSalary;
    const yearlyBefore = period === 'yearly' ? current : current * 12;
    const yearlyAfter = period === 'yearly' ? newSalary : newSalary * 12;

    const fmt = (n) => `${symbol}${Utils.formatNumber(n)}`;

    document.getElementById('salary-before').textContent = fmt(current);
    document.getElementById('salary-after').textContent = fmt(newSalary);
    document.getElementById('salary-increase-amount').textContent = fmt(increaseAmount);
    document.getElementById('salary-increase-percent').textContent = `${increasePercent.toFixed(2)}%`;
    document.getElementById('salary-monthly-diff').textContent = fmt(monthlyAfter - monthlyBefore);
    document.getElementById('salary-annual-diff').textContent = fmt(yearlyAfter - yearlyBefore);

    this.lastResult = `Salary: ${fmt(current)} → ${fmt(newSalary)} (+${increasePercent.toFixed(2)}%)`;
  },

  copy() { Utils.copyText(this.lastResult); }
};

/* ==========================================================================
   Unit Converter
   ========================================================================== */

const UnitConverter = {
  data: {
    length: {
      base: 'meter',
      units: { millimeter: 0.001, centimeter: 0.01, meter: 1, kilometer: 1000, inch: 0.0254, foot: 0.3048, yard: 0.9144, mile: 1609.344 }
    },
    weight: {
      base: 'gram',
      units: { milligram: 0.001, gram: 1, kilogram: 1000, ounce: 28.3495, pound: 453.592, stone: 6350.29, 'metric ton': 1000000 }
    },
    temperature: { special: true },
    area: {
      base: 'square meter',
      units: { 'square meter': 1, 'square kilometer': 1e6, 'square foot': 0.092903, 'square yard': 0.836127, acre: 4046.86, hectare: 10000 }
    },
    volume: {
      base: 'liter',
      units: { milliliter: 0.001, liter: 1, gallon: 3.78541, pint: 0.473176, 'cubic meter': 1000 }
    },
    speed: {
      base: 'm/s',
      units: { 'km/h': 0.277778, mph: 0.44704, 'm/s': 1, knot: 0.514444 }
    },
    pressure: {
      base: 'pascal',
      units: { pascal: 1, bar: 100000, psi: 6894.76, atmosphere: 101325 }
    },
    energy: {
      base: 'joule',
      units: { joule: 1, calorie: 4.184, kilocalorie: 4184, 'watt-hour': 3600, 'kilowatt-hour': 3600000 }
    },
    data: {
      base: 'byte',
      units: { bit: 0.125, byte: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 }
    }
  },

  init() {
    this.categorySelect = document.getElementById('convert-category');
    this.fromUnit = document.getElementById('convert-from-unit');
    this.toUnit = document.getElementById('convert-to-unit');
    this.fromValue = document.getElementById('convert-from-value');
    this.toValue = document.getElementById('convert-to-value');

    this.categorySelect.addEventListener('change', () => this.populateUnits());
    this.fromUnit.addEventListener('change', () => this.calculate());
    this.toUnit.addEventListener('change', () => this.calculate());
    this.fromValue.addEventListener('input', () => this.calculate());

    document.getElementById('convert-swap').addEventListener('click', () => {
      const f = this.fromUnit.value;
      this.fromUnit.value = this.toUnit.value;
      this.toUnit.value = f;
      this.calculate();
    });

    document.querySelector('[data-copy="convert"]').addEventListener('click', () => {
      Utils.copyText(this.lastResult);
    });

    this.populateUnits();
  },

  populateUnits() {
    const cat = this.categorySelect.value;
    const config = this.data[cat];
    const unitNames = config.special
      ? ['celsius', 'fahrenheit', 'kelvin']
      : Object.keys(config.units);

    [this.fromUnit, this.toUnit].forEach(sel => {
      sel.innerHTML = unitNames.map(u => `<option value="${u}">${u}</option>`).join('');
    });
    this.toUnit.selectedIndex = Math.min(1, unitNames.length - 1);
    this.calculate();
  },

  toCelsius(value, unit) {
    if (unit === 'celsius') return value;
    if (unit === 'fahrenheit') return (value - 32) * 5 / 9;
    if (unit === 'kelvin') return value - 273.15;
  },

  fromCelsius(value, unit) {
    if (unit === 'celsius') return value;
    if (unit === 'fahrenheit') return value * 9 / 5 + 32;
    if (unit === 'kelvin') return value + 273.15;
  },

  calculate() {
    const val = this.fromValue.value;
    if (!Utils.isValidNumber(val)) {
      this.toValue.value = '';
      this.lastResult = null;
      return;
    }
    const num = parseFloat(val);
    const cat = this.categorySelect.value;
    const config = this.data[cat];
    let result;

    if (config.special) {
      const celsius = this.toCelsius(num, this.fromUnit.value);
      result = this.fromCelsius(celsius, this.toUnit.value);
    } else {
      const baseValue = num * config.units[this.fromUnit.value];
      result = baseValue / config.units[this.toUnit.value];
    }

    const formatted = Utils.formatNumber(result, 6).replace(/\.?0+$/, (m) => m.includes('.') ? '' : m);
    this.toValue.value = formatted;
    this.lastResult = `${num} ${this.fromUnit.value} = ${formatted} ${this.toUnit.value}`;
  }
};

/* ==========================================================================
   BMR / TDEE Calculator
   ========================================================================== */

const BMRCalculator = {
  init() {
    this.gender = 'male';
    const genderBtns = document.querySelectorAll('#bmr [data-gender]');
    genderBtns.forEach(btn => btn.addEventListener('click', () => {
      genderBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      this.gender = btn.dataset.gender;
      this.calculate();
    }));

    ['bmr-formula', 'bmr-age', 'bmr-height', 'bmr-weight', 'bmr-activity'].forEach(id => {
      document.getElementById(id).addEventListener('input', () => this.calculate());
      document.getElementById(id).addEventListener('change', () => this.calculate());
    });

    document.querySelector('[data-reset="bmr"]').addEventListener('click', () => this.reset());
    document.querySelector('[data-copy="bmr"]').addEventListener('click', () => this.copy());

    this.lastResult = null;
  },

  reset() {
    ['bmr-age', 'bmr-height', 'bmr-weight'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('bmr-error').textContent = '';
    this.clearResult();
  },

  clearResult() {
    document.getElementById('bmr-value').textContent = '—';
    ['bmr-tdee', 'bmr-mild-loss', 'bmr-loss', 'bmr-gain', 'bmr-muscle-gain'].forEach(id => {
      document.getElementById(id).textContent = '—';
    });
    this.lastResult = null;
  },

  calculate() {
    const errorEl = document.getElementById('bmr-error');
    errorEl.textContent = '';

    const age = document.getElementById('bmr-age').value;
    const height = document.getElementById('bmr-height').value;
    const weight = document.getElementById('bmr-weight').value;

    if (![age, height, weight].every(Utils.isValidNumber)) {
      this.clearResult();
      return;
    }

    const a = parseFloat(age), h = parseFloat(height), w = parseFloat(weight);
    if (a <= 0 || h <= 0 || w <= 0) {
      errorEl.textContent = 'Age, height, and weight must be greater than zero.';
      return;
    }

    const formula = document.getElementById('bmr-formula').value;
    const activity = parseFloat(document.getElementById('bmr-activity').value);
    let bmr;

    if (formula === 'mifflin') {
      bmr = this.gender === 'male'
        ? 10 * w + 6.25 * h - 5 * a + 5
        : 10 * w + 6.25 * h - 5 * a - 161;
    } else {
      bmr = this.gender === 'male'
        ? 88.362 + 13.397 * w + 4.799 * h - 5.677 * a
        : 447.593 + 9.247 * w + 3.098 * h - 4.330 * a;
    }

    const tdee = bmr * activity;

    document.getElementById('bmr-value').textContent = Utils.formatNumber(bmr, 0);
    document.getElementById('bmr-tdee').textContent = `${Utils.formatNumber(tdee, 0)} kcal`;
    document.getElementById('bmr-mild-loss').textContent = `${Utils.formatNumber(tdee - 250, 0)} kcal`;
    document.getElementById('bmr-loss').textContent = `${Utils.formatNumber(tdee - 500, 0)} kcal`;
    document.getElementById('bmr-gain').textContent = `${Utils.formatNumber(tdee + 250, 0)} kcal`;
    document.getElementById('bmr-muscle-gain').textContent = `${Utils.formatNumber(tdee + 500, 0)} kcal`;

    this.lastResult = `BMR: ${Utils.formatNumber(bmr, 0)} kcal, TDEE: ${Utils.formatNumber(tdee, 0)} kcal`;
  },

  copy() { Utils.copyText(this.lastResult); }
};

/* ==========================================================================
   Scientific Calculator — safe recursive-descent expression parser
   ========================================================================== */

class ExpressionParser {
  constructor(expr, angleMode) {
    this.expr = expr.replace(/\s+/g, '');
    this.pos = 0;
    this.angleMode = angleMode; // 'deg' | 'rad'
  }

  peek() { return this.expr[this.pos]; }
  next() { return this.expr[this.pos++]; }

  parse() {
    if (!this.expr) throw new Error('Empty expression');
    const result = this.parseExpression();
    if (this.pos < this.expr.length) throw new Error('Unexpected character: ' + this.peek());
    return result;
  }

  parseExpression() {
    let value = this.parseTerm();
    while (this.peek() === '+' || this.peek() === '-') {
      const op = this.next();
      const rhs = this.parseTerm();
      value = op === '+' ? value + rhs : value - rhs;
    }
    return value;
  }

  parseTerm() {
    let value = this.parseUnary();
    while (this.peek() === '*' || this.peek() === '/' || this.peek() === '%') {
      const op = this.next();
      const rhs = this.parseUnary();
      if (op === '*') value *= rhs;
      else if (op === '/') {
        if (rhs === 0) throw new Error('Division by zero');
        value /= rhs;
      } else value %= rhs;
    }
    return value;
  }

  parseUnary() {
    if (this.peek() === '-') { this.next(); return -this.parseUnary(); }
    if (this.peek() === '+') { this.next(); return this.parseUnary(); }
    return this.parsePower();
  }

  parsePower() {
    let value = this.parseFactorial();
    if (this.peek() === '^') {
      this.next();
      const exponent = this.parseUnary();
      value = Math.pow(value, exponent);
    }
    return value;
  }

  parseFactorial() {
    let value = this.parseFactor();
    while (this.peek() === '!') {
      this.next();
      value = this.factorial(value);
    }
    return value;
  }

  factorial(n) {
    if (n < 0 || Math.floor(n) !== n) throw new Error('Factorial requires a non-negative integer');
    if (n > 170) throw new Error('Factorial too large');
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }

  parseFactor() {
    if (this.peek() === '(') {
      this.next();
      const value = this.parseExpression();
      if (this.peek() !== ')') throw new Error('Missing closing parenthesis');
      this.next();
      return value;
    }

    const funcNames = ['asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'sin', 'cos', 'tan',
      'log2', 'log', 'ln', 'sqrt', 'cbrt', 'abs', 'exp'];
    for (const fn of funcNames) {
      if (this.expr.startsWith(fn, this.pos)) {
        this.pos += fn.length;
        if (this.peek() !== '(') throw new Error(`Expected '(' after ${fn}`);
        this.next();
        const arg = this.parseExpression();
        if (this.peek() !== ')') throw new Error('Missing closing parenthesis');
        this.next();
        return this.applyFunction(fn, arg);
      }
    }

    if (this.expr.startsWith('pi', this.pos)) { this.pos += 2; return Math.PI; }
    if (this.peek() === 'e' && !/[a-zA-Z]/.test(this.expr[this.pos + 1] || '')) { this.pos += 1; return Math.E; }

    return this.parseNumber();
  }

  toRad(x) { return this.angleMode === 'deg' ? x * Math.PI / 180 : x; }
  fromRad(x) { return this.angleMode === 'deg' ? x * 180 / Math.PI : x; }

  applyFunction(fn, arg) {
    switch (fn) {
      case 'sin': return Math.sin(this.toRad(arg));
      case 'cos': return Math.cos(this.toRad(arg));
      case 'tan': return Math.tan(this.toRad(arg));
      case 'asin': return this.fromRad(Math.asin(arg));
      case 'acos': return this.fromRad(Math.acos(arg));
      case 'atan': return this.fromRad(Math.atan(arg));
      case 'sinh': return Math.sinh(arg);
      case 'cosh': return Math.cosh(arg);
      case 'tanh': return Math.tanh(arg);
      case 'log': return Math.log10(arg);
      case 'log2': return Math.log2(arg);
      case 'ln': return Math.log(arg);
      case 'sqrt':
        if (arg < 0) throw new Error('Cannot take square root of a negative number');
        return Math.sqrt(arg);
      case 'cbrt': return Math.cbrt(arg);
      case 'abs': return Math.abs(arg);
      case 'exp': return Math.exp(arg);
      default: throw new Error('Unknown function: ' + fn);
    }
  }

  parseNumber() {
    const start = this.pos;
    while (/[0-9.]/.test(this.peek() || '')) this.pos++;
    if (this.pos === start) throw new Error('Expected a number at position ' + this.pos);
    const numStr = this.expr.slice(start, this.pos);
    const value = parseFloat(numStr);
    if (isNaN(value)) throw new Error('Invalid number: ' + numStr);
    return value;
  }
}

const ScientificCalculator = {
  init() {
    this.expression = '';
    this.memory = 0;
    this.angleMode = 'deg';
    this.history = [];

    document.getElementById('calc-deg').addEventListener('click', () => this.setAngleMode('deg'));
    document.getElementById('calc-rad').addEventListener('click', () => this.setAngleMode('rad'));
    document.getElementById('calc-history-toggle').addEventListener('click', () => {
      document.getElementById('calc-history-panel').classList.toggle('hidden');
    });
    document.querySelector('[data-copy="scientific"]').addEventListener('click', () => {
      Utils.copyText(document.getElementById('calc-result').textContent);
    });

    document.getElementById('calc-keys').addEventListener('click', (e) => {
      const btn = e.target.closest('.key');
      if (!btn) return;
      this.handleKey(btn.dataset.key);
    });

    document.addEventListener('keydown', (e) => {
      const active = document.activeElement;
      const typingElsewhere = active && ['INPUT', 'SELECT', 'TEXTAREA'].includes(active.tagName);
      if (typingElsewhere) return;
      const rect = document.getElementById('scientific').getBoundingClientRect();
      const inView = rect.top < window.innerHeight && rect.bottom > 0;
      if (!inView) return;
      this.handleKeyboard(e);
    });

    this.updateDisplay();
  },

  setAngleMode(mode) {
    this.angleMode = mode;
    document.getElementById('calc-deg').classList.toggle('active', mode === 'deg');
    document.getElementById('calc-rad').classList.toggle('active', mode === 'rad');
  },

  handleKeyboard(e) {
    const map = { Enter: '=', Backspace: 'back', Escape: 'clear' };
    if (map[e.key]) { this.handleKey(map[e.key]); e.preventDefault(); return; }
    if (/[0-9.+\-*/()%^!]/.test(e.key)) { this.handleKey(e.key); e.preventDefault(); }
  },

  handleKey(key) {
    switch (key) {
      case 'clear':
        this.expression = '';
        break;
      case 'back':
        this.expression = this.expression.slice(0, -1);
        break;
      case '=':
        this.evaluate();
        return;
      case 'mc':
        this.memory = 0;
        Utils.toast('Memory cleared');
        break;
      case 'mr':
        this.expression += this.formatMemoryInsert(this.memory);
        break;
      case 'm+':
        this.memory += this.currentValueForMemory();
        Utils.toast('Added to memory');
        break;
      case 'm-':
        this.memory -= this.currentValueForMemory();
        Utils.toast('Subtracted from memory');
        break;
      case 'pi':
        this.expression += 'pi';
        break;
      default:
        this.expression += this.symbolFor(key);
    }
    this.updateDisplay();
  },

  symbolFor(key) {
    const funcKeys = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'log', 'ln', 'sqrt', 'cbrt', 'abs', 'exp'];
    if (funcKeys.includes(key)) return `${key}(`;
    if (key === 'fact') return '!';
    return key;
  },

  formatMemoryInsert(n) {
    return n < 0 ? `(${n})` : `${n}`;
  },

  currentValueForMemory() {
    const displayed = document.getElementById('calc-result').textContent;
    const n = parseFloat(displayed);
    return isNaN(n) ? 0 : n;
  },

  updateDisplay() {
    document.getElementById('calc-expression').textContent = this.expression || '\u00A0';
  },

  evaluate() {
    const resultEl = document.getElementById('calc-result');
    if (!this.expression) return;
    try {
      const parser = new ExpressionParser(this.expression, this.angleMode);
      const value = parser.parse();
      if (!isFinite(value)) throw new Error('Result is not a finite number');
      const rounded = Math.round(value * 1e10) / 1e10;
      resultEl.textContent = Utils.formatNumber(rounded, 8);
      this.addHistory(this.expression, rounded);
      this.expression = String(rounded);
      this.updateDisplay();
    } catch (err) {
      resultEl.textContent = 'Error';
      Utils.toast(err.message || 'Invalid expression', 'error');
    }
  },

  addHistory(expr, result) {
    this.history.unshift({ expr, result });
    if (this.history.length > 20) this.history.pop();
    const panel = document.getElementById('calc-history-panel');
    panel.innerHTML = this.history.map(h =>
      `<div class="calc-history-item" data-expr="${h.expr}"><span>${h.expr}</span><span>${Utils.formatNumber(h.result, 6)}</span></div>`
    ).join('');
    panel.querySelectorAll('.calc-history-item').forEach(item => {
      item.addEventListener('click', () => {
        this.expression = item.dataset.expr;
        this.updateDisplay();
      });
    });
  }
};

/* ==========================================================================
   Bootstrap
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  ThemeManager.init();
  NavManager.init();
  BMICalculator.init();
  SalaryCalculator.init();
  UnitConverter.init();
  BMRCalculator.init();
  ScientificCalculator.init();
});
