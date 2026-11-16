import { FiCompass } from 'react-icons/fi';
import { Button, EmptyState } from '../components/ui';

export default function NotFound() {
  return (
    <div style={{ minHeight: '70dvh', display: 'grid', placeItems: 'center' }}>
      <EmptyState icon={<FiCompass />} title="Page not found" text="The page you're looking for doesn't exist or has moved."
        action={<Button as="link" to="/">Go home</Button>} />
    </div>
  );
}
