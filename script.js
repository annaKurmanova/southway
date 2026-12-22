/* =========================================================
   Северный Путь — интерактив (без бэкенда)
   ========================================================= */
(function () {
    'use strict';

    /* ---------- Год в футере ---------- */
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    /* ---------- Мобильное меню ---------- */
    const nav = document.querySelector('.nav');
    const navToggle = document.querySelector('.nav__toggle');
    if (nav && navToggle) {
        navToggle.addEventListener('click', () => {
            const isOpen = nav.classList.toggle('is-open');
            navToggle.setAttribute('aria-expanded', String(isOpen));
        });
        nav.querySelectorAll('.nav__list a').forEach(link => {
            link.addEventListener('click', () => {
                nav.classList.remove('is-open');
                navToggle.setAttribute('aria-expanded', 'false');
            });
        });
    }

    /* ---------- Валидация формы заявки + маска телефона ---------- */
    const requestForm = document.getElementById('request-form');
    const routeInput = document.getElementById('route');
    const commentInput = document.getElementById('comment');

    const phoneInput = document.getElementById('phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', () => {
            let digits = phoneInput.value.replace(/\D/g, '');
            if (digits.startsWith('8')) digits = '7' + digits.slice(1);
            if (!digits.startsWith('7')) digits = '7' + digits;
            digits = digits.slice(0, 11);

            let out = '+7';
            if (digits.length > 1) out += ' (' + digits.slice(1, 4);
            if (digits.length >= 4) out += ') ' + digits.slice(4, 7);
            if (digits.length >= 7) out += '-' + digits.slice(7, 9);
            if (digits.length >= 9) out += '-' + digits.slice(9, 11);

            phoneInput.value = out;
        });

        phoneInput.addEventListener('keydown', (e) => {
            const allowed = ['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
            if (allowed.includes(e.key)) return;
            if ((e.ctrlKey || e.metaKey) && ['a', 'c', 'v', 'x'].includes(e.key.toLowerCase())) return;
            if (!/^\d$/.test(e.key)) e.preventDefault();
        });

        phoneInput.addEventListener('focus', () => {
            if (!phoneInput.value) phoneInput.value = '+7 (';
        });

        phoneInput.addEventListener('blur', () => {
            if (phoneInput.value === '+7 (' || phoneInput.value === '+7') phoneInput.value = '';
        });
    }

    if (requestForm) {
        requestForm.addEventListener('submit', (e) => {
            e.preventDefault();
            let valid = true;

            const name = document.getElementById('name');
            const phone = document.getElementById('phone');
            const cargoType = document.getElementById('cargo-type');

            [name, phone, routeInput, cargoType].forEach(clearError);

            if (!name.value.trim()) {
                setError(name, 'Укажите ваше имя');
                valid = false;
            } else if (name.value.trim().length < 2) {
                setError(name, 'Слишком короткое имя');
                valid = false;
            } else if (!/^[А-Яа-яЁёA-Za-z\s-]+$/.test(name.value.trim())) {
                setError(name, 'Только буквы, пробел и дефис');
                valid = false;
            }

            const phoneDigits = phone.value.replace(/\D/g, '');
            if (!phoneDigits) {
                setError(phone, 'Укажите телефон');
                valid = false;
            } else if (phoneDigits.length !== 11 || !phoneDigits.startsWith('7')) {
                setError(phone, 'Введите номер полностью');
                valid = false;
            }

            if (!routeInput.value.trim()) {
                setError(routeInput, 'Укажите маршрут');
                valid = false;
            }
            if (!cargoType.value) {
                setError(cargoType, 'Выберите параметры груза');
                valid = false;
            }

            if (!valid) {
                const firstError = requestForm.querySelector('.form__error:not(:empty)');
                if (firstError) {
                    const inputId = firstError.getAttribute('data-error-for');
                    const input = document.getElementById(inputId);
                    if (input) input.focus();
                }
                return;
            }

            // === Имитация отправки (без бэкенда) ===
            const submitBtn = requestForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Отправляем...';

            setTimeout(() => {
                submitBtn.innerHTML = '✓ Заявка отправлена';
                submitBtn.style.background = '#2e7d32';
                requestForm.reset();
                showToast('Заявка отправлена! Менеджер свяжется с вами в течение 15 минут.');
                setTimeout(() => {
                    submitBtn.innerHTML = originalText;
                    submitBtn.style.background = '';
                    submitBtn.disabled = false;
                }, 2500);
            }, 900);
        });
    }

    function setError(input, message) {
        const errEl = document.querySelector(`[data-error-for="${input.id}"]`);
        if (errEl) errEl.textContent = message;
        input.style.borderColor = '#e53935';
    }
    function clearError(input) {
        const errEl = document.querySelector(`[data-error-for="${input.id}"]`);
        if (errEl) errEl.textContent = '';
        input.style.borderColor = '';
    }

    /* =========================================================
       КАЛЬКУЛЯТОР СТОИМОСТИ ПЕРЕВОЗКИ
       ========================================================= */
    const calcForm = document.getElementById('calc-form');
    const priceEl = document.getElementById('calc-price');
    const rangeEl = document.getElementById('calc-range');
    const breakdownEl = document.getElementById('calc-breakdown');
    const resultEl = document.getElementById('calc-result');

    const RATES = {
        basePerKm: 38,
        perTon: 1350,
        minPrice: 4200,
        typeMultipliers: {
            standard: 1.0,
            refrigerated: 1.3,
            oversize: 1.6,
            container: 1.25
        },
        urgentMultiplier: 1.2
    };

    let lastCalc = null;

    if (calcForm) {
        calcForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const from = document.getElementById('calc-from').value.trim();
            const to = document.getElementById('calc-to').value.trim();
            const distance = parseFloat(document.getElementById('calc-distance').value);
            const weight = parseFloat(document.getElementById('calc-weight').value);
            const type = document.getElementById('calc-type').value;
            const urgent = document.getElementById('calc-urgent').checked;

            if (!from || !to) {
                alert('Укажите города отправления и назначения');
                return;
            }
            if (!distance || distance <= 0) {
                alert('Укажите корректное расстояние');
                return;
            }
            if (!weight || weight <= 0) {
                alert('Укажите корректный вес груза');
                return;
            }

            const baseCost = distance * RATES.basePerKm;
            const weightCost = weight * RATES.perTon;
            const subtotal = baseCost + weightCost;
            const typeMult = RATES.typeMultipliers[type] || 1;
            const afterType = subtotal * typeMult;
            const urgentMult = urgent ? RATES.urgentMultiplier : 1;
            const total = Math.max(Math.round(afterType * urgentMult), RATES.minPrice);

            const low = Math.round(total * 0.93);
            const high = Math.round(total * 1.07);

            const typeLabels = {
                standard: 'Стандартная (тент)',
                refrigerated: 'Рефрижератор',
                oversize: 'Негабарит',
                container: 'Контейнер'
            };

            priceEl.textContent = formatMoney(total) + ' ₽';
            priceEl.classList.add('pop');
            setTimeout(() => priceEl.classList.remove('pop'), 260);

            if (rangeEl) {
                rangeEl.textContent = `Диапазон: ${formatMoney(low)} — ${formatMoney(high)} ₽`;
            }

            breakdownEl.innerHTML = `
                <li><span>Маршрут</span><span>${escapeHtml(from)} → ${escapeHtml(to)}</span></li>
                <li><span>Расстояние</span><span>${distance} км</span></li>
                <li><span>Вес груза</span><span>${weight} т</span></li>
                <li><span>Базовая ставка (${RATES.basePerKm} ₽/км)</span><span>${formatMoney(baseCost)} ₽</span></li>
                <li><span>Надбавка за вес (${RATES.perTon} ₽/т)</span><span>${formatMoney(weightCost)} ₽</span></li>
                <li><span>Тип: ${typeLabels[type]}</span><span>×${typeMult}</span></li>
                ${urgent ? '<li><span>Срочная доставка</span><span>×' + RATES.urgentMultiplier + '</span></li>' : ''}
            `;

            lastCalc = { from, to, distance, weight, type: typeLabels[type], urgent, total, low, high };

            if (window.innerWidth < 1024) {
                resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    }

    /* ---------- Передача данных из калькулятора в форму заявки ---------- */
    const btnSubmitRequest = document.getElementById('calc-submit-request');
    if (btnSubmitRequest) {
        btnSubmitRequest.addEventListener('click', () => {
            // 1. Сначала проверяем, был ли произведен расчет
            if (!lastCalc) {
                showToast('Сначала выполните расчёт в калькуляторе', 'error');
                return;
            }

            // 2. Формируем строку маршрута
            if (routeInput) {
                routeInput.value = `${lastCalc.from} → ${lastCalc.to}`;
                routeInput.classList.add('field-highlight');
                setTimeout(() => routeInput.classList.remove('field-highlight'), 1500);
                clearError(routeInput);
            }

            // 3. Формируем комментарий с деталями расчета
            if (commentInput) {
                const priceStr = formatMoney(lastCalc.total);
                const rangeStr = `${formatMoney(lastCalc.low)} — ${formatMoney(lastCalc.high)}`;
                commentInput.value = `Расчёт из калькулятора:\n` +
                    `- Вес: ${lastCalc.weight} т\n` +
                    `- Тип: ${lastCalc.type}\n` +
                    `- Срочно: ${lastCalc.urgent ? 'Да' : 'Нет'}\n` +
                    `- Примерная стоимость: ${priceStr} ₽ (${rangeStr} ₽)`;

                // Опционально: тоже подсветим комментарий
                commentInput.classList.add('field-highlight');
                setTimeout(() => commentInput.classList.remove('field-highlight'), 1500);
            }

            // 4. Плавный скролл к форме
            const targetForm = document.getElementById('request-form');
            if (targetForm) {
                targetForm.scrollIntoView({ behavior: 'smooth', block: 'center' });

                // 5. Фокус на первое пустое поле (Имя) через задержку (пока идет скролл)
                setTimeout(() => {
                    const nameField = document.getElementById('name');
                    if (nameField && !nameField.value) nameField.focus();
                }, 600);
            }

            // 6. Показываем уведомление об успехе
            showToast('Данные расчёта перенесены в форму заявки!');
        });
    }
    /* ---------- Скачать расчёт (PDF через печать) ---------- */
    const pdfBtn = document.getElementById('calc-pdf');
    if (pdfBtn) {
        pdfBtn.addEventListener('click', () => {
            if (!lastCalc) {
                alert('Сначала выполните расчёт');
                return;
            }
            const w = window.open('', '_blank');
            if (!w) return;
            const c = lastCalc;
            w.document.write(`
                <!DOCTYPE html><html lang="ru"><head><meta charset="utf-8">
                <title>Расчёт перевозки — Северный Путь</title>
                <style>
                    body{font-family:Arial,sans-serif;padding:40px;max-width:700px;margin:0 auto;color:#1A1A1A}
                    h1{font-size:22px;margin-bottom:4px}
                    .sub{color:#666;font-size:13px;margin-bottom:24px}
                    table{width:100%;border-collapse:collapse;margin-top:16px}
                    td{padding:8px 4px;border-bottom:1px solid #eee;font-size:14px}
                    td:last-child{text-align:right;font-weight:600}
                    .total{font-size:24px;color:#1E88E5;font-weight:900;margin-top:20px}
                    .range{color:#666;font-size:13px}
                    .note{margin-top:24px;font-size:11px;color:#999}
                </style></head><body>
                <h1>Северный Путь</h1>
                <div class="sub">Предварительный расчёт перевозки от ${new Date().toLocaleDateString('ru-RU')}</div>
                <table>
                    <tr><td>Маршрут</td><td>${escapeHtml(c.from)} → ${escapeHtml(c.to)}</td></tr>
                    <tr><td>Расстояние</td><td>${c.distance} км</td></tr>
                    <tr><td>Вес груза</td><td>${c.weight} т</td></tr>
                    <tr><td>Тип перевозки</td><td>${c.type}</td></tr>
                    <tr><td>Срочная доставка</td><td>${c.urgent ? 'Да' : 'Нет'}</td></tr>
                </table>
                <div class="total">${formatMoney(c.total)} ₽</div>
                <div class="range">Диапазон: ${formatMoney(c.low)} — ${formatMoney(c.high)} ₽</div>
                <div class="note">Расчёт предварительный. Итоговая стоимость зависит от маршрута, сезона и дополнительных условий.<br>
                Телефон: +7 (812) 555-14-88 · info@severny-put.ru</div>
                <script>window.onload=function(){window.print()}<\/script>
                </body></html>
            `);
            w.document.close();
        });
    }

    function formatMoney(n) {
        return n.toLocaleString('ru-RU');
    }
    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, (c) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[c]);
    }

    /* ---------- Счётчики (420) ---------- */
    const counters = document.querySelectorAll('[data-counter]');
    if (counters.length && 'IntersectionObserver' in window) {
        const counterIO = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                const el = entry.target;
                const target = parseInt(el.getAttribute('data-counter'), 10);
                const suffix = el.getAttribute('data-suffix') || '';
                const duration = 1200;
                const start = performance.now();
                function tick(now) {
                    const t = Math.min(1, (now - start) / duration);
                    const eased = 1 - Math.pow(1 - t, 3);
                    el.textContent = Math.round(target * eased) + suffix;
                    if (t < 1) requestAnimationFrame(tick);
                }
                requestAnimationFrame(tick);
                counterIO.unobserve(el);
            });
        }, { threshold: 0.4 });
        counters.forEach(c => counterIO.observe(c));
    }

    /* ---------- Плавное появление секций ---------- */
    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const sections = document.querySelectorAll('section');
        const io = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08 });

        sections.forEach(sec => {
            sec.style.opacity = '0';
            sec.style.transform = 'translateY(24px)';
            sec.style.transition = 'opacity .7s ease, transform .7s ease';
            io.observe(sec);
        });
    }

    /* ---------- Плавный скролл к якорям ---------- */
    document.querySelectorAll('a[href^="#"]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const href = btn.getAttribute('href');
            if (href === '#' || href.length < 2) return;
            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });

    /* ---------- Кнопка "Наверх" ---------- */
    const scrollTopBtn = document.getElementById('scroll-top');
    if (scrollTopBtn) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 400) {
                scrollTopBtn.classList.add('show');
            } else {
                scrollTopBtn.classList.remove('show');
            }
        });

        scrollTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
    /* ---------- Показать все услуги ---------- */
    const btnShowServices = document.getElementById('btn-show-services');
    const hiddenServices = document.querySelectorAll('.service-card--hidden');

    if (btnShowServices && hiddenServices.length) {
        btnShowServices.addEventListener('click', () => {
            // Показываем скрытые карточки с анимацией
            hiddenServices.forEach((card, index) => {
                // Небольшая задержка для эффекта "каскада"
                setTimeout(() => {
                    card.classList.add('service-card--show');
                }, index * 100); // 100мс между появлением каждой карточки
            });

            // Меняем текст кнопки и делаем ее неактивной (или скрываем)
            btnShowServices.innerHTML = 'Все услуги показаны';
            btnShowServices.style.pointerEvents = 'none';
            btnShowServices.style.opacity = '0.5';
            btnShowServices.style.cursor = 'default';

            // Опционально: можно сделать плавный скролл к началу сетки, 
            // если на мобильных устройствах пользователь не видит изменений
            if (window.innerWidth < 768) {
                document.getElementById('services-grid').scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    }

    /* ---------- Toast-уведомления ---------- */
    function showToast(message, type = 'success') {
        let toast = document.getElementById('sp-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'sp-toast';
            toast.style.cssText = `
                position: fixed; left: 50%; bottom: 100px; transform: translateX(-50%) translateY(20px);
                background: #1A1A1A; color: #fff; padding: 14px 20px; border-radius: 12px;
                font-size: 14px; font-weight: 500; z-index: 9999; opacity: 0;
                box-shadow: 0 10px 40px rgba(0,0,0,.25); transition: all .3s ease;
                max-width: 90vw; text-align: center; pointer-events: none;
            `;
            document.body.appendChild(toast);
        }
        toast.style.background = type === 'error' ? '#e53935' : (type === 'success' ? '#2e7d32' : '#1A1A1A');
        toast.textContent = message;
        requestAnimationFrame(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateX(-50%) translateY(0)';
        });
        clearTimeout(toast._timer);
        toast._timer = setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(-50%) translateY(20px)';
        }, 4000);
    }

})();