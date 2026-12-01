// src/screens/InfoScreen.jsx

import {
  Info,
  BoxesLinked,
  Image,
  Music,
  Video,
  FileText,
  FilePenLine,
  ScanText,
  ShieldCheck,
  Cpu,
  GitFork,
  Code2,
  UserRound,
  Scale,
} from "lucide-react";

const FEATURES = [
  {
    Icon: Image,
    title: "Image conversion",
    description: "Convert and optimise image files.",
  },
  {
    Icon: Music,
    title: "Audio conversion",
    description: "Convert audio formats and adjust audio settings.",
  },
  {
    Icon: Video,
    title: "Video conversion",
    description: "Convert video files and configure encoding settings.",
  },
  {
    Icon: FileText,
    title: "Document conversion",
    description: "Convert between supported document formats.",
  },
  {
    Icon: FilePenLine,
    title: "PDF tools and editing",
    description:
      "Edit, merge, split, rotate, compress, crop and sign PDFs.",
  },
  {
    Icon: ScanText,
    title: "Offline OCR",
    description:
      "Recognise scanned text and create searchable PDF documents.",
  },
];

const ENGINES = [
  {
    name: "FFmpeg",
    description: "Audio and video processing",
  },
  {
    name: "Sharp",
    description: "Image conversion and optimisation",
  },
  {
    name: "Pandoc",
    description: "Document format conversion",
  },
  {
    name: "PDF-lib",
    description: "PDF creation and modification",
  },
  {
    name: "PDF.js",
    description: "PDF rendering and previews",
  },
  {
    name: "Tesseract",
    description: "Optical character recognition",
  },
];

function InfoSection({ Icon, title, children }) {
  return (
    <section className="rounded-xl border border-border bg-panel p-5">

      <div className="mb-4 flex items-center gap-3">

        <Icon
          size={20}
          className="shrink-0 text-blue-500"
        />

        <h2 className="font-semibold">
          {title}
        </h2>

      </div>

      {children}

    </section>
  );
}

function FeatureRow({ Icon, title, description }) {
  return (
    <div className="flex items-start gap-3">

      <div className="rounded-lg bg-surface p-2">

        <Icon
          size={19}
          className="text-blue-400"
        />

      </div>

      <div className="min-w-0">

        <p className="text-sm font-medium">
          {title}
        </p>

        <p className="mt-1 text-xs leading-relaxed text-zinc-400">
          {description}
        </p>

      </div>

    </div>
  );
}

export default function InfoScreen({ version }) {
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-8">

      {/* Page heading */}

      <header className="flex items-center gap-4">

        <Info
          size={30}
          className="text-blue-500"
        />

        <div>

          <h1 className="text-2xl font-bold">
            About
          </h1>

        </div>

      </header>

      {/* Application branding */}

      <section className="rounded-xl border border-border bg-panel p-6">

        <div className="flex items-center gap-5">

          <div className="rounded-xl bg-accent p-4">

            <BoxesLinked size={35} />

          </div>

          <div>

            <h2 className="text-2xl font-bold">
              Shifter
            </h2>

            <p className="mt-1 text-sm text-zinc-400">
              File Conversion & PDF Editing
            </p>

            <p className="mt-2 text-xs text-zinc-500">
              Version {version || "Unknown"}
            </p>

          </div>

        </div>

        <p className="mt-5 text-sm leading-relaxed text-zinc-400">
          Shifter is an desktop application for converting img/video/audio/doc 
          files, and editing documents and PDFs.
        </p>

      </section>

      {/* Capabilities */}

      <InfoSection
        Icon={Code2}
        title="Application capabilities"
      >

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

          {FEATURES.map((feature) => (
            <FeatureRow
              key={feature.title}
              {...feature}
            />
          ))}

        </div>

      </InfoSection>

      {/* Privacy */}

      <InfoSection
        Icon={ShieldCheck}
        title="Privacy and local processing"
      >

        <p className="text-sm leading-relaxed text-zinc-400">
          Shifter processes files locally on your computer.
          File conversions, PDF editing and optical character
          recognition do not require uploading your documents
          to an external processing service.
        </p>

        <div className="mt-4 flex items-center gap-2 text-sm text-emerald-400">

          <ShieldCheck size={18} />

          Local file processing

        </div>

      </InfoSection>

      {/* Processing engines */}

      <InfoSection
        Icon={Cpu}
        title="Processing engines"
      >

        <div className="divide-y divide-border">

          {ENGINES.map(({ name, description }) => (
            <div
              key={name}
              className="flex flex-wrap items-center justify-between gap-2 py-3"
            >

              <span className="text-sm font-medium">
                {name}
              </span>

              <span className="text-xs text-zinc-400">
                {description}
              </span>

            </div>
          ))}

        </div>

      </InfoSection>

      {/* Project information */}

      <InfoSection
        Icon={UserRound}
        title="Project information"
      >

        <div className="space-y-4">

          <FeatureRow
            Icon={UserRound}
            title="Developer"
            description="sifzerda"
          />

          <FeatureRow
            Icon={GitFork}
            title="GitHub repository"
            description="github.com/sifzerda/shifter"
          />

          <FeatureRow
            Icon={Code2}
            title="Built with"
            description="Electron, React, Vite, Zustand and Tailwind CSS"
          />

        </div>

      </InfoSection>

      {/* Third-party software */}

      <InfoSection
        Icon={Scale}
        title="Third-party software"
      >

        <p className="text-sm leading-relaxed text-zinc-400">
          Shifter uses third-party libraries and processing engines.
          These components are distributed under their respective
          software licences. See THIRD_PARTY_NOTICES.md for licensing and
          attribution information.
        </p>

      </InfoSection>

      {/* Page footer */}

      <footer className="py-4 text-center text-xs text-blue-500">Sifzerda ⧉ 2026</footer>

    </div>
  );
}