"use client";

import React, { useState, useRef, useEffect, useMemo, Suspense } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera, Stars, Float, Html, useTexture, Sparkles } from "@react-three/drei";
import * as THREE from "three";

// --- AUDIO ENGINE ---
const audioContext = typeof window !== 'undefined' ? new (window.AudioContext || window.webkitAudioContext)() : null;
const BGMS = ['bgm1.mp3', 'bgm2.mp3', 'bgm3.mp3', 'bgm4.mp3'];

const playSound = (type) => {
  if (!audioContext) return;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.connect(gain);
  gain.connect(audioContext.destination);
  const now = audioContext.currentTime;

  if (type === 'coin') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1500, now);
    osc.frequency.exponentialRampToValueAtTime(3000, now + 0.1);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    osc.start(now);
    osc.stop(now + 0.2);
  }
  if (type === 'win_final') {
    const freqs = [523.25, 659.25, 783.99, 1046.50];
    freqs.forEach((f, i) => {
        const o = audioContext.createOscillator();
        const g = audioContext.createGain();
        o.type = 'triangle';
        o.frequency.value = f;
        o.connect(g);
        g.connect(audioContext.destination);
        g.gain.setValueAtTime(0.1, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 2);
        o.start(now);
        o.stop(now + 2);
    });
  }
};

// --- GLOBAL DATA ---
const CAR_COLORS = [
  { name: "Ferrari Red", hex: "#D90429" },
  { name: "Midnight Blue", hex: "#10002b" },
  { name: "Neon Green", hex: "#39ff14" },
  { name: "Cyber Pink", hex: "#ff00cc" },
  { name: "Gold Plated", hex: "#FFD700" },
  { name: "Stealth Black", hex: "#111111" },
];

const CAT_VARIANTS = [
  { name: "Snowball", color: "#ffffff", ears: "#ffcccc" },
  { name: "Shadow", color: "#222222", ears: "#444444" },
  { name: "Garfield", color: "#ff9900", ears: "#ffcc00" },
  { name: "Luna", color: "#8888aa", ears: "#aaaacc" },
];

const LEVELS = [
  { id: 1, goal: 20, name: "The Beginning", speedMod: 1.0 },
  { id: 2, goal: 50, name: "Night Rider", speedMod: 1.1 },
  { id: 3, goal: 80, name: "Traffic Jam", speedMod: 1.2 },
  { id: 4, goal: 120, name: "Speed Demon", speedMod: 1.3 },
  { id: 5, goal: 150, name: "Neon City", speedMod: 1.4 },
  { id: 6, goal: 200, name: "Endurance", speedMod: 1.5 },
  { id: 7, goal: 250, name: "Pro Drifter", speedMod: 1.6 },
  { id: 8, goal: 350, name: "Impossible", speedMod: 1.8 },
  { id: 9, goal: 500, name: "Legendary", speedMod: 2.0 },
  { id: 10, goal: 999, name: "Infinity", speedMod: 2.5 },
];

const LOADING_MESSAGES = [
  "LOADING AMMO...", "SHARPENING CLAWS...", "CALIBRATING ZOOMIES...",
  "SPOTTING RED DOT...", "IGNITING ENGINE...", "DEPLOYING TACTICAL CAT...", "READY FOR WAR."
];

// --- ORIENTATION GUARD ---
const OrientationGuard = () => {
  const [isPortrait, setIsPortrait] = useState(false);
  useEffect(() => {
    const check = () => setIsPortrait(window.innerHeight > window.innerWidth);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  if (!isPortrait) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      background: '#000', zIndex: 100000, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: '#fff', padding: '20px'
    }}>
      <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🔄</div>
      <h1 style={{ fontFamily: 'Impact', color: '#FF4500' }}>PLEASE ROTATE YOUR PHONE</h1>
      <p style={{ fontFamily: 'monospace', marginTop: '10px' }}>This game is designed for horizontal play.</p>
    </div>
  );
};

// --- ASSETS & HELPERS ---
function useAsphaltTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#333'; ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? '#444' : '#222';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 4);
    return tex;
  }, []);
}

function useBuildingTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, 64, 128);
    ctx.fillStyle = '#ffcc66';
    for (let y = 8; y < 128; y += 16) {
      for (let x = 4; x < 64; x += 12) { if (Math.random() > 0.4) ctx.fillRect(x, y, 6, 10); }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    return tex;
  }, []);
}

