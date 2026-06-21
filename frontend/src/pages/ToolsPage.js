import { useRef, useState, useCallback } from "react";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../components/ui/Button";
import { useToast } from "../hooks/use-toast";

/* ---------------- Utils ---------------- */

const downloadBlob = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
};

const useToolLimit = (user) => {
  const [uses, setUses] = useState(0);
  const hasSub = !!user?.hasActiveSubscription;

  const canUse = hasSub || uses < 5;

  const increment = useCallback(() => {
    if (!hasSub) setUses((v) => v + 1);
  }, [hasSub]);

  return { uses, hasSub, canUse, increment };
};

/* ---------------- Image Convert ---------------- */

const fileToImage = (file) =>
  new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });

const convertImage = async (file, type, quality = 0.8) => {
  const img = await fileToImage(file);

  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;

  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0);

  return new Promise((res, rej) => {
    canvas.toBlob((blob) => (blob ? res(blob) : rej()), type, quality);
  });
};

/* ---------------- Video Frame (Range Based) ---------------- */

const captureFrameAtTime = (video, time) =>
  new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");

    const seekHandler = () => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0);

      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Frame capture failed"));
      }, "image/png");
    };

    video.currentTime = time;
    video.onseeked = seekHandler;
  });

/* ---------------- UI Card ---------------- */

const ToolCard = ({ title, desc, tag, color, children }) => (
  <section className="rounded-3xl border bg-white dark:bg-gray-900 p-6 shadow-sm">
    <div className="flex justify-between">
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="text-sm text-gray-500">{desc}</p>
      </div>
      <span className={`text-xs px-3 py-1 rounded-full ${color}`}>
        {tag}
      </span>
    </div>
    <div className="mt-5">{children}</div>
  </section>
);

/* ---------------- Main ---------------- */

