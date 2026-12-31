/** Public media lives once in the repo, matching the site's existing photo deployment layout. */
export const annualPublicBase = import.meta.env.DEV ? import.meta.env.BASE_URL : '/secret-space/public/';
export const annualAsset = (name: string) => `${annualPublicBase}sts2/${name}.webp`;
