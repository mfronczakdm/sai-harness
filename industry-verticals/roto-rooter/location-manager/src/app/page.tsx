import { App } from '@/components/App';

/** The standalone extension point's route ("/"): the whole app is client side, inside the Cloud Portal iframe. */
export default function Page() {
  return <App />;
}
