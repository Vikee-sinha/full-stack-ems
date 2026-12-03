const Loading = () => (
  <div
    className="flex min-h-screen items-center justify-center"
    role="status"
    aria-live="polite"
  >
    <span className="mr-3 h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
    <span>Loading...</span>
  </div>
);

export default Loading;