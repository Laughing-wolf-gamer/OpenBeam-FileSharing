const AuthFooter = ({ text, action, onClick }) => (
  <div className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
    {text}{" "}
    <button
      type="button"
      onClick={onClick}
      className="font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400"
    >
      {action}
    </button>
  </div>
);

export default AuthFooter;