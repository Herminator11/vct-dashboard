export interface EventProps {
  id: string;
  name: string;
  region: string;
  gradient: string;
  logo: string;
  onClick: (id: string) => void;
}

export function EventCard({ id, name, region, gradient, logo, onClick }: EventProps) {
  return (
    <button onClick={() => onClick(id)} className="relative overflow-hidden group rounded-2xl p-1 text-left w-full transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl focus:outline-none">
      <div className={`absolute inset-0 bg-linear-to-br ${gradient} opacity-80 group-hover:opacity-100 transition-opacity duration-300`}></div>
      <div className="relative h-full bg-white/90 dark:bg-gray-950/90 backdrop-blur-sm rounded-xl p-8 border border-white/20 dark:border-gray-800/50 flex flex-col justify-between min-h-45 overflow-hidden">
        <img src={logo} alt={name} className="absolute -right-4 -bottom-4 w-32 h-32 object-contain opacity-20 group-hover:opacity-40 group-hover:scale-110 transition-all duration-500 drop-shadow-md" />
        <div className="relative z-10">
          <span className="inline-block px-3 py-1 mb-4 text-xs font-bold uppercase tracking-wider rounded-full bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 shadow-sm">{region}</span>
          <h3 className="text-2xl font-black text-gray-900 dark:text-white leading-tight">{name}</h3>
        </div>
        <div className="relative z-10 mt-6 flex justify-end">
          <svg className="w-6 h-6 text-gray-400 group-hover:text-red-500 transform group-hover:translate-x-2 transition-all duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </div>
      </div>
    </button>
  );
}