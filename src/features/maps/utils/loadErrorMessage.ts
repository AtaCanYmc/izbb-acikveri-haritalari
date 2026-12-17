const NETWORK_ERROR_PATTERN = /failed to fetch|networkerror|network request failed|load failed|err_|timed out|aborted/i;
const TURKISH_TEXT_PATTERN = /[çğıöşüÇĞİÖŞÜ]/;
const LOADER_LABEL_PREFIX = /^\s*\[[^\]]*\]\s*/;
const TECHNICAL_SUFFIX = /\s*\(\d+\s*ms\)\s*$/i;

export const DEFAULT_LOAD_ERROR_MESSAGE =
    'Açık veri servisine şu anda ulaşılamıyor. Bağlantınızı kontrol edip tekrar deneyin.';

/**
 * Turns a low-level loader error (often a browser fetch message in English)
 * into a short Turkish sentence for users. Messages the app itself wrote in
 * Turkish are kept (minus the internal "[loader]" label and "(8000ms)" suffix);
 * unknown English or stack-like strings fall back to the generic text.
 */
export const describeLoadError = (message: string | null | undefined): string => {
    if (!message || NETWORK_ERROR_PATTERN.test(message)) {
        return DEFAULT_LOAD_ERROR_MESSAGE;
    }
    if (/\b(5\d\d)\b/.test(message)) {
        return 'Açık veri servisi şu anda yanıt vermiyor (sunucu hatası). Biraz sonra tekrar deneyin.';
    }
    if (/\b(4\d\d)\b/.test(message)) {
        return 'Veri seti şu anda servis tarafından sunulmuyor. Kaynak bağlantısından durumu kontrol edebilirsiniz.';
    }
    if (TURKISH_TEXT_PATTERN.test(message)) {
        const cleaned = message.replace(LOADER_LABEL_PREFIX, '').replace(TECHNICAL_SUFFIX, '').trim();
        return cleaned.length > 0 ? cleaned : DEFAULT_LOAD_ERROR_MESSAGE;
    }
    return DEFAULT_LOAD_ERROR_MESSAGE;
};
