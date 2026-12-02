// src/settings/VideoSettings.jsx

import {
  Monitor,
  Volume2,
} from "lucide-react";

import { SettingsPanel, SelectField, NumberField, Checkbox } from "./SettingsControls";
import useConverterStore from "../store/useConverterStore";

const RESOLUTIONS = [
  ["original", "Original resolution"],
  ["480p", "480p — SD"],
  ["720p", "720p — HD"],
  ["1080p", "1080p — Full HD"],
  ["1440p", "1440p — QHD"],
  ["2160p", "2160p — 4K"],
];

const FRAME_RATES = [
  ["original", "Original frame rate"],
  ["24", "24 FPS"],
  ["25", "25 FPS"],
  ["30", "30 FPS"],
  ["48", "48 FPS"],
  ["50", "50 FPS"],
  ["60", "60 FPS"],
  ["120", "120 FPS"],
];

const CODECS = [
  ["auto", "Automatic"],
  ["h264", "H.264 (AVC)"],
  ["h265", "H.265 (HEVC)"],
  ["vp8", "VP8"],
  ["vp9", "VP9"],
  ["mpeg4", "MPEG-4"],
  ["mpeg2", "MPEG-2"],
  ["wmv2", "WMV2"],
];

const QUALITY = [
  ["maximum", "Maximum quality"],
  ["high", "High quality"],
  ["balanced", "Balanced"],
  ["small", "Small file"],
  ["smallest", "Smallest file"],
];

const PRESETS = [
  ["ultrafast", "Ultra fast"],
  ["superfast", "Super fast"],
  ["veryfast", "Very fast"],
  ["faster", "Faster"],
  ["fast", "Fast"],
  ["medium", "Medium"],
  ["slow", "Slow"],
  ["slower", "Slower"],
  ["veryslow", "Very slow"],
];

const AUDIO_BITRATES = [
  64,
  96,
  128,
  160,
  192,
  224,
  256,
  320,
].map((rate) => [
  String(rate),
  `${rate} kbps`,
]);

export default function VideoSettings() {

  const settings = useConverterStore(
    (s) => s.videoSettings
  );

  const update = useConverterStore(
    (s) => s.setVideoSettings
  );

  const reset = useConverterStore(
    (s) => s.resetVideoSettings
  );

  const isConverting = useConverterStore(
    (s) => s.isConverting
  );

  const preserve = settings.preserveExistingSettings !== false;

  return (
    <SettingsPanel title="Video settings" disabled={isConverting} reset={reset}>

      <Checkbox label="Preserve existing settings" checked={preserve} onChange={(preserveExistingSettings) => update({ preserveExistingSettings })} />
      <p className="text-xs text-zinc-500">Copy compatible streams without re-encoding; otherwise match source settings where supported.</p>
      <fieldset disabled={preserve} className="min-w-0 space-y-6 disabled:opacity-40">
      {/* Video settings */}

      <div className="space-y-4">

        <h3 className="flex items-center gap-2 text-sm font-semibold">

          <Monitor
            size={17}
            className="text-blue-500"
          />

          Video

        </h3>

        <div className="grid grid-cols-2 gap-4">

          <SelectField
            label="Resolution"
            value={settings.resolution}
            options={RESOLUTIONS}
            onChange={(resolution) =>
              update({ resolution })
            }
            description="Preserves aspect ratio."
          />

          <SelectField
            label="Frame rate"
            value={settings.frameRate}
            options={FRAME_RATES}
            onChange={(frameRate) =>
              update({ frameRate })
            }
          />

          <SelectField
            label="Video codec"
            value={settings.codec}
            options={CODECS}
            onChange={(codec) =>
              update({ codec })
            }
            description="Incompatible codecs use the format's default."
          />

          <SelectField
            label="Video quality"
            value={settings.quality}
            options={QUALITY}
            onChange={(quality) =>
              update({ quality })
            }
          />

        </div>

        <SelectField
          label="Encoding speed"
          value={settings.preset}
          options={PRESETS}
          onChange={(preset) =>
            update({ preset })
          }
          description="Slower encoding can improve compression. Applies to H.264 and H.265."
        />

      </div>

      {/* Audio settings */}

      <div className="space-y-4 border-t border-border pt-5">

        <h3 className="flex items-center gap-2 text-sm font-semibold">

          <Volume2
            size={17}
            className="text-blue-500"
          />

          Audio

        </h3>

        <Checkbox
          label="Remove audio from video"
          checked={settings.removeAudio}
          onChange={(removeAudio) =>
            update({ removeAudio })
          }
        />

        <SelectField
          label="Audio bitrate"
          value={String(settings.audioBitrate)}
          options={AUDIO_BITRATES}
          disabled={settings.removeAudio}
          onChange={(value) =>
            update({
              audioBitrate: Number(value),
            })
          }
        />

        <p className="text-xs text-zinc-500">
          Video-to-audio conversions extract
          the first available audio stream.
        </p>

      </div>

      {/* Video trimming */}

      <div className="space-y-4 border-t border-border pt-5">

        <h3 className="text-sm font-semibold">
          Video trimming
        </h3>

        <div className="grid grid-cols-2 gap-4">

          <NumberField label="Start time (seconds)" min="0" step="0.1" placeholder="Beginning" value={settings.trimStart} onChange={(value) => update({ trimStart: value })} />

          <NumberField label="End time (seconds)" min="0" step="0.1" placeholder="End of file" value={settings.trimEnd} onChange={(value) => update({ trimEnd: value })} />

        </div>

        <p className="text-xs text-zinc-500">
          Leave both fields empty to convert
          the entire video.
        </p>

      </div>

      {/* Metadata */}

      <div className="border-t border-border pt-5">

        <Checkbox
          label="Preserve metadata"
          checked={settings.preserveMetadata}
          onChange={(preserveMetadata) =>
            update({ preserveMetadata })
          }
        />

      </div>

      </fieldset>
    </SettingsPanel>
  );
}
