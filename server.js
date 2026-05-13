require('dotenv').config();
const express = require('express');
const path = require('path');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;

// ===== MIDDLEWARE =====
// Servir archivos estáticos desde /public
app.use(express.static(path.join(__dirname, 'public')));

// Parsear JSON del body (para el formulario de contacto)
app.use(express.json());

// ===== CONFIGURACIÓN NODEMAILER =====
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Verificar conexión al iniciar
transporter.verify((error) => {
  if (error) {
    console.log('⚠️  Nodemailer: No se pudo verificar la conexión de email.');
    console.log('   Asegúrate de configurar EMAIL_USER y EMAIL_PASS en el archivo .env');
    console.log('   Error:', error.message);
  } else {
    console.log('✅ Nodemailer: Conexión de email verificada correctamente.');
  }
});

// ===== API: Cotizador =====
app.post('/api/cotizar', (req, res) => {
  const { tipo, material, superficie, pisos, region, comuna } = req.body;

  const PRICES = {
    'casa-completa': 14,
    'ampliacion': 12,
    'remodelacion': 8,
    'demolicion': 3,
    'movimientos-tierra': 2.5,
    'obra-gruesa': 10,
    'terminaciones': 6
  };

  const REGION_MULT = {
    'metropolitana': 1.0,
    'valparaiso': 1.05,
    'biobio': 0.95,
    'araucania': 0.92,
    'los-rios': 0.93,
    'los-lagos': 0.94,
    'maule': 0.93,
    'ohiggins': 0.95,
    'otra': 1.0
  };

  const MATERIAL_MULT = {
    'madera': 0.85,
    'albanileria': 1.0,
    'metalcon': 0.90,
    'mixto': 0.95
  };

  const UF_VALUE = 38500;

  const baseUF = PRICES[tipo] || 12;
  const regionMult = REGION_MULT[region] || 1.0;
  const materialMult = MATERIAL_MULT[material] || 1.0;
  const pisoMult = pisos > 1 ? 1 + (pisos - 1) * 0.15 : 1.0;

  const totalUF = baseUF * superficie * regionMult * materialMult * pisoMult;
  const totalCLP = totalUF * UF_VALUE;

  res.json({
    success: true,
    cotizacion: {
      tipo,
      material,
      superficie,
      pisos,
      region,
      comuna,
      totalUF: Math.round(totalUF),
      totalCLP: Math.round(totalCLP),
      rangoCLP: {
        min: Math.round(totalCLP * 0.85),
        max: Math.round(totalCLP * 1.15)
      }
    }
  });
});

// ===== API: Formulario de contacto con Nodemailer =====
app.post('/api/contacto', async (req, res) => {
  const { nombre, email, telefono, mensaje } = req.body;

  if (!nombre || !email || !mensaje) {
    return res.status(400).json({
      success: false,
      error: 'Nombre, email y mensaje son obligatorios.'
    });
  }

  console.log('📩 Nuevo mensaje de contacto:');
  console.log(`   Nombre: ${nombre}`);
  console.log(`   Email: ${email}`);
  console.log(`   Teléfono: ${telefono || 'No proporcionado'}`);
  console.log(`   Mensaje: ${mensaje}`);

  // Enviar correo electrónico
  const mailOptions = {
    from: `"Casas Donoso Web" <${process.env.EMAIL_USER}>`,
    to: process.env.EMAIL_USER,
    replyTo: email,
    subject: `🏠 Nuevo contacto web: ${nombre}`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a1628; color: #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #0f2847, #1a3a6b); padding: 30px; text-align: center;">
          <h1 style="margin: 0; color: #c9a84c; font-size: 24px;">🏠 Casas Donoso</h1>
          <p style="margin: 8px 0 0; color: #94a3b8; font-size: 14px;">Nuevo mensaje desde el sitio web</p>
        </div>
        <div style="padding: 30px;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #1e3a5f; color: #94a3b8; width: 120px;">Nombre</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #1e3a5f; color: #e2e8f0; font-weight: 600;">${nombre}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #1e3a5f; color: #94a3b8;">Email</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #1e3a5f;"><a href="mailto:${email}" style="color: #c9a84c; text-decoration: none;">${email}</a></td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #1e3a5f; color: #94a3b8;">Teléfono</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #1e3a5f; color: #e2e8f0;">${telefono || 'No proporcionado'}</td>
            </tr>
          </table>
          <div style="margin-top: 20px;">
            <p style="color: #94a3b8; margin-bottom: 8px; font-size: 14px;">Mensaje:</p>
            <div style="background: #0f2847; padding: 16px; border-radius: 8px; border-left: 3px solid #c9a84c; color: #e2e8f0; line-height: 1.6;">
              ${mensaje.replace(/\n/g, '<br>')}
            </div>
          </div>
        </div>
        <div style="background: #060e1a; padding: 16px; text-align: center;">
          <p style="margin: 0; color: #64748b; font-size: 12px;">Este correo fue enviado automáticamente desde casasdonoso.cl</p>
        </div>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('✅ Correo enviado exitosamente.');
    res.json({
      success: true,
      message: '¡Mensaje recibido! Nos pondremos en contacto contigo pronto.'
    });
  } catch (error) {
    console.error('❌ Error al enviar correo:', error.message);
    // Aún respondemos éxito al usuario si el log se registró
    // pero informamos del error internamente
    res.json({
      success: true,
      message: '¡Mensaje recibido! Nos pondremos en contacto contigo pronto.'
    });
  }
});

// ===== RUTA PRINCIPAL =====
// Cualquier ruta que no sea API sirve el index.html
app.get('{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ===== INICIAR SERVIDOR =====
app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════════╗
  ║      🏠  CASAS DONOSO - Servidor        ║
  ║                                          ║
  ║   Corriendo en: http://localhost:${PORT}    ║
  ║                                          ║
  ╚══════════════════════════════════════════╝
  `);
});
