// The tests need a copy of universal-pro. Point THEME at a checkout of presela-theme.
import { readFileSync } from 'node:fs'; import { stripHeader } from '../supabase/functions/api/page.js';
export const base = JSON.parse(stripHeader(readFileSync((process.env.THEME || '../presela-theme') + '/templates/product.universal-pro.json', 'utf8')));
