import { BookOpenCheck } from 'lucide-react';

export default function Logo() {
  return (
    <div className="flex items-center gap-2 text-2xl font-bold text-primary">
      <BookOpenCheck className="h-8 w-8" />
      <span className="font-headline">EduAI</span>
    </div>
  );
}
