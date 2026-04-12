'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import BottomNav from '@/components/BottomNav';
import { analyzeFoodImage, type NutritionResult } from '@/lib/gemini';
import { addMeal } from '@/lib/storage';

type ScanState = 'camera' | 'analyzing' | 'result' | 'editing' | 'saved';

export default function ScanPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [state, setState] = useState<ScanState>('camera');
  const [capturedImage, setCapturedImage] = useState<string>('');
  const [result, setResult] = useState<NutritionResult | null>(null);
  const [error, setError] = useState('');
  const [cameraError, setCameraError] = useState(false);

  // Editable fields
  const [editResult, setEditResult] = useState<NutritionResult | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [user, loading, router]);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch {
      setCameraError(true);
    }
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    if (state === 'camera') startCamera();
    else stopCamera();
    return stopCamera;
  }, [state, startCamera, stopCamera]);

  const captureFrame = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    processImage(dataUrl);
  };

  const processImage = async (dataUrl: string) => {
    setCapturedImage(dataUrl);
    setState('analyzing');
    setError('');
    try {
      const data = await analyzeFoodImage(dataUrl);
      setResult(data);
      setEditResult(data);
      setState('result');
    } catch (err) {
      setError((err as Error).message || 'Failed to analyze image. Please try again.');
      setState('camera');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      if (ev.target?.result) processImage(ev.target.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    const r = editResult || result;
    if (!r || !user) return;

    await addMeal(user.uid, {
      name: r.name,
      description: r.description,
      calories: r.calories,
      protein: r.protein,
      carbs: r.carbs,
      fat: r.fat,
      fiber: r.fiber,
      timestamp: Date.now(),
      mealType: 'snack',
    });
    setState('saved');
    setTimeout(() => router.push('/home'), 1200);
  };

  const macroColors = [
    { key: 'protein', label: 'Protein', color: 'text-primary', bg: 'bg-primary/10', unit: 'g' },
    { key: 'carbs', label: 'Carbs', color: 'text-secondary', bg: 'bg-secondary/10', unit: 'g' },
    { key: 'fat', label: 'Fat', color: 'text-tertiary', bg: 'bg-tertiary/10', unit: 'g' },
    { key: 'fiber', label: 'Fiber', color: 'text-outline', bg: 'bg-surface-container', unit: 'g' },
  ];

  return (
    <div className="min-h-screen bg-black flex flex-col pb-20">
      {/* Header - always visible */}
      <header className="fixed top-0 w-full z-50 bg-black/60 backdrop-blur-md">
        <div className="flex items-center justify-between px-6 h-16">
          <button
            onClick={() => { stopCamera(); router.push('/home'); }}
            className="text-white/70 hover:text-white transition-colors w-10 h-10 flex items-center justify-center"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <h1 className="text-white font-bold tracking-tight">Food Scanner</h1>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="text-white/70 hover:text-white transition-colors w-10 h-10 flex items-center justify-center"
          >
            <span className="material-symbols-outlined">photo_library</span>
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
        </div>
      </header>

      {/* Camera / Image preview */}
      <div className="flex-1 relative flex items-center justify-center overflow-hidden" style={{ paddingTop: 64 }}>
        {state !== 'saved' && (
          <>
            {capturedImage && state !== 'camera' ? (
              <img src={capturedImage} alt="Captured" className="absolute inset-0 w-full h-full object-cover opacity-70" />
            ) : (
              <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover opacity-70" playsInline muted />
            )}
            <canvas ref={canvasRef} className="hidden" />

            {/* Viewfinder */}
            {state === 'camera' && (
              <div className="relative w-72 h-72">
                <div className="viewfinder-corner top-0 left-0 border-t-4 border-l-4 rounded-tl-2xl" />
                <div className="viewfinder-corner top-0 right-0 border-t-4 border-r-4 rounded-tr-2xl" />
                <div className="viewfinder-corner bottom-0 left-0 border-b-4 border-l-4 rounded-bl-2xl" />
                <div className="viewfinder-corner bottom-0 right-0 border-b-4 border-r-4 rounded-br-2xl" />
                <div className="scanning-line" />
              </div>
            )}

            {/* Analyzing overlay */}
            {state === 'analyzing' && (
              <div className="flex flex-col items-center gap-4 z-10">
                <div className="w-20 h-20 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center">
                  <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
                <div className="bg-black/60 backdrop-blur-sm px-6 py-3 rounded-full flex items-center gap-2">
                  <div className="w-2 h-2 bg-primary rounded-full animate-pulse-slow" />
                  <span className="text-white text-sm font-semibold tracking-wide uppercase">AI Recognizing...</span>
                </div>
              </div>
            )}

            {/* Status indicator for camera */}
            {state === 'camera' && !cameraError && (
              <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-black/50 backdrop-blur-sm px-4 py-2 rounded-full flex items-center gap-2 border border-white/10">
                <div className="w-2 h-2 bg-primary rounded-full animate-pulse-slow" />
                <span className="text-white text-xs font-medium tracking-wider uppercase">
                  Point at your meal
                </span>
              </div>
            )}

            {cameraError && state === 'camera' && (
              <div className="z-10 text-center px-8">
                <div className="w-20 h-20 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="material-symbols-outlined text-white text-4xl">no_photography</span>
                </div>
                <p className="text-white font-bold mb-2">Camera not available</p>
                <p className="text-white/60 text-sm mb-6">You can still upload a photo from your gallery</p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-6 py-3 bg-primary text-white font-bold rounded-full"
                >
                  Upload Photo
                </button>
              </div>
            )}
          </>
        )}

        {/* Saved success */}
        {state === 'saved' && (
          <div className="flex flex-col items-center justify-center gap-5 z-10 px-8">
            <div className="w-24 h-24 rounded-full bg-primary flex items-center justify-center shadow-2xl shadow-primary/40 animate-fade-up">
              <span className="material-symbols-outlined text-white text-5xl" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
            </div>
            <p className="text-white text-xl font-bold">Meal Logged!</p>
            <p className="text-white/60 text-sm">Redirecting to home...</p>
          </div>
        )}
      </div>

      {/* Result / Controls overlay */}
      <div className="relative z-30">
        {/* Error */}
        {error && (
          <div className="mx-4 mb-4 bg-error-container text-on-error-container px-5 py-4 rounded-2xl text-sm font-medium">
            {error}
          </div>
        )}

        {/* Camera capture button */}
        {state === 'camera' && !cameraError && (
          <div className="flex justify-center pb-6 pt-4 bg-gradient-to-t from-black to-transparent">
            <button
              onClick={captureFrame}
              className="w-20 h-20 rounded-full bg-white flex items-center justify-center shadow-2xl active:scale-90 transition-transform duration-150"
            >
              <div className="w-16 h-16 rounded-full gradient-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-2xl">photo_camera</span>
              </div>
            </button>
          </div>
        )}

        {/* Result card */}
        {(state === 'result' || state === 'editing') && (editResult || result) && (
          <div className="animate-slide-up bg-surface-container-lowest rounded-t-3xl p-6 shadow-2xl max-h-[65vh] overflow-y-auto no-scrollbar">
            {/* Food identity */}
            <div className="flex justify-between items-start mb-5">
              <div className="flex-1 pr-4">
                {state === 'editing' ? (
                  <input
                    value={editResult?.name || ''}
                    onChange={e => setEditResult(r => r ? { ...r, name: e.target.value } : r)}
                    className="text-xl font-extrabold text-on-surface bg-surface-container-low rounded-xl px-3 py-2 w-full focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                ) : (
                  <h2 className="text-2xl font-extrabold text-on-surface">{editResult?.name}</h2>
                )}
                <p className="text-on-surface-variant text-sm mt-1">{editResult?.description}</p>
              </div>
              <div className="bg-primary/10 px-4 py-3 rounded-2xl flex flex-col items-center flex-shrink-0">
                {state === 'editing' ? (
                  <input
                    type="number"
                    value={editResult?.calories || 0}
                    onChange={e => setEditResult(r => r ? { ...r, calories: Number(e.target.value) } : r)}
                    className="text-2xl font-black text-primary w-20 text-center bg-transparent focus:outline-none"
                  />
                ) : (
                  <span className="text-2xl font-black text-primary">{editResult?.calories}</span>
                )}
                <span className="text-[10px] font-bold uppercase text-primary/70 tracking-widest">Kcal</span>
              </div>
            </div>

            {/* Confidence badge */}
            {result?.confidence && (
              <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mb-5 ${
                result.confidence === 'high' ? 'bg-primary/10 text-primary' :
                result.confidence === 'medium' ? 'bg-tertiary/10 text-tertiary' :
                'bg-error-container text-on-error-container'
              }`}>
                <span className="material-symbols-outlined text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>
                  {result.confidence === 'high' ? 'verified' : result.confidence === 'medium' ? 'help' : 'warning'}
                </span>
                {result.confidence === 'high' ? 'High confidence' : result.confidence === 'medium' ? 'Medium confidence' : 'Low confidence — edit if needed'}
              </div>
            )}

            {/* Macro grid */}
            <div className="grid grid-cols-4 gap-2 mb-6">
              {macroColors.map(({ key, label, color, bg, unit }) => (
                <div key={key} className={`${bg} p-3 rounded-2xl flex flex-col items-center`}>
                  {state === 'editing' ? (
                    <input
                      type="number"
                      value={editResult?.[key as keyof NutritionResult] as number || 0}
                      onChange={e => setEditResult(r => r ? { ...r, [key]: Number(e.target.value) } : r)}
                      className={`font-bold text-lg ${color} w-full text-center bg-transparent focus:outline-none`}
                    />
                  ) : (
                    <span className={`font-bold text-lg ${color}`}>
                      {editResult?.[key as keyof NutritionResult]}{unit}
                    </span>
                  )}
                  <span className={`text-[9px] font-bold uppercase ${color} opacity-70 tracking-tight`}>{label}</span>
                </div>
              ))}
            </div>

            {/* Buttons */}
            <div className="flex flex-col gap-3">
              <button
                onClick={handleSave}
                className="w-full gradient-primary text-on-primary font-bold py-4 rounded-full shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-transform"
              >
                <span className="material-symbols-outlined text-xl">add_circle</span>
                Add to today&apos;s log
              </button>
              <button
                onClick={() => setState(s => s === 'editing' ? 'result' : 'editing')}
                className="w-full text-primary font-semibold text-sm py-2 hover:underline underline-offset-4"
              >
                {state === 'editing' ? 'Done editing' : 'Edit manually'}
              </button>
            </div>
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
