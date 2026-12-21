// Lässt Node die TypeScript-Dateien aus src/ ohne Dateiendung laden.
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, next) {
    const relative = specifier.startsWith('.') && !/\.\w+$/.test(specifier);
    return next(relative ? `${specifier}.ts` : specifier, context);
  },
});
