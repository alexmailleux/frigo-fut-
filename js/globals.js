import * as Vue from 'vue';
import * as supabaseJs from '@supabase/supabase-js';

window.Vue = Vue;
window.supabase = supabaseJs;
window.APP_CONFIG = {
  supabaseUrl:     import.meta.env.VITE_SUPABASE_URL     || 'REPLACE_ME',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || 'REPLACE_ME',
};