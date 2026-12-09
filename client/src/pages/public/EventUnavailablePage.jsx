import { Link } from 'react-router-dom';
import { CalendarX2 } from 'lucide-react';
import { Button, Card } from '../../components/ui';

export default function EventUnavailablePage({
  title = 'Event Not Found',
  message = 'This event is either unpublished, removed, or the link is incorrect.',
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md py-10 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <CalendarX2 className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">{message}</p>
        <div className="mt-6">
          <Link to="/login">
            <Button variant="outline">Organizer Login</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
