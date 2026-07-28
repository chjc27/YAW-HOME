import { supabaseAdmin } from './_lib/supabase.js';
import { requireAuth } from './_lib/auth.js';

export default async function handler(req, res) {
  const supabase = supabaseAdmin();

  // GET: disponibilidad pública, o lista completa para el admin
  if (req.method === 'GET') {
    if (req.query.admin === '1') {
      if (!requireAuth(req)) return res.status(401).json({ error: 'No autorizado' });
      const { data, error } = await supabase
        .from('yawhome_bookings')
        .select('*')
        .order('check_in', { ascending: true });
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ bookings: data });
    }
    const { data, error } = await supabase
      .from('yawhome_availability')
      .select('check_in, check_out');
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ blocked: data });
  }

  // POST: un huésped pide reservar directamente (queda "pendiente")
  if (req.method === 'POST') {
    const { check_in, check_out, guest_name, contact, note } = req.body || {};
    if (!check_in || !check_out || !guest_name || !contact) {
      return res.status(400).json({ error: 'Faltan datos obligatorios' });
    }
    if (check_out <= check_in) {
      return res.status(400).json({ error: 'La salida debe ser después de la entrada' });
    }
    const { data: overlap, error: overlapErr } = await supabase
      .from('yawhome_availability')
      .select('check_in, check_out')
      .lt('check_in', check_out)
      .gt('check_out', check_in);
    if (overlapErr) return res.status(500).json({ error: overlapErr.message });
    if (overlap && overlap.length > 0) {
      return res.status(409).json({ error: 'Esas fechas ya no están disponibles' });
    }
    const { data, error } = await supabase
      .from('yawhome_bookings')
      .insert({ check_in, check_out, guest_name, contact, note, source: 'direct', status: 'pendiente' })
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ booking: data });
  }

  // PUT: el admin crea un bloqueo manual (p. ej. una reserva de Airbnb copiada a mano)
  if (req.method === 'PUT') {
    if (!requireAuth(req)) return res.status(401).json({ error: 'No autorizado' });
    const { check_in, check_out, guest_name, source, status, note } = req.body || {};
    if (!check_in || !check_out) return res.status(400).json({ error: 'Faltan fechas' });
    const { data, error } = await supabase
      .from('yawhome_bookings')
      .insert({
        check_in, check_out,
        guest_name: guest_name || 'Bloqueo manual',
        source: source || 'manual',
        status: status || 'confirmada',
        note
      })
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ booking: data });
  }

  // PATCH: el admin confirma / cancela una solicitud
  if (req.method === 'PATCH') {
    if (!requireAuth(req)) return res.status(401).json({ error: 'No autorizado' });
    const { id, status } = req.body || {};
    if (!id || !status) return res.status(400).json({ error: 'Faltan datos' });
    const { error } = await supabase.from('yawhome_bookings').update({ status }).eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true });
  }

  // DELETE: el admin elimina un registro
  if (req.method === 'DELETE') {
    if (!requireAuth(req)) return res.status(401).json({ error: 'No autorizado' });
    const { id } = req.query;
    if (!id) return res.status(400).json({ error: 'Falta id' });
    const { error } = await supabase.from('yawhome_bookings').delete().eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true });
  }

  res.status(405).end();
}
