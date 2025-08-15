const path = require('path');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Security headers
app.use(helmet({
	contentSecurityPolicy: false // Simplicity for inline styles/scripts; consider CSP in production
}));

// Logging
app.use(morgan('combined'));

// Gzip
app.use(compression());

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files with caching
const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir, {
	maxAge: '7d',
	setHeaders: (res, filePath) => {
		if (filePath.endsWith('index.html')) {
			res.setHeader('Cache-Control', 'no-cache');
		}
	}
}));

// Rate limit for lead endpoint
const leadLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	max: 20,
	standardHeaders: true,
	legacyHeaders: false
});

function sanitize(input) {
	if (typeof input !== 'string') return '';
	return input.replace(/[<>\\/]/g, '').trim();
}

app.post('/api/lead', leadLimiter, async (req, res) => {
	try {
		const rawName = req.body?.name ?? '';
		const rawPhone = req.body?.phone ?? '';

		const name = sanitize(rawName).slice(0, 100);
		const phone = sanitize(rawPhone).slice(0, 50);

		if (!name || name.length < 2) {
			return res.status(400).json({ ok: false, message: 'Укажите корректное имя.' });
		}

		const phoneRegex = /^[+\d][\d\s\-()]{6,}$/;
		if (!phoneRegex.test(phone)) {
			return res.status(400).json({ ok: false, message: 'Укажите корректный телефон.' });
		}

		const smtpHost = process.env.SMTP_HOST;
		const smtpPort = parseInt(process.env.SMTP_PORT || '0', 10);
		const smtpUser = process.env.SMTP_USER;
		const smtpPass = process.env.SMTP_PASS;
		const mailTo = process.env.MAIL_TO;
		const mailFrom = process.env.MAIL_FROM || `Мастерская <${smtpUser || 'no-reply@example.com'}>`;

		if (!smtpHost || !smtpPort || !smtpUser || !smtpPass || !mailTo) {
			console.error('Email transport is not configured. Missing env.');
			return res.status(500).json({ ok: false, message: 'Сервис временно недоступен.' });
		}

		const transporter = nodemailer.createTransport({
			host: smtpHost,
			port: smtpPort,
			secure: smtpPort === 465,
			auth: { user: smtpUser, pass: smtpPass }
		});

		const subject = `Новая заявка с сайта: ${name}`;
		const text = `Получена новая заявка с лендинга.\n\nИмя: ${name}\nТелефон: ${phone}\nДата: ${new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' })}`;

		await transporter.sendMail({
			from: mailFrom,
			to: mailTo,
			subject,
			text
		});

		return res.json({ ok: true, message: 'Заявка отправлена. Мы свяжемся с вами.' });
	} catch (error) {
		console.error('Lead error:', error);
		return res.status(500).json({ ok: false, message: 'Не удалось отправить заявку.' });
	}
});

// Fallback to index.html for root
app.get('*', (req, res) => {
	res.sendFile(path.join(publicDir, 'index.html'));
});

app.listen(PORT, () => {
	console.log(`Server running on http://localhost:${PORT}`);
});