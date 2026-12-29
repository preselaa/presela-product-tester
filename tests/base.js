// The tests need a copy of universal-pro. Point THEME at a checkout of presela-theme.
import { readFileSync } from 'node:fs'; import { stripHeader } from '../supabase/functions/api/page.js';
export const load = (name) => JSON.parse(stripHeader(readFileSync((process.env.THEME || '../presela-theme') + `/templates/product.${name}.json`, 'utf8')));
export const base = load('universal-pro');
