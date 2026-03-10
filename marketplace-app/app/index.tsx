import { Redirect } from 'expo-router';

export default function Home() {
    return (
        <Redirect href="/(auth)/login" aria-label="Boas Vindas" />
    );
}
