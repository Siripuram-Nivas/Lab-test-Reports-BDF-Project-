import { Link } from 'react-router-dom';
import { AlertCircle, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 bg-[#F5F5F0] rounded-none flex items-center justify-center mx-auto mb-6">
        <AlertCircle className="w-8 h-8 text-[#777770]" />
      </div>
      <h1 className="font-grotesk font-bold text-4xl text-black mb-2">Page not found</h1>
      <p className="text-[#777770] text-sm mb-8">The page you are looking for does not exist.</p>
      <Link to="/dashboard" className="btn-primary flex items-center gap-2 inline-flex">
        <Home className="w-4 h-4" /> Back to dashboard
      </Link>
    </div>
  );
}
