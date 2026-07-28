import { supabaseAdmin } from './_lib/supabase.js';
import { requireAuth } from './_lib/auth.js';

const BUCKET = 'yaw-home-photos';

export default async function handler(req, res) {
  const supabase = supabaseAdmin();

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('yawhome_photos')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ photos: data });
  }

  if (req.method === 'POST') {
    if (!requireAuth(req)) return res.status(401).json({ error: 'No autorizado' });
    const { filename, base64, caption } = req.body || {};
    if (!filename || !base64) return res.status(400).json({ error: 'Falta el archivo' });

    const buffer = Buffer.from(base64.split(',').pop(), 'base64');
    const path = `${Date.now()}-${filename.replace(/[^a-zA-Z0-9._-]/g, '')}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, buffer, { contentType: 'image/jpeg', upsert: false });
    if (uploadError) return res.status(500).json({ error: uploadError.message });

    const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path);

    const { data, error } = await supabase
      .from('yawhome_photos')
      .insert({ url: pub.publicUrl, storage_path: path, caption: caption || '' })
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ photo: data });
  }

  if (req.method === 'DELETE') {
    if (!requireAuth(req)) return res.status(401).json({ error: 'No autorizado' });
    const { id } = req.query;
    if (!id) return res.status(400).json({ error: 'Falta id' });
    const { data: photo } = await supabase.from('yawhome_photos').select('*').eq('id', id).single();
    if (photo) {
      await supabase.storage.from(BUCKET).remove([photo.storage_path]);
      await supabase.from('yawhome_photos').delete().eq('id', id);
    }
    return res.status(200).json({ ok: true });
  }

  res.status(405).end();
}
