import { supabaseAdmin } from './_lib/supabase.js';
import { requireAuth } from './_lib/auth.js';

export default async function handler(req, res) {
  if (!requireAuth(req)) return res.status(401).json({ error: 'No autorizado' });
  const supabase = supabaseAdmin();

  if (req.method === 'GET') {
    const { data, error } = await supabase.from('yawhome_settings').select('*');
    if (error) return res.status(500).json({ error: error.message });
    const obj = {};
    (data || []).forEach(r => { obj[r.key] = r.value; });
    return res.status(200).json(obj);
  }

  if (req.method === 'POST') {
    const { key, value } = req.body || {};
    if (!key) return res.status(400).json({ error: 'Falta key' });
    const { error } = await supabase.from('yawhome_settings').upsert({ key, value });
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true });
  }

  res.status(405).end();
}
