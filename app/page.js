// src/app/page.js
import GameLayout from "@/components/GameLayout";

export const metadata = {
  title: "CatDrift 3D",
  description: "Drive fast, don't make the cat sad.",
};

export default function Home() {
  return (
    <main className="min-h-screen bg-black">
      <GameLayout />
    </main>
  );
}