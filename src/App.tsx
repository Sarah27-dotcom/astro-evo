import React, { useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars, Environment } from '@react-three/drei';
import Planet3D from './components/Planet3D';
import { GoogleGenAI, Type } from '@google/genai';
import { Loader2, Dna, Thermometer, Droplets, Weight, Wind, ImageIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

interface AlienData {
  nama_spesies: string;
  deskripsi_sains: string;
  image_prompt_english: string;
}

export default function App() {
  const [temperature, setTemperature] = useState(50);
  const [water, setWater] = useState(50);
  const [gravity, setGravity] = useState(1);
  const [atmosphere, setAtmosphere] = useState('Oxygen');
  
  const [loading, setLoading] = useState(false);
  const [alienData, setAlienData] = useState<AlienData | null>(null);
  const [error, setError] = useState('');
  const [alienImage, setAlienImage] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState('');

  const handleSimulate = async () => {
    setLoading(true);
    setError('');
    setAlienData(null);
    setAlienImage(null);
    setImageLoading(false);
    setImageError('');

    try {
      const prompt = `Kamu adalah seorang astrobiologis ahli. Tugasmu adalah menganalisis kondisi planet yang diberikan oleh user (suhu, gravitasi, atmosfer) dan menciptakan konsep satu makhluk hidup (alien) yang berevolusi secara logis dan realistis di lingkungan tersebut. Jelaskan anatominya, cara bertahan hidup, dan berikan prompt gambar dalam bahasa Inggris untuk men-generate gambar makhluk tersebut.

Kondisi Planet:
- Suhu: ${temperature} (0 sangat dingin/beku, 100 sangat panas/mendidih)
- Level Air: ${water}% permukaan
- Gravitasi: ${gravity}G
- Atmosfer: ${atmosphere}

Berdasarkan parameter ini, kembalikan hasil dalam format JSON yang ketat dengan struktur berikut:
{
  "nama_spesies": "string (nama ilmiah kreatif)",
  "deskripsi_sains": "string (penjelasan detail tentang evolusi, anatomi, dan cara bertahan hidup)",
  "image_prompt_english": "string (prompt gaya stable diffusion yang sangat detail dalam bahasa Inggris untuk men-generate gambar makhluk ini)"
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              nama_spesies: { type: Type.STRING },
              deskripsi_sains: { type: Type.STRING },
              image_prompt_english: { type: Type.STRING },
            },
            required: ["nama_spesies", "deskripsi_sains", "image_prompt_english"]
          }
        }
      });

      if (response.text) {
        const data = JSON.parse(response.text) as AlienData;
        setAlienData(data);

        // Generate alien image using Gemini 2.5 Flash Image (free)
        setImageLoading(true);
        try {
          const imageResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: data.image_prompt_english,
          });
          if (imageResponse.candidates && imageResponse.candidates.length > 0) {
            const parts = imageResponse.candidates[0].content?.parts;
            if (parts) {
              for (const part of parts) {
                if (part.inlineData?.data) {
                  const mime = part.inlineData.mimeType || 'image/png';
                  setAlienImage(`data:${mime};base64,${part.inlineData.data}`);
                  break;
                }
              }
            }
          }
          if (!alienImage) {
            setImageError('No image in response');
          }
        } catch (imgErr: any) {
          console.error('Image generation failed:', imgErr);
          setImageError(imgErr?.message || String(imgErr));
        } finally {
          setImageLoading(false);
        }
      } else {
        throw new Error("No response from AI");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to generate alien evolution.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans flex flex-col md:flex-row overflow-hidden">
      
      {/* Left Panel: Controls */}
      <div className="w-full md:w-96 bg-neutral-900 border-r border-neutral-800 p-6 flex flex-col h-screen overflow-y-auto z-10 shadow-2xl">
        <div className="flex items-center gap-3 mb-8">
          <Dna className="w-8 h-8 text-emerald-400" />
          <h1 className="text-2xl font-bold tracking-tight text-white">Astro-Evo</h1>
        </div>

        <div className="space-y-8 flex-grow">
          {/* Temperature */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="flex items-center gap-2 text-sm font-medium text-neutral-300">
                <Thermometer className="w-4 h-4 text-orange-400" />
                Temperature
              </label>
              <span className="text-xs font-mono bg-neutral-800 px-2 py-1 rounded text-neutral-400">{temperature}</span>
            </div>
            <input 
              type="range" 
              min="0" max="100" 
              value={temperature} 
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="w-full accent-orange-500"
            />
          </div>

          {/* Water Level */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="flex items-center gap-2 text-sm font-medium text-neutral-300">
                <Droplets className="w-4 h-4 text-blue-400" />
                Water Level
              </label>
              <span className="text-xs font-mono bg-neutral-800 px-2 py-1 rounded text-neutral-400">{water}%</span>
            </div>
            <input 
              type="range" 
              min="0" max="100" 
              value={water} 
              onChange={(e) => setWater(Number(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          {/* Gravity */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="flex items-center gap-2 text-sm font-medium text-neutral-300">
                <Weight className="w-4 h-4 text-purple-400" />
                Gravity (G)
              </label>
              <span className="text-xs font-mono bg-neutral-800 px-2 py-1 rounded text-neutral-400">{gravity}G</span>
            </div>
            <input 
              type="range" 
              min="1" max="5" step="0.1"
              value={gravity} 
              onChange={(e) => setGravity(Number(e.target.value))}
              className="w-full accent-purple-500"
            />
          </div>

          {/* Atmosphere */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium text-neutral-300">
              <Wind className="w-4 h-4 text-teal-400" />
              Atmosphere Type
            </label>
            <select 
              value={atmosphere}
              onChange={(e) => setAtmosphere(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-700 rounded-md p-2 text-sm text-neutral-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
            >
              <option value="Oxygen">Oxygen (Earth-like)</option>
              <option value="CO2">Carbon Dioxide (Venus-like)</option>
              <option value="Methane">Methane (Titan-like)</option>
            </select>
          </div>
        </div>

        <motion.button
          onClick={handleSimulate}
          disabled={loading}
          className="mt-8 w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-3 px-4 rounded-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          whileHover={{ scale: loading ? 1 : 1.02 }}
          whileTap={{ scale: loading ? 1 : 0.98 }}
          transition={{ type: "spring", stiffness: 400, damping: 17 }}
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Simulating Evolution...
            </>
          ) : (
            <>
              <Dna className="w-5 h-5" />
              Simulate Evolution
            </>
          )}
        </motion.button>
      </div>

      {/* Main Area: 3D Canvas & Results */}
      <div className="flex-1 relative h-screen flex flex-col">
        
        {/* 3D Canvas */}
        <div className="flex-1 relative bg-black">
          <Canvas camera={{ position: [0, 0, 6], fov: 45 }}>
            <color attach="background" args={['#050505']} />
            <Suspense fallback={null}>
              <ambientLight intensity={0.2} />
              <directionalLight position={[5, 3, 5]} intensity={2} />
              <directionalLight position={[-5, -3, -5]} intensity={0.5} color="#4444ff" />
              <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
              <Planet3D temperature={temperature} water={water} atmosphere={atmosphere} />
              <OrbitControls enablePan={false} minDistance={3} maxDistance={10} />
            </Suspense>
          </Canvas>
          
          {/* Overlay text */}
          <div className="absolute top-6 left-6 pointer-events-none">
            <h2 className="text-xl font-light tracking-widest text-neutral-400 uppercase">Planet Preview</h2>
            <p className="text-xs text-neutral-500 mt-1">Drag to rotate • Scroll to zoom</p>
          </div>
        </div>

        {/* Results Panel (Overlay or Bottom) */}
        <AnimatePresence>
          {(alienData || error) && (
            <motion.div
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="absolute bottom-0 left-0 right-0 bg-neutral-900/90 backdrop-blur-md border-t border-neutral-800 p-6 max-h-[50vh] overflow-y-auto z-20"
            >
              {error ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-red-400 p-4 bg-red-950/30 rounded-md border border-red-900/50"
                >
                  {error}
                </motion.div>
              ) : alienData ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="max-w-4xl mx-auto space-y-6"
                >
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <h3 className="text-sm font-medium text-emerald-500 uppercase tracking-wider mb-1">Discovered Species</h3>
                    <h2 className="text-3xl font-bold text-white">{alienData.nama_spesies}</h2>
                  </motion.div>

                  <div className="grid md:grid-cols-2 gap-8">
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 }}
                    >
                      <h4 className="text-sm font-medium text-neutral-400 uppercase tracking-wider mb-2">Scientific Description</h4>
                      <p className="text-neutral-200 leading-relaxed text-sm">
                        {alienData.deskripsi_sains}
                      </p>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 }}
                    >
                      <h4 className="text-sm font-medium text-neutral-400 uppercase tracking-wider mb-2">Alien Appearance</h4>
                      {imageLoading ? (
                        <div className="bg-neutral-950 p-8 rounded-md border border-neutral-800 flex flex-col items-center justify-center gap-3 min-h-[200px] animate-pulse">
                          <ImageIcon className="w-10 h-10 text-emerald-500/50" />
                          <p className="text-neutral-500 text-sm">Generating alien image...</p>
                        </div>
                      ) : alienImage ? (
                        <img
                          src={alienImage}
                          alt={alienData.nama_spesies}
                          className="w-full rounded-md border border-neutral-700"
                        />
                      ) : (
                        <div className="bg-neutral-950 p-4 rounded-md border border-neutral-800">
                          {imageError && (
                            <p className="text-red-400 text-xs mb-2">Image error: {imageError}</p>
                          )}
                          <p className="text-neutral-300 font-mono text-xs leading-relaxed">
                            {alienData.image_prompt_english}
                          </p>
                        </div>
                      )}
                    </motion.div>
                  </div>
                </motion.div>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

    </div>
  );
}
