import { ChevronDown } from "lucide-react";

const AuthToggle = ({ open, setOpen, label }) => (
  <button
    type="button"
    onClick={() => setOpen((v) => !v)}
    className="w-full flex items-center justify-between px-3 py-2 rounded-md border dark:text-white border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
    aria-expanded={open}
  >
    <span>{label}</span>
    <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
  </button>
);

export default AuthToggle;