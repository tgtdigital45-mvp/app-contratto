import * as Sentry from '@sentry/react-native';

export const initSentry = () => {
    Sentry.init({
        dsn: 'https://placeholder@sentry.io/placeholder', // To be replaced with real DSN in production
        debug: __DEV__,
        enableAutoSessionTracking: true,
        // sessionTrackingIntervalMillis: 30000,
    });
};

export const captureException = (error: any, context?: any) => {
    if (__DEV__) {
        console.error('Sentry (Dev):', error, context);
    } else {
        if (context) {
            Sentry.setContext('additional_info', context);
        }
        Sentry.captureException(error);
    }
};

export const captureMessage = (message: string, level: Sentry.SeverityLevel = 'info') => {
    if (__DEV__) {
        console.log(`Sentry ${level} (Dev):`, message);
    } else {
        Sentry.captureMessage(message, level);
    }
};
