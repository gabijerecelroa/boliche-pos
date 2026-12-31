import { MercadoPagoConfig, Preference } from 'mercadopago';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });
  const client = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN });
  const preference = new Preference(client);
  try {
    const { titulo, precio, cantidad, tipoPase, origin, datosCompra } = req.body;
    const cleanOrigin = origin && origin.includes('?') ? origin : `${origin}/?tienda=true`;
    // Compactamos datosCompra (sin box_desc) para mantener external_reference bien debajo de 256 chars
    const refCompacta = datosCompra ? {
      nombre: String(datosCompra.nombre || '').trim().slice(0, 45),
      tel: datosCompra.tel || '',
      tipo: datosCompra.tipo || 'general',
      cantidad: Number(datosCompra.cantidad || 1),
      precio_total: Number(datosCompra.precio_total || 0),
      ...(datosCompra.box_id ? { box_id: datosCompra.box_id, box_nombre: String(datosCompra.box_nombre || '').slice(0, 30) } : {})
    } : null;
    const extRef = refCompacta ? Buffer.from(JSON.stringify(refCompacta)).toString('base64') : '';

    const response = await preference.create({
      body: {
        items: [{ 
          id: tipoPase === 'box' ? 'box_vip' : 'entrada_web', 
          title: titulo, 
          quantity: Number(cantidad), 
          unit_price: Number(precio), 
          currency_id: 'ARS' 
        }],
        external_reference: extRef,
        back_urls: { 
          success: cleanOrigin, 
          failure: cleanOrigin, 
          pending: cleanOrigin 
        },
        auto_return: "approved"
      }
    });
    res.status(200).json({ url_pago: response.init_point });
  } catch (error) { 
    console.error("Error Checkout MP:", error);
    res.status(500).json({ error: 'Fallo al conectar con MP' }); 
  }
}
