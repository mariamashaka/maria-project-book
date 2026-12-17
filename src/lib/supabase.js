import { createClient } from '@supabase/supabase-js';

// Публичный ключ: доступ к данным ограничен правилами базы (каждый видит только своё).
export const supabase = createClient(
  'https://oemyyvlzbagllmqkdhat.supabase.co',
  'sb_publishable__shpWgxygHxXwpUVq94zvA_n0J7rmui',
);
