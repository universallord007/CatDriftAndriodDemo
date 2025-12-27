"use client";

export default function HUD({ speed, score, isGameOver }) {
  // SAFETY CHECK: If speed or score are missing, assume 0
  const safeSpeed = speed || 0;
  const safeScore = score || 0;

  return (
    <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-10">
      
      {/* TOP RIGHT: STATS */}
      <div className="absolute top-5 right-5 flex flex-col items-end gap-2">
        {/* SCORE */}
        <div className="bg-black/80 border-2 border-yellow-400 text-yellow-400 px-4 py-2 rounded-xl font-mono text-2xl font-bold shadow-[0_0_15px_rgba(255,215,0,0.5)]">
          🪙 SCORE: {safeScore}
        </div>
        
        {/* SPEED */}
        <div className="bg-black/80 border-2 border-cyan-400 text-cyan-400 px-4 py-2 rounded-xl font-mono text-2xl font-bold shadow-[0_0_15px_rgba(0,255,255,0.5)]">
          🚀 {safeSpeed} KM/H
        </div>
      </div>

      {/* GAME OVER SCREEN */}
      {isGameOver && (
        <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center pointer-events-auto">
          <h1 className="text-6xl font-black text-red-600 mb-4 drop-shadow-[0_0_10px_red]">CRASHED!</h1>
          <p className="text-white font-mono text-xl mb-8">FINAL SCORE: {safeScore}</p>
          <div className="text-gray-400 animate-pulse">Press 'R' to Restart</div>
        </div>
      )}
    </div>
  );
}