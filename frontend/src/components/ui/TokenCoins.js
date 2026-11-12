// Decorative coin stacks, drawn locally so recharge needs no image requests.
export default function TokenCoins({ stacks = 1, className = '' }) {
    return <svg viewBox="0 0 88 64" fill="none" aria-hidden="true" className={className}>
        {Array.from({ length: Math.min(3, Math.max(1, stacks)) }, (_, index) => {
            const x = stacks === 1 ? 25 : index * 22 + 4;
            const y = index === 1 ? 4 : 18;
            return <g key={index} transform={`translate(${x} ${y})`}>
                {[16, 8, 0].map(offset => <g key={offset} transform={`translate(0 ${offset})`}><path d="M0 8v7c0 5 9 8 19 8s19-3 19-8V8" fill={index % 2 ? '#F59E0B' : '#FFB900'} stroke="#E69A00" /><path d="M6 13v6m7-4v7m13-7v7m7-9v6" stroke="#FFE38A" strokeWidth="1.5" /><ellipse cx="19" cy="8" rx="19" ry="7.5" fill="#FFD84D" stroke="#EAA000" /><ellipse cx="19" cy="8" rx="13" ry="4.5" fill="#FFE88C" stroke="#FFC629" /></g>)}
            </g>;
        })}
    </svg>;
}