// --- MEME SHOWER ---
const MemeShower = ({ type }) => {
  const items = useMemo(() => {
    const arr = [];
    const count = 60; 
    const emojis = type === 'win' 
        ? ["😹", "🙀", "😻", "😽", "🤑", "🐱‍👓", "💰", "🏆"] 
        : ["😿", "🙀", "😾", "🥀", "💀", "😭", "💢", "👎"];
    
    for (let i = 0; i < count; i++) {
      arr.push({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        emoji: emojis[Math.floor(Math.random() * emojis.length)],
        delay: Math.random() * 2,
        duration: 3 + Math.random() * 4
      });
    }
    return arr;
  }, [type]);

  return (
    <div style={{position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', overflow: 'hidden', pointerEvents: 'none', zIndex: 60}}>
      {items.map(item => (
        <div key={item.id} style={{
          position: 'absolute',
          left: `${item.left}%`,
          top: '-10%',
          fontSize: '3rem',
          animation: `fall ${item.duration}s linear infinite`,
          animationDelay: `${item.delay}s`,
          opacity: 0.9,
          textShadow: '0 0 10px rgba(0,0,0,0.5)'
        }}>
          {item.emoji}
        </div>
      ))}
      <style jsx>{`
        @keyframes fall {
          0% { transform: translateY(-20px) rotate(0deg); opacity: 0; }
          10% { opacity: 1; }
          100% { transform: translateY(110vh) rotate(360deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
};

// --- TAUNT COMPONENT ---
const TauntOverlay = ({ active, data }) => {
  if (!active || !data) return null;
  return (
    <div style={{
      position: 'absolute',
      left: `${data.x}%`,
      top: `${data.y}%`,
      transform: 'translate(-50%, -50%)',
      zIndex: 50,
      animation: 'popIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
      pointerEvents: 'none'
    }}>
      {data.type === 'text' ? (
        <h2 style={{
          fontFamily: 'Impact',
          fontSize: '4rem',
          color: 'red',
          textShadow: '3px 3px 0 white, -1px -1px 0 white, 1px -1px 0 white, -1px 1px 0 white, 1px 1px 0 white',
          transform: 'rotate(-10deg)',
          whiteSpace: 'nowrap'
        }}>{data.content}</h2>
      ) : (
        <img src={data.content} alt="Taunt" style={{
           width: '300px', 
           border: '5px solid white', 
           boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
           transform: `rotate(${Math.random() * 20 - 10}deg)`
        }} />
      )}
      <style jsx>{`
        @keyframes popIn {
          0% { transform: translate(-50%, -50%) scale(0); }
          100% { transform: translate(-50%, -50%) scale(1); }
        }
      `}</style>
    </div>
  );
};

// --- 3D SCENE COMPONENTS ---

function CatCar({ lane, setCarX, isNight, speed, carColor, catVariant, isRunning }) {
  const group = useRef();
  const xPos = useRef(0);
  const zRot = useRef(0);
  const { camera } = useThree();
  const [message, setMessage] = useState("");
  const phrases = ["Meow!", "Drift King!", "Level Up?", "Too Fast!", "Purrfect", "Zoomies!", "Skrrt!"];

  useEffect(() => {
    const interval = setInterval(() => {
      if (Math.random() > 0.7 && isRunning) {
        setMessage(phrases[Math.floor(Math.random() * phrases.length)]);
        setTimeout(() => setMessage(""), 2000);
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [isRunning]);

  useFrame((state, delta) => {
    if (!isRunning) return; 

    const targetX = lane * 5;
    xPos.current = THREE.MathUtils.lerp(xPos.current, targetX, delta * 10);
    zRot.current = THREE.MathUtils.lerp(zRot.current, (targetX - xPos.current) * -0.05, delta * 8);

    if (group.current) {
      group.current.position.x = xPos.current;
      group.current.rotation.z = zRot.current;
      group.current.position.y = 0.6 + Math.sin(state.clock.elapsedTime * 20) * 0.03;
      setCarX(xPos.current);
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, (xPos.current * 0.3), 0.05);
    }
  });

  return (
    <group>
      <group ref={group}>
        <mesh castShadow position={[0, 0.4, 0]}>
          <boxGeometry args={[2.2, 0.6, 4.4]} />
          <meshStandardMaterial color={carColor} roughness={0.2} metalness={0.6} />
        </mesh>
        {[-1.1, 1.1].map(x => [-1.5, 1.5].map(z => (
          <mesh key={`${x}-${z}`} position={[x, 0.3, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.4, 0.4, 0.4, 16]} />
            <meshStandardMaterial color="#111" />
          </mesh>
        )))}
        <mesh position={[0, 0.9, 0.5]}><boxGeometry args={[1.8, 0.5, 2.0]} /><meshStandardMaterial color="#8D99AE" roughness={0.2} /></mesh>
        <mesh position={[0, 1.0, -0.6]} rotation={[-0.5, 0, 0]}><boxGeometry args={[1.6, 0.6, 0.1]} /><meshStandardMaterial color="#87CEEB" transparent opacity={0.6} metalness={0.9} /></mesh>

        <group position={[0, 1.0, 0]}>
          <mesh position={[0, 0.4, 0]}><sphereGeometry args={[0.4, 16, 16]} /><meshStandardMaterial color={catVariant.color} />
          {isNight && (
            <>
                <mesh position={[-0.15, 0.1, 0.35]}><sphereGeometry args={[0.05]} /><meshBasicMaterial color="#ffff00" /></mesh>
                <mesh position={[0.15, 0.1, 0.35]}><sphereGeometry args={[0.05]} /><meshBasicMaterial color="#ffff00" /></mesh>
            </>
          )}
          </mesh>
          <mesh position={[-0.2, 0.7, 0]} rotation={[0, 0, 0.2]}><coneGeometry args={[0.1, 0.3, 16]} /><meshStandardMaterial color={catVariant.color} /></mesh>
          <mesh position={[0.2, 0.7, 0]} rotation={[0, 0, -0.2]}><coneGeometry args={[0.1, 0.3, 16]} /><meshStandardMaterial color={catVariant.color} /></mesh>
        </group>

        {message && (
          <Html position={[0, 2.8, 0]} center>
            <div style={speechBubbleStyle}>{message}<div style={speechArrowStyle}></div></div>
          </Html>
        )}
        
        {isNight && (
            <>
                <spotLight position={[-0.8, 0.5, -2]} angle={0.6} penumbra={0.2} intensity={500} distance={100} color="#fff" castShadow target-position={[-2, 0, -50]} />
                <spotLight position={[0.8, 0.5, -2]} angle={0.6} penumbra={0.2} intensity={500} distance={100} color="#fff" castShadow target-position={[2, 0, -50]} />
                <spotLight position={[0, 1, -1]} angle={0.8} penumbra={0.5} intensity={300} distance={200} color="#ccddff" />
                <pointLight position={[0, 3, 0]} intensity={8} distance={20} color="white" />
            </>
        )}
      </group>
    </group>
  );
}

function StreetLights({ speed, isNight, isRunning }) {
    const [lights, setLights] = useState([]);
    
    useFrame((state, delta) => {
        if(!isNight || !isRunning) return; 

        if(lights.length === 0) {
            const temp = [];
            for(let i=0; i<8; i++) {
                temp.push({ id: i, z: -i * 30 });
            }
            setLights(temp);
        }

        setLights(prev => prev.map(l => {
            let newZ = l.z + speed * delta;
            if(newZ > 10) newZ = -230; 
            return { ...l, z: newZ };
        }));
    });

    if(!isNight) return null;

    return (
        <>
            {lights.map(l => (
                <group key={l.id} position={[0, 0, l.z]}>
                    <mesh position={[-15, 5, 0]}>
                        <cylinderGeometry args={[0.2, 0.2, 10]} />
                        <meshStandardMaterial color="#333" />
                    </mesh>
                    <mesh position={[-14, 9, 0]} rotation={[0,0,-0.5]}>
                        <boxGeometry args={[4, 0.2, 0.2]} />
                        <meshStandardMaterial color="#333" />
                    </mesh>
                    <pointLight position={[-12, 8, 0]} distance={50} intensity={80} color="#ffaa00" decay={2} />
                    <mesh position={[-12, 8, 0]}><sphereGeometry args={[0.5]} /><meshBasicMaterial color="#ffaa00" /></mesh>

                    <mesh position={[15, 5, 0]}>
                        <cylinderGeometry args={[0.2, 0.2, 10]} />
                        <meshStandardMaterial color="#333" />
                    </mesh>
                      <mesh position={[14, 9, 0]} rotation={[0,0,0.5]}>
                        <boxGeometry args={[4, 0.2, 0.2]} />
                        <meshStandardMaterial color="#333" />
                    </mesh>
                    <pointLight position={[12, 8, 0]} distance={50} intensity={80} color="#ffaa00" decay={2} />
                    <mesh position={[12, 8, 0]}><sphereGeometry args={[0.5]} /><meshBasicMaterial color="#ffaa00" /></mesh>
                </group>
            ))}
        </>
    )
}

function LandingScene() {
  const tex = useTexture('landing.jpg');
  const { viewport } = useThree();
  useFrame((state) => { state.camera.position.z = 5 + Math.sin(state.clock.elapsedTime * 0.8) * 0.2; });
  return (
    <>
      <ambientLight intensity={1.2} />
      <mesh position={[0, 0, 0]}><planeGeometry args={[viewport.width, viewport.height]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <Sparkles count={80} scale={12} size={6} speed={0.4} opacity={0.8} color="#FFD700" />
    </>
  );
}

function GameScene({ isNight, setCoins, targetCoins, setGameState, carColor, catVariant, scoreRef, speedRef, speedMod, isRunning }) {
  const [lane, setLane] = useState(0);
  const speed = useRef(40);
  const distanceScore = useRef(0);

  useEffect(() => {
    const handleKey = (e) => {
      if (!isRunning) return; 
      if (e.key === "ArrowLeft") setLane(l => Math.max(l - 1, -1));
      if (e.key === "ArrowRight") setLane(l => Math.min(l + 1, 1));
    };
    // Mobile Tap Controls
    const handleTouch = (e) => {
        if (!isRunning) return;
        const x = e.touches[0].clientX;
        if (x < window.innerWidth / 2) setLane(l => Math.max(l - 1, -1));
        else setLane(l => Math.min(l + 1, 1));
    };
    window.addEventListener("keydown", handleKey);
    window.addEventListener("touchstart", handleTouch);
    return () => {
        window.removeEventListener("keydown", handleKey);
        window.removeEventListener("touchstart", handleTouch);
    }
  }, [isRunning]);

  useFrame((_, delta) => {
    if (!isRunning) return; 

    const maxSpeed = 80 * speedMod;
    if (speed.current < maxSpeed) speed.current += delta * 5;
    if (speedRef.current) speedRef.current.innerText = Math.floor(speed.current * 2.5 + (Math.random() * 2));
    distanceScore.current += (speed.current * delta * 0.1);
    if (scoreRef.current) scoreRef.current.innerText = Math.floor(distanceScore.current).toString().padStart(6, '0');
  });

  return (
    <>
      {isNight ? (
        <>
          <ambientLight intensity={0.7} color="#444488" />
          <directionalLight position={[20, 50, -10]} intensity={0.5} color="#8899ff" />
          <Stars radius={120} depth={50} count={8000} factor={6} saturation={0} fade speed={1} />
        </>
      ) : (
        <>
          <ambientLight intensity={0.8} />
          <directionalLight position={[50, 100, 20]} intensity={1.5} castShadow />
        </>
      )}
      <color attach="background" args={[isNight ? '#050505' : '#87CEEB']} />
      <fog attach="fog" args={[isNight ? '#050505' : '#87CEEB', 30, isNight ? 120 : 180]} />
      <PerspectiveCamera makeDefault position={[0, 6, 14]} rotation={[-0.2, 0, 0]} fov={60} />
      <InfiniteRoad speed={speed.current} isNight={isNight} isRunning={isRunning} />
      <StreetLights speed={speed.current} isNight={isNight} isRunning={isRunning} />
      
      <CatCar lane={lane} setCarX={(x) => window.carXPosition = x} isNight={isNight} speed={speed.current} carColor={carColor} catVariant={catVariant} isRunning={isRunning} />
      <ObjectManager speed={speed.current} setCoins={setCoins} targetCoins={targetCoins} setGameState={setGameState} isNight={isNight} isRunning={isRunning} />
    </>
  );
}

function ObjectManager({ speed, setCoins, targetCoins, setGameState, isNight, isRunning }) {
  const [objects, setObjects] = useState([]);
  const buildingTex = useBuildingTexture();
  const spawnTimer = useRef(0);
  const coinsRef = useRef(0);

  useFrame((state, delta) => {
    if (!isRunning || coinsRef.current >= targetCoins) return; 

    spawnTimer.current -= speed * delta;
    if (spawnTimer.current <= 0) {
      const lane = Math.floor(Math.random() * 3) - 1;
      const type = Math.random() > 0.7 ? 'rock' : 'coin';
      const newObjects = [{ id: Math.random(), type: type, x: lane * 5, z: -150 }];
      
      if (Math.random() > 0.3) newObjects.push({ id: Math.random(), type: 'build', x: -40 - Math.random() * 20, z: -150, h: 60 + Math.random() * 80, w: 15 + Math.random() * 10 });
      if (Math.random() > 0.3) newObjects.push({ id: Math.random(), type: 'build', x: 40 + Math.random() * 20, z: -150, h: 60 + Math.random() * 80, w: 15 + Math.random() * 10 });
      
      setObjects(prev => [...prev, ...newObjects]);
      spawnTimer.current = Math.max(20, 80 - (speed * 0.5));
    }

    setObjects(prev => {
      return prev.map(obj => {
        const newZ = obj.z + speed * delta;
        if (newZ > -2.5 && newZ < 2.5) {
          const dist = Math.abs(obj.x - window.carXPosition);
          if (obj.type === 'rock' && dist < 2.0) {
            setGameState('lost');
          }
          if (obj.type === 'coin' && dist < 2.0 && !obj.collected) {
            if (coinsRef.current >= targetCoins) return { ...obj, collected: true, z: newZ };
            playSound('coin');
            coinsRef.current++;
            setCoins(coinsRef.current);
            if (coinsRef.current >= targetCoins) setGameState('won');
            return { ...obj, collected: true, z: newZ };
          }
        }
        return { ...obj, z: newZ };
      }).filter(obj => obj.z < 20 && !obj.collected);
    });
  });

  return (
    <>
      {objects.map(obj => (
        <group key={obj.id} position={[obj.x, 0, obj.z]}>
          {obj.type === 'rock' && (
              <mesh position={[0, 1, 0]} castShadow receiveShadow>
                <dodecahedronGeometry args={[1.5, 1]} />
                <meshStandardMaterial color={isNight ? "#aaa" : "#888"} />
              </mesh>
          )}
          {obj.type === 'coin' && <Float speed={5}><mesh position={[0, 1.5, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[1.3, 1.3, 0.2, 32]} /><meshStandardMaterial color="#FFD700" emissive="#FFD700" emissiveIntensity={isNight ? 1 : 0.5} /></mesh></Float>}
          {obj.type === 'build' && <mesh position={[0, obj.h / 2, 0]}><boxGeometry args={[obj.w, obj.h, obj.w]} /><meshStandardMaterial map={buildingTex} color={isNight ? "#222" : "#888"} /></mesh>}
        </group>
      ))}
    </>
  );
}

function InfiniteRoad({ speed, isNight, isRunning }) {
  const group = useRef();
  const asphalt = useAsphaltTexture();
  useFrame((state, delta) => { 
      if (group.current && isRunning) asphalt.offset.y -= speed * delta * 0.02; 
  });
  return (
    <group ref={group} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
      <mesh position={[0, 0, -2]} receiveShadow><planeGeometry args={[1000, 1000]} /><meshStandardMaterial color={isNight ? "#111" : "#2d4c1e"} /></mesh>
      <mesh position={[0, 0.1, 0]} receiveShadow><planeGeometry args={[30, 1000]} /><meshStandardMaterial map={asphalt} emissive={isNight ? "#333" : "#000"} emissiveIntensity={0.2} /></mesh>
    </group>
  );
}

// --- UI COMPONENTS ---
const CoinIcon = () => (<div style={{width: '30px', height: '30px', background: 'gold', borderRadius: '50%', textAlign:'center', lineHeight:'30px', fontWeight:'bold', border:'2px solid white'}}>$</div>);

function UI({ gameState, setGameState, coins, currentLevelData, unlockedLevels, onLevelSelect, onGarage, onStart, onReset, onBackToMenu, onEnterGame, carColor, setCarColor, catVariant, setCatVariant, scoreRef, speedRef, onFinishCutscene, isPaused, togglePause, resumeCountdown }) {

  const [loadProgress, setLoadProgress] = useState(0);
  const [loadText, setLoadText] = useState(LOADING_MESSAGES[0]);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [taunt, setTaunt] = useState(null); 
  const [devIntro, setDevIntro] = useState({ opacity: 1, visible: true });

  useEffect(() => {
    if (gameState === 'boot') {
        const timer1 = setTimeout(() => setDevIntro(prev => ({ ...prev, opacity: 0 })), 2000); 
        const timer2 = setTimeout(() => setDevIntro(prev => ({ ...prev, visible: false })), 3000); 
        return () => { clearTimeout(timer1); clearTimeout(timer2); };
    }
  }, [gameState]);

  const loseVideo = useMemo(() => {
    const vids = ['lose1.mp4', 'lose2.mp4', 'lose3.mp4'];
    return vids[Math.floor(Math.random() * vids.length)];
  }, [gameState]); 

  const winVideo = useMemo(() => {
    const lvl = currentLevelData.id;
    if (lvl <= 3) return 'happycat.mp4';
    if (lvl <= 6) return 'win_mid.mp4';
    if (lvl <= 9) return 'win_high.mp4';
    return 'win_final.mp4';
  }, [currentLevelData]);

  useEffect(() => {
    if (gameState === 'boot' && hasInteracted) {
      const timer = setInterval(() => setLoadProgress(p => p >= 100 ? 100 : p + 2), 50);
      return () => clearInterval(timer);
    }
  }, [gameState, hasInteracted]);
  
  useEffect(() => {
    if (loadProgress === 100) setTimeout(() => setGameState('intro'), 800);
  }, [loadProgress]);

  useEffect(() => {
    if (gameState !== 'playing' || isPaused) {
        setTaunt(null);
        return;
    }
    const tauntInterval = setInterval(() => {
        if (Math.random() > 0.6) {
            const isText = Math.random() > 0.5;
            const content = isText 
                ? ["SKILL ISSUE?", "TOO SLOW!", "MY GRANDMA DRIVES FASTER", "U MAD?", "EZ", "CRY MORE"][Math.floor(Math.random()*6)]
                : [
                    "https://dummyimage.com/300x300/ff0000/fff&text=NOOB",
                    "https://dummyimage.com/300x300/000/fff&text=SLOW+CAT",
                    "https://dummyimage.com/300x300/ffff00/000&text=LAG?"
                  ][Math.floor(Math.random()*3)];
            
            setTaunt({
                active: true,
                type: isText ? 'text' : 'image',
                content: content,
                x: Math.random() * 60 + 20,
                y: Math.random() * 60 + 20
            });
            setTimeout(() => setTaunt(null), 2000);
        }
    }, 10000);
    return () => clearInterval(tauntInterval);
  }, [gameState, isPaused]);

  if (gameState === 'boot') {
    return (
      <div style={{ ...menuContainerStyle, background: '#000', zIndex: 9999 }}>
        {devIntro.visible && (
            <div style={{
                position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
                background: '#000', zIndex: 20000,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                opacity: devIntro.opacity,
                transition: 'opacity 1s ease-in-out',
                pointerEvents: 'none'
            }}>
                <div style={{textAlign: 'center', animation: 'fadeInUp 1s cubic-bezier(0.22, 1, 0.36, 1)'}}>
                    <p style={{
                        color: '#666', fontSize: '1rem', letterSpacing: '0.4em', marginBottom: '15px', 
                        fontFamily: 'monospace', textTransform: 'uppercase'
                    }}>
                        Experience Crafted By
                    </p>
                    <h1 style={{
                        color: '#fff', fontSize: '5rem', fontFamily: 'Impact, sans-serif', letterSpacing: '0.1em',
                        background: 'linear-gradient(45deg, #ffffff, #808080)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                        textShadow: '0 10px 30px rgba(255,255,255,0.1)', margin: 0
                    }}>
                        DIPANKAR
                    </h1>
                </div>
                <style jsx>{`
                    @keyframes fadeInUp {
                        0% { opacity: 0; transform: translateY(40px); }
                        100% { opacity: 1; transform: translateY(0); }
                    }
                `}</style>
            </div>
        )}
        
        <div style={{ position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', width: '300px' }}>
          <video src="warcat.mp4" autoPlay loop muted playsInline style={{ width: '200px', borderRadius: '10px', marginBottom: '20px', border: '2px solid #FF4500' }} />
          {!hasInteracted ? (
            <button onClick={() => { setHasInteracted(true); setLoadProgress(0); }} style={deployBtnStyle}>⚠ DEPLOY CAT</button>
          ) : (
            <>
              <audio src="akm.mp3" autoPlay ref={(el) => { if (el) el.volume = 0.4; }} />
              <div style={{ fontFamily: 'monospace', color: '#FF4500', marginBottom: '10px' }}>{loadText}</div>
              <div style={loadingBarStyle}><div style={{ width: `${loadProgress}%`, height: '100%', background: '#FF4500' }}></div></div>
            </>
          )}
        </div>
      </div>
    );
  }

  if (gameState === 'cutscene_level3') {
    return (
        <div style={{...overlayStyle, background: '#000', display:'flex', alignItems:'center', justifyContent:'center'}}>
            <video src="intro_lvl3.mp4" autoPlay onEnded={onFinishCutscene} style={{width: '100%', height: '100%', objectFit: 'cover', opacity: 0.6}} />
            <div style={{position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', width: '80%'}}>
                <h1 style={{fontFamily: 'Impact', fontSize: '4rem', color: '#fff', textShadow: '4px 4px 0 #FF0000', textTransform: 'uppercase', lineHeight: 1.1}}>
                    UP TO THIS IT WAS PIECE OF CAKE...<br/><br/>
                    <span style={{color: '#FF4500', fontSize: '5rem'}}>NOW THE REAL GAME BEGINS</span>
                </h1>
            </div>
            <button onClick={onFinishCutscene} style={{position:'absolute', bottom: '50px', right: '50px', ...mainBtnStyle}}>SKIP &gt;&gt;</button>
        </div>
    )
  }

  if (gameState === 'intro') return <div onClick={onEnterGame} style={{ ...overlayStyle, cursor: 'pointer' }}></div>;

  if (gameState === 'garage') {
    return (
      <div style={menuContainerStyle}>
        <h1 style={titleStyle}>🔧 GARAGE</h1>
        <div style={sectionStyle}><h3 style={subTitleStyle}>PAINT</h3><div style={gridStyle}>{CAR_COLORS.map(c => <button key={c.hex} onClick={() => setCarColor(c.hex)} style={{ ...colorBtnStyle, background: c.hex, border: carColor === c.hex ? '3px solid white' : 'none' }} />)}</div></div>
        <div style={sectionStyle}><h3 style={subTitleStyle}>DRIVER</h3><div style={gridStyle}>{CAT_VARIANTS.map(c => <button key={c.name} onClick={() => setCatVariant(c)} style={{ ...textBtnStyle, background: catVariant.name === c.name ? '#FF4500' : '#333' }}>{c.name}</button>)}</div></div>
        <button onClick={onBackToMenu} style={mainBtnStyle}>💾 SAVE</button>
      </div>
    );
  }

  if (gameState === 'levelSelect') {
    return (
      <div style={menuContainerStyle}>
        <h1 style={titleStyle}>🗺️ SELECT LEVEL</h1>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '15px', maxWidth: '600px' }}>
          {LEVELS.map(lvl => {
            const locked = lvl.id > unlockedLevels || lvl.id > 3; // Hard Lock after 3
            return <button key={lvl.id} disabled={locked} onClick={() => onStart(lvl)} style={{ ...levelBtnStyle, opacity: locked ? 0.3 : 1, cursor: locked ? 'not-allowed' : 'pointer' }}>{locked ? "🔒" : lvl.id}</button>;
          })}
        </div>
        <button onClick={onBackToMenu} style={{ ...mainBtnStyle, marginTop: '30px' }}>⬅ BACK</button>
      </div>
    );
  }

  if (gameState === 'menu') {
    return (
      <div style={menuContainerStyle}>
        <h1 style={{ ...titleStyle, fontSize: '5rem' }}>🐱 CAT DRIFT</h1>
        <button onClick={onLevelSelect} style={mainBtnStyle}>🏁 CAREER</button>
        <button onClick={onGarage} style={mainBtnStyle}>🔧 GARAGE</button>
      </div>
    );
  }

  if (gameState === 'playing') {
    const progress = Math.min(100, (coins / currentLevelData?.goal) * 100);
    return (
      <>
        <TauntOverlay active={taunt?.active} data={taunt} />
        <button onClick={togglePause} style={{position: 'absolute', top: '20px', right: '20px', zIndex: 100, background: 'rgba(0,0,0,0.5)', border: '2px solid white', borderRadius: '50%', width: '50px', height: '50px', color: 'white', fontSize: '1.5rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            {isPaused ? '▶' : '||'}
        </button>

        {isPaused && !resumeCountdown && (
            <div style={{...overlayStyle, background: 'rgba(0,0,0,0.7)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', backdropFilter:'blur(5px)', zIndex: 90}}>
                <h1 style={{...titleStyle, fontSize: '4rem'}}>PAUSED</h1>
                <button onClick={togglePause} style={mainBtnStyle}>RESUME (ESC)</button>
                <button onClick={onBackToMenu} style={{...mainBtnStyle, background: '#444'}}>QUIT TO MENU</button>
            </div>
        )}

        {resumeCountdown !== null && (
             <div style={{...overlayStyle, background: 'rgba(0,0,0,0.3)', display:'flex', alignItems:'center', justifyContent:'center', zIndex: 95}}>
                <h1 style={{fontSize: '10rem', color: '#fff', fontFamily: 'Impact', textShadow: '0 0 20px #FF4500', animation: 'ping 1s infinite'}}>{resumeCountdown}</h1>
             </div>
        )}

        <div style={hudContainerStyle}>
          <div style={hudHeaderStyle}>
            <div style={hudBoxStyle}><div style={{fontSize:'2.5rem', color:'#fff', fontFamily:'monospace'}} ref={scoreRef}>000000</div></div>
            <div style={hudBoxStyle}><div style={{display:'flex', gap:'10px', alignItems:'center'}}><CoinIcon /><span style={{color:'gold', fontSize:'1.5rem'}}>{coins}/{currentLevelData.goal}</span></div></div>
          </div>
          <div style={progressBarContainer}><div style={{ ...progressBarFill, width: `${progress}%` }}></div></div>
        </div>
        <div style={speedometerStyle}><span ref={speedRef} style={{ fontSize: '5rem', fontStyle: 'italic', fontWeight: '900', color: '#fff' }}>0</span> KM/H</div>
      </>
    );
  }

  if (gameState === 'lost' || gameState === 'won') {
    const isWin = gameState === 'won';
    const nextLevelData = isWin ? LEVELS.find(l => l.id === currentLevelData.id + 1) : null;
    const videoSrc = isWin ? winVideo : loseVideo;

    if (isWin && currentLevelData.id === 10) playSound('win_final');

    return (
      <div style={{ ...overlayStyle, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0}}>
             <video 
                src={videoSrc} 
                autoPlay loop muted={false} playsInline 
                style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(0.6)'}} 
             />
        </div>
        <MemeShower type={isWin ? 'win' : 'lose'} />
        <div style={{ zIndex: 100, background: 'rgba(0,0,0,0.8)', padding: '40px', borderRadius: '20px', border: '2px solid rgba(255,255,255,0.2)', textAlign: 'center', backdropFilter: 'blur(10px)' }}>
          <h1 style={{ color: isWin ? '#FFD700' : '#ff4444', fontSize: '3rem', fontFamily: 'Impact', letterSpacing: '2px', marginBottom: '10px' }}>
            {isWin ? (currentLevelData.id === 3 ? "DEMO COMPLETED!" : "MISSION PASSED") : "WASTED"}
          </h1>
          <div style={{ color: '#fff', fontSize: '1.5rem', marginBottom: '30px' }}>LOOT: {coins} COINS</div>
          
          <div style={{ display: 'flex', gap: '20px', flexDirection: 'column', alignItems: 'center' }}>
            {/* --- PURCHASE BLOCK: SHOWN ONLY AT LEVEL 3 COMPLETION --- */}
            {isWin && currentLevelData.id === 3 && (
                <div style={{ textAlign: 'center', background: 'rgba(255,215,0,0.1)', padding: '20px', borderRadius: '15px', border: '1px dashed #FFD700', marginBottom: '10px' }}>
                    <p style={{ color: '#FFD700', fontWeight: 'bold', marginBottom: '15px' }}>THE FULL WAR IS WAITING FOR YOU!</p>
                    <a href="https://topmate.io/dipcodes/1862905" target="_blank" rel="noopener noreferrer" style={{ ...mainBtnStyle, background: 'linear-gradient(45deg, #FFD700, #FFA500)', color: '#000', textDecoration: 'none', display: 'inline-block', padding: '15px 30px' }}>
                        🎁 UNLOCK FULL VERSION (PC + APK)
                    </a>
                </div>
            )}

            <div style={{ display: 'flex', gap: '10px' }}>
                {isWin && nextLevelData && currentLevelData.id < 3 && (
                    <button onClick={() => onStart(nextLevelData)} style={{ ...mainBtnStyle, background: 'linear-gradient(45deg, #00C851, #007E33)' }}>NEXT LEVEL ➡</button>
                )}
                <button onClick={onReset} style={mainBtnStyle}>↺ RETRY</button>
                <button onClick={onBackToMenu} style={{ ...mainBtnStyle, background: '#444' }}>🏠 MENU</button>
            </div>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

// --- MAIN CONTROLLER ---
export default function CanvasGame() {
  const [gameState, setGameState] = useState('boot');
  const [coins, setCoins] = useState(0);
  const [key, setKey] = useState(0);
  const [unlockedLevels, setUnlockedLevels] = useState(1);
  const [carColor, setCarColor] = useState(CAR_COLORS[0].hex);
  const [catVariant, setCatVariant] = useState(CAT_VARIANTS[0]);
  const [currentLevelData, setCurrentLevelData] = useState(LEVELS[0]);
  const [isPaused, setIsPaused] = useState(false);
  const [resumeCountdown, setResumeCountdown] = useState(null);
  const [currentBgm, setCurrentBgm] = useState(null);
  const lastBgmIndex = useRef(-1);
  const audioRef = useRef(null);
  const scoreRef = useRef(null);
  const speedRef = useRef(null);

  useEffect(() => {
    const save = localStorage.getItem('catdrift_save_v1');
    if (save) {
      const data = JSON.parse(save);
      setUnlockedLevels(data.unlockedLevels || 1);
      setCarColor(data.carColor || CAR_COLORS[0].hex);
      setCatVariant(data.catVariant || CAT_VARIANTS[0]);
    }
  }, []);

  useEffect(() => {
      const handleKey = (e) => {
          if (e.key === "Escape" && gameState === 'playing' && resumeCountdown === null) {
              handleTogglePause();
          }
      };
      window.addEventListener("keydown", handleKey);
      return () => window.removeEventListener("keydown", handleKey);
  }, [gameState, isPaused, resumeCountdown]);

  useEffect(() => {
    if (resumeCountdown !== null && resumeCountdown > 0) {
        const timer = setTimeout(() => setResumeCountdown(prev => prev - 1), 1000);
        return () => clearTimeout(timer);
    } else if (resumeCountdown === 0) {
        setResumeCountdown(null);
        setIsPaused(false);
    }
  }, [resumeCountdown]);

  useEffect(() => {
    if(audioRef.current) {
        audioRef.current.volume = 0.2; 
        if(gameState === 'playing' && !isPaused && !resumeCountdown) {
            audioRef.current.play().catch(e => console.log("Audio play error", e));
        } else {
            audioRef.current.pause();
        }
    }
  }, [gameState, isPaused, resumeCountdown, currentBgm]);

  const handleTogglePause = () => {
      if (isPaused) {
          setResumeCountdown(3);
      } else {
          setIsPaused(true);
      }
  };

  const saveData = (newLevel) => {
    const data = { unlockedLevels: newLevel !== undefined ? newLevel : unlockedLevels, carColor, catVariant };
    localStorage.setItem('catdrift_save_v1', JSON.stringify(data));
  };

  const handleLevelWin = () => {
    setGameState('won');
    if (currentLevelData.id === unlockedLevels && unlockedLevels < 3) {
      const next = unlockedLevels + 1;
      setUnlockedLevels(next);
      saveData(next);
    }
  };

  const startGame = (levelData) => {
    setCurrentLevelData(levelData);
    setCoins(0);
    window.carXPosition = 0;
    setIsPaused(false); 
    setResumeCountdown(null);

    let nextIndex;
    do {
        nextIndex = Math.floor(Math.random() * BGMS.length);
    } while (nextIndex === lastBgmIndex.current);
    
    lastBgmIndex.current = nextIndex;
    setCurrentBgm(BGMS[nextIndex]);

    if (levelData.id === 3) {
        setGameState('cutscene_level3');
    } else {
        setGameState('playing');
        setKey(k => k + 1);
    }
  };

  const finishCutscene = () => {
      setGameState('playing');
      setKey(k => k + 1);
  };

  const backToMenu = () => {
      saveData(); 
      setGameState('menu'); 
      setIsPaused(false);
  };

  const isGameRunning = !isPaused && resumeCountdown === null;

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#000', overflow: 'hidden', position: 'relative' }}>
      <OrientationGuard />
      {currentBgm && (
          <audio ref={audioRef} src={currentBgm} loop />
      )}

      <UI
        gameState={gameState}
        setGameState={setGameState}
        coins={coins}
        currentLevelData={currentLevelData}
        unlockedLevels={unlockedLevels}
        onEnterGame={() => { if (audioContext?.state === 'suspended') audioContext.resume(); setGameState('menu'); }}
        onLevelSelect={() => setGameState('levelSelect')}
        onGarage={() => setGameState('garage')}
        onStart={startGame}
        onReset={() => startGame(currentLevelData)}
        onBackToMenu={backToMenu}
        onFinishCutscene={finishCutscene}
        carColor={carColor} setCarColor={setCarColor}
        catVariant={catVariant} setCatVariant={setCatVariant}
        scoreRef={scoreRef} speedRef={speedRef}
        isPaused={isPaused} togglePause={handleTogglePause} resumeCountdown={resumeCountdown}
      />

      <Canvas key={key} shadows dpr={[1, 1.5]} gl={{ antialias: true }}>
        <Suspense fallback={null}>
          {gameState === 'playing' ? (
            <GameScene 
               isNight={[2,5,8].includes(currentLevelData?.id)}
               setCoins={setCoins}
               targetCoins={currentLevelData.goal}
               setGameState={(state) => state === 'won' ? handleLevelWin() : setGameState(state)}
               carColor={carColor}
               catVariant={catVariant}
               scoreRef={scoreRef}
               speedRef={speedRef}
               speedMod={currentLevelData.speedMod}
               isRunning={isGameRunning}
            />
          ) : (gameState === 'intro' ? <LandingScene /> : null)}
        </Suspense>
      </Canvas>
    </div>
  );
}

// --- STYLES (NO CHANGES) ---
const overlayStyle = { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 100 };
const menuContainerStyle = { ...overlayStyle, background: 'rgba(10,10,10,0.85)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 20 };
const titleStyle = { fontFamily: 'Impact, sans-serif', color: '#FF4500', textShadow: '4px 4px 0 #000' };
const subTitleStyle = { color: '#fff', marginBottom: '10px', fontFamily: 'Arial' };
const sectionStyle = { marginBottom: '30px', textAlign: 'center' };
const gridStyle = { display: 'flex', gap: '10px', justifyContent: 'center' };
const colorBtnStyle = { width: '40px', height: '40px', borderRadius: '50%', cursor: 'pointer' };
const textBtnStyle = { padding: '10px 20px', border: 'none', borderRadius: '5px', color: '#fff', cursor: 'pointer', fontWeight: 'bold' };
const levelBtnStyle = { padding: '20px', fontSize: '1.5rem', fontWeight: 'bold', border: '2px solid #444', borderRadius: '10px', color: '#fff' };
const mainBtnStyle = { padding: '15px 40px', fontSize: '1rem', fontWeight: 'bold', border: 'none', borderRadius: '30px', cursor: 'pointer', background: '#FF4500', color: '#fff', textTransform: 'uppercase', boxShadow: '0 5px 15px rgba(0,0,0,0.5)', margin: '10px' };
const deployBtnStyle = { background: '#FF4500', color: 'white', border: '2px solid white', padding: '15px 30px', fontSize: '1.2rem', fontWeight: 'bold', fontFamily: 'monospace', cursor: 'pointer', borderRadius: '5px', animation: 'pulse 1s infinite' };
const loadingBarStyle = { width: '100%', height: '6px', background: '#333', borderRadius: '3px', overflow: 'hidden', border: '1px solid #555' };
const hudContainerStyle = { position: 'absolute', top: '20px', left: '50%', transform: 'translateX(-50%)', width: '90%', maxWidth: '800px', zIndex: 10 };
const hudHeaderStyle = { display: 'flex', justifyContent: 'center', gap: '20px' };
const hudBoxStyle = { background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', border: '2px solid #fff', borderRadius: '12px', padding: '10px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'center' };
const progressBarContainer = { width: '100%', height: '16px', background: 'rgba(50,50,50,0.8)', marginTop: '10px', borderRadius: '12px', overflow: 'hidden', border: '2px solid #fff' };
const progressBarFill = { height: '100%', background: 'linear-gradient(90deg, #FFD700, #FF4500)', transition: 'width 0.2s ease-out' };
const speedometerStyle = { position: 'absolute', bottom: '30px', right: '30px', zIndex: 10, fontFamily: 'Impact, sans-serif', transform: 'skew(-10deg)' };
const speechBubbleStyle = { background: 'white', padding: '10px 15px', borderRadius: '15px', fontFamily: 'Comic Sans MS', fontWeight: 'bold', border: '2px solid black', whiteSpace: 'nowrap' };
const speechArrowStyle = { position: 'absolute', bottom: '-8px', left: '50%', transform: 'translateX(-50%)', borderLeft: '8px solid transparent', borderRight: '8px solid transparent', borderTop: '8px solid white' };