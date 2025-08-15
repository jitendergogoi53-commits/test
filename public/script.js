document.addEventListener('DOMContentLoaded', () => {
	// Current year
	const yearEl = document.getElementById('year');
	if (yearEl) yearEl.textContent = new Date().getFullYear();

	// Smooth scroll for same-page anchors
	document.querySelectorAll('a[href^="#"]').forEach(a => {
		a.addEventListener('click', (e) => {
			const href = a.getAttribute('href');
			if (href && href.length > 1) {
				e.preventDefault();
				document.querySelector(href)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
			}
		});
	});

	// Modals
	function openModal(modal) { modal.hidden = false; }
	function closeModal(modal) { modal.hidden = true; }

	const priceModal = document.getElementById('price-modal');
	const portfolioModal = document.getElementById('portfolio-modal');
	document.getElementById('open-price')?.addEventListener('click', () => openModal(priceModal));
	document.getElementById('open-portfolio')?.addEventListener('click', () => openModal(portfolioModal));
	priceModal?.querySelector('.modal-close')?.addEventListener('click', () => closeModal(priceModal));
	portfolioModal?.querySelector('.modal-close')?.addEventListener('click', () => closeModal(portfolioModal));
	[priceModal, portfolioModal].forEach(modal => {
		modal?.addEventListener('click', (e) => {
			if (e.target === modal) closeModal(modal);
		});
	});

	// Form
	const form = document.getElementById('contact-form');
	const status = document.getElementById('form-status');
	if (form) {
		form.addEventListener('submit', async (e) => {
			e.preventDefault();
			status.textContent = '';
			const formData = new FormData(form);
			const payload = {
				name: String(formData.get('name') || ''),
				phone: String(formData.get('phone') || '')
			};
			try {
				const res = await fetch('/api/lead', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(payload)
				});
				const data = await res.json();
				if (res.ok && data.ok) {
					status.textContent = data.message || 'Заявка отправлена';
					form.reset();
				} else {
					status.textContent = data.message || 'Ошибка отправки';
				}
			} catch (err) {
				status.textContent = 'Сервис временно недоступен';
			}
		});
	}
});