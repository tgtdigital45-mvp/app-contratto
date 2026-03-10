import * as Sentry from '@sentry/react-native';

export const initSentry = () => {
    Sentry.init({
        dsn: 'https://placeholder@sentry.io/placeholder', // To be replaced with real DSN in production
        debug: __DEV__,
        enableAutoSessionTracking: true,
        environment: __DEV__ ? 'development' : 'production',
    });
}

export const captureException = (error: any) => {
    if (!process.env.JEST_WORKER_ID) {
        Sentry.captureException(error);
    }
};

export const captureMessage = (message: string) => {
    if (!process.env.JEST_WORKER_ID) {
        Sentry.captureMessage(message);
    }
};
