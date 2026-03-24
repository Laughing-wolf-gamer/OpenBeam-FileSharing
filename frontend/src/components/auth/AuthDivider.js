const AuthDivider = () => (
  <div className="relative my-6">
    <div className="absolute inset-0 flex items-center">
      <div className="w-full border-t border-gray-300 dark:border-gray-700" />
    </div>
    <div className="relative flex justify-center text-xs">
      <span className="px-2 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400">
        or
      </span>
    </div>
  </div>
);

export default AuthDivider;