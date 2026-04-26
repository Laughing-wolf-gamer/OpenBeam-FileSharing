import { useState, useRef, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { createBrandingPreset } from "../store-slice/branding-slice";
import { applyBrandConfig, DEFAULT_BRAND } from "../utils/branding";
import { Button } from "./ui/Button";
import { LazyLoadImage } from "react-lazy-load-image-component";
import { Upload, ImageIcon, Palette } from "lucide-react";

const ColorInput = ({ label, value, onChange }) => (
  <div className="flex flex-col gap-1">
    <span className="text-xs font-medium text-gray-500">
      {label}
    </span>

    <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-lg border">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-10 h-8 cursor-pointer bg-transparent border-none"
      />

      <span className="text-xs font-mono">
        {value}
      </span>
    </div>
  </div>
);

const BrandingCustomizer = ({
  baseShareUrl,
  fileId,
  onGenerate,
}) => {
  const dispatch = useDispatch();

  const { preset, loading, error } =
    useSelector((state) => state.branding);

  const [primaryColor, setPrimary] =
    useState(DEFAULT_BRAND.primaryColor);

  const [bgStart, setBgStart] =
    useState(DEFAULT_BRAND.backgroundStart);

  const [bgEnd, setBgEnd] =
    useState(DEFAULT_BRAND.backgroundEnd);

  const [textColor, setText] =
    useState(DEFAULT_BRAND.textColor);

  const [backgroundImage, setBgImage] =
    useState("");

  const [logoImage, setLogoImage] =
    useState("");

  const [brandedLink, setBrandedLink] =
    useState("");

  const bgRef = useRef(null);
  const logoRef = useRef(null);

  const updatePreview = () => {
    applyBrandConfig({
      primaryColor,
      backgroundStart: bgStart,
      backgroundEnd: bgEnd,
      textColor,
      backgroundImage,
    });
  };

  const generateLink = () => {
    const formData = new FormData();

    if (logoImage) {
      formData.append("names", "logo");
      formData.append("files", logoImage);
    }

    if (backgroundImage) {
      formData.append("names", "background");
      formData.append("files", backgroundImage);
    }

    formData.append("fileId", fileId);
    formData.append("primaryColor", primaryColor);
    formData.append("backgroundStart", bgStart);
    formData.append("backgroundEnd", bgEnd);
    formData.append("textColor", textColor);

    dispatch(createBrandingPreset(formData));
  };

  useEffect(() => {
    if (preset && baseShareUrl) {
      const url =
        `${baseShareUrl}?brand=P${preset.id}`;

      setBrandedLink(url);

      onGenerate?.({ url });

      updatePreview();
    }
  }, [preset]);

  return (
    <div className="grid grid-cols-1 gap-6">

      {/* LEFT PANEL */}

      <div className="space-y-6">

        {/* COLORS */}

        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border shadow-sm">

          <div className="flex items-center justify-between mb-4">

				<div className="flex items-center gap-2">
					<Palette size={18} />
					<h3 className="font-semibold text-gray-800">
					Brand Colors
					</h3>
				</div>

				<div className="flex items-center gap-2">

					{/* Reset */}
					<button
					className="
						px-3
						py-1
						text-xs
						font-medium
						border
						rounded-lg
						hover:bg-gray-100
						dark:hover:bg-gray-800
						transition
					"
					onClick={() => {
						setPrimary(DEFAULT_BRAND.primaryColor);
						setText(DEFAULT_BRAND.textColor);
						setBgStart(DEFAULT_BRAND.backgroundStart);
						setBgEnd(DEFAULT_BRAND.backgroundEnd);
						updatePreview();
					}}
					>
					Reset
					</button>

					{/* Randomize */}
					<button
					className="
						px-3
						py-1
						text-xs
						font-semibold
						bg-primary-600
						text-white
						rounded-lg
						hover:bg-primary-700
						transition
						shadow-sm
					"
					onClick={() => {
						const randomColor = () =>
						`#${Math.floor(Math.random() * 16777215)
							.toString(16)
							.padStart(6, "0")}`;

						setPrimary(randomColor());
						setText(randomColor());
						setBgStart(randomColor());
						setBgEnd(randomColor());

						updatePreview();
					}}
					>
					🎲 Randomize
					</button>

				</div>

				</div>

          <div className="flex flex-wrap items-start justify-center gap-4">
		  	
            <ColorInput
              label="Primary"
              value={primaryColor}
              onChange={(v) => {
                setPrimary(v);
                updatePreview();
              }}
            />

            <ColorInput
              label="Text"
              value={textColor}
              onChange={(v) => {
                setText(v);
                updatePreview();
              }}
            />

            <ColorInput
              label="Gradient Start"
              value={bgStart}
              onChange={(v) => {
                setBgStart(v);
                updatePreview();
              }}
            />

            <ColorInput
              label="Gradient End"
              value={bgEnd}
              onChange={(v) => {
                setBgEnd(v);
                updatePreview();
              }}
            />

          </div>
        </div>

        {/* ASSETS */}

        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border shadow-sm">

          <div className="flex items-center gap-2 mb-4">
            <ImageIcon size={18} />
            <h3 className="font-semibold">
              Brand Assets
            </h3>
          </div>

          <div className="space-y-4">

            {/* BACKGROUND */}

            <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-800 p-3 rounded-xl border">

              <div className="flex items-center gap-3">

                <Upload size={16} />

                <div>

                  <div className="text-sm font-medium">
                    Background
                  </div>

                  <div className="text-xs text-gray-500">
                    Upload custom background
                  </div>

                </div>

              </div>

              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  bgRef.current?.click()
                }
              >
                Upload
              </Button>

              <input
                ref={bgRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  setBgImage(
                    e.target.files?.[0]
                  )
                }
              />

            </div>

            {/* LOGO */}

            <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-800 p-3 rounded-xl border">

              <div className="flex items-center gap-3">

                <Upload size={16} />

                <div>

                  <div className="text-sm font-medium">
                    Logo
                  </div>

                  <div className="text-xs text-gray-500">
                    Upload company logo
                  </div>

                </div>

              </div>

              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  logoRef.current?.click()
                }
              >
                Upload
              </Button>

              <input
                ref={logoRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  setLogoImage(
                    e.target.files?.[0]
                  )
                }
              />

            </div>

          </div>

        </div>

        {/* BUTTON */}

        <Button
          onClick={generateLink}
          disabled={loading}
          size="lg"
          fullWidth
        >
          {loading
            ? "Generating..."
            : "✨ Generate Branded Link"}
        </Button>

        {error && (
          <div className="text-red-500 text-sm">
            {error}
          </div>
        )}

      </div>

      {/* RIGHT PANEL */}

      <div className="sticky top-6">

        <div className="bg-white dark:bg-gray-900 rounded-2xl border shadow-lg overflow-hidden">

          <div className="p-4 border-b">

            <h3 className="font-semibold">
              Live Preview
            </h3>

          </div>

          <div
            className="relative h-56 flex items-center justify-center"
            style={{
              background: `linear-gradient(135deg, ${bgStart}, ${bgEnd})`,
              color: textColor,
            }}
          >

            {backgroundImage && (
              <img
                src={
                  typeof backgroundImage === "string"
                    ? backgroundImage
                    : URL.createObjectURL(
                        backgroundImage
                      )
                }
                className="absolute inset-0 w-full h-full object-cover opacity-40"
              />
            )}

            {logoImage ? (
              <img
                src={
                  typeof logoImage === "string"
                    ? logoImage
                    : URL.createObjectURL(
                        logoImage
                      )
                }
                className="relative h-16"
              />
            ) : (
              <div className="relative text-lg font-semibold">
                Your Brand Preview
              </div>
            )}

          </div>

        </div>

        {brandedLink && (
          <div className="mt-4 bg-green-50 border p-3 rounded-xl text-sm">

            Branded Link Generated:

            <div className="font-mono mt-1 break-all">
              {brandedLink}
            </div>

          </div>
        )}

      </div>

    </div>
  );
};

export default BrandingCustomizer;