import { supabaseAdmin } from './_lib/supabase.js';
import { requireAuth } from './_lib/auth.js';

function parseIcal(text) {
  const events = [];
  const blocks = text.split('BEGIN:VEVENT').slice(1);
  for (const block of blocks) {
    const dtStart = block.match(/DTSTART[^:]*:(\d{8})/);
    const dtEnd = block.match(/DTEND[^:]*:(\d{8})/);
    if (dtStart && dtEnd) {
      const fmt = (s) => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
      events.push({ check_in: fmt(dtStart[1]), check_out: fmt(dtEnd[1]) });
    }
  }
  return events;
}

export default async function handler(req, res) {
  // Permite: sesión de admin válida, o el cron de Vercel (que envía
  // Authorization: Bearer $CRON_SECRET automáticamente si defines esa env var)
  const isCron = process.env.CRON_SECRET &&
    req.headers.authorization === `Bearer ${process.env.CRON_SECRET}`;
  if (!isCron && !requireAuth(req)) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  const supabase = supabaseAdmin();

  let icalUrl = process.env.AIRBNB_ICAL_URL || null;
  const { data: setting } = await supabase
    .from('yawhome_settings')
    .select('value')
    .eq('key', 'ical_url')
    .single();
  if (setting?.value) icalUrl = setting.value;

  if (!icalUrl) {
    return res.status(400).json({ error: 'No hay un link de iCal configurado todavía' });
  }

  let text;
  try {
    const r = await fetch(icalUrl);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    text = await r.text();
  } catch (e) {
    return res.status(502).json({ error: 'No se pudo descargar el calendario de Airbnb: ' + e.message });
  }

  const events = parseIcal(text);

  // Reemplaza todos los bloqueos previos importados de Airbnb por los actuales
  const { error: delError } = await supabase.from('yawhome_bookings').delete().eq('source', 'airbnb');
  if (delError) return res.status(500).json({ error: delError.message });

  if (events.length) {
    const rows = events.map(e => ({
      ...e,
      guest_name: 'Reserva de Airbnb',
      source: 'airbnb',
      status: 'confirmada'
    }));
    const { error } = await supabase.from('yawhome_bookings').insert(rows);
    if (error) return res.status(500).json({ error: error.message });
  }

  res.status(200).json({ ok: true, imported: events.length });
}
