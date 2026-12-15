// O pacote yoastseo (análise do plugin Yoast SEO) não publica tipos. Só o que src/lib/yoast.ts usa.
declare module 'yoastseo' {
  export class Paper {
    constructor(text: string, attributes?: { keyword?: string; title?: string; description?: string; slug?: string; locale?: string; titleWidth?: number })
  }
  export const SeoAssessor: unknown
  export const ContentAssessor: unknown
}

declare module 'yoastseo/build/languageProcessing/languages/pt/Researcher.js' {
  const Researcher: unknown
  export default Researcher
}
