// f:\github\test1\marketplace-app\utils\sentry.ts

const getSentry = () => {
    if (!process.env.JEST_WORKER_ID) {
        return require('@sentry/react-native');
    }
    return null;
};

export const initSentry = () => {
    const Sentry = getSentry();
    if (Sentry) {
        Sentry.init({
            dsn: 'https://placeholder@sentry.io/placeholder',
            debug: __DEV__,
            enableAutoSessionTracking: true,
            environment: __DEV__ ? 'development' : 'production',
        });
    }
};

export const captureException = (error: any, context?: any) => {
    const Sentry = getSentry();
    if (Sentry) {
        if (context) {
            Sentry.setContext('additional_info', context);
        }
        Sentry.captureException(error);
    }
};

export const captureMessage = (message: string) => {
    const Sentry = getSentry();
    if (Sentry) {
        Sentry.captureMessage(message);
    }
};

