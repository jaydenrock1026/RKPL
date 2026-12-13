import { Redirect } from 'expo-router';

/** Any unknown path (e.g. /index.html when hosted as a static page) goes to the start screen. */
export default function Fallback() {
  return <Redirect href="/" />;
}