export const ToolsPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const { uses, hasSub, canUse, increment } = useToolLimit(user);
  const [loading, setLoading] = useState(false);

  /* ---------- Image ---------- */
  const [imgFile, setImgFile] = useState(null);
  const [compressed, setCompressed] = useState(null);

  const [convertFile, setConvertFile] = useState(null);
  const [format, setFormat] = useState("image/png");
  const [converted, setConverted] = useState(null);

  /* ---------- Video Range ---------- */
  const [videoFile, setVideoFile] = useState(null);
  const [videoURL, setVideoURL] = useState(null);
  const [duration, setDuration] = useState(0);

  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(0);

  const [frame, setFrame] = useState(null);

  const videoRef = useRef(null);

  /* ---------------- Runner ---------------- */

  const runAction = async (fn, msg) => {
    if (!canUse) return;

    setLoading(true);
    try {
      await fn();
      increment();
      toast({ title: "Success", description: msg });
    } catch (e) {
      toast({ title: "Error", description: e.message });
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- Video Load ---------------- */

  const loadVideo = (file) => {
    if (!file) return;

    const url = URL.createObjectURL(file);

    setVideoFile(file);
    setVideoURL(url);
    setFrame(null);
    setStartTime(0);
    setEndTime(0);
  };

  /* ---------------- Frame From Range ---------------- */

  const captureRangeFrame = async () => {
    if (!videoRef.current) return;

    const mid = (startTime + endTime) / 2;

    return captureFrameAtTime(videoRef.current, mid);
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">

      {/* Header */}
      <div className="rounded-3xl p-6 border bg-white dark:bg-gray-900">
        <h1 className="text-2xl font-bold">File Tools</h1>
        <p className="text-sm text-gray-500 mt-2">
          {hasSub
            ? "Unlimited access enabled"
            : `Free uses: ${uses}/5`}
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">

        {/* IMAGE COMPRESS */}
        <ToolCard
          title="Compress Image"
          desc="Reduce file size instantly"
          tag="Image"
          color="bg-blue-100"
        >
          <input type="file" onChange={(e) => setImgFile(e.target.files?.[0])} />

          <div className="flex gap-3 mt-3">
            <Button
              disabled={!imgFile || !canUse || loading}
              onClick={() =>
                runAction(async () => {
                  const blob = await convertImage(imgFile, "image/jpeg", 0.7);
                  setCompressed(blob);
                }, "Image compressed")
              }
            >
              Compress
            </Button>

            {compressed && (
              <Button
                variant="outline"
                onClick={() => downloadBlob(compressed, "compressed.jpg")}
              >
                Download
              </Button>
            )}
          </div>
        </ToolCard>

        {/* IMAGE CONVERT */}
        <ToolCard
          title="Convert Image"
          desc="Change format instantly"
          tag="Format"
          color="bg-purple-100"
        >
          <input type="file" onChange={(e) => setConvertFile(e.target.files?.[0])} />

          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="mt-2"
          >
            <option value="image/png">PNG</option>
            <option value="image/jpeg">JPEG</option>
            <option value="image/webp">WEBP</option>
          </select>

          <div className="flex gap-3 mt-3">
            <Button
              disabled={!convertFile || !canUse || loading}
              onClick={() =>
                runAction(async () => {
                  const blob = await convertImage(convertFile, format, 0.9);
                  setConverted(blob);
                }, "Image converted")
              }
            >
              Convert
            </Button>

            {converted && (
              <Button
                variant="outline"
                onClick={() =>
                  downloadBlob(converted, `converted.${format.split("/")[1]}`)
                }
              >
                Download
              </Button>
            )}
          </div>
        </ToolCard>

        {/* VIDEO RANGE TOOL */}
        <ToolCard
          title="Video Timeline Range Extractor"
          desc="Select start & end range and capture frame"
          tag="Video"
          color="bg-pink-100"
        >
          <input
            type="file"
            accept="video/*"
            onChange={(e) => loadVideo(e.target.files?.[0])}
          />

          {/* Video */}
          {videoURL && (
            <video
              ref={videoRef}
              src={videoURL}
              className="w-full mt-3 rounded-xl"
              controls
              onLoadedMetadata={(e) => {
                const d = e.target.duration;
                setDuration(d);
                setEndTime(d);
              }}
            />
          )}

          {/* RANGE SELECTORS */}
          {videoURL && (
            <div className="mt-4 space-y-3">

              {/* START */}
              <div>
                <label className="text-xs text-gray-500">Start</label>
                <input
                  type="range"
                  min="0"
                  max={duration}
                  step="0.1"
                  value={startTime}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setStartTime(v);
                    if (v > endTime) setEndTime(v);
                    videoRef.current.currentTime = v;
                  }}
                  className="w-full"
                />
                <p className="text-xs text-gray-400">
                  {startTime.toFixed(1)}s
                </p>
              </div>

              {/* END */}
              <div>
                <label className="text-xs text-gray-500">End</label>
                <input
                  type="range"
                  min="0"
                  max={duration}
                  step="0.1"
                  value={endTime}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setEndTime(v);
                    if (v < startTime) setStartTime(v);
                    videoRef.current.currentTime = v;
                  }}
                  className="w-full"
                />
                <p className="text-xs text-gray-400">
                  {endTime.toFixed(1)}s
                </p>
              </div>

              <p className="text-xs text-gray-500">
                Range: {startTime.toFixed(1)}s → {endTime.toFixed(1)}s
              </p>
            </div>
          )}

          {/* ACTIONS */}
          <div className="flex gap-3 mt-4">
            <Button
              disabled={!videoURL || !canUse || loading}
              onClick={() =>
                runAction(
                  captureRangeFrame,
                  "Frame captured from selected range"
                )
              }
            >
              Capture Frame
            </Button>

            {frame && (
              <Button
                variant="outline"
                onClick={() => downloadBlob(frame, "frame.png")}
              >
                Download
              </Button>
            )}
          </div>

          {/* PREVIEW */}
          {frame && (
            <img
              src={URL.createObjectURL(frame)}
              className="w-full mt-4 rounded-xl"
            />
          )}
        </ToolCard>
      </div>
    </div>
  );
};