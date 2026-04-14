export function getAuthRedirectUrl() {
    const defaultProductionAppUrl = 'https://ai-chatbot-rabbulmia22s-projects.vercel.app'
    const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '')

    if (typeof window === 'undefined') {
        return configuredAppUrl ? `${configuredAppUrl}/auth/callback` : ''
    }

    const runtimeOrigin = window.location.origin
    const runtimeHost = window.location.hostname

    if (!configuredAppUrl) {
        // If env is missing and app is opened from localhost, force production callback.
        if (/^(localhost|127\.0\.0\.1)$/i.test(runtimeHost)) {
            return `${defaultProductionAppUrl}/auth/callback`
        }
        return `${runtimeOrigin}/auth/callback`
    }

    const configuredIsLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configuredAppUrl)
    const runtimeIsLocal = /^(localhost|127\.0\.0\.1)$/i.test(runtimeHost)

    // If production runtime sees a localhost configured URL, prefer runtime origin.
    if (configuredIsLocal && !runtimeIsLocal) {
        return `${runtimeOrigin}/auth/callback`
    }

    return `${configuredAppUrl}/auth/callback`
}