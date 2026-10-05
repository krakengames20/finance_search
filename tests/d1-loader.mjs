// Only integration tests load this in-memory Cloudflare binding.
import {registerHooks} from 'node:module';
registerHooks({resolve(specifier,context,next){if(specifier==='cloudflare:workers')return {url:'mock:cloudflare',shortCircuit:true};return next(specifier,context)},load(url,context,next){if(url==='mock:cloudflare')return {format:'module',source:'export const env=globalThis.__testEnv;',shortCircuit:true};return next(url,context)}});
