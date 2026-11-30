// src/utils/formatDuration.js

export default function formatDuration(seconds) {
  if (
    seconds == null ||
    !Number.isFinite(Number(seconds))
  ) {
    return "--:--";
  }

  const total = Math.max(
    0,
    Math.floor(Number(seconds))
  );

  const hours = Math.floor(total / 3600);

  const minutes = Math.floor(
    (total % 3600) / 60
  );

  const remaining = total % 60;

  const pad = (value) =>
    String(value).padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(remaining)}`;
  }

  return `${minutes}:${pad(remaining)}`;
}