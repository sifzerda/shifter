// src/settings/AudioSettings.jsx

import { Volume2 } from "lucide-react";

import { SettingsPanel, SelectField, NumberField, Checkbox, RangeField } from "./SettingsControls";
import useConverterStore from "../store/useConverterStore";

const BITRATES = [
  32, 64, 96, 128,
  160, 192, 224, 256, 320,
];

const SAMPLE_RATES = [
  8000,
  16000,
  22050,
  24000,
  32000,
  44100,
  48000,
  88200,
  96000,
  192000,
];

export default function AudioSettings() {

  const settings = useConverterStore((s) => s.audioSettings);
  const update = useConverterStore((s) => s.setAudioSettings);
  const reset = useConverterStore((s) => s.resetAudioSettings);
  const isConverting = useConverterStore((s) => s.isConverting);
  const files = useConverterStore((s) => s.files);
  const preserve = settings.preserveExistingSettings !== false;
  const outputs = files.filter((file) => file.category === "audio").map((file) => file.outputFormat);
  const lossless = ["wav", "aiff", "flac"];
  const showBitrate = !outputs.length || outputs.some((format) => !lossless.includes(format));
  const showDepth = !outputs.length || outputs.some((format) => lossless.includes(format));
  const depths = outputs.includes("flac") ? [16, 24] : [16, 24, 32];

  return (
    <SettingsPanel title="Audio settings" disabled={isConverting} reset={reset}>

      <Checkbox label="Preserve existing settings" checked={preserve} onChange={(preserveExistingSettings) => update({ preserveExistingSettings })} />
      {preserve && <p className="text-xs text-zinc-400">Compatible audio streams are copied without re-encoding. Other files use source-matched encoding settings. Output format limitations may require changes. PCM and lossless output bitrate can be higher than the source.</p>}
      <fieldset disabled={preserve} className="space-y-6 disabled:opacity-40">
      {/* Bitrate and sample rate */}

      <div className="grid grid-cols-2 gap-4">

        {showBitrate && <SelectField label="Audio bitrate" value={settings.bitrate}
          options={BITRATES.map((rate) => [rate, `${rate} kbps`])}
          onChange={(value) => update({ bitrate: Number(value) })}
          description="Target bitrate for lossy audio formats." />}
        {showDepth && <SelectField label="Bit depth" value={settings.bitDepth} options={depths.map((depth) => [depth, `${depth}-bit`])} onChange={(value) => update({ bitDepth: Number(value) })} description="PCM and FLAC only." />}
        <SelectField label="Sample rate" value={settings.sampleRate}
          options={[["original", "Original"], ...SAMPLE_RATES.map((rate) => [rate, `${rate.toLocaleString()} Hz`])]}
          onChange={(sampleRate) => update({ sampleRate })} />
      </div>
      <SelectField label="Audio channels" value={settings.channels}
        options={[["original", "Original"], ["1", "Mono"], ["2", "Stereo"]]}
        onChange={(channels) => update({ channels })} />
      <RangeField label="Volume" Icon={Volume2} min={0} max={200} step={5} suffix="%"
        value={settings.volume} onChange={(volume) => update({ volume })}
        description="100% retains the original volume. Higher values may cause clipping." />

      {/* Trimming */}

      <div className="space-y-3">

        <h3 className="text-sm font-medium">
          Audio trimming
        </h3>

        <div className="grid grid-cols-2 gap-4">

          <NumberField label="Start time (seconds)" min="0" step="0.1" placeholder="Beginning" value={settings.trimStart} onChange={(value) => update({ trimStart: value })} />

          <NumberField label="End time (seconds)" min="0" step="0.1" placeholder="End of file" value={settings.trimEnd} onChange={(value) => update({ trimEnd: value })} />

        </div>

        <p className="text-xs text-zinc-500">
          Leave both fields empty to convert
          the entire audio file.
        </p>

      </div>

      {/* Metadata */}

      <Checkbox label="Preserve audio metadata" checked={settings.preserveMetadata}
        onChange={(preserveMetadata) => update({ preserveMetadata })} />
      </fieldset>
    </SettingsPanel>
  );
}
