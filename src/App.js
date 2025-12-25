import React, { useState } from "react";
import {
  Download,
  Loader2,
  AlertCircle,
  Video,
  Package,
  Settings,
} from "lucide-react";

const AmazonMediaDownloader = () => {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [media, setMedia] = useState(null);
  const [downloading, setDownloading] = useState({});
  const [backendUrl, setBackendUrl] = useState("http://localhost:3001");
  const [showSettings, setShowSettings] = useState(false);

  const extractASIN = (url) => {
    const patterns = [
      /\/dp\/([A-Z0-9]{10})/,
      /\/gp\/product\/([A-Z0-9]{10})/,
      /\/product\/([A-Z0-9]{10})/,
      /ASIN[=:]([A-Z0-9]{10})/i,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return null;
  };

  const fetchMedia = async () => {
    if (!url.trim()) {
      setError("Please enter an Amazon product URL");
      return;
    }

    const asin = extractASIN(url);
    if (!asin) {
      setError(
        "Invalid Amazon URL. Please enter a valid product page URL containing an ASIN."
      );
      return;
    }

    setLoading(true);
    setError("");
    setMedia(null);

    try {
      const response = await fetch(`${backendUrl}/api/extract`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url: url }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to extract media");
      }

      const data = await response.json();

      if (!data.images?.length && !data.videos?.length) {
        setError(
          "No media found on this product page. The page may be restricted or unavailable."
        );
        return;
      }

      setMedia(data);
    } catch (err) {
      console.error("Extraction error:", err);

      if (err.message.includes("Failed to fetch")) {
        setError(
          `Cannot connect to backend at ${backendUrl}. Make sure your backend server is running. Check the deployment guide for setup instructions.`
        );
      } else {
        setError(`Failed to extract media: ${err.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const downloadFile = async (url, filename, type) => {
    const key = `${type}-${filename}`;
    setDownloading((prev) => ({ ...prev, [key]: true }));

    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Download failed:", err);
      alert("Download failed. The media may be restricted or unavailable.");
    } finally {
      setDownloading((prev) => ({ ...prev, [key]: false }));
    }
  };

  const downloadAll = async (type) => {
    const items = type === "images" ? media.images : media.videos;
    const ext = type === "images" ? "jpg" : "mp4";

    for (let i = 0; i < items.length; i++) {
      await downloadFile(
        items[i],
        `${media.asin}_${type}_${i + 1}.${ext}`,
        type
      );
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  };

  const testBackend = async () => {
    try {
      const response = await fetch(`${backendUrl}/api/health`);
      const data = await response.json();
      alert(
        `✅ Backend is running!\n\nStatus: ${data.status}\nTimestamp: ${data.timestamp}`
      );
    } catch (err) {
      alert(
        `❌ Cannot connect to backend at ${backendUrl}\n\nError: ${err.message}\n\nMake sure your backend server is running.`
      );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-blue-50">
      <div className="max-w-6xl mx-auto p-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Package className="w-10 h-10 text-orange-600" />
            <h1 className="text-4xl font-bold text-gray-900">
              Amazon Media Downloader
            </h1>
          </div>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Extract and download high-resolution product images and videos from
            Amazon product pages
          </p>
        </div>

        {/* Backend Settings */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Backend Configuration
            </h3>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              {showSettings ? "Hide" : "Show"}
            </button>
          </div>

          {showSettings && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Backend API URL
                </label>
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={backendUrl}
                    onChange={(e) => setBackendUrl(e.target.value)}
                    placeholder="http://localhost:3001"
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                  <button
                    onClick={testBackend}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
                  >
                    Test Connection
                  </button>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 text-sm">
                <p className="font-semibold text-gray-900 mb-2">Quick Setup:</p>
                <ul className="space-y-1 text-gray-700">
                  <li>
                    <strong>Local:</strong> http://localhost:3001
                  </li>
                  <li>
                    <strong>Railway:</strong> https://your-app.railway.app
                  </li>
                  <li>
                    <strong>Render:</strong> https://your-app.onrender.com
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Disclaimer */}
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6 rounded-r">
          <div className="flex">
            <AlertCircle className="w-5 h-5 text-yellow-600 mr-3 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-yellow-800">
              <strong>Legal Notice:</strong> This tool is for personal,
              educational, and fair-use purposes only. Ensure you have the right
              to download and use any media. Respect Amazon's terms of service
              and copyright laws.
            </div>
          </div>
        </div>

        {/* Input Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Amazon Product URL
          </label>
          <div className="flex gap-3">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && fetchMedia()}
              placeholder="https://www.amazon.com/dp/B08N5WRWNW"
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              disabled={loading}
            />
            <button
              onClick={fetchMedia}
              disabled={loading}
              className="px-6 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2 font-medium transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Extracting...
                </>
              ) : (
                <>
                  <Download className="w-5 h-5" />
                  Extract Media
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-red-800">
                <p className="font-semibold mb-1">Error</p>
                <p>{error}</p>
              </div>
            </div>
          )}
        </div>

        {/* Results Section */}
        {media && (
          <div className="space-y-6">
            {/* Product Info */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                {media.productTitle}
              </h2>
              <p className="text-gray-600">ASIN: {media.asin}</p>
              <div className="mt-4 flex gap-4">
                <div className="flex items-center gap-2 text-gray-700">
                  <div className="text-blue-600 text-xl">📷</div>
                  <span className="font-semibold">
                    {media.images.length}
                  </span>{" "}
                  Images
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <Video className="w-5 h-5 text-purple-600" />
                  <span className="font-semibold">
                    {media.videos.length}
                  </span>{" "}
                  Videos
                </div>
              </div>
            </div>

            {/* Images Section */}
            {media.images.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <div className="text-blue-600 text-2xl">🖼️</div>
                    Product Images
                  </h3>
                  <button
                    onClick={() => downloadAll("images")}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 text-sm font-medium transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download All Images
                  </button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {media.images.map((img, idx) => (
                    <div
                      key={idx}
                      className="group relative bg-gray-100 rounded-lg overflow-hidden aspect-square"
                    >
                      <img
                        src={img}
                        alt={`Product ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all flex items-center justify-center">
                        <button
                          onClick={() =>
                            downloadFile(
                              img,
                              `${media.asin}_image_${idx + 1}.jpg`,
                              "image"
                            )
                          }
                          disabled={
                            downloading[
                              `image-${media.asin}_image_${idx + 1}.jpg`
                            ]
                          }
                          className="opacity-0 group-hover:opacity-100 px-4 py-2 bg-white text-gray-900 rounded-lg hover:bg-gray-100 flex items-center gap-2 text-sm font-medium transition-all disabled:bg-gray-300"
                        >
                          {downloading[
                            `image-${media.asin}_image_${idx + 1}.jpg`
                          ] ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <>
                              <Download className="w-4 h-4" />
                              Download
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Videos Section */}
            {media.videos.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <Video className="w-6 h-6 text-purple-600" />
                    Product Videos
                  </h3>
                  <button
                    onClick={() => downloadAll("videos")}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2 text-sm font-medium transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download All Videos
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {media.videos.map((vid, idx) => (
                    <div
                      key={idx}
                      className="bg-gray-100 rounded-lg overflow-hidden"
                    >
                      <video
                        src={vid}
                        controls
                        className="w-full aspect-video"
                      />
                      <div className="p-4">
                        <button
                          onClick={() =>
                            downloadFile(
                              vid,
                              `${media.asin}_video_${idx + 1}.mp4`,
                              "video"
                            )
                          }
                          disabled={
                            downloading[
                              `video-${media.asin}_video_${idx + 1}.mp4`
                            ]
                          }
                          className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center justify-center gap-2 font-medium transition-colors disabled:bg-gray-400"
                        >
                          {downloading[
                            `video-${media.asin}_video_${idx + 1}.mp4`
                          ] ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Downloading...
                            </>
                          ) : (
                            <>
                              <Download className="w-4 h-4" />
                              Download Video
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 text-center text-sm text-gray-600">
          <p>Built with React + Node.js • Powered by Puppeteer</p>
          <p className="mt-2">
            Backend ready • Supports all Amazon domains • Full resolution media
          </p>
        </div>
      </div>
    </div>
  );
};

export default AmazonMediaDownloader;
