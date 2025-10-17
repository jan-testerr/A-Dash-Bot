export default function Loading() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0d1321] via-[#1d2d44] to-[#3e5c76] flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 border-4 border-[#748cab] border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-[#748cab] text-lg">Loading...</p>
      </div>
    </div>
  );
}
