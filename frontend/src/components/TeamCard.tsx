export interface TeamProps {
  id: string;
  name: string;
  tag: string;
  logo: string;
  onClick?: (id: string) => void;
}

export function TeamCard({ name, tag, logo, id, onClick}: TeamProps) {
  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 flex flex-col items-center justify-center gap-4 transition-all duration-300 hover:shadow-xl dark:hover:shadow-[0_0_15px_rgba(255,255,255,0.05)] hover:-translate-y-1">
      <button onClick={() => onClick && onClick(id)} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 flex flex-col items-center justify-center gap-4 transition-all hover:scale-105 hover:shadow-xl focus:outline-none w-full group">
      <div className="w-24 h-24 flex items-center justify-center bg-gray-50 dark:bg-gray-950 rounded-full p-4 border border-gray-100 dark:border-gray-800">
        <img src={logo} alt={`${name} Logo`} className="max-w-full max-h-full object-contain drop-shadow-md dark:drop-shadow-[0_0_10px_rgba(255,255,255,0.6)] transition-all duration-300" onError={(e) => { e.currentTarget.src = "https://via.placeholder.com/100?text=No+Logo" }} />
      </div>
      <div className="text-center">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{name}</h3>
        <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-950 px-2 py-1 rounded-md border border-gray-200 dark:border-gray-800">#{tag}</span>
      </div>
      </button>
    </div>
  );
}